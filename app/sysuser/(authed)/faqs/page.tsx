"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, HelpCircle, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { FieldGrid } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { NumberInput } from "@/components/ui/number-input";
import { Switch } from "@/components/ui/switch";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { IconButton } from "@/components/ui/icon-button";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { FAQ_TOPICS, type FaqTopic } from "@/lib/validation/schemas";

// FAQ questions for /pages/faq, category pages and the home teaser. Each row
// is one question; where it appears is decided by its category (none = the
// FAQ page) and "show on home".

interface Row {
  id: string;
  question: string;
  questionNe: string | null;
  answer: string;
  answerNe: string | null;
  topic: FaqTopic;
  categoryId: string | null;
  category: { id: string; slug: string; name: string } | null;
  showOnHome: boolean;
  published: boolean;
  position: number;
}

interface CategoryOption {
  id: string;
  name: string;
}

const TOPIC_LABEL: Record<FaqTopic, string> = {
  general: "About us",
  ordering: "Ordering & payment",
  delivery: "Delivery & shipping",
  returns: "Returns & exchanges",
  showrooms: "Showrooms",
  products: "Products & care",
  services: "Sound healing",
};

const NO_CATEGORY = "__none__";

type Form = Omit<Row, "id" | "category">;

const empty: Form = {
  question: "",
  questionNe: null,
  answer: "",
  answerNe: null,
  topic: "general",
  categoryId: null,
  showOnHome: false,
  published: true,
  position: 0,
};

// The API replaces the whole record on every PUT (a missing Nepali field is
// erased), so every write, drawer or row switch, goes through this.
const toBody = (r: Form): Form => ({
  question: r.question,
  questionNe: r.questionNe,
  answer: r.answer,
  answerNe: r.answerNe,
  topic: r.topic,
  categoryId: r.categoryId,
  showOnHome: r.showOnHome,
  published: r.published,
  position: r.position,
});

const put = (id: string, body: Form) =>
  fetch(`/api/sysuser/faqs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export default function FaqsPage() {
  const toast = useToast();
  const { state, set } = useListState({ q: "", topic: "all" });
  const [rows, setRows] = useState<Row[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [drawer, setDrawer] = useState<{ open: boolean; editing: Row | null; form: Form; base: string }>({
    open: false,
    editing: null,
    form: empty,
    base: JSON.stringify(empty),
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [fr, cr] = await Promise.all([fetch("/api/sysuser/faqs"), fetch("/api/sysuser/categories")]);
      if (!fr.ok) throw new Error("faqs");
      setRows(((await fr.json()) as { faqs?: Row[] }).faqs ?? []);
      setCategories(cr.ok ? (((await cr.json()) as { categories?: CategoryOption[] }).categories ?? []) : []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading && !failed);

  const drawerDirty = drawer.open && JSON.stringify(drawer.form) !== drawer.base;
  useUnsavedGuard(drawerDirty);

  const q = state.q.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (state.topic === "all" || r.topic === state.topic) &&
          (!q ||
            r.question.toLowerCase().includes(q) ||
            r.answer.toLowerCase().includes(q) ||
            (r.questionNe?.toLowerCase().includes(q) ?? false)),
      ),
    [rows, state.topic, q],
  );
  const groups = FAQ_TOPICS.map((t) => ({ topic: t, items: filtered.filter((r) => r.topic === t) })).filter(
    (g) => g.items.length > 0,
  );
  const filtersActive = !!q || state.topic !== "all";
  const clearFilters = () => set({ q: "", topic: "all" });

  const openNew = () => {
    // New questions go to the end of the list, under the topic being viewed.
    const form: Form = {
      ...empty,
      topic: state.topic === "all" ? "general" : (state.topic as FaqTopic),
      position: rows.reduce((m, r) => Math.max(m, r.position), 0) + 10,
    };
    setFormError(null);
    setDrawer({ open: true, editing: null, form, base: JSON.stringify(form) });
  };
  const openEdit = (r: Row) => {
    const form = toBody(r);
    setFormError(null);
    setDrawer({ open: true, editing: r, form, base: JSON.stringify(form) });
  };
  const close = () => setDrawer((s) => ({ ...s, open: false }));
  const patch = (p: Partial<Form>) => setDrawer((s) => ({ ...s, form: { ...s.form, ...p } }));

  const save = async (addAnother = false) => {
    const f = drawer.form;
    if (!f.question.trim()) return setFormError("The question is required.");
    if (!f.answer.trim()) return setFormError("The answer is required.");
    setSaving(true);
    setFormError(null);
    const res = drawer.editing
      ? await put(drawer.editing.id, toBody(f))
      : await fetch("/api/sysuser/faqs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toBody(f)),
        });
    setSaving(false);
    if (!res.ok) {
      setFormError(await apiErrorMessage(res, "Save failed. Try again."));
      return;
    }
    toast.success(drawer.editing ? "Question saved" : "Question added", f.question);
    void load();
    if (addAnother && !drawer.editing) {
      const next: Form = { ...empty, topic: f.topic, categoryId: f.categoryId, position: f.position + 10 };
      setDrawer({ open: true, editing: null, form: next, base: JSON.stringify(next) });
    } else close();
  };

  const remove = async (r: Row) => {
    const ok = await confirm({
      title: `Delete question "${r.question}"?`,
      description: "To hide it without losing it, switch it off instead.",
      variant: "danger",
      confirmLabel: "Delete question",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/faqs/${r.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete the question", await apiErrorMessage(res, "Try again."));
      return;
    }
    toast.success("Question deleted", r.question);
    close();
    void load();
  };

  // Published switch on a row: applies at once, reverts if the save fails.
  const setPublished = async (r: Row, published: boolean) => {
    if (busy.has(r.id)) return;
    setBusy((b) => new Set(b).add(r.id));
    const apply = (v: boolean) => setRows((all) => all.map((x) => (x.id === r.id ? { ...x, published: v } : x)));
    apply(published);
    const res = await put(r.id, { ...toBody(r), published });
    setBusy((b) => {
      const n = new Set(b);
      n.delete(r.id);
      return n;
    });
    if (!res.ok) {
      apply(!published);
      toast.error(`Could not ${published ? "publish" : "hide"} the question`, await apiErrorMessage(res, "Nothing was changed."));
      return;
    }
    toast.toast({
      title: published ? "Question published" : "Question hidden",
      description: r.question,
      variant: "success",
      action: { label: "Undo", onClick: () => void setPublished({ ...r, published }, !published) },
    });
  };

  // Move a question up or down within its topic. Only the changed rows are saved.
  const move = async (topic: FaqTopic, id: string, dir: -1 | 1) => {
    const group = rows.filter((r) => r.topic === topic);
    const i = group.findIndex((r) => r.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= group.length) return;
    const order = [...group];
    [order[i], order[j]] = [order[j]!, order[i]!];
    const slots = group.map((r) => r.position);
    const distinct = slots.every((p, k) => k === 0 || p > slots[k - 1]!);
    const positions = order.map((_, k) => (distinct ? slots[k]! : (k + 1) * 10));
    const changed = order.map((r, k) => ({ r, position: positions[k]! })).filter((x) => x.r.position !== x.position);
    const before = rows;
    setRows((all) => {
      const byId = new Map(changed.map((x) => [x.r.id, x.position]));
      return all
        .map((r) => (byId.has(r.id) ? { ...r, position: byId.get(r.id)! } : r))
        .sort((a, b) => a.position - b.position);
    });
    const results = await Promise.all(changed.map((x) => put(x.r.id, { ...toBody(x.r), position: x.position })));
    if (results.some((res) => !res.ok)) {
      setRows(before);
      toast.error("Could not change the order", "Nothing was moved. Try again.");
      void load();
    }
  };

  const newButton = (
    <Button onClick={openNew} icon={<Plus size={12} />}>
      New question
    </Button>
  );

  const columnsFor = (topic: FaqTopic, count: number): Column<Row>[] => [
    {
      key: "question",
      header: "Question",
      mobile: "title",
      render: (r) => (
        <>
          <div className="text-metal-text">{r.question}</div>
          <div className="text-[11px] text-ink-soft">
            {r.category ? `Category page: ${r.category.name}` : "FAQ page"}
          </div>
        </>
      ),
    },
    {
      key: "flags",
      header: "Flags",
      width: "150px",
      mobile: "meta",
      render: (r) =>
        r.showOnHome || !r.questionNe ? (
          <div className="flex flex-wrap gap-1">
            {r.showOnHome && <Badge tone="gold">home</Badge>}
            {!r.questionNe && <Badge tone="muted">NE missing</Badge>}
          </div>
        ) : (
          <span className="text-ink-soft">—</span>
        ),
    },
    {
      key: "published",
      header: "Visible",
      width: "140px",
      mobile: "badge",
      render: (r) => (
        <Switch
          size="sm"
          checked={r.published}
          disabled={busy.has(r.id)}
          onChange={(v) => void setPublished(r, v)}
          label={r.published ? "Published" : "Hidden"}
        />
      ),
    },
    {
      key: "order",
      header: "Order",
      width: "100px",
      align: "right",
      mobile: "hide",
      render: (r) => {
        const idx = rows.filter((x) => x.topic === topic).findIndex((x) => x.id === r.id);
        return (
          <div className="flex justify-end">
            <IconButton
              icon={<ArrowUp size={14} />}
              label="Move up"
              disabled={!!q || idx <= 0}
              onClick={() => void move(topic, r.id, -1)}
            />
            <IconButton
              icon={<ArrowDown size={14} />}
              label="Move down"
              disabled={!!q || idx < 0 || idx >= count - 1}
              onClick={() => void move(topic, r.id, 1)}
            />
          </div>
        );
      },
    },
  ];

  const editing = drawer.editing;
  const f = drawer.form;

  return (
    <div>
      <PageHeader title="FAQ" actions={newButton} />

      {failed ? (
        <ErrorState title="Could not load the questions" onRetry={load} />
      ) : loading ? (
        <SkeletonRows label="Loading questions" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<HelpCircle size={20} />}
          title="No questions yet"
          description="Add the questions customers ask most. Each one is shown with search-engine FAQ markup."
          action={newButton}
        />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchInput
                value={state.q}
                onChange={(v) => set({ q: v })}
                placeholder="Search questions and answers…"
                aria-label="Search questions"
              />
            }
            filters={
              <FilterField label="Topic">
                <Select
                  value={state.topic}
                  onChange={(topic) => set({ topic })}
                  options={[
                    { value: "all", label: "All topics" },
                    ...FAQ_TOPICS.map((t) => ({ value: t, label: TOPIC_LABEL[t] })),
                  ]}
                  aria-label="Topic"
                />
              </FilterField>
            }
            count={`${filtered.length} question${filtered.length === 1 ? "" : "s"}`}
            onClear={filtersActive ? clearFilters : null}
          />

          {groups.length === 0 ? (
            <EmptyState
              icon={<HelpCircle size={20} />}
              title="No questions match"
              description="Nothing fits this search and topic."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="space-y-8">
              {groups.map((g) => (
                <section key={g.topic} aria-labelledby={`faq-topic-${g.topic}`}>
                  <h2 id={`faq-topic-${g.topic}`} className="mb-2 font-display text-lg text-ink">
                    {TOPIC_LABEL[g.topic]}
                    <span className="ml-2 text-xs font-sans text-ink-soft">{g.items.length}</span>
                  </h2>
                  <DataTable
                    label={TOPIC_LABEL[g.topic]}
                    columns={columnsFor(g.topic, rows.filter((r) => r.topic === g.topic).length)}
                    rows={g.items}
                    rowKey={(r) => r.id}
                    onRowClick={openEdit}
                  />
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <Drawer
        open={drawer.open}
        onOpenChange={(v) => (v ? undefined : close())}
        title={editing ? "Edit question" : "New question"}
        width="xl"
        footer={
          <>
            {editing && (
              <Button variant="danger" className="mr-auto" onClick={() => remove(editing)}>
                Delete question
              </Button>
            )}
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            {!editing && (
              <Button variant="secondary" onClick={() => save(true)} disabled={saving}>
                Save and add another
              </Button>
            )}
            <Button onClick={() => save()} loading={saving}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <Banner tone="error" title="Could not save">
              {formError}
            </Banner>
          )}
          <BilingualField
            label="Question"
            required
            enValue={f.question}
            neValue={f.questionNe}
            onEnChange={(v) => patch({ question: v })}
            onNeChange={(v) => patch({ questionNe: v })}
            placeholder="Do you ship outside Nepal?"
            hint="Phrase it the way a customer would ask, ending with ?"
          />
          <BilingualField
            label="Answer"
            required
            multiline
            enValue={f.answer}
            neValue={f.answerNe}
            onEnChange={(v) => patch({ answer: v })}
            onNeChange={(v) => patch({ answerNe: v })}
            hint="Markdown: **bold**, [link](/contact), lists with - "
          />
          <FieldGrid cols={2}>
            <Field label="Topic" hint="Section heading on the FAQ page">
              <Select
                value={f.topic}
                onChange={(v) => patch({ topic: v as FaqTopic })}
                options={FAQ_TOPICS.map((t) => ({ value: t, label: TOPIC_LABEL[t] }))}
              />
            </Field>
            <Field label="Show on" hint="A category moves it to that category page">
              <Select
                value={f.categoryId ?? NO_CATEGORY}
                onChange={(v) => patch({ categoryId: v === NO_CATEGORY ? null : v })}
                options={[
                  { value: NO_CATEGORY, label: "FAQ page" },
                  ...categories.map((c) => ({ value: c.id, label: `Category: ${c.name}` })),
                ]}
              />
            </Field>
            <Field label="Sort order" hint="Lower comes first within its topic. The arrows on the list set this too.">
              <NumberInput value={f.position} onChange={(v) => patch({ position: v ?? 0 })} step={10} />
            </Field>
          </FieldGrid>
          <div className="space-y-3">
            <Checkbox
              checked={f.showOnHome}
              onChange={(showOnHome) => patch({ showOnHome })}
              label="Show on the home page"
              description="Adds it to the home page questions."
            />
            <Checkbox
              checked={f.published}
              onChange={(published) => patch({ published })}
              label="Published"
              description="Untick to hide it from the website without deleting it."
            />
          </div>
        </div>
      </Drawer>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Tag } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Field } from "@/components/ui/field";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { SlugInput } from "@/components/ui/slug-input";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { BlogTabs } from "../blog-tabs";

interface Row {
  slug: string;
  name: string;
  nameNe: string | null;
  description: string | null;
  descriptionNe: string | null;
}

const empty: Row = { slug: "", name: "", nameNe: null, description: "", descriptionNe: null };

export default function BlogCategoriesPage() {
  const toast = useToast();
  const { state, set } = useListState({ q: "", page: "1", size: "25" });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // editing: the category's saved slug (null = a new one); form: the drawer's fields.
  const [drawer, setDrawer] = useState<{ open: boolean; editing: Row | null; form: Row }>({
    open: false,
    editing: null,
    form: empty,
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/blog/categories");
      if (!res.ok) throw new Error("categories");
      setRows(((await res.json()) as { categories?: Row[] }).categories ?? []);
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

  const pageSize = Number(state.size) || 25;
  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q) ||
        (r.description?.toLowerCase().includes(q) ?? false),
    );
  }, [rows, state.q]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openNew = () => {
    setFormError(null);
    setDrawer({ open: true, editing: null, form: { ...empty } });
  };
  const openEdit = (r: Row) => {
    setFormError(null);
    setDrawer({
      open: true,
      editing: r,
      form: { ...r, description: r.description ?? "", descriptionNe: r.descriptionNe ?? null },
    });
  };
  const close = () => setDrawer((s) => ({ ...s, open: false }));
  const patch = (p: Partial<Row>) => setDrawer((s) => ({ ...s, form: { ...s.form, ...p } }));

  const save = async () => {
    const f = drawer.form;
    if (!f.name.trim()) return setFormError("Name is required.");
    if (!f.slug) return setFormError("Address is required.");
    setSaving(true);
    setFormError(null);
    const res = await fetch(
      drawer.editing ? `/api/sysuser/blog/categories/${drawer.editing.slug}` : "/api/sysuser/blog/categories",
      {
        method: drawer.editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: f.slug,
          name: f.name,
          nameNe: f.nameNe ?? null,
          description: f.description || null,
          descriptionNe: f.descriptionNe ?? null,
        }),
      },
    );
    setSaving(false);
    if (!res.ok) {
      setFormError(await apiErrorMessage(res, "Save failed. Try again."));
      return;
    }
    toast.success(drawer.editing ? "Category saved" : "Category added", f.name);
    close();
    void load();
  };

  const remove = async (r: Row) => {
    const ok = await confirm({
      title: `Delete category "${r.name}"?`,
      description: "Posts in this category stay, and become uncategorised.",
      variant: "danger",
      confirmLabel: "Delete category",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/blog/categories/${r.slug}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete the category", await apiErrorMessage(res, "Try again."));
      return;
    }
    toast.success("Category deleted", r.name);
    close();
    void load();
  };

  const newButton = (
    <Button onClick={openNew} icon={<Plus size={12} />}>
      New category
    </Button>
  );

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Category",
      mobile: "title",
      render: (r) => (
        <>
          <div className="font-display text-base text-metal-text">{r.name}</div>
          <div className="font-mono text-[10px] text-ink-soft">{r.slug}</div>
        </>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (r) => <span className="line-clamp-2 text-xs text-ink-soft">{r.description || "—"}</span>,
    },
  ];

  const editing = drawer.editing;
  const f = drawer.form;

  return (
    <div>
      <PageHeader title="Blog" actions={newButton} />
      <BlogTabs />

      {failed ? (
        <ErrorState title="Could not load categories" onRetry={load} />
      ) : (
        <>
          {rows.length > 0 && (
            <ListToolbar
              search={
                <SearchInput
                  value={state.q}
                  onChange={(q) => set({ q })}
                  placeholder="Search by name, address or description…"
                  aria-label="Search categories"
                />
              }
              count={!loading ? `${filtered.length} categor${filtered.length === 1 ? "y" : "ies"}` : undefined}
              onClear={state.q ? () => set({ q: "" }) : null}
            />
          )}
          <DataTable
            label="Blog categories"
            columns={columns}
            rows={paged}
            rowKey={(r) => r.slug}
            onRowClick={openEdit}
            loading={loading}
            empty={
              state.q ? (
                <EmptyState
                  icon={<Tag size={20} />}
                  title="No categories match"
                  description="Nothing fits this search."
                  action={
                    <Button variant="secondary" onClick={() => set({ q: "" })}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Tag size={20} />}
                  title="No categories yet"
                  description="Categories group blog posts by topic on the Stories page."
                  action={newButton}
                />
              )
            }
          />
          {!loading && filtered.length > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              onPageSizeChange={(s) => set({ size: String(s) })}
            />
          )}
        </>
      )}

      <Drawer
        open={drawer.open}
        onOpenChange={(v) => (v ? undefined : close())}
        title={editing ? "Edit category" : "New category"}
        footer={
          <>
            {editing && (
              <Button variant="danger" className="mr-auto" onClick={() => remove(editing)}>
                Delete category
              </Button>
            )}
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving}>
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
            label="Name"
            required
            enValue={f.name}
            neValue={f.nameNe}
            onEnChange={(v) => patch({ name: v })}
            onNeChange={(v) => patch({ nameNe: v })}
          />
          <Field
            label="Address"
            required
            hint={editing ? "Changing it breaks links people already have." : "Used in the web address and filters."}
          >
            {/* An existing category keeps its address when renamed: the link source stays its saved name. */}
            <SlugInput value={f.slug} source={editing ? editing.name : f.name} onChange={(v) => patch({ slug: v })} />
          </Field>
          <BilingualField
            label="Description"
            multiline
            enValue={f.description ?? ""}
            neValue={f.descriptionNe}
            onEnChange={(v) => patch({ description: v })}
            onNeChange={(v) => patch({ descriptionNe: v })}
          />
        </div>
      </Drawer>
    </div>
  );
}

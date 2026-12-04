"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Sparkles } from "lucide-react";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ReorderControls, moveAndRenumber } from "@/components/sysuser/reorder-row";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { confirm } from "@/components/ui/confirm";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { SlugInput } from "@/components/ui/slug-input";
import { useToast } from "@/components/ui/toast";
import { useScrollRestore } from "@/components/ui/use-list-state";

interface Row {
  slug: string;
  name: string;
  nameNe: string | null;
  icon: string;
  accent: string;
  natureSource: string;
  natureSourceNe: string | null;
  energyDescription: string;
  energyDescriptionNe: string | null;
  position: number;
}

const HEX = /^#[0-9a-f]{6}$/i;

async function errorMessage(res: Response, fallback: string): Promise<string> {
  const j = (await res.json().catch(() => null)) as { message?: string } | null;
  return j?.message && j.message !== "ok" ? j.message : fallback;
}

const putBody = (r: Row) => ({
  name: r.name,
  nameNe: r.nameNe ?? null,
  icon: r.icon,
  accent: r.accent,
  natureSource: r.natureSource,
  natureSourceNe: r.natureSourceNe ?? null,
  energyDescription: r.energyDescription,
  energyDescriptionNe: r.energyDescriptionNe ?? null,
  position: r.position,
});

export default function ElementsPage() {
  return (
    <Suspense fallback={null}>
      <Elements />
    </Suspense>
  );
}

function Elements() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reordering, setReordering] = useState(false);

  // A row opens its drawer through ?edit=<slug>: a real link, and Back closes it.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const editSlug = searchParams.get("edit");
  const [creating, setCreating] = useState(false);
  const closeEdit = () => {
    setCreating(false);
    if (!editSlug) return;
    router.replace(pathname, { scroll: false });
  };

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/elements");
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      setRows(j.elements ?? []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);

  const sorted = useMemo(
    () => rows.map((r, i) => [r, i] as const).sort((a, b) => a[0].position - b[0].position || a[1] - b[1]).map(([r]) => r),
    [rows],
  );
  const editingRow = editSlug ? (rows.find((r) => r.slug === editSlug) ?? null) : null;
  const indexBySlug = useMemo(() => new Map(sorted.map((r, i) => [r.slug, i])), [sorted]);

  const move = async (row: Row, dir: -1 | 1) => {
    const { next, changed } = moveAndRenumber(sorted, indexBySlug.get(row.slug)!, dir);
    if (changed.length === 0) return;
    setRows(next);
    setReordering(true);
    try {
      let allSaved = true;
      for (const r of changed) {
        const res = await fetch(`/api/sysuser/elements/${r.slug}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(putBody(r)),
        });
        if (!res.ok) {
          allSaved = false;
          break;
        }
      }
      if (allSaved) toast.success("Order saved");
      else {
        toast.error("Order not saved", "The list shows what is stored.");
        await load();
      }
    } catch {
      toast.error("Order not saved", "Check your connection and try again.");
      await load();
    } finally {
      setReordering(false);
    }
  };

  const remove = async (row: Row) => {
    const ok = await confirm({
      title: `Delete element "${row.name}"?`,
      description:
        "Products tagged with it keep working; the storefront simply stops showing this element.",
      variant: "danger",
      confirmLabel: `Delete "${row.name}"`,
    });
    if (!ok) return false;
    const res = await fetch(`/api/sysuser/elements/${row.slug}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(`Could not delete "${row.name}"`, await errorMessage(res, "Try again."));
      return false;
    }
    toast.success(`Deleted "${row.name}"`);
    void load();
    return true;
  };

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Element",
      mobile: "title",
      render: (r) => (
        <span className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-line text-bone"
            style={{ background: r.accent }}
          >
            {r.icon}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-ink">{r.name}</span>
            <span className="block truncate text-xs font-normal text-ink-soft">{r.slug}</span>
          </span>
        </span>
      ),
    },
    {
      key: "nature",
      header: "Nature source",
      render: (r) => <span className="block max-w-md truncate text-xs text-ink-soft">{r.natureSource}</span>,
    },
    {
      key: "order",
      header: "Order",
      width: "8rem",
      render: (r) => {
        const i = indexBySlug.get(r.slug) ?? 0;
        return (
          <ReorderControls
            disableUp={reordering || i === 0}
            disableDown={reordering || i === sorted.length - 1}
            onMoveUp={() => void move(r, -1)}
            onMoveDown={() => void move(r, 1)}
          />
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Elements"
        actions={
          <Button icon={<Plus size={14} />} onClick={() => setCreating(true)}>
            New element
          </Button>
        }
      />
      {failed ? (
        <ErrorState title="Could not load the elements" onRetry={() => void load()} />
      ) : (
        <DataTable
          label="Elements"
          columns={columns}
          rows={sorted}
          rowKey={(r) => r.slug}
          rowHref={(r) => `${pathname}?edit=${encodeURIComponent(r.slug)}`}
          loading={loading}
          empty={
            <EmptyState
              icon={<Sparkles size={20} />}
              title="No elements yet"
              description="Elements group products by their nature (metal, earth, wood…)."
              action={<Button variant="secondary" onClick={() => setCreating(true)}>New element</Button>}
            />
          }
        />
      )}

      {(creating || editingRow) && (
        <ElementDrawer
          key={creating ? "new" : editingRow!.slug}
          row={creating ? null : editingRow!}
          nextPosition={rows.reduce((m, r) => Math.max(m, r.position + 1), 0)}
          onClose={closeEdit}
          onSaved={(created, name) => {
            closeEdit();
            void load();
            if (created) {
              toast.toast({
                title: "Element created",
                description: name,
                variant: "success",
                action: { label: "Add another", onClick: () => setCreating(true) },
              });
            } else {
              toast.success("Saved", name);
            }
          }}
          onDelete={async (r) => {
            if (await remove(r)) closeEdit();
          }}
        />
      )}
    </div>
  );
}

function ElementDrawer({
  row,
  nextPosition,
  onClose,
  onSaved,
  onDelete,
}: {
  row: Row | null;
  nextPosition: number;
  onClose: () => void;
  onSaved: (created: boolean, name: string) => void;
  onDelete: (row: Row) => Promise<void>;
}) {
  const [v, setV] = useState<Row>(
    row ?? {
      slug: "",
      name: "",
      nameNe: null,
      icon: "◈",
      accent: "#a98e52",
      natureSource: "",
      natureSourceNe: null,
      energyDescription: "",
      energyDescriptionNe: null,
      position: nextPosition,
    },
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [start] = useState(() => JSON.stringify(v));
  const dirty = JSON.stringify(v) !== start;
  useUnsavedGuard(dirty);

  // Closing with unsaved edits asks first (the unsaved guard only covers reloads and links).
  const requestClose = async () => {
    if (
      dirty &&
      !saving &&
      !(await confirm({
        title: "Discard your changes?",
        description: "What you typed here has not been saved.",
        confirmLabel: "Discard",
        variant: "danger",
      }))
    )
      return;
    onClose();
  };

  const patch = (p: Partial<Row>) => {
    setV((cur) => ({ ...cur, ...p }));
    setErrors({});
  };

  const save = async () => {
    const next: Record<string, string> = {};
    if (!v.name.trim()) next.name = "Give the element a name.";
    if (!row && !v.slug.trim()) next.slug = "The address is needed (lowercase letters, numbers and dashes).";
    if (!v.icon.trim()) next.icon = "Add one symbol.";
    if (!HEX.test(v.accent)) next.accent = "Pick a colour.";
    if (!v.natureSource.trim()) next.natureSource = "Say where this element comes from.";
    if (!v.energyDescription.trim()) next.energyDescription = "Describe the element's energy.";
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) {
      setFormError("Fix the highlighted fields and save again.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(row ? `/api/sysuser/elements/${row.slug}` : "/api/sysuser/elements", {
        method: row ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row ? putBody(v) : { slug: v.slug, ...putBody(v) }),
      });
      if (!res.ok) {
        setFormError(await errorMessage(res, "The element was not saved. Check the address is unique."));
        return;
      }
      onSaved(!row, v.name.trim());
    } finally {
      setSaving(false);
    }
  };

  const fieldErr = (k: string) =>
    errors[k] ? (
      <div role="alert" className="mt-1 text-xs text-rakta">
        {errors[k]}
      </div>
    ) : null;

  return (
    <Drawer
      open
      onOpenChange={(next) => {
        if (!next) void requestClose();
      }}
      title={row ? `Edit ${row.name}` : "New element"}
      width="xl"
      footer={
        <>
          {row && (
            <Button variant="danger" onClick={() => void onDelete(row)} className="mr-auto">
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={() => void requestClose()}>
            Cancel
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {row ? "Save changes" : "Create element"}
          </Button>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {formError && (
          <Banner tone="error" title="Not saved">
            {formError}
          </Banner>
        )}
        {!row && (
          <Banner tone="info" title="Product pages offer the six built-in elements">
            A new element appears on the Elements list and the storefront cards, but the product editor still lists
            only metal, earth, wood, plant, water and air.
          </Banner>
        )}
        <div>
          <BilingualField
            label="Name"
            required
            enValue={v.name}
            neValue={v.nameNe}
            onEnChange={(x) => patch({ name: x })}
            onNeChange={(x) => patch({ nameNe: x })}
          />
          {fieldErr("name")}
        </div>
        {row ? (
          <Field label="Address" hint="Fixed once created: products and links refer to it.">
            <TextInput value={row.slug} readOnly disabled />
          </Field>
        ) : (
          <Field label="Address" required error={errors.slug} hint="Made from the name; you can edit it.">
            <SlugInput value={v.slug} onChange={(x) => patch({ slug: x })} source={v.name} placeholder="fire" />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Symbol" required error={errors.icon} hint="One character shown on the element's card.">
            <TextInput value={v.icon} maxLength={4} onChange={(e) => patch({ icon: e.target.value })} />
          </Field>
          <Field label="Colour" required error={errors.accent}>
            <ColorPicker value={v.accent} onChange={(x) => patch({ accent: x })} />
          </Field>
        </div>
        <div>
          <BilingualField
            label="Nature source"
            required
            enValue={v.natureSource}
            neValue={v.natureSourceNe}
            onEnChange={(x) => patch({ natureSource: x })}
            onNeChange={(x) => patch({ natureSourceNe: x })}
          />
          {fieldErr("natureSource")}
        </div>
        <div>
          <BilingualField
            label="Energy description"
            required
            multiline
            enValue={v.energyDescription}
            neValue={v.energyDescriptionNe}
            onEnChange={(x) => patch({ energyDescription: x })}
            onNeChange={(x) => patch({ energyDescriptionNe: x })}
          />
          {fieldErr("energyDescription")}
        </div>
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Drawer>
  );
}

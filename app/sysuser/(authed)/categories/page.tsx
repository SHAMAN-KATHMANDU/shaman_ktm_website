"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ListTree, Plus } from "lucide-react";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ImageField } from "@/components/sysuser/image-uploader";
import { ReorderControls, moveAndRenumber } from "@/components/sysuser/reorder-row";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field } from "@/components/ui/field";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SlugInput } from "@/components/ui/slug-input";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { apiErrorMessage } from "@/components/sysuser/api-error";

interface Row {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  imageUrl: string | null;
  description?: string | null;
  descriptionNe?: string | null;
  seoDescription?: string | null;
  seoDescriptionNe?: string | null;
  position: number;
  _count?: { products: number };
}

const PAGE_SIZE = 50;

function body(r: Pick<Row, "slug" | "name" | "nameNe" | "imageUrl" | "position">) {
  return {
    slug: r.slug,
    name: r.name,
    nameNe: r.nameNe ?? null,
    imageUrl: r.imageUrl || null,
    position: r.position,
  };
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={null}>
      <Categories />
    </Suspense>
  );
}

function Categories() {
  const toast = useToast();
  const { state, set, clear, isFiltered } = useListState({ q: "", page: "1" });
  const page = Math.max(1, Number(state.page) || 1);

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reordering, setReordering] = useState(false);

  // A row opens its drawer through ?edit=<id>, so it is a real link (keyboard,
  // middle-click) and Back closes the drawer.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const [creating, setCreating] = useState(false);
  const closeEdit = () => {
    setCreating(false);
    if (!editId) return;
    const p = new URLSearchParams(searchParams.toString());
    p.delete("edit");
    router.replace(p.toString() ? `${pathname}?${p}` : pathname, { scroll: false });
  };

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/categories");
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      setRows(j.categories ?? []);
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

  // The API sorts by position then name; keep that order for ties.
  const sorted = useMemo(
    () => rows.map((r, i) => [r, i] as const).sort((a, b) => a[0].position - b[0].position || a[1] - b[1]).map(([r]) => r),
    [rows],
  );
  const editingRow = editId ? (rows.find((r) => r.id === editId) ?? null) : null;
  const indexById = useMemo(() => new Map(sorted.map((r, i) => [r.id, i])), [sorted]);

  const q = state.q.trim().toLowerCase();
  const filtered = useMemo(
    () => (q ? sorted.filter((r) => r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)) : sorted),
    [sorted, q],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const effectivePage = Math.min(page, totalPages);
  const paged = filtered.slice((effectivePage - 1) * PAGE_SIZE, effectivePage * PAGE_SIZE);

  // Renumbers the WHOLE list 0..n-1 and saves only the rows that changed;
  // one toast, after every write has succeeded.
  const move = async (row: Row, dir: -1 | 1) => {
    const { next, changed } = moveAndRenumber(sorted, indexById.get(row.id)!, dir);
    if (changed.length === 0) return;
    setRows(next);
    setReordering(true);
    try {
      // One at a time: a partial failure then stops at a known place, and the
      // reload below shows exactly what was stored.
      let allSaved = true;
      for (const r of changed) {
        const res = await fetch(`/api/sysuser/categories/${r.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body(r)),
        });
        if (!res.ok) {
          allSaved = false;
          break;
        }
      }
      if (allSaved) {
        toast.success("Order saved");
      } else {
        toast.error("Order not saved", "Some categories could not be updated. The list shows what is stored.");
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
    const count = row._count?.products ?? 0;
    const ok = await confirm({
      title: `Delete category "${row.name}"?`,
      description: count
        ? `${count} product${count === 1 ? "" : "s"} in it will stay in the catalog without a category.`
        : "No products are in it.",
      variant: "danger",
      confirmLabel: `Delete "${row.name}"`,
    });
    if (!ok) return false;
    const res = await fetch(`/api/sysuser/categories/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(`Could not delete "${row.name}"`, await apiErrorMessage(res, "Try again."));
      return false;
    }
    toast.success(`Deleted "${row.name}"`);
    void load();
    return true;
  };

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Category",
      mobile: "title",
      render: (r) => (
        <span className="flex items-center gap-3">
          {r.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.imageUrl} alt="" className="h-10 w-10 shrink-0 object-cover" />
          ) : (
            <span className="h-10 w-10 shrink-0 bg-cream" aria-hidden />
          )}
          <span className="min-w-0">
            <span className="block truncate text-ink">{r.name}</span>
            <span className="block truncate text-xs font-normal text-ink-soft">{r.slug}</span>
          </span>
        </span>
      ),
    },
    {
      key: "products",
      header: "Products",
      width: "7rem",
      render: (r) => <span className="tabular-nums">{r._count?.products ?? 0}</span>,
    },
    // Moving only makes sense in the full list, not in a search result.
    ...(q
      ? []
      : [
          {
            key: "order",
            header: "Order",
            width: "8rem",
            render: (r: Row) => {
              const i = indexById.get(r.id) ?? 0;
              return (
                <ReorderControls
                  disableUp={reordering || i === 0}
                  disableDown={reordering || i === sorted.length - 1}
                  onMoveUp={() => void move(r, -1)}
                  onMoveDown={() => void move(r, 1)}
                />
              );
            },
          } satisfies Column<Row>,
        ]),
  ];

  return (
    <div>
      <PageHeader
        title="Categories"
        actions={
          <Button icon={<Plus size={14} />} onClick={() => setCreating(true)}>
            New category
          </Button>
        }
      />

      <ListToolbar
        search={
          <SearchInput value={state.q} onChange={(v) => set({ q: v })} placeholder="Search by name or slug…" />
        }
        count={!loading && !failed ? `${filtered.length} ${filtered.length === 1 ? "category" : "categories"}` : undefined}
        onClear={isFiltered ? clear : null}
      />

      {failed ? (
        <ErrorState title="Could not load the categories" onRetry={() => void load()} />
      ) : (
        <>
          <DataTable
            label="Categories"
            columns={columns}
            rows={paged}
            rowKey={(r) => r.id}
            rowHref={(r) => {
              const p = new URLSearchParams(searchParams.toString());
              p.set("edit", r.id);
              return `${pathname}?${p}`;
            }}
            loading={loading}
            empty={
              isFiltered ? (
                <EmptyState
                  icon={<ListTree size={20} />}
                  title="No categories match"
                  description="Try another word, or use Clear filters above."
                />
              ) : (
                <EmptyState
                  icon={<ListTree size={20} />}
                  title="No categories yet"
                  description="Categories group products on the storefront."
                  action={<Button variant="secondary" onClick={() => setCreating(true)}>New category</Button>}
                />
              )
            }
          />
          {filtered.length > PAGE_SIZE && (
            <Pagination
              page={effectivePage}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
            />
          )}
        </>
      )}

      {(creating || editingRow) && (
        <CategoryDrawer
          key={creating ? "new" : editingRow!.id}
          row={creating ? null : editingRow!}
          nextPosition={rows.reduce((m, r) => Math.max(m, r.position + 1), 0)}
          onClose={closeEdit}
          onSaved={(created, name) => {
            closeEdit();
            void load();
            if (created) {
              toast.toast({
                title: "Category created",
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

function CategoryDrawer({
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
  const [name, setName] = useState(row?.name ?? "");
  const [nameNe, setNameNe] = useState<string | null>(row?.nameNe ?? null);
  const [slug, setSlug] = useState(row?.slug ?? "");
  const [imageUrl, setImageUrl] = useState(row?.imageUrl ?? "");
  const [description, setDescription] = useState(row?.description ?? "");
  const [descriptionNe, setDescriptionNe] = useState<string | null>(row?.descriptionNe ?? null);
  const [seoDescription, setSeoDescription] = useState(row?.seoDescription ?? "");
  const [seoDescriptionNe, setSeoDescriptionNe] = useState<string | null>(row?.seoDescriptionNe ?? null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; slug?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  // An existing category's address is never re-derived from its name:
  // renaming must not silently move /categories/<slug>.
  const slugSource = row ? row.name : name;

  const dirty =
    name !== (row?.name ?? "") ||
    (nameNe ?? "") !== (row?.nameNe ?? "") ||
    slug !== (row?.slug ?? "") ||
    imageUrl !== (row?.imageUrl ?? "") ||
    description !== (row?.description ?? "") ||
    (descriptionNe ?? "") !== (row?.descriptionNe ?? "") ||
    seoDescription !== (row?.seoDescription ?? "") ||
    (seoDescriptionNe ?? "") !== (row?.seoDescriptionNe ?? "");
  useUnsavedGuard(dirty);

  const save = async () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Give the category a name.";
    if (!slug.trim()) next.slug = "The address is needed (lowercase letters, numbers and dashes).";
    setErrors(next);
    setFormError(null);
    if (next.name || next.slug) return;
    setSaving(true);
    try {
      const res = await fetch(row ? `/api/sysuser/categories/${row.id}` : "/api/sysuser/categories", {
        method: row ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...body({
            slug,
            name: name.trim(),
            nameNe: nameNe?.trim() ? nameNe : null,
            imageUrl: imageUrl || null,
            position: row ? row.position : nextPosition,
          }),
          description: description.trim() || null,
          descriptionNe: descriptionNe?.trim() ? descriptionNe : null,
          seoDescription: seoDescription.trim() || null,
          seoDescriptionNe: seoDescriptionNe?.trim() ? seoDescriptionNe : null,
        }),
      });
      if (!res.ok) {
        setFormError(await apiErrorMessage(res, "The category was not saved. Check the address is unique."));
        return;
      }
      onSaved(!row, name.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      dirty={dirty && !saving}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={row ? "Edit category" : "New category"}
      footer={(close) => (
        <>
          {row && (
            <Button variant="danger" onClick={() => void onDelete(row)} className="mr-auto">
              Delete
            </Button>
          )}
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {row ? "Save changes" : "Create category"}
          </Button>
        </>
      )}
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
        <div>
          <BilingualField
            label="Name"
            required
            enValue={name}
            neValue={nameNe}
            onEnChange={(v) => {
              setName(v);
              setErrors((e) => ({ ...e, name: undefined }));
            }}
            onNeChange={setNameNe}
          />
          {errors.name && (
            <div role="alert" className="mt-1 text-xs text-rakta">
              {errors.name}
            </div>
          )}
        </div>
        <Field
          label="Address"
          required
          hint={row ? "Part of the web address (/categories/…). Changing it breaks old links." : "Made from the name; you can edit it."}
          error={errors.slug}
        >
          <SlugInput
            value={slug}
            onChange={(v) => {
              setSlug(v);
              setErrors((e) => ({ ...e, slug: undefined }));
            }}
            source={slugSource}
            placeholder="singing-bowls"
          />
        </Field>
        <Field label="Picture">
          <ImageField label="Category picture" aspect="aspect-[16/9]" value={imageUrl} onChange={setImageUrl} />
        </Field>
        <BilingualField
          label="Intro (shown above the pieces; 150 to 300 words help it rank)"
          multiline
          enValue={description}
          neValue={descriptionNe}
          onEnChange={setDescription}
          onNeChange={setDescriptionNe}
        />
        <BilingualField
          label="Search description (under 155 characters)"
          multiline
          enValue={seoDescription}
          neValue={seoDescriptionNe}
          onEnChange={setSeoDescription}
          onNeChange={setSeoDescriptionNe}
        />
        <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
      </form>
    </Drawer>
  );
}

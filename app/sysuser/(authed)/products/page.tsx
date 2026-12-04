"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Package, Plus, Sparkles, Star } from "lucide-react";
import { ProductExportDialog } from "@/components/sysuser/product-export-menu";
import { createProductDraft } from "@/components/sysuser/new-product";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu } from "@/components/ui/menu";
import { DataTable, type Column, type SortState } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { ProductTabs } from "./product-tabs";

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  isFeatured: boolean;
  isNewRelease: boolean;
  price: number;
  categoryId: string | null;
  thumbnailUrl: string | null;
  updatedAt: string;
}
interface CategoryRow {
  id: string;
  name: string;
  _count?: { products: number };
}

// The editor's back link reads this, so "Products" returns to the same filters.
const LIST_QUERY_KEY = "sk-products-list";

export default function ProductsListPage() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const { state, set } = useListState({
    q: "",
    status: "all",
    category: "all",
    sort: "updatedAt:desc",
    page: "1",
    size: "25",
  });
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [pr, cr] = await Promise.all([
        fetch("/api/sysuser/products"),
        fetch("/api/sysuser/categories"),
      ]);
      if (!pr.ok) throw new Error("products");
      const pj = await pr.json();
      setRows(pj.products ?? []);
      setCategories(cr.ok ? ((await cr.json()).categories ?? []) : []);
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

  const qs = params.toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(LIST_QUERY_KEY, qs);
    } catch {}
  }, [qs]);

  // A selection never outlives the view it was made in, so a bulk action cannot
  // reach products the person can no longer see.
  useEffect(() => {
     
    setSelected(new Set());
  }, [state.q, state.status, state.category, state.sort, state.page, state.size]);

  const [sortKey, sortDir] = state.sort.split(":");
  const sort: SortState = { key: sortKey, dir: sortDir === "asc" ? "asc" : "desc" };
  const pageSize = Number(state.size) || 25;

  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    let r = rows.filter(
      (x) =>
        (state.status === "all" || x.status === state.status) &&
        (state.category === "all" || x.categoryId === state.category) &&
        (!q || x.name.toLowerCase().includes(q) || x.slug.toLowerCase().includes(q)),
    );
    const dir = sort.dir === "asc" ? 1 : -1;
    const val = (p: ProductRow) =>
      sort.key === "name" ? p.name.toLowerCase() : sort.key === "price" ? p.price : p.updatedAt;
    r = [...r].sort((a, b) => (val(a) < val(b) ? -dir : val(a) > val(b) ? dir : 0));
    return r;
     
  }, [rows, state.q, state.status, state.category, sort.key, sort.dir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const statusCount = (s: string) => rows.filter((r) => r.status === s).length;
  const categoryName = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const filtersActive = !!state.q || state.status !== "all" || state.category !== "all";
  const clearFilters = () => set({ q: "", status: "all", category: "all" });

  const bulk = async (field: "isFeatured" | "isNewRelease", value: boolean) => {
    if (selected.size === 0) return;
    const res = await fetch("/api/sysuser/products/featured", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: Array.from(selected), [field]: value }),
    });
    if (!res.ok) {
      toast.error("Bulk update failed", "Nothing was changed. Try again.");
      return;
    }
    toast.success(`${value ? "Marked" : "Cleared"} ${selected.size} product${selected.size === 1 ? "" : "s"}`);
    setSelected(new Set());
    void load();
  };

  const create = async () => {
    const id = await createProductDraft(toast.error);
    if (id) router.push(`/sysuser/products/${id}?new=1`);
  };

  // One primary per screen: the header button is primary, the empty state's is not.
  const newButton = (variant?: "secondary") => (
    <Button variant={variant} onClick={create} icon={<Plus size={12} />}>
      New product
    </Button>
  );

  const columns: Column<ProductRow>[] = [
    {
      key: "name",
      header: "Product",
      mobile: "title",
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3">
          {p.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.thumbnailUrl} alt="" className="h-10 w-10 shrink-0 object-cover" />
          ) : (
            <div className="h-10 w-10 shrink-0 bg-cream" />
          )}
          <div className="min-w-0">
            <div className="truncate text-metal-text">{p.name}</div>
            <div className="truncate text-[10px] text-ink-soft">{p.slug}</div>
          </div>
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      render: (p) => (p.categoryId ? (categoryName.get(p.categoryId) ?? "") : <span className="text-ink-soft">None</span>),
    },
    {
      key: "price",
      header: "Price",
      width: "130px",
      align: "right",
      sortable: true,
      render: (p) => <span className="font-mono">NPR {p.price.toLocaleString()}</span>,
    },
    {
      key: "flags",
      header: "Flags",
      width: "140px",
      mobile: "badge",
      render: (p) => (
        <div className="flex gap-1">
          {p.isFeatured && (
            <Badge tone="gold" icon={<Star size={10} />}>
              Featured
            </Badge>
          )}
          {p.isNewRelease && <Badge tone="success">NEW</Badge>}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "110px",
      mobile: "badge",
      render: (p) => <Badge tone={p.status === "published" ? "success" : "muted"}>{p.status}</Badge>,
    },
    {
      key: "updatedAt",
      header: "Updated",
      width: "120px",
      sortable: true,
      mobile: "hide",
      render: (p) => <span className="text-xs text-ink-soft">{new Date(p.updatedAt).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        actions={
          <>
            <Menu items={[{ label: "Export to Excel…", onSelect: () => setExportOpen(true) }]} />
            {newButton()}
          </>
        }
      />
      <ProductTabs />

      <ListToolbar
        search={
          <SearchInput
            value={state.q}
            onChange={(q) => set({ q })}
            placeholder="Search by name or slug…"
            aria-label="Search products"
          />
        }
        filters={
          <>
            <FilterField label="Status">
              <SegmentedControl
                aria-label="Status"
                value={state.status}
                onChange={(status) => set({ status })}
                options={[
                  { value: "all", label: "All", count: rows.length },
                  { value: "published", label: "Published", count: statusCount("published") },
                  { value: "draft", label: "Draft", count: statusCount("draft") },
                  { value: "archived", label: "Archived", count: statusCount("archived") },
                ]}
              />
            </FilterField>
            <FilterField label="Category">
              <Select
                value={state.category}
                onChange={(category) => set({ category })}
                options={[
                  { value: "all", label: "All categories" },
                  ...categories.map((c) => ({
                    value: c.id,
                    label: c._count ? `${c.name} (${c._count.products})` : c.name,
                  })),
                ]}
                aria-label="Category"
              />
            </FilterField>
          </>
        }
        count={!loading && !failed ? `${filtered.length} product${filtered.length === 1 ? "" : "s"}` : undefined}
        onClear={filtersActive ? clearFilters : null}
      />

      {selected.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 border border-metal/40 bg-metal-tint px-3 py-2 text-sm">
          <span className="font-medium">{selected.size} selected</span>
          <span className="text-ink-soft">·</span>
          <Button size="sm" variant="secondary" icon={<Star size={12} />} onClick={() => bulk("isFeatured", true)}>
            Set featured
          </Button>
          <Button size="sm" variant="secondary" onClick={() => bulk("isFeatured", false)}>
            Unfeature
          </Button>
          <Button size="sm" variant="secondary" icon={<Sparkles size={12} />} onClick={() => bulk("isNewRelease", true)}>
            Mark new
          </Button>
          <Button size="sm" variant="secondary" onClick={() => bulk("isNewRelease", false)}>
            Clear new
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      {failed ? (
        <ErrorState title="Could not load products" onRetry={load} />
      ) : (
        <div>
          <DataTable
            label="Products"
            columns={columns}
            rows={paged}
            rowKey={(p) => p.id}
            rowHref={(p) => `/sysuser/products/${p.id}`}
            loading={loading}
            selectable
            selected={selected}
            onSelectChange={setSelected}
            sort={sort}
            onSortChange={(s) => set({ sort: `${s.key}:${s.dir}` })}
            empty={
              filtersActive ? (
                <EmptyState
                  icon={<Package size={20} />}
                  title="No products match"
                  description="Nothing fits this search and these filters. Use Clear filters above."
                />
              ) : (
                <EmptyState
                  icon={<Package size={20} />}
                  title="No products yet"
                  description="Add your first product to start filling the catalogue."
                  action={newButton("secondary")}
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
        </div>
      )}

      <ProductExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        search={state.q.trim()}
        status={state.status}
        categoryId={state.category}
      />
    </div>
  );
}

"use client";

import Link from "next/link";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { ReorderControls, moveBy } from "@/components/sysuser/reorder-row";

interface PickedProduct {
  id: string;
  slug: string;
  name: string;
  thumbnailUrl: string | null;
  price: number;
  elementSlugs: string[];
  tags: string[];
  status: string;
}

const ELEMENTS = ["metal", "earth", "wood", "plant", "water", "air"] as const;

export function ProductPicker({
  selectedIds,
  onChange,
  emptyText = "No products selected yet.",
  defaultElement,
  max,
  renderItemExtra,
}: {
  selectedIds: string[];
  onChange: (next: string[]) => void;
  emptyText?: string;
  /** Pre-set the element filter. Useful for element-spotlight pickers. */
  defaultElement?: (typeof ELEMENTS)[number];
  /** Cap the selection. With max={1} a pick replaces the current one and closes the drawer. */
  max?: number;
  /** Extra control on each picked row, e.g. a quantity stepper (bundles). */
  renderItemExtra?: (productId: string) => ReactNode;
}) {
  const [all, setAll] = useState<PickedProduct[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [element, setElement] = useState<string>(defaultElement ?? "all");
  // Names come from the Elements screen; the built-in six are the fallback.
  const [elementOptions, setElementOptions] = useState<{ value: string; label: string }[]>(
    ELEMENTS.map((el) => ({ value: el, label: el[0]!.toUpperCase() + el.slice(1) })),
  );
  const [tag, setTag] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [pickerPage, setPickerPage] = useState(1);
  const [pickerPageSize, setPickerPageSize] = useState(25);

  const load = useCallback(() => {
    setFailed(false);
    setLoaded(false);
    fetch("/api/sysuser/products?light=1")
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((j) => setAll(j.products ?? []))
      .catch(() => setFailed(true))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial catalog load
    load();
    fetch("/api/sysuser/elements")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { elements?: { slug: string; name: string }[] } | null) => {
        if (j?.elements?.length) setElementOptions(j.elements.map((e) => ({ value: e.slug, label: e.name })));
      })
      .catch(() => {});
  }, [load]);

  const catalogEmpty = loaded && !failed && all.length === 0;

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of all) for (const t of p.tags ?? []) set.add(t);
    return Array.from(set).sort();
  }, [all]);

  const byId = useMemo(() => new Map(all.map((p) => [p.id, p])), [all]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return all.filter((p) => {
      if (element !== "all" && !p.elementSlugs?.includes(element)) return false;
      if (tag && !(p.tags ?? []).includes(tag)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.slug.includes(q) &&
        !(p.tags ?? []).some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [all, search, element, tag]);

  const pickerTotalPages = Math.max(1, Math.ceil(filtered.length / pickerPageSize));
  const effectivePickerPage = Math.min(pickerPage, pickerTotalPages);

  const pagedFiltered = useMemo(
    () =>
      filtered.slice(
        (effectivePickerPage - 1) * pickerPageSize,
        effectivePickerPage * pickerPageSize,
      ),
    [filtered, effectivePickerPage, pickerPageSize],
  );

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else if (max === 1) {
      onChange([id]);
      setOpen(false);
    } else if (max == null || selectedIds.length < max) {
      onChange([...selectedIds, id]);
    }
  };

  const move = (i: number, dir: -1 | 1) => onChange(moveBy(selectedIds, i, dir));

  const filtersActive = element !== "all" || tag !== "" || search !== "";

  return (
    <div className="space-y-3">
      {catalogEmpty && (
        <Banner tone="warning" title="No products in the catalog yet">
          Add products under{" "}
          <Link href="/sysuser/products" className="underline">
            Products
          </Link>{" "}
          first.
        </Banner>
      )}
      {failed && (
        <Banner
          tone="error"
          title="Could not load the products"
          action={
            <Button variant="secondary" size="sm" onClick={load}>
              Try again
            </Button>
          }
        >
          Products you already picked are still saved; they just cannot be named here.
        </Banner>
      )}
      <div className="space-y-2">
        {!loaded && selectedIds.length > 0 ? (
          <SkeletonRows rows={Math.min(selectedIds.length, 4)} label="Loading products" />
        ) : selectedIds.length === 0 ? (
          <div className="border border-dashed border-line bg-bone p-4 text-center text-xs text-ink-soft">
            {emptyText}
          </div>
        ) : (
          selectedIds.map((id, i) => {
            const p = byId.get(id);
            return (
              <div
                key={id}
                data-panel className="flex flex-wrap items-center gap-3 border border-line bg-bone p-2"
              >
                <span className="w-5 text-right font-mono text-[10px] text-ink-soft">{i + 1}</span>
                {p?.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.thumbnailUrl} alt="" className="h-10 w-10 object-cover" />
                ) : (
                  <div className="h-10 w-10 bg-cream" />
                )}
                <div className="min-w-0 flex-1 basis-40">
                  <div className="truncate text-sm">
                    {p ? p.name : failed ? "Product (could not load)" : "Product no longer exists"}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-ink-soft">
                    <span className="truncate">{p ? p.slug : id}</span>
                    {p?.elementSlugs?.length ? (
                      <span className="bg-cream px-1 py-0.5 capitalize">
                        {p.elementSlugs.join(" · ")}
                      </span>
                    ) : null}
                  </div>
                </div>
                {renderItemExtra?.(id)}
                <div className="ml-auto flex items-center gap-1">
                  {max !== 1 && (
                    <ReorderControls
                      dense
                      disableUp={i === 0}
                      disableDown={i === selectedIds.length - 1}
                      onMoveUp={() => move(i, -1)}
                      onMoveDown={() => move(i, 1)}
                    />
                  )}
                  <IconButton
                    tone="danger"
                    icon={<X size={14} />}
                    label={`Remove ${p?.name ?? "product"}`}
                    onClick={() => toggle(id)}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => {
          setPickerPage(1);
          setOpen(true);
        }}
        icon={<Plus size={12} />}
      >
        {max === 1 ? (selectedIds.length ? "Change product" : "Pick product") : "Add products"}
      </Button>

      <Drawer
        open={open}
        onOpenChange={setOpen}
        title={max === 1 ? "Pick a product" : "Add products"}
        description={max === 1 ? undefined : "Tap to add or remove. Order them on the page afterwards."}
        footer={
          max === 1 ? undefined : (
            <Button onClick={() => setOpen(false)}>
              Done{selectedIds.length ? ` (${selectedIds.length} picked)` : ""}
            </Button>
          )
        }
      >
        <div className="space-y-3">
          <SearchInput
            autoFocus
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPickerPage(1);
            }}
            placeholder="Search by name, slug or tag…"
          />

          <div className="grid grid-cols-2 gap-2">
            <Select
              value={element}
              onChange={(v) => {
                setElement(v);
                setPickerPage(1);
              }}
              options={[
                { value: "all", label: "Any element" },
                ...elementOptions,
              ]}
              aria-label="Element"
            />
            {allTags.length > 0 && (
              <Select
                value={tag}
                onChange={(v) => {
                  setTag(v);
                  setPickerPage(1);
                }}
                options={[{ value: "", label: "Any tag" }, ...allTags.map((t) => ({ value: t, label: t }))]}
                aria-label="Tag"
              />
            )}
          </div>

          {!loaded ? (
            <SkeletonRows rows={5} label="Loading products" />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={filtersActive ? "No products match" : "No products yet"}
              description={filtersActive ? "Try a different element, tag or search." : undefined}
              action={
                filtersActive ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch("");
                      setElement("all");
                      setTag("");
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <ul className="space-y-1" aria-label="Products">
                {pagedFiltered.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <li key={p.id}>
                      {/* One button per row; the tick is a picture of the state, not a second control. */}
                      <button
                        type="button"
                        role={max === 1 ? undefined : "checkbox"}
                        aria-checked={max === 1 ? undefined : checked}
                        onClick={() => toggle(p.id)}
                        className={`flex w-full items-center gap-3 p-2 text-left transition pointer-coarse:min-h-12 ${
                          checked
                            ? "border border-metal bg-metal-tint"
                            : "border border-transparent hover:bg-cream"
                        }`}
                      >
                        {max !== 1 && (
                          <span
                            aria-hidden
                            className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                              checked ? "border-metal-deep bg-metal-deep text-bone" : "border-line bg-bone"
                            }`}
                          >
                            {checked && <Check size={12} strokeWidth={3} />}
                          </span>
                        )}
                        {p.thumbnailUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.thumbnailUrl} alt="" className="h-10 w-10 object-cover" />
                        ) : (
                          <div className="h-10 w-10 bg-cream" />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{p.name}</span>
                          <span className="block truncate text-[10px] text-ink-soft">
                            {p.slug}
                            {p.elementSlugs?.length ? ` · ${p.elementSlugs.join(" · ")}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-ink-soft">
                          NPR {p.price.toLocaleString()}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <Pagination
                page={effectivePickerPage}
                pageSize={pickerPageSize}
                total={filtered.length}
                onPageChange={setPickerPage}
                onPageSizeChange={setPickerPageSize}
              />
            </>
          )}
        </div>
      </Drawer>
    </div>
  );
}

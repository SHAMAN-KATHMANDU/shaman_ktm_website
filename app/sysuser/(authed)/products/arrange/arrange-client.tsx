"use client";

// Arrange order: the owner's manual shop order (D-96). Published products, by
// Product.position then name. Drag the handle (mouse and touch), or use the
// row's Move menu (keyboard). Unsaved changes use the sticky bar and the guard;
// Save writes only the products on screen, so arranging one category leaves
// the rest of the catalogue where it is.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Package } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { Menu } from "@/components/ui/menu";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { useListState } from "@/components/ui/use-list-state";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { ProductTabs } from "../product-tabs";

interface Row {
  id: string;
  name: string;
  price: number;
  priceOnEnquiry: boolean;
  thumbnailUrl: string | null;
  status: string;
  categoryId: string | null;
  position: number;
}
interface CategoryRow {
  id: string;
  name: string;
}

const NONE = "none";
const same = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

function moveTo(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0 || from === to) return ids;
  const next = ids.filter((x) => x !== id);
  next.splice(to, 0, id);
  return next;
}

export default function ArrangeClient() {
  const toast = useToast();
  const { state, set } = useListState({ category: "all" });
  const [rows, setRows] = useState<Row[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // The working order of the products on screen, with the category it belongs to
  // (so a stale order is never shown under another category); null = untouched.
  const [order, setOrder] = useState<{ category: string; ids: string[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setFailed(false);
    try {
      const [pr, cr] = await Promise.all([fetch("/api/sysuser/products?light=1"), fetch("/api/sysuser/categories")]);
      if (!pr.ok) throw new Error("products");
      const all = ((await pr.json()).products ?? []) as Row[];
      setRows(all.filter((r) => r.status === "published"));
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

  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  // Two published products on the same position cannot carry an order. Saving one
  // category then would put it behind the rest of the shop, so arrange all once first.
  const needsFullOrder = useMemo(() => new Set(rows.map((r) => r.position)).size !== rows.length, [rows]);
  const category = needsFullOrder ? "all" : state.category;
  // Saved order of the products in this category: position, then name.
  const viewIds = useMemo(
    () =>
      rows
        .filter((r) => category === "all" || (category === NONE ? !r.categoryId : r.categoryId === category))
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
        .map((r) => r.id),
    [rows, category],
  );
  const current = order && order.category === category ? order.ids : viewIds;
  const dirty = !same(current, viewIds);
  useUnsavedGuard(dirty);

  const categoryOptions = useMemo(() => {
    const count = new Map<string, number>();
    for (const r of rows) count.set(r.categoryId ?? NONE, (count.get(r.categoryId ?? NONE) ?? 0) + 1);
    return [
      { value: "all", label: `All categories (${rows.length})` },
      ...categories.filter((c) => count.has(c.id)).map((c) => ({ value: c.id, label: `${c.name} (${count.get(c.id)})` })),
      ...(count.has(NONE) ? [{ value: NONE, label: `No category (${count.get(NONE)})` }] : []),
    ];
  }, [rows, categories]);

  // Handlers that outlive a render (window pointer listeners) read these.
  const live = useRef({ current, byId, viewIds, category });
  useEffect(() => {
    live.current = { current, byId, viewIds, category };
  });

  const place = useCallback((id: string, to: number, say = true) => {
    const { current: cur, byId: map, viewIds: saved, category: cat } = live.current;
    const next = moveTo(cur, id, Math.max(0, Math.min(cur.length - 1, to)));
    if (next === cur) return;
    live.current.current = next;
    setOrder(same(next, saved) ? null : { category: cat, ids: next });
    if (say) setAnnounce(`${map.get(id)?.name ?? "Product"} moved to place ${next.indexOf(id) + 1} of ${next.length}`);
  }, []);

  const listRef = useRef<HTMLOListElement>(null);

  // Menu items drop focus when they close; put it back on the row's own menu.
  const focusRowMenu = (id: string) =>
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"] [aria-haspopup=menu]`)?.focus(),
    );
  const moveBy = (id: string, to: number) => {
    place(id, to);
    focusRowMenu(id);
  };

  // Pointer drag: mouse and touch share one path. Window listeners rather than
  // pointer capture, because React moves the dragged row's node as the order changes.
  const startDrag = (e: React.PointerEvent, id: string) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    let y = e.clientY;
    let raf = 0;
    const follow = () => {
      const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-row-id]") ?? [])];
      const i = items.findIndex((el) => y < el.getBoundingClientRect().bottom);
      place(id, i < 0 ? items.length - 1 : i, false);
    };
    const tick = () => {
      // Near the screen edge the page scrolls, so a long list can be dragged end to end.
      const edge = 90;
      if (y < edge) window.scrollBy(0, -(edge - y) / 5 - 4);
      else if (y > window.innerHeight - edge) window.scrollBy(0, (y - (window.innerHeight - edge)) / 5 + 4);
      follow();
      raf = requestAnimationFrame(tick);
    };
    const move = (ev: PointerEvent) => {
      y = ev.clientY;
      follow();
    };
    const end = () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDraggingId(null);
      const { current: cur, byId: map } = live.current;
      setAnnounce(`${map.get(id)?.name ?? "Product"} placed ${cur.indexOf(id) + 1} of ${cur.length}`);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    setDraggingId(id);
    raf = requestAnimationFrame(tick);
  };

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/sysuser/products/order", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: current }),
      });
      if (!res.ok) {
        setSaveError(await apiErrorMessage(res, "The order was not saved. Try again."));
        return;
      }
      const moved = current.filter((id, i) => id !== viewIds[i]).length;
      await load(true);
      setOrder(null);
      toast.success("Order saved", `${moved} product${moved === 1 ? "" : "s"} moved.`);
    } catch {
      setSaveError("Network error. The order was not saved. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Products" description="This is the order the shop shows by default. Drag a row by its handle, or use its Move menu." />
      <ProductTabs />

      {failed ? (
        <ErrorState title="Could not load products" onRetry={() => load()} />
      ) : loading ? (
        <SkeletonRows rows={8} label="Loading products" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Package size={20} />}
          title="No published products yet"
          description="Only published products can be arranged."
          action={<ButtonLink href="/sysuser/products" variant="secondary">Open products</ButtonLink>}
        />
      ) : (
        <>
          <ListToolbar
            filters={
              <FilterField label="Category">
                <Select
                  value={category}
                  onChange={(category) => set({ category })}
                  options={categoryOptions}
                  disabled={dirty || needsFullOrder}
                  aria-label="Category"
                />
              </FilterField>
            }
            count={
              dirty
                ? "Save or discard your changes to switch category."
                : needsFullOrder
                  ? "Some products share a place. Move any product and Save to number them all; then you can arrange one category."
                  : `${current.length} published product${current.length === 1 ? "" : "s"} · row 1 is shown first ${category === "all" ? "in the shop" : "in this category"}`
            }
          />

          {saveError && (
            <div className="mb-3">
              <Banner tone="error" title="Order not saved">
                {saveError}
              </Banner>
            </div>
          )}

          <ol ref={listRef} aria-label="Products in shop order" className="border border-line bg-bone">
            {current.map((id, i) => {
              const p = byId.get(id);
              if (!p) return null;
              return (
                <li
                  key={id}
                  data-row-id={id}
                  className={`flex items-center gap-2 border-b border-line px-2 py-2 last:border-b-0 sm:gap-3 sm:px-3 ${
                    draggingId === id ? "bg-cream shadow-lift" : ""
                  }`}
                >
                  <button
                    type="button"
                    aria-label={`Drag ${p.name} to a new place`}
                    tabIndex={-1}
                    onPointerDown={(e) => startDrag(e, id)}
                    className="flex h-9 w-9 shrink-0 cursor-grab touch-none select-none items-center justify-center text-ink-soft hover:bg-surface active:cursor-grabbing pointer-coarse:h-11 pointer-coarse:w-11"
                  >
                    <GripVertical size={16} aria-hidden />
                  </button>
                  <span className="w-8 shrink-0 text-right font-mono text-xs text-ink-soft tabular-nums">{i + 1}</span>
                  {p.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.thumbnailUrl} alt="" loading="lazy" draggable={false} className="h-10 w-10 shrink-0 object-cover" />
                  ) : (
                    <div className="h-10 w-10 shrink-0 bg-cream" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 break-words text-sm text-ink">{p.name}</div>
                    <div className="font-mono text-xs text-ink-soft">
                      {p.priceOnEnquiry ? "On enquiry" : `NPR ${p.price.toLocaleString()}`}
                    </div>
                  </div>
                  <Menu
                    iconOnly
                    label={`Move ${p.name}`}
                    items={[
                      { label: "Move to top", onSelect: () => moveBy(id, 0), disabled: i === 0 },
                      { label: "Move up", onSelect: () => moveBy(id, i - 1), disabled: i === 0 },
                      { label: "Move down", onSelect: () => moveBy(id, i + 1), disabled: i === current.length - 1 },
                    ]}
                  />
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div role="status" aria-live="polite" className="sr-only">
        {announce}
      </div>

      <StickySaveBar visible={dirty} saving={saving} onSave={save} onDiscard={() => setOrder(null)} />
    </div>
  );
}

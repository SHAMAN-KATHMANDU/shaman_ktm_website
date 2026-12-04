"use client";

// Edit a deal's quote lines. Saves with PUT /api/sysuser/b2b/deals/[id]/quote-lines,
// which replaces the lines wholesale; the server works out MRP, discount,
// totals and margin, so a blank trade rate means "use the tier or wholesale price".

import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { Drawer } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { MoneyInput } from "@/components/ui/money-input";
import { NumberInput } from "@/components/ui/number-input";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useVariationOptions } from "@/components/sysuser/use-variation-options";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatNpr } from "@/lib/format";
import { apiErrorMessage } from "@/components/sysuser/api-error";

interface CatalogProduct {
  id: string;
  name: string;
  price: number;
  variations: { id: string; sku: string | null; label: string | null; price: number; mrp: number | null }[];
}

export interface ExistingLine {
  productId: string;
  variationId: string | null;
  qty: number;
  wholesaleRate: number;
  note: string | null;
}

interface Line {
  key: number;
  productId: string;
  variationId: string;
  qty: number | null;
  rate: number | null;
  note: string | null;
  /** Loaded from a saved quote without a variation: keep it as it is. */
  legacy?: boolean;
}

let seq = 0;
const blank = (): Line => ({ key: ++seq, productId: "", variationId: "", qty: 1, rate: null, note: null });

export function QuoteDrawer({
  dealId,
  dealName,
  existing,
  tierLabel,
  onClose,
  onSaved,
}: {
  dealId: string;
  dealName: string;
  existing: ExistingLine[];
  tierLabel: string | null;
  onClose: () => void;
  onSaved: (count: number) => void;
}) {
  const toast = useToast();
  // Archived products and inactive variations are listed too, so an existing line still resolves; inactive variations are not offered.
  const cat = useVariationOptions({ includeInactive: true });
  // The picker data is one row per variation (or one for a product without any); group it by product.
  const products = useMemo(() => {
    const map = new Map<string, CatalogProduct>();
    for (const o of cat.options) {
      let p = map.get(o.productId);
      if (!p) {
        p = { id: o.productId, name: o.productName, price: o.productPrice, variations: [] };
        map.set(o.productId, p);
      }
      if (o.variationId && o.active) p.variations.push({ id: o.variationId, sku: o.sku, label: o.variationLabel, price: o.price, mrp: o.mrp });
    }
    return [...map.values()];
  }, [cat.options]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const [lines, setLines] = useState<Line[]>(() =>
    existing.length
      ? existing.map((l) => ({
          key: ++seq,
          productId: l.productId,
          variationId: l.variationId ?? "",
          qty: l.qty,
          rate: l.wholesaleRate,
          note: l.note,
          legacy: !l.variationId,
        }))
      : [blank()],
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedGuard(dirty);

  const patch = (key: number, p: Partial<Line>) => {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
    setDirty(true);
  };
  const remove = (key: number) => {
    setLines((ls) => ls.filter((l) => l.key !== key));
    setDirty(true);
  };

  const pickProduct = (key: number, productId: string) => {
    const vs = byId.get(productId)?.variations ?? [];
    // One variation: no second choice to make. Otherwise the person picks.
    patch(key, { productId, variationId: vs.length === 1 ? vs[0].id : "", rate: null });
  };

  const lineError = (l: Line): string | null => {
    if (!l.productId) return "Pick a product.";
    const vs = byId.get(l.productId)?.variations ?? [];
    if (vs.length > 1 && !l.variationId && !l.legacy) return "Pick a variation.";
    if (!l.qty || l.qty < 1) return "Quantity must be at least 1.";
    return null;
  };

  const save = async () => {
    setSubmitted(true);
    if (lines.some(lineError)) return;
    if (lines.length === 0 && existing.length > 0) {
      const ok = await confirm({
        title: `Clear the quote for ${dealName}?`,
        description: "All quote lines are removed. The deal stays.",
        confirmLabel: "Clear quote",
        variant: "danger",
      });
      if (!ok) return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/sysuser/b2b/deals/${dealId}/quote-lines`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: lines.map((l) => ({
          productId: l.productId,
          variationId: l.variationId || null,
          qty: l.qty,
          ...(l.rate != null ? { wholesaleRate: l.rate } : {}),
          note: l.note,
        })),
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      setError(await apiErrorMessage(res, "The quote was not saved. Check your connection and try again."));
      return;
    }
    setDirty(false);
    toast.success(lines.length ? `Quote saved with ${lines.length} ${lines.length === 1 ? "line" : "lines"}` : "Quote cleared");
    onSaved(lines.length);
  };

  return (
    <Drawer
      open
      dirty={dirty}
      discardTitle={`Discard changes to the quote for ${dealName}?`}
      onOpenChange={(o) => !o && onClose()}
      title={`Quote for ${dealName}`}
      description={
        tierLabel
          ? `Leave the trade rate blank to use the wholesale price or the ${tierLabel} discount.`
          : "Leave the trade rate blank to use the wholesale price, or the catalog price when there is none."
      }
      width="xl"
      footer={(close) => (
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving} disabled={cat.loading || cat.failed || (lines.length === 0 && existing.length === 0)}>
            Save quote
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        {error && (
          <Banner tone="error" title="The quote was not saved">
            {error}
          </Banner>
        )}
        {cat.failed ? (
          <ErrorState title="Could not load the products" onRetry={cat.reload} />
        ) : cat.loading ? (
          <SkeletonRows label="Loading products" />
        ) : (
          <>
            {lines.map((l, i) => {
              const p = byId.get(l.productId);
              const vs = p?.variations ?? [];
              const v = vs.find((x) => x.id === l.variationId);
              const mrp = v ? (v.mrp ?? v.price) : p?.price;
              const err = submitted ? lineError(l) : null;
              return (
                <div key={l.key} data-panel className="space-y-3 border border-line bg-surface p-3">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <Field label={`Line ${i + 1}: product`} error={err && !l.productId ? err : null}>
                        <Select
                          value={l.productId}
                          onChange={(id) => pickProduct(l.key, id)}
                          options={products.map((x) => ({ value: x.id, label: x.name }))}
                          placeholder="Search products"
                          searchable
                        />
                      </Field>
                    </div>
                    <div className="pt-6">
                      <IconButton icon={<X size={16} />} label={`Remove line ${i + 1}`} tone="danger" onClick={() => remove(l.key)} />
                    </div>
                  </div>
                  {vs.length > 1 && (
                    <Field label="Variation" error={err === "Pick a variation." ? err : null}>
                      <Select
                        value={l.variationId}
                        onChange={(id) => patch(l.key, { variationId: id, rate: null, legacy: false })}
                        options={vs.map((x) => ({ value: x.id, label: [x.label, x.sku].filter(Boolean).join(" · ") }))}
                        placeholder="Pick a variation"
                      />
                    </Field>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Quantity" error={err && err.startsWith("Quantity") ? err : null}>
                      <NumberInput value={l.qty} onChange={(n) => patch(l.key, { qty: n })} min={1} />
                    </Field>
                    <Field label="Trade rate" hint={mrp != null ? `Catalog price ${formatNpr(mrp)}. Blank = automatic.` : "Blank = automatic."}>
                      <MoneyInput value={l.rate} onChange={(n) => patch(l.key, { rate: n })} placeholder="Auto" />
                    </Field>
                  </div>
                </div>
              );
            })}
            <Button variant="secondary" icon={<Plus size={14} />} onClick={() => { setLines((ls) => [...ls, blank()]); setDirty(true); }}>
              Add line
            </Button>
          </>
        )}
      </div>
    </Drawer>
  );
}

"use client";

import { useMemo } from "react";
import type { SelectOption } from "@/components/ui/select";
import { useLoad } from "@/components/sysuser/use-load";
import { formatNpr } from "@/lib/format";
import type { VariationOptionRow } from "@/lib/cms/variation-options";

// One lightweight fetch per page (GET /api/sysuser/products?view=variations)
// for every picker that chooses a product or a variation: sale lines, stock
// moves and counts, walk-in enquiries, quotes. Replaces downloading the full
// product list with images just to fill a dropdown.

export interface VariationOption {
  /** `${productId}:${variationId}`, with an empty variation id for a product that has none. */
  key: string;
  productId: string;
  variationId: string | null;
  productName: string;
  /** The variation's own label, as stored. */
  variationLabel: string | null;
  /** What names the variation in a line: its label, or its SKU when the product has several variations and this one has no label. */
  variant: string | null;
  sku: string | null;
  price: number;
  mrp: number | null;
  active: boolean;
  /** The product's own price. */
  productPrice: number;
  /** "Product - Variant - NPR price". */
  label: string;
}

/** One selectable item: a variation, for pickers that need a real variation id (name only, no price: stock is not about price). */
export interface VariationItem {
  id: string;
  label: string;
  sku: string | null;
}

export function useVariationOptions({ includeInactive = false }: { includeInactive?: boolean } = {}) {
  const { data, loading, failed, reload } = useLoad<{ variations: VariationOptionRow[] }>(
    `/api/sysuser/products?view=variations${includeInactive ? "&all=1" : ""}`,
  );

  return useMemo(() => {
    const rows = data?.variations ?? [];
    const perProduct = new Map<string, number>();
    for (const r of rows) perProduct.set(r.productId, (perProduct.get(r.productId) ?? 0) + 1);

    const options: VariationOption[] = rows.map((r) => {
      const variant = r.variationId ? (r.label ?? ((perProduct.get(r.productId) ?? 0) > 1 ? r.sku : null)) : null;
      return {
        key: `${r.productId}:${r.variationId ?? ""}`,
        productId: r.productId,
        variationId: r.variationId,
        productName: r.productName,
        variationLabel: r.label,
        variant,
        sku: r.sku,
        price: r.price,
        mrp: r.mrp,
        active: r.active,
        productPrice: r.productPrice,
        label: [r.productName, variant, formatNpr(r.price)].filter(Boolean).join(" - "),
      };
    });

    // Select searches label, value and description, so the SKU goes in the description.
    const selectOptions: SelectOption[] = options.map((o) => ({
      value: o.key,
      label: o.label,
      description: o.sku && o.sku !== o.variant ? o.sku : undefined,
    }));
    const byKey = new Map(options.map((o) => [o.key, o]));
    const items: VariationItem[] = options.flatMap((o) =>
      o.variationId ? [{ id: o.variationId, label: [o.productName, o.variant].filter(Boolean).join(" - "), sku: o.sku }] : [],
    );

    return { options, selectOptions, byKey, items, loading, failed, reload };
  }, [data, loading, failed, reload]);
}

// Lightweight picker data for GET /api/sysuser/products?view=variations: one
// row per variation, plus one row (variationId null) for a product that has no
// variations. Pickers (sale, stock, walk-ins, quotes) need only this, not the
// full product with images.

export interface VariationOptionRow {
  /** The variation id; null when the product has no variations. */
  id: string | null;
  /** Same as `id`, named for what it is. */
  variationId: string | null;
  productId: string;
  productName: string;
  productStatus: string;
  label: string | null;
  sku: string | null;
  price: number;
  mrp: number | null;
  /** The variation is active; always true for the no-variation row. */
  active: boolean;
  /** The product's own price (the variation's price is `price`). */
  productPrice: number;
}

interface ProductSource {
  id: string;
  name: string;
  status: string;
  sku: string | null;
  price: number;
  variations: { id: string; label: string | null; sku: string; price: number; mrp: number | null; active: boolean }[];
}

/**
 * `all` also lists inactive variations. Without it they are dropped here, after
 * the product's full variation list is known, so a product whose variations are
 * all inactive is hidden instead of showing up as a "no variations" item (a sale
 * line without a variation id moves no stock).
 */
export function toVariationOptionRows(products: ProductSource[], all = false): VariationOptionRow[] {
  return products.flatMap((p): VariationOptionRow[] => {
    const base = { productId: p.id, productName: p.name, productStatus: p.status, productPrice: p.price };
    const variations = all ? p.variations : p.variations.filter((v) => v.active);
    if (p.variations.length === 0) {
      return [{ ...base, id: null, variationId: null, label: null, sku: p.sku, price: p.price, mrp: null, active: true }];
    }
    return variations.map((v) => ({
      ...base,
      id: v.id,
      variationId: v.id,
      label: v.label,
      sku: v.sku,
      price: v.price,
      mrp: v.mrp,
      active: v.active,
    }));
  });
}

// The one rule for "can this piece be bought online". It mirrors what
// `placeOrder` (lib/orders) will accept: a variation is bought from its Online
// pool, a piece without variations from `Product.stockQuantity`. An untracked
// piece (null count) is not offered online (D-85): it is reserved instead.
// Used by the product page and by the "Ready to ship" filter, so the two agree.

/** Units checkout can honour for what the visitor is looking at; null = untracked. */
export function onlineUnits(p: {
  hasVariations: boolean;
  stockQuantity?: number | null;
  /** Online pool count of the chosen variation. */
  variationStock?: number | null;
}): number | null {
  if (p.hasVariations) return p.variationStock ?? 0;
  return p.stockQuantity ?? null;
}

export const canBuyOnline = (units: number | null): boolean => units !== null && units > 0;

/** Product level: any active variation with Online stock, else the product count. A price-on-enquiry piece is never bought online. */
export function productReady(
  stockQuantity: number | null | undefined,
  variationStocks: number[],
  priceOnEnquiry = false,
): boolean {
  if (priceOnEnquiry) return false;
  return variationStocks.length > 0
    ? variationStocks.some((s) => canBuyOnline(onlineUnits({ hasVariations: true, variationStock: s })))
    : canBuyOnline(onlineUnits({ hasVariations: false, stockQuantity }));
}

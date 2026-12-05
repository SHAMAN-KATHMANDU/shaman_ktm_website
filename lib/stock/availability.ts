// What the page tells search engines and Meta about a piece's availability.
// One function feeds all three places (the Product JSON-LD offer, the
// product:availability meta tag and the feed's g:availability), so they cannot
// disagree with the button on the page (lib/stock/buyable.ts, D-85).
//
//   units > 0      Add to cart works          schema InStock       Meta "in stock"
//   units === 0    counted, none left          schema OutOfStock    Meta "out of stock"
//   units === null no count recorded: the page schema InStoreOnly   Meta "available for order"
//                  offers Reserve only (D-85)
//
// "Untracked" must never read as in stock: nobody has counted the piece, and
// checkout would refuse an online order for it. InStoreOnly is the schema.org
// value Google reads as "not sold online, available at a physical location";
// "available for order" is Meta's value for an item that can be ordered but is
// not in stock.

export type Availability = "in_stock" | "out_of_stock" | "reserve_only";

/** Online units for a whole product; null = untracked (no count, no variations). */
export function productUnits(
  stockQuantity: number | null | undefined,
  variationStocks: number[],
): number | null {
  return variationStocks.length > 0
    ? variationStocks.reduce((a, b) => a + b, 0)
    : (stockQuantity ?? null);
}

export function availabilityOf(units: number | null): Availability {
  if (units === null) return "reserve_only";
  return units > 0 ? "in_stock" : "out_of_stock";
}

export const SCHEMA_AVAILABILITY: Record<Availability, string> = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
  reserve_only: "https://schema.org/InStoreOnly",
};

export const META_AVAILABILITY: Record<Availability, string> = {
  in_stock: "in stock",
  out_of_stock: "out of stock",
  reserve_only: "available for order",
};

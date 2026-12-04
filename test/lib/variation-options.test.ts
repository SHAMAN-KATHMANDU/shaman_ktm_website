import { describe, expect, it } from "vitest";
import { toVariationOptionRows } from "@/lib/cms/variation-options";

describe("toVariationOptionRows", () => {
  it("lists one row per variation and one single option for a product without variations", () => {
    const rows = toVariationOptionRows([
      {
        id: "p1",
        name: "Singing bowl",
        status: "published",
        sku: null,
        price: 4500,
        variations: [
          { id: "v1", label: "Large", sku: "SB-L", price: 5000, mrp: 5500 },
          { id: "v2", label: null, sku: "SB-S", price: 4000, mrp: null },
        ],
      },
      { id: "p2", name: "Incense", status: "draft", sku: "INC", price: 300, variations: [] },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ id: "v1", variationId: "v1", productId: "p1", label: "Large", price: 5000, mrp: 5500 });
    expect(rows[2]).toEqual({
      id: null,
      variationId: null,
      productId: "p2",
      productName: "Incense",
      productStatus: "draft",
      label: null,
      sku: "INC",
      price: 300,
      mrp: null,
    });
  });
});

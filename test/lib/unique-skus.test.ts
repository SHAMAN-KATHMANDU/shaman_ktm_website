import { beforeEach, describe, expect, it, vi } from "vitest";

// A fake catalogue: the other products' SKUs and the other products' variation SKUs.
let otherProductSkus: string[] = [];
let otherVariationSkus: string[] = [];

vi.mock("@/lib/db", () => ({
  prisma: {
    product: {
      findMany: vi.fn(async ({ where }: { where: { sku: { in: string[] } } }) =>
        otherProductSkus.filter((s) => where.sku.in.includes(s)).map((sku) => ({ sku })),
      ),
    },
    productVariation: {
      findMany: vi.fn(async ({ where }: { where: { sku: { in: string[] } } }) =>
        otherVariationSkus.filter((s) => where.sku.in.includes(s)).map((sku) => ({ sku })),
      ),
    },
  },
}));

const { getUniqueSkus } = await import("@/lib/api/server/products");
const { prisma } = await import("@/lib/db");

describe("getUniqueSkus (D-107: a SKU goes in the message only when nothing else shares it)", () => {
  beforeEach(() => {
    otherProductSkus = [];
    otherVariationSkus = [];
  });

  it("keeps a SKU no other product or variation has", async () => {
    expect(await getUniqueSkus("p1", ["A-1", "A-2"])).toEqual(["A-1", "A-2"]);
  });

  it("drops a SKU another product has", async () => {
    otherProductSkus = ["A-1"];
    expect(await getUniqueSkus("p1", ["A-1", "A-2"])).toEqual(["A-2"]);
  });

  it("drops a SKU another product's variation has", async () => {
    otherVariationSkus = ["A-2"];
    expect(await getUniqueSkus("p1", ["A-1", "A-2"])).toEqual(["A-1"]);
  });

  it("keeps a SKU shared only within the product's own variations (other products excluded by id)", async () => {
    expect(await getUniqueSkus("p1", ["A-1", "A-1", "A-1"])).toEqual(["A-1"]);
    // The product's own rows are left out of both lookups, so own-variation sharing never counts.
    expect(vi.mocked(prisma.product.findMany).mock.calls.at(-1)?.[0]).toMatchObject({ where: { id: { not: "p1" } } });
    expect(vi.mocked(prisma.productVariation.findMany).mock.calls.at(-1)?.[0]).toMatchObject({
      where: { productId: { not: "p1" } },
    });
  });

  it("ignores blank and missing SKUs without querying", async () => {
    expect(await getUniqueSkus("p1", ["", "  ", null, undefined])).toEqual([]);
  });
});

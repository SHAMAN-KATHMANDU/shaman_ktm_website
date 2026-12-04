// Manual shop order (D-96): the position values of the given ids are re-dealt
// among themselves, so arranging one category never moves the rest.

import { beforeEach, describe, expect, it, vi } from "vitest";

const rows = new Map<string, { id: string; position: number; updatedAt: Date }>();
const updates: { id: string; data: Record<string, unknown> }[] = [];

vi.mock("@/lib/db", () => {
  const tx = {
    product: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.flatMap((id) => (rows.has(id) ? [rows.get(id)!] : [])),
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        updates.push({ id: where.id, data });
        rows.get(where.id)!.position = data.position as number;
      },
    },
  };
  return { prisma: { $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) } };
});
vi.mock("@/lib/audit", () => ({ logAction: vi.fn() }));
vi.mock("@/lib/api/server/respond", () => ({ bumpTags: vi.fn() }));

const { dealPositions, reorderProducts } = await import("@/lib/cms/product-order");
const { logAction } = await import("@/lib/audit");

const T = new Date("2026-01-01T00:00:00Z");
function seed(positions: Record<string, number>) {
  rows.clear();
  updates.length = 0;
  for (const [id, position] of Object.entries(positions)) rows.set(id, { id, position, updatedAt: T });
}

describe("dealPositions", () => {
  it("re-deals the held values, smallest first, in the new order", () => {
    expect(dealPositions([10, 20, 30], ["c", "a", "b"])).toEqual([
      { id: "c", position: 10 },
      { id: "a", position: 20 },
      { id: "b", position: 30 },
    ]);
  });

  it("gives consecutive positions from the held value when they all share one", () => {
    expect(dealPositions([0, 0, 0], ["x", "y", "z"]).map((r) => r.position)).toEqual([0, 1, 2]);
    expect(dealPositions([7, 7], ["x", "y"]).map((r) => r.position)).toEqual([7, 8]);
  });

  it("also spreads partly equal values, so the order is never lost to a tie", () => {
    expect(dealPositions([0, 0, 5], ["c", "a", "b"]).map((r) => r.position)).toEqual([0, 1, 2]);
  });
});

describe("reorderProducts", () => {
  beforeEach(() => seed({ a: 1, b: 2, c: 3, other: 9 }));

  it("moves only the given ids and leaves the others alone", async () => {
    const res = await reorderProducts(["c", "b", "a"]);
    expect(res).toEqual({ total: 3, moved: 2 }); // b keeps 2
    expect([...rows.values()].map((r) => [r.id, r.position])).toEqual([
      ["a", 3],
      ["b", 2],
      ["c", 1],
      ["other", 9],
    ]);
  });

  it("writes only changed rows and keeps updatedAt", async () => {
    await reorderProducts(["c", "b", "a"]);
    expect(updates.map((u) => u.id).sort()).toEqual(["a", "c"]);
    expect(updates.every((u) => u.data.updatedAt === T)).toBe(true);
  });

  it("refuses unknown ids and writes nothing", async () => {
    await expect(reorderProducts(["a", "nope", "zzz"])).rejects.toThrow(/nope, zzz/);
    expect(updates).toEqual([]);
  });

  it("refuses duplicates and an empty list", async () => {
    await expect(reorderProducts(["a", "a"])).rejects.toThrow(/only once/);
    await expect(reorderProducts([])).rejects.toThrow(/at least one/);
  });
});

describe("reorder_products MCP tool", () => {
  type Handler = (args: { ids: string[] }) => Promise<{ isError?: boolean; content: { text: string }[] }>;
  async function register(role: string) {
    const tools = new Map<string, { config: { description: string }; handler: Handler }>();
    const server = { registerTool: (n: string, config: never, handler: Handler) => tools.set(n, { config, handler }) };
    const { registerProductTools } = await import("@/lib/mcp/tools/products");
    registerProductTools(server as never, { role, actor: "ai@test" } as never);
    return tools.get("reorder_products")!;
  }

  beforeEach(() => seed({ a: 1, b: 2 }));

  it("is described and uses the same lib function as the admin", async () => {
    const tool = await register("editor");
    expect(tool.config.description).toMatch(/shop order/i);
    const res = await tool.handler({ ids: ["b", "a"] });
    expect(JSON.parse(res.content[0]!.text)).toEqual({ total: 2, moved: 2 });
    expect(logAction).toHaveBeenCalledWith(expect.objectContaining({ actor: "ai@test", entity: "Product" }));
  });

  it("needs the editor role", async () => {
    for (const role of ["staff", "viewer"]) {
      const res = await (await register(role)).handler({ ids: ["b", "a"] });
      expect(res.isError).toBe(true);
      expect(res.content[0]!.text).toMatch(/Forbidden/);
    }
    expect(updates).toEqual([]);
  });
});

describe("product position on create and update", () => {
  it("is optional, so an update that omits it keeps the shop place", async () => {
    const { ProductSchema, ProductUpdateSchema } = await import("@/lib/validation/schemas");
    const body = { slug: "a", name: "A", description: "", price: 1, currency: "NPR" };
    expect(ProductSchema.parse(body).position).toBeUndefined();
    expect(ProductUpdateSchema.parse(body).position).toBeUndefined();
    expect(ProductUpdateSchema.parse({ ...body, position: 5 }).position).toBe(5);
  });
});

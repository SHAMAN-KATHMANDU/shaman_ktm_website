import { beforeEach, describe, expect, it, vi } from "vitest";

const { collection, category } = vi.hoisted(() => ({
  collection: { findUnique: vi.fn() },
  category: { findUnique: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ prisma: { collection, category } }));

import { guardedSlug, slugExists } from "@/lib/slug-guard";

describe("guardedSlug", () => {
  it("matches exactly /collections/<slug> and /categories/<slug>", () => {
    expect(guardedSlug("/collections/buddha-in-wood")).toEqual({
      kind: "collections",
      slug: "buddha-in-wood",
    });
    expect(guardedSlug("/categories/rings/")).toEqual({ kind: "categories", slug: "rings" });
  });

  it("keeps a malformed percent-encoded slug instead of throwing", () => {
    expect(guardedSlug("/collections/%E0%A4")).toEqual({ kind: "collections", slug: "%E0%A4" });
    expect(guardedSlug("/categories/%")).toEqual({ kind: "categories", slug: "%" });
  });

  it("leaves everything else alone", () => {
    for (const p of ["/collections", "/categories", "/collections/a/b", "/products/x", "/nature/water", "/"])
      expect(guardedSlug(p)).toBeNull();
  });
});

describe("slugExists", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is true when the row exists and false when it does not", async () => {
    collection.findUnique.mockResolvedValueOnce({ id: "c1" });
    category.findUnique.mockResolvedValueOnce(null);
    expect(await slugExists("collections", "sound")).toBe(true);
    expect(await slugExists("categories", "nope")).toBe(false);
  });

  it("fails open: a database error never turns a real page into a 404", async () => {
    collection.findUnique.mockRejectedValueOnce(new Error("db down"));
    expect(await slugExists("collections", "sound")).toBe(true);
  });
});

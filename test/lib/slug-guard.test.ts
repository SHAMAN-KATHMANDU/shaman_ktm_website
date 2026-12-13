import { beforeEach, describe, expect, it, vi } from "vitest";

const { collection, category, product, page, blogPost, service, bundle, showroom } = vi.hoisted(() => ({
  collection: { findUnique: vi.fn() },
  category: { findUnique: vi.fn() },
  product: { findFirst: vi.fn() },
  page: { findUnique: vi.fn() },
  blogPost: { findFirst: vi.fn() },
  service: { findUnique: vi.fn() },
  bundle: { findUnique: vi.fn() },
  showroom: { findFirst: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ prisma: { collection, category, product, page, blogPost, service, bundle, showroom } }));

import { clearSlugGuard, guardedSlug, slugExists } from "@/lib/slug-guard";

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
    for (const p of ["/collections", "/categories", "/collections/a/b", "/products", "/products/a/b", "/nature/water", "/"])
      expect(guardedSlug(p)).toBeNull();
  });
});

describe("slugExists", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearSlugGuard();
  });

  it("covers /showrooms/<key>: only physical, active showrooms exist", async () => {
    expect(guardedSlug("/showrooms/thamel")).toEqual({ kind: "showrooms", slug: "thamel" });
    showroom.findFirst.mockResolvedValueOnce(null);
    expect(await slugExists("showrooms", "jhamsikhel")).toBe(false);
    expect(showroom.findFirst).toHaveBeenCalledWith({
      where: { key: "jhamsikhel", type: "showroom", active: true },
      select: { key: true },
    });
  });

  it("covers /products/<slug> and asks the page's own question: published, by id or slug", async () => {
    expect(guardedSlug("/products/carved-buddha")).toEqual({ kind: "products", slug: "carved-buddha" });
    product.findFirst.mockResolvedValueOnce({ id: "p1" });
    expect(await slugExists("products", "carved-buddha")).toBe(true);
    expect(product.findFirst).toHaveBeenCalledWith({
      where: { status: "published", OR: [{ id: "carved-buddha" }, { slug: "carved-buddha" }] },
      select: { id: true },
    });
    product.findFirst.mockResolvedValueOnce(null);
    expect(await slugExists("products", "nope")).toBe(false);
  });

  it("covers CMS pages, published stories, services and bundles, with the page's own test", async () => {
    expect(guardedSlug("/pages/about")).toEqual({ kind: "pages", slug: "about" });
    expect(guardedSlug("/pages/faq")).toBeNull(); // a route of its own
    page.findUnique.mockResolvedValueOnce(null);
    expect(await slugExists("pages", "exchange")).toBe(false);
    blogPost.findFirst.mockResolvedValueOnce({ slug: "a-story" });
    expect(await slugExists("stories", "a-story")).toBe(true);
    expect(blogPost.findFirst).toHaveBeenCalledWith({ where: { slug: "a-story", status: "published" }, select: { slug: true } });
    service.findUnique.mockResolvedValueOnce(null);
    expect(await slugExists("energy", "nope")).toBe(false);
    bundle.findUnique.mockResolvedValueOnce({ slug: "set" });
    expect(await slugExists("bundles", "set")).toBe(true);
  });

  it("remembers answers, so a repeat request does not touch the database", async () => {
    product.findFirst.mockResolvedValue({ id: "p1" });
    await slugExists("products", "a");
    await slugExists("products", "a");
    await slugExists("products", "a");
    expect(product.findFirst).toHaveBeenCalledTimes(1);
  });

  it("clearSlugGuard (called by every save) makes a just-published slug visible at once", async () => {
    product.findFirst.mockResolvedValueOnce(null);
    expect(await slugExists("products", "new-piece")).toBe(false);
    product.findFirst.mockResolvedValueOnce({ id: "p9" });
    expect(await slugExists("products", "new-piece")).toBe(false); // still remembered as missing
    clearSlugGuard();
    expect(await slugExists("products", "new-piece")).toBe(true);
  });

  it("does not remember a database error", async () => {
    product.findFirst.mockRejectedValueOnce(new Error("db down"));
    expect(await slugExists("products", "x")).toBe(true);
    product.findFirst.mockResolvedValueOnce(null);
    expect(await slugExists("products", "x")).toBe(false);
  });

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

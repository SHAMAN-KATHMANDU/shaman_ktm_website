// WP-04: the homepage config's new fields (schema, reference checks, the save
// that keeps them when an older client leaves them out) and the pure rules the
// page uses (text fallback, wall and signature lists, new arrivals).

import { describe, it, expect, vi, beforeEach } from "vitest";

const db: { homepage: { data: unknown } | null } = { homepage: null };
const PRODUCTS = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9"];

vi.mock("@/lib/db", () => ({
  prisma: {
    homepageConfig: {
      findUnique: vi.fn(async () => db.homepage),
      upsert: vi.fn(async ({ update }: { update: { data: unknown } }) => {
        db.homepage = { data: update.data };
        return db.homepage;
      }),
    },
    product: {
      findMany: vi.fn(async (args: { where?: { id?: { in: string[] } } }) =>
        (args.where?.id?.in ?? PRODUCTS).filter((id) => PRODUCTS.includes(id)).map((id) => ({ id, name: id })),
      ),
    },
    blogPost: {
      findMany: vi.fn(async (args: { where?: { slug?: { in: string[] } } }) =>
        (args.where?.slug?.in ?? ["s1"]).filter((s) => s === "s1").map((slug) => ({ slug, title: slug })),
      ),
    },
    service: { findMany: vi.fn(async () => []) },
    collection: {
      findMany: vi.fn(async (args: { where?: { slug?: { in: string[] } } }) =>
        (args.where?.slug?.in ?? ["c1"]).filter((s) => s === "c1").map((slug) => ({ slug, title: slug })),
      ),
    },
  },
}));

vi.mock("@/lib/audit", () => ({ logAction: () => {} }));
vi.mock("@/lib/api/server/respond", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/server/respond")>()),
  bumpTags: () => {},
}));
vi.mock("@/lib/auth/guard", () => ({
  requireRole: async () => ({ ok: true, session: { userId: "u1", email: "a@b.c" }, role: "editor" }),
}));

import { HomepageConfigSchema } from "@/lib/validation/schemas";
import { assertHomepageReferences, mergeHomepageConfig, saveHomepageConfig } from "@/lib/cms/homepage";
import {
  blockText,
  pickMaterialPhoto,
  resolveWallAndSignature,
  interleaveUnseen,
  wallColumns,
  MAGAZINE_PIECES,
  RAIL_PIECES,
  WALL_SIZE,
  SIGNATURE_SIZE,
} from "@/lib/home-v2";

const parse = (o: object) => HomepageConfigSchema.parse(o);
const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${(i % 9) + 1}`);

beforeEach(() => {
  db.homepage = null;
});

describe("homepage config schema (WP-04)", () => {
  it("accepts the old shape and leaves the new keys absent (no defaults)", () => {
    const d = parse({});
    for (const k of ["wallProductIds", "signatureProductIds", "magazineBlocks", "materialPanels", "storySlugs"]) {
      expect(k in d).toBe(false);
    }
  });

  it("wall holds at most 12, signature exactly 8 or none, stories at most 2", () => {
    expect(() => parse({ wallProductIds: Array.from({ length: 13 }, (_, i) => `x${i}`) })).toThrow();
    expect(parse({ wallProductIds: ["a", "b"] }).wallProductIds).toEqual(["a", "b"]);
    expect(() => parse({ signatureProductIds: ["a", "b", "c"] })).toThrow();
    expect(parse({ signatureProductIds: [] }).signatureProductIds).toEqual([]);
    expect(parse({ signatureProductIds: Array.from({ length: 8 }, (_, i) => `x${i}`) }).signatureProductIds).toHaveLength(8);
    expect(() => parse({ storySlugs: ["a", "b", "c"] })).toThrow();
  });

  it("magazine: three blocks, a collection or up to four products, not both", () => {
    expect(() => parse({ magazineBlocks: [{}, {}, {}, {}] })).toThrow();
    expect(() => parse({ magazineBlocks: [{ productIds: ["a", "b", "c", "d", "e"] }] })).toThrow();
    expect(() => parse({ magazineBlocks: [{ collectionSlug: "c1", productIds: ["a"] }] })).toThrow();
    expect(parse({ magazineBlocks: [{ collectionSlug: "c1", heading: "H", headingNe: "ह" }] }).magazineBlocks).toHaveLength(1);
    expect(parse({ magazineBlocks: [{ productIds: ["a", "b", "c", "d"] }] }).magazineBlocks).toHaveLength(1);
  });

  it("material panels: at most four, each with a family", () => {
    expect(() => parse({ materialPanels: Array.from({ length: 5 }, () => ({ family: "wood" })) })).toThrow();
    expect(() => parse({ materialPanels: [{ heading: "no family" }] })).toThrow();
    expect(parse({ materialPanels: [{ family: "wood" }] }).materialPanels).toHaveLength(1);
  });
});

describe("homepage reference checks for the new fields", () => {
  it("passes when everything exists", async () => {
    const d = parse({
      wallProductIds: ["p1", "p2"],
      signatureProductIds: ids(8),
      magazineBlocks: [{ collectionSlug: "c1" }, { productIds: ["p3"] }],
      materialPanels: [{ family: "wood" }, { family: "bamboo-rope" }],
      storySlugs: ["s1"],
    });
    await expect(assertHomepageReferences(d)).resolves.toBeUndefined();
  });

  it("rejects an unknown wall product, magazine product and signature product", async () => {
    for (const cfg of [
      { wallProductIds: ["nope"] },
      { magazineBlocks: [{ productIds: ["nope"] }] },
      { signatureProductIds: [...ids(7), "nope"] },
    ]) {
      await expect(assertHomepageReferences(parse(cfg))).rejects.toMatchObject({
        statusCode: 404,
        referenceKind: "Product",
        availableOptions: expect.any(Array),
      });
    }
  });

  it("rejects an unknown magazine collection, story slug and material family with availableOptions", async () => {
    await expect(assertHomepageReferences(parse({ magazineBlocks: [{ collectionSlug: "nope" }] }))).rejects.toMatchObject({
      referenceKind: "Collection",
      availableOptions: expect.arrayContaining(["c1 (c1)"]),
    });
    await expect(assertHomepageReferences(parse({ storySlugs: ["nope"] }))).rejects.toMatchObject({
      referenceKind: "BlogPost",
      availableOptions: expect.arrayContaining(["s1 (s1)"]),
    });
    await expect(assertHomepageReferences(parse({ materialPanels: [{ family: "granite" }] }))).rejects.toMatchObject({
      referenceKind: "MaterialFamily",
      availableOptions: expect.arrayContaining(["wood", "brass-metal", "shell-pearl", "bamboo-rope"]),
    });
  });

  it("tolerates references already stored, refuses new unknown ones", async () => {
    const stored = parse({ wallProductIds: ["gone"], storySlugs: ["old-story"], materialPanels: [{ family: "old-family" }] });
    await expect(assertHomepageReferences(stored, stored)).resolves.toBeUndefined();
    await expect(
      assertHomepageReferences(parse({ wallProductIds: ["gone", "nope"] }), stored),
    ).rejects.toMatchObject({ message: expect.stringContaining("nope") });
  });
});

describe("saving keeps the new fields when a client leaves them out", () => {
  const picks = { wallProductIds: ["p1", "p2"], storySlugs: ["s1"] };

  it("mergeHomepageConfig: absent keeps, null and [] clear", () => {
    const stored = { ...picks, magazineBlocks: [{ collectionSlug: "c1" }] };
    expect(mergeHomepageConfig(parse({}), stored)).toMatchObject(stored);
    expect(mergeHomepageConfig(parse({ wallProductIds: [] }), stored).wallProductIds).toEqual([]);
    expect(mergeHomepageConfig(parse({ storySlugs: null }), stored).storySlugs).toBeNull();
  });

  it("an old-shape save does not wipe wallProductIds (shared save path)", async () => {
    db.homepage = { data: parse({ ...picks }) };
    await saveHomepageConfig(parse({ newReleasesProductIds: ["p3"] }), { tolerateStored: true });
    expect(db.homepage!.data).toMatchObject({ wallProductIds: ["p1", "p2"], storySlugs: ["s1"], newReleasesProductIds: ["p3"] });
  });

  it("the admin PUT route keeps them too (old-shape body), and rejects a bad new reference", async () => {
    db.homepage = { data: parse({ ...picks }) };
    const { PUT } = await import("@/app/api/sysuser/homepage/route");
    const put = (body: object) => PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(body) }));
    expect((await put(parse({ newReleasesProductIds: ["p4"] }))).status).toBe(200);
    expect(db.homepage!.data).toMatchObject({ wallProductIds: ["p1", "p2"], newReleasesProductIds: ["p4"] });
    expect((await put({ wallProductIds: ["nope"] })).status).toBe(404);
    expect(db.homepage!.data).toMatchObject({ wallProductIds: ["p1", "p2"] });
  });

  it("an explicit [] clears a field", async () => {
    db.homepage = { data: parse({ ...picks }) };
    await saveHomepageConfig(parse({ wallProductIds: [] }), { tolerateStored: true });
    expect((db.homepage!.data as { wallProductIds: string[] }).wallProductIds).toEqual([]);
    expect((db.homepage!.data as { storySlugs: string[] }).storySlugs).toEqual(["s1"]);
  });
});

describe("page rules", () => {
  const p = (id: string, createdAt = "2026-01-01T00:00:00Z") => ({ id, createdAt });
  const shop = Array.from({ length: 30 }, (_, i) => p(`s${i}`));

  it("blockText: Nepali twin, then English, then the drafted default", () => {
    expect(blockText("Wood", "काठ", "ne", "D")).toBe("काठ");
    expect(blockText("Wood", "", "ne", "D")).toBe("Wood");
    expect(blockText("", "", "ne", "D")).toBe("D");
    expect(blockText("Wood", "काठ", "en", "D")).toBe("Wood");
    expect(blockText(null, "काठ", "en", "D")).toBe("D");
  });

  it("empty config: wall = first 12, signature = the next 8", () => {
    const r = resolveWallAndSignature(shop, [], []);
    expect(r.wall.map((x) => x.id)).toEqual(shop.slice(0, 12).map((x) => x.id));
    expect(r.signature.map((x) => x.id)).toEqual(shop.slice(12, 20).map((x) => x.id));
  });

  it("configured wall is kept in order and topped up to 8; signature skips the wall", () => {
    const r = resolveWallAndSignature(shop, [shop[5], shop[3], shop[5]], []);
    expect(r.wall).toHaveLength(8);
    expect(r.wall.slice(0, 2).map((x) => x.id)).toEqual(["s5", "s3"]);
    expect(new Set(r.wall.map((x) => x.id)).size).toBe(8);
    expect(r.signature.some((x) => r.wall.some((w) => w.id === x.id))).toBe(false);
    const sig = shop.slice(20, 28);
    expect(resolveWallAndSignature(shop, shop.slice(0, 12), sig).signature).toEqual(sig);
  });

  it("shop-order pieces show one tile per photo; owner picks stay as picked", () => {
    const photo = (id: string, thumbnailUrl: string) => ({ id, thumbnailUrl });
    const sized = [photo("l", "a.png"), photo("m", "a.png"), photo("s", "a.png"), ...shop.map((x) => photo(x.id, `${x.id}.png`))];
    const r = resolveWallAndSignature(sized, [], []);
    expect(r.wall.map((x) => x.id).slice(0, 3)).toEqual(["l", "s0", "s1"]);
    expect(r.signature.some((x) => x.thumbnailUrl === "a.png")).toBe(false);
    const picked = [sized[0], sized[1]];
    expect(resolveWallAndSignature(sized, picked, []).wall.slice(0, 2)).toEqual(picked);
  });

  it("interleaveUnseen prefers unseen pieces and still returns n", () => {
    const used = new Set(["s0", "s1"]);
    expect(interleaveUnseen([shop.slice(0, 6)], used, 4).map((x) => x.id)).toEqual(["s2", "s3", "s4", "s5"]);
    expect(interleaveUnseen([shop.slice(0, 5)], used, 4).map((x) => x.id)).toEqual(["s2", "s3", "s4", "s0"]);
  });

  it("interleaveUnseen takes one from each collection in turn", () => {
    const a = shop.slice(0, 4);
    const b = shop.slice(4, 8);
    const c = shop.slice(8, 12);
    expect(interleaveUnseen([a, b, c], new Set(), 4).map((x) => x.id)).toEqual(["s0", "s4", "s8", "s1"]);
    // a piece in two collections shows once; a collection with nothing unseen is skipped
    expect(interleaveUnseen([a, [a[0], ...b]], new Set(["s1", "s2", "s3"]), 3).map((x) => x.id)).toEqual(["s0", "s4", "s5"]);
    expect(interleaveUnseen([[], c], new Set(), 2).map((x) => x.id)).toEqual(["s8", "s9"]);
  });

  it("signature: owner picks stay when one is unpublished, topped up from the default order", () => {
    const wall = shop.slice(0, 12);
    const picks = shop.slice(20, 27); // 7 resolved of 8
    const r = resolveWallAndSignature(shop, wall, picks).signature;
    expect(r).toHaveLength(8);
    expect(r.slice(0, 7).map((x) => x.id)).toEqual(picks.map((x) => x.id));
    expect(r.some((x) => wall.some((w) => w.id === x.id))).toBe(false);
    expect(new Set(r.map((x) => x.id)).size).toBe(8);
  });

  it("D-114: wall 12, signature 8, magazine blocks 3, rails 6 (41 pieces)", () => {
    expect([WALL_SIZE, SIGNATURE_SIZE, MAGAZINE_PIECES, RAIL_PIECES]).toEqual([12, 8, 3, 6]);
    expect(WALL_SIZE + SIGNATURE_SIZE + 3 * MAGAZINE_PIECES + 2 * RAIL_PIECES).toBe(41);
  });

  it("default material photos: own strong words first, no silver-elephant brass", () => {
    const pool = [
      { name: "Imperial Wooden Elephant", tags: ["antique silver", "hand carved wood"], thumbnailUrl: "elephant" },
      { name: "Bamboo Ladder", tags: [], thumbnailUrl: "ladder" },
      { name: "Natural Bamboo Pendant Lamp", tags: [], thumbnailUrl: "lamp" },
      { name: "Singing Bowl 650g", tags: [], thumbnailUrl: "bowl" },
      { name: "Cowrie Fringe Wall Medallion", tags: [], thumbnailUrl: "cowrie" },
    ];
    expect(pickMaterialPhoto(pool, "brass-metal")).toBe("bowl");
    expect(pickMaterialPhoto(pool, "bamboo-rope")).toBe("lamp");
    expect(pickMaterialPhoto(pool, "shell-pearl")).toBe("cowrie");
    expect(pickMaterialPhoto(pool, "clay")).toBeNull();
  });

  it("wall columns by count", () => {
    expect(wallColumns(12)).toContain("lg:grid-cols-6");
    expect(wallColumns(8)).toContain("sm:grid-cols-4");
  });
});

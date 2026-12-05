import { describe, expect, it } from "vitest";
import {
  MATERIAL_FAMILIES,
  MATERIAL_KEY,
  MIN_FAMILY_PIECES,
  PAGE_SIZE,
  catalogueHref,
  categoryRank,
  facetCounts,
  listedFamilies,
  materialFamiliesOf,
  matches,
  paginate,
  parseCatalogueQuery,
  priceBandOf,
  sortRows,
  type CatalogueRow,
} from "@/lib/catalogue/filters";

const row = (id: string, over: Partial<CatalogueRow> = {}): CatalogueRow => ({
  id,
  position: 0,
  collectionPosition: null,
  createdAt: 1000,
  price: 2000,
  priceOnEnquiry: false,
  ready: false,
  elementSlugs: [],
  categorySlug: "statues",
  materials: [],
  leadMaterials: [],
  haystack: id,
  ...over,
});

describe("price bands (F-03)", () => {
  it("is half-open [min, max) and keeps enquiry pieces out of the numbers", () => {
    const band = (price: number, priceOnEnquiry = false) => priceBandOf({ price, priceOnEnquiry });
    expect(band(999)).toBe("under-1000");
    expect(band(1000)).toBe("1000-3000");
    expect(band(3000)).toBe("3000-10000");
    expect(band(10000)).toBe("10000-30000");
    expect(band(30000)).toBe("30000-plus");
    expect(band(75000)).toBe("30000-plus");
    expect(band(500, true)).toBe("enquiry");
  });
});

describe("default order (D-44, D-96)", () => {
  it("ranks statues and home objects first and jewellery last", () => {
    expect(categoryRank("statues")).toBeLessThan(categoryRank("home-and-altar"));
    expect(categoryRank("seashell-lamp-covers")).toBeLessThan(categoryRank("dreamcatchers"));
    expect(categoryRank("dreamcatchers")).toBeLessThan(categoryRank("rings"));
    expect(categoryRank("necklace")).toBe(categoryRank("rings"));
  });

  it("sorts by category rank, then position, then newest, then id", () => {
    const rows = [
      row("ring", { categorySlug: "rings" }),
      row("manual", { position: 5, categorySlug: "statues" }),
      row("old-statue", { createdAt: 1 }),
      row("new-statue", { createdAt: 2000 }),
      row("bowl", { categorySlug: "singing-bowls" }),
      row("a-tie"),
      row("b-tie"),
    ];
    // A statue the owner placed at 5 still leads the bowls and the ring.
    expect(sortRows(rows, "default").map((r) => r.id)).toEqual([
      "new-statue",
      "a-tie",
      "b-tie",
      "old-statue",
      "manual",
      "bowl",
      "ring",
    ]);
  });

  it("puts pieces made mainly of the chosen material first, then the usual order", () => {
    const rows = [
      row("statue-with-brass", { materials: ["wood", "brass-metal"], leadMaterials: ["wood"] }),
      row("brass-ring", { categorySlug: "rings", materials: ["brass-metal"], leadMaterials: ["brass-metal"] }),
    ];
    expect(sortRows(rows, "default", false, "brass-metal").map((r) => r.id)).toEqual([
      "brass-ring",
      "statue-with-brass",
    ]);
    // No material filter: the usual order, statues first.
    expect(sortRows(rows, "default").map((r) => r.id)).toEqual(["statue-with-brass", "brass-ring"]);
  });

  it("keeps a collection's curated order", () => {
    const rows = [
      row("b", { collectionPosition: 2 }),
      row("a", { collectionPosition: 1, categorySlug: "rings" }),
    ];
    expect(sortRows(rows, "default", true).map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("sorts prices both ways with enquiry pieces last", () => {
    const rows = [
      row("hidden", { priceOnEnquiry: true, price: 1 }),
      row("mid", { price: 2000 }),
      row("low", { price: 500 }),
      row("high", { price: 9000 }),
    ];
    expect(sortRows(rows, "price_asc").map((r) => r.id)).toEqual(["low", "mid", "high", "hidden"]);
    expect(sortRows(rows, "price_desc").map((r) => r.id)).toEqual(["high", "mid", "low", "hidden"]);
    expect(sortRows([row("o", { createdAt: 1 }), row("n", { createdAt: 5 })], "newest").map((r) => r.id)).toEqual(["n", "o"]);
  });
});

describe("filters and facets", () => {
  const rows = [
    row("a", { elementSlugs: ["wood"], ready: true, categorySlug: "statues", materials: ["wood"] }),
    row("b", { elementSlugs: ["wood", "metal"], categorySlug: "rings", price: 40000 }),
    row("c", { priceOnEnquiry: true, categorySlug: "statues" }),
  ];
  const q = (sp: Record<string, string>) => parseCatalogueQuery(sp);

  it("filters by every facet", () => {
    const ids = (sp: Record<string, string>) => rows.filter((r) => matches(r, q(sp))).map((r) => r.id);
    expect(ids({ category: "statues" })).toEqual(["a", "c"]);
    expect(ids({ element: "metal" })).toEqual(["b"]);
    expect(ids({ price: "30000-plus" })).toEqual(["b"]);
    expect(ids({ price: "enquiry" })).toEqual(["c"]);
    expect(ids({ ready: "1" })).toEqual(["a"]);
    expect(ids({ material: "wood" })).toEqual(["a"]);
    expect(ids({ maxPrice: "5000" })).toEqual(["a"]);
    expect(ids({ search: "B" })).toEqual(["b"]);
  });

  it("counts each facet without its own filter", () => {
    const f = facetCounts(rows, q({ category: "statues", element: "wood" }));
    expect(f.category).toEqual({ statues: 1, rings: 1 }); // element wood, any category
    expect(f.element).toEqual({ wood: 1 }); // statues, any element
    expect(f.ready).toBe(1);
  });

  it("ignores unknown values and keeps legacy URLs working", () => {
    const parsed = q({ element: "fire", price: "x", sort: "bogus", page: "-3", maxPrice: "2500" });
    expect(parsed).toMatchObject({ element: undefined, price: undefined, sort: "default", page: 1, maxPrice: 2500 });
    expect(q({ sort: "newest" }).sort).toBe("newest");
  });
});

describe("URLs", () => {
  it("round-trips, drops defaults and resets the page on a filter change", () => {
    const base = parseCatalogueQuery({ category: "rings", sort: "price_asc", page: "3" });
    expect(catalogueHref("/products", base)).toBe("/products?category=rings&sort=price_asc");
    expect(catalogueHref("/products", base, { page: 3 })).toBe("/products?category=rings&sort=price_asc&page=3");
    expect(catalogueHref("/products", base, { category: undefined, sort: "default" })).toBe("/products");
    expect(catalogueHref("/products", base, { ready: true, price: "enquiry" })).toBe(
      "/products?category=rings&price=enquiry&ready=1&sort=price_asc",
    );
  });
});

describe("pagination", () => {
  it("lists past the old 24 and 48 caps and clamps out-of-range pages", () => {
    const items = Array.from({ length: 349 }, (_, i) => i);
    const last = paginate(items, 99);
    expect(PAGE_SIZE).toBeGreaterThan(24);
    expect(last.pageCount).toBe(Math.ceil(349 / PAGE_SIZE));
    expect(last.page).toBe(last.pageCount);
    expect(paginate(items, 1).items).toHaveLength(PAGE_SIZE);
    expect(
      Array.from({ length: last.pageCount }, (_, i) => paginate(items, i + 1).items).flat(),
    ).toEqual(items);
  });
});

describe("material families (D-106)", () => {
  it("maps a free-text material to its families and shows nothing for no value", () => {
    expect(materialFamiliesOf("Saur wood, brass inlay")).toEqual(["wood", "brass-metal"]);
    expect(materialFamiliesOf("Cowrie shell")).toEqual(["shell-pearl"]);
    expect(materialFamiliesOf(["Bamboo"])).toEqual(["bamboo-rope"]);
    expect(materialFamiliesOf("clay")).toEqual(["clay"]);
    // Compound words count; colour-like and look-alike words do not (WP-08).
    expect(materialFamiliesOf("Seasoned hardwood")).toEqual(["wood"]);
    expect(materialFamiliesOf("Driftwood, brass")).toEqual(["wood", "brass-metal"]);
    expect(materialFamiliesOf("Moonstone, sterling silver")).toEqual(["brass-metal", "stone-crystal"]);
    expect(materialFamiliesOf("Tiger's eye, freshwater pearl")).toEqual(["shell-pearl", "stone-crystal"]);
    // R5-7 (D-117): what fits none of the seven is "other".
    expect(materialFamiliesOf("Polymer clay, glass")).toEqual(["other"]);
    expect(materialFamiliesOf("Coconut shell")).toEqual(["other"]);
    expect(materialFamiliesOf("Coconut-shell, polymer-clay")).toEqual(["other"]);
    expect(materialFamiliesOf("Eggshell-white ceramic")).toEqual(["clay"]);
    expect(materialFamiliesOf("Rhinestones, brass")).toEqual(["brass-metal"]);
    expect(materialFamiliesOf("Natural shell, woven cord")).toEqual(["shell-pearl"]);
    expect(materialFamiliesOf("Cotton, feathers")).toEqual(["textile"]);
    expect(materialFamiliesOf(null)).toEqual([]);
    expect(materialFamiliesOf("  ")).toEqual([]);
  });

  it("has an eighth family, other, for glass, resin, coconut shell and feathers (R5-7, D-117)", () => {
    expect(MATERIAL_FAMILIES).toHaveLength(8);
    expect(MATERIAL_FAMILIES.at(-1)).toBe("other");
    expect(MATERIAL_KEY.other).toBe("other");
    for (const m of ["Glass seed beads", "Glass beads", "Resin", "Coconut shell", "Feathers", "Glass", "Polymer clay, glass"])
      expect(materialFamiliesOf(m), m).toEqual(["other"]);
    // Only for what fits none of the seven: cotton with glass beads is textile, glass with pearl is pearl.
    expect(materialFamiliesOf("Cotton, glass beads")).toEqual(["textile"]);
    expect(materialFamiliesOf("Glass beads, freshwater pearl")).toEqual(["shell-pearl"]);
    expect(materialFamiliesOf("other")).toEqual(["other"]);
    // Gemstone beads stay stone.
    expect(materialFamiliesOf("Amethyst beads")).toEqual(["stone-crystal"]);
    expect(parseCatalogueQuery({ material: "other" }).material).toBe("other");
  });

  it("lists a family in the menus only from 5 published pieces (R5-8, D-118)", () => {
    expect(MIN_FAMILY_PIECES).toBe(5);
    expect(listedFamilies({})).toEqual([]);
    expect(listedFamilies({ wood: 121, "brass-metal": 5, "shell-pearl": 4, clay: 1, other: 29 })).toEqual([
      "wood",
      "brass-metal",
      "other",
    ]);
  });
});

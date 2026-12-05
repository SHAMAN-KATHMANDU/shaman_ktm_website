// Pure listing logic for /products, /categories/[slug] and /collections/[slug]
// (WP-03). No database, no React: URL parsing and building, price bands,
// material families, filtering, ordering and facet counts. The server side
// (lib/api/server/catalogue.ts) maps Prisma rows to CatalogueRow and calls in.

import type { ElementSlug } from "@/lib/api/types";

export const PAGE_SIZE = 36;

export const ELEMENT_SLUGS: readonly ElementSlug[] = [
  "metal",
  "earth",
  "wood",
  "plant",
  "water",
  "air",
];

// F-03 bands, half-open [min, max): checked against the live catalogue, where
// this convention gives 54 / 106 / 60 / 47 / 21 against F-03's 55 / 106 / 60 /
// 47 / 21. Price-on-enquiry pieces never count in a numeric band.
export const PRICE_BANDS = [
  { key: "under-1000", min: 0, max: 1000 },
  { key: "1000-3000", min: 1000, max: 3000 },
  { key: "3000-10000", min: 3000, max: 10000 },
  { key: "10000-30000", min: 10000, max: 30000 },
  { key: "30000-plus", min: 30000, max: Infinity },
  { key: "enquiry", min: 0, max: 0 },
] as const;
export type PriceBandKey = (typeof PRICE_BANDS)[number]["key"];

// D-106, plus an eighth family "other" (R5-7, D-117) for glass beads, resin,
// coconut shell and the like. Matched against Product.material (WP-05); until a
// product has a value none of these show up and the control stays hidden.
export const MATERIAL_FAMILIES = [
  "wood",
  "brass-metal",
  "shell-pearl",
  "stone-crystal",
  "bamboo-rope",
  "textile",
  "clay",
  "other",
] as const;
export type MaterialFamily = (typeof MATERIAL_FAMILIES)[number];

/** Dictionary key of a family under `filters.materials` and `filters.materialLines`. */
export const MATERIAL_KEY = {
  wood: "wood",
  "brass-metal": "brassMetal",
  "shell-pearl": "shellPearl",
  "stone-crystal": "stoneCrystal",
  "bamboo-rope": "bambooRope",
  textile: "textile",
  clay: "clay",
  other: "other",
} as const satisfies Record<MaterialFamily, string>;

/** R5-8 (D-118): the Shop panel and the phone menu list a family only from this many published pieces. */
export const MIN_FAMILY_PIECES = 5;

/** Families the menus list: at least MIN_FAMILY_PIECES published pieces, in the families' own order. */
export function listedFamilies(counts: Readonly<Record<string, number>>): MaterialFamily[] {
  return MATERIAL_FAMILIES.filter((f) => (counts[f] ?? 0) >= MIN_FAMILY_PIECES);
}

// Words are matched in the Material text only, never in names or tags. Compound
// words count ("hardwood", "driftwood", "gemstone", "moonstone"). Colour words
// (gold, silver-tone, turquoise glass) are the proposal's job to leave out of
// the Material text; "polymer clay" and "coconut shell" are not clay or shell.
const FAMILY_WORDS: Record<MaterialFamily, RegExp> = {
  wood: /\b(\w*wood\w*|saur|teak\w*|rosewood|sheesham|walnut|mango|timber|acacia)\b/i,
  "brass-metal": /\b(brass|bronze|copper|metal|silver|steel|iron|alloy|plated|plating|wire)\b/i,
  "shell-pearl": /(?<!coconut[ -])\b(?!eggshell)(\w*shell\w*|cowrie|conch|pearls?|capiz|abalone|nacre)\b/i,
  "stone-crystal":
    /\b(?!rhinestone)(\w*stones?|gem\w*|crystals?|quartz|agate|jade|onyx|jasper|obsidian|turquoise|lapis|carnelian|citrine|amethyst|aventurine|howlite|prehnite|chalcedony|sodalite|topaz|spinel|garnet|ruby|sapphire|emerald|aquamarine|fluorite|flourite|diopside|hematite|opal|tourmaline|labradorite|malachite|marble|granite|slate|tiger'?s'? eye)\b/i,
  "bamboo-rope": /\b(bamboo|rattan|cane|wicker|rope|jute|raffia|hemp|sisal|seagrass|hyacinth)\b/i,
  textile: /\b(cotton|silk|wool|cloth|textile|felt|fabric|yak|linen)\b/i,
  clay: /(?<!polymer[ -])\b(clay|terracotta|ceramic|pottery|porcelain)\b/i,
  // Glass (beads), resin, coconut shell, polymer clay and feathers. Used only when
  // none of the other seven matches (see materialFamiliesOf).
  other: /\b(glass|resin|coconut|polymer|feathers?)\b/i,
};

/**
 * Families a free-text Material value belongs to (a piece can span several).
 * "other" is only for a value that fits none of the seven (D-117): glass,
 * resin, coconut shell, feathers. Cotton with feathers is textile, not other.
 */
export function materialFamiliesOf(
  value: string | string[] | null | undefined,
): MaterialFamily[] {
  const text = Array.isArray(value) ? value.join(" ") : (value ?? "");
  if (!text.trim()) return [];
  const hit = (f: MaterialFamily) => text.trim().toLowerCase() === f || FAMILY_WORDS[f].test(text);
  const named = MATERIAL_FAMILIES.filter((f) => f !== "other" && hit(f));
  return named.length ? named : hit("other") ? ["other"] : [];
}

// D-44: statues and home objects lead, jewellery comes last.
const LEAD_CATEGORIES = [
  "statues",
  "wooden-sculptors",
  "home-and-altar",
  "furniture",
  "wall-decor",
  "table-decor",
  "mirrors",
  "boxes-and-storage",
  "lamp-covers",
  "seashell-lamp-covers",
];
const JEWELLERY_CATEGORIES = ["rings", "bracelets", "earrings", "necklace"];

export function categoryRank(slug: string | null | undefined): number {
  const lead = LEAD_CATEGORIES.indexOf(slug ?? "");
  if (lead >= 0) return lead;
  return JEWELLERY_CATEGORIES.includes(slug ?? "") ? 1000 : 100;
}

export const SORTS = ["newest", "price_asc", "price_desc"] as const;
export type CatalogueSort = "default" | (typeof SORTS)[number];

export interface CatalogueQuery {
  category?: string;
  element?: ElementSlug;
  price?: PriceBandKey;
  ready: boolean;
  material?: MaterialFamily;
  sort: CatalogueSort;
  page: number;
  search?: string;
  /** Legacy `?maxPrice=` links; never emitted, still honoured. */
  maxPrice?: number;
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseCatalogueQuery(sp: Params): CatalogueQuery {
  const element = first(sp.element);
  const price = first(sp.price);
  const material = first(sp.material);
  const sort = first(sp.sort);
  const maxPrice = Number(first(sp.maxPrice));
  const page = Number(first(sp.page));
  return {
    category: first(sp.category) || undefined,
    element: ELEMENT_SLUGS.find((e) => e === element),
    price: PRICE_BANDS.find((b) => b.key === price)?.key,
    ready: first(sp.ready) === "1",
    material: MATERIAL_FAMILIES.find((m) => m === material),
    sort: SORTS.find((s) => s === sort) ?? "default",
    page: Number.isInteger(page) && page > 1 ? page : 1,
    search: first(sp.search)?.trim() || undefined,
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
  };
}

export type FilterKey = "category" | "element" | "price" | "ready" | "material";

/** `basePath?…` for a query with `patch` applied. A filter change resets the page. */
export function catalogueHref(
  basePath: string,
  q: CatalogueQuery,
  patch: Partial<CatalogueQuery> = {},
): string {
  const next = { ...q, ...patch };
  if (!("page" in patch)) next.page = 1;
  const p = new URLSearchParams();
  if (next.search) p.set("search", next.search);
  if (next.category) p.set("category", next.category);
  if (next.element) p.set("element", next.element);
  if (next.price) p.set("price", next.price);
  if (next.material) p.set("material", next.material);
  if (next.ready) p.set("ready", "1");
  if (next.maxPrice) p.set("maxPrice", String(next.maxPrice));
  if (next.sort !== "default") p.set("sort", next.sort);
  if (next.page > 1) p.set("page", String(next.page));
  const qs = p.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export interface CatalogueRow {
  id: string;
  position: number;
  /** Position inside the scoped collection; null outside collection pages. */
  collectionPosition: number | null;
  createdAt: number;
  price: number;
  priceOnEnquiry: boolean;
  /** Online stock above zero (D-85: an untracked count is not ready). */
  ready: boolean;
  elementSlugs: string[];
  categorySlug: string;
  materials: MaterialFamily[];
  /** Families of the first-named material, the piece's main one (brand voice: most important first). */
  leadMaterials: MaterialFamily[];
  /** Lower-cased names and tags, for `?search=`. */
  haystack: string;
}

export function priceBandOf(row: Pick<CatalogueRow, "price" | "priceOnEnquiry">): PriceBandKey {
  if (row.priceOnEnquiry) return "enquiry";
  return (PRICE_BANDS.find((b) => b.key !== "enquiry" && row.price >= b.min && row.price < b.max) ??
    PRICE_BANDS[4]).key;
}

/** Does the row pass the query? `omit` skips one filter (used for facet counts). */
export function matches(row: CatalogueRow, q: CatalogueQuery, omit?: FilterKey): boolean {
  if (q.search && !row.haystack.includes(q.search.toLowerCase())) return false;
  if (q.maxPrice && (row.priceOnEnquiry || row.price > q.maxPrice)) return false;
  if (omit !== "category" && q.category && row.categorySlug !== q.category) return false;
  if (omit !== "element" && q.element && !row.elementSlugs.includes(q.element)) return false;
  if (omit !== "price" && q.price && priceBandOf(row) !== q.price) return false;
  if (omit !== "ready" && q.ready && !row.ready) return false;
  if (omit !== "material" && q.material && !row.materials.includes(q.material)) return false;
  return true;
}

/** Stable order. `collection` keeps the curated order of a collection page. */
export function sortRows(
  rows: CatalogueRow[],
  sort: CatalogueSort,
  collection = false,
  /** Active material filter: in the default order, pieces made mainly of it come first. */
  lead?: MaterialFamily,
): CatalogueRow[] {
  const byNewest = (a: CatalogueRow, b: CatalogueRow) => b.createdAt - a.createdAt;
  const byId = (a: CatalogueRow, b: CatalogueRow) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const cmp = (a: CatalogueRow, b: CatalogueRow): number => {
    if (sort === "newest") return byNewest(a, b) || byId(a, b);
    if (sort === "price_asc" || sort === "price_desc") {
      // Hidden prices sort last in both directions.
      if (a.priceOnEnquiry !== b.priceOnEnquiry) return a.priceOnEnquiry ? 1 : -1;
      const d = sort === "price_asc" ? a.price - b.price : b.price - a.price;
      return d || byNewest(a, b) || byId(a, b);
    }
    if (collection) {
      return (
        (a.collectionPosition ?? 0) - (b.collectionPosition ?? 0) || byNewest(a, b) || byId(a, b)
      );
    }
    // D-44 first, then the owner's manual position inside each group. Position
    // 0 is the column default, so ranking by position first would sink any
    // piece the owner positions below every untouched one. shortcut: when
    // drag-to-sort ships (D-96) and every piece has a deliberate position,
    // move position back in front of the category rank.
    return (
      (lead ? Number(!a.leadMaterials.includes(lead)) - Number(!b.leadMaterials.includes(lead)) : 0) ||
      categoryRank(a.categorySlug) - categoryRank(b.categorySlug) ||
      a.position - b.position ||
      byNewest(a, b) ||
      byId(a, b)
    );
  };
  return [...rows].sort(cmp);
}

export interface CatalogueFacets {
  category: Record<string, number>;
  element: Record<string, number>;
  price: Record<string, number>;
  material: Record<string, number>;
  ready: number;
}

/** Option counts, each computed with every filter except its own. */
export function facetCounts(rows: CatalogueRow[], q: CatalogueQuery): CatalogueFacets {
  const f: CatalogueFacets = { category: {}, element: {}, price: {}, material: {}, ready: 0 };
  const bump = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
  for (const r of rows) {
    if (matches(r, q, "category")) bump(f.category, r.categorySlug);
    if (matches(r, q, "element")) r.elementSlugs.forEach((e) => bump(f.element, e));
    if (matches(r, q, "price")) bump(f.price, priceBandOf(r));
    if (matches(r, q, "material")) r.materials.forEach((m) => bump(f.material, m));
    if (matches(r, q, "ready") && r.ready) f.ready++;
  }
  return f;
}

export function paginate<T>(items: T[], page: number, size = PAGE_SIZE) {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  return { items: items.slice((current - 1) * size, current * size), page: current, pageCount };
}

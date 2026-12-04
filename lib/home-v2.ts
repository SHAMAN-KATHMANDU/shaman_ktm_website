// Pure logic for the WP-04 homepage: which text, which pieces, which columns.
// No database and no React, so the rules are unit tested (test/lib/home-v2.test.ts).

import type { Locale } from "@/lib/i18n/locale";
import { materialFamiliesOf, type MaterialFamily } from "@/lib/catalogue/filters";

/** The three magazine blocks in page order, and the collection each falls back to. */
export const MAGAZINE_DEFAULTS = [
  { key: "magazineA", collectionSlug: "ganesha-wooden-statues" },
  { key: "magazineB", collectionSlug: "the-furniture-room" },
  { key: "magazineC", collectionSlug: "gem-rings" },
] as const;
export type MagazineKey = (typeof MAGAZINE_DEFAULTS)[number]["key"];

/** Material panels shown when none is configured (D-46), with their drafted copy keys. */
export const MATERIAL_DEFAULTS: readonly {
  family: MaterialFamily;
  key: "materialWood" | "materialBrassMetal" | "materialShellPearl" | "materialBambooRope";
}[] = [
  { family: "wood", key: "materialWood" },
  { family: "brass-metal", key: "materialBrassMetal" },
  { family: "shell-pearl", key: "materialShellPearl" },
  { family: "bamboo-rope", key: "materialBambooRope" },
];

export const GIFTS_COLLECTION_SLUG = "gifts-under-npr-3000";

export const WALL_SIZE = 12;
export const SIGNATURE_SIZE = 8;
export const MAGAZINE_PIECES = 4;
/** New arrivals: pieces created in this many days, at least MIN and at most MAX of them. */
export const NEW_DAYS = 30;
export const NEW_MIN = 8;
export const NEW_MAX = 12;

/**
 * English or Nepali text for a block. On /ne a Nepali twin wins, then the
 * English text (the site-wide `ne || en` fallback), then the drafted default.
 */
export function blockText(
  en: string | null | undefined,
  ne: string | null | undefined,
  locale: Locale,
  fallback: string,
): string {
  const e = en?.trim() || "";
  const n = ne?.trim() || "";
  return (locale === "ne" ? n || e : e) || fallback;
}

/** Keep the first occurrence of each id. */
export function uniqueById<T extends { id: string }>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

/**
 * `n` items from `list`, preferring ones not in `used`; if fewer than `n` are
 * unseen the seen ones fill the rest in list order, so a block is never short.
 */
export function takeUnseen<T extends { id: string }>(
  list: readonly T[],
  used: ReadonlySet<string>,
  n: number,
): T[] {
  const fresh = list.filter((i) => !used.has(i.id));
  if (fresh.length >= n) return fresh.slice(0, n);
  const picked = new Set(fresh.map((i) => i.id));
  return [...fresh, ...list.filter((i) => !picked.has(i.id))].slice(0, n);
}

/**
 * Wall and signature lists. A configured list is used in its order (pieces
 * that are no longer published drop out; the wall is topped up to 8 from the
 * shop's default order so the hero is never thin). Unconfigured, the wall is
 * the shop's first 12 and the signature list the next 8 not already on the wall.
 */
export function resolveWallAndSignature<T extends { id: string }>(
  defaultOrder: readonly T[],
  wall: readonly T[],
  signature: readonly T[],
): { wall: T[]; signature: T[] } {
  const w = uniqueById(wall).slice(0, WALL_SIZE);
  const finalWall =
    w.length === 0
      ? defaultOrder.slice(0, WALL_SIZE)
      : w.length < 8
        ? [...w, ...defaultOrder.filter((p) => !w.some((x) => x.id === p.id))].slice(0, 8)
        : w;
  const onWall = new Set(finalWall.map((p) => p.id));
  const s = uniqueById(signature).slice(0, SIGNATURE_SIZE);
  const finalSignature =
    s.length === SIGNATURE_SIZE
      ? s
      : defaultOrder.filter((p) => !onWall.has(p.id)).slice(0, SIGNATURE_SIZE);
  return { wall: finalWall, signature: finalSignature };
}

/**
 * New arrivals: pieces created in the last 30 days (newest first, at most 12);
 * with fewer than 8 of those, the 8 newest overall. `rows` is newest first.
 */
export function pickNewArrivals<T extends { createdAt: string }>(
  rows: readonly T[],
  now: number,
): T[] {
  const since = now - NEW_DAYS * 86_400_000;
  const recent = rows.filter((r) => new Date(r.createdAt).getTime() >= since);
  return recent.length >= NEW_MIN ? recent.slice(0, NEW_MAX) : rows.slice(0, NEW_MIN);
}

/** Grid classes for the wall by piece count: three, four or six across, never a ragged last row if avoidable. */
export function wallColumns(n: number): string {
  if (n >= 12 && n % 6 === 0) return "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6";
  if (n % 4 === 0) return "grid-cols-2 sm:grid-cols-4";
  if (n % 3 === 0) return "grid-cols-3 sm:grid-cols-3 lg:grid-cols-5";
  return "grid-cols-2 sm:grid-cols-4";
}

// Default photo for a material panel with none of its own. Looser word matching
// picked a wooden elephant (tags "antique silver") for brass, so each family
// tries its own strong words first, in order, and only then the family match.
const PHOTO_PREFS: Partial<Record<MaterialFamily, RegExp[]>> = {
  wood: [/\bsaur\b|\bganesha\b/i, /\bwood(en)?\b/i],
  "brass-metal": [/singing bowl/i, /\bbrass\b/i],
  "shell-pearl": [/\bcowrie\b/i, /\bshell\b/i],
  "bamboo-rope": [/bamboo[^,]*(lamp|light)|(lamp|light)[^,]*bamboo/i, /\bbamboo\b/i],
};

/** `pool` is in the shop's order (statues and home objects first). */
export function pickMaterialPhoto(
  pool: readonly { name: string; tags: readonly string[]; thumbnailUrl: string | null }[],
  family: string,
): string | null {
  const text = (p: { name: string; tags: readonly string[] }) => `${p.name} ${p.tags.join(" ")}`;
  for (const re of PHOTO_PREFS[family as MaterialFamily] ?? []) {
    const hit = pool.find((p) => p.thumbnailUrl && re.test(text(p)));
    if (hit) return hit.thumbnailUrl;
  }
  return (
    pool.find((p) => p.thumbnailUrl && materialFamiliesOf(text(p)).some((f) => f === family))?.thumbnailUrl ?? null
  );
}

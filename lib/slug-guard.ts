// A real HTTP 404 for an unknown /products/<slug>, /collections/<slug> or
// /categories/<slug>. app/loading.tsx makes every page stream, so a page-level
// notFound() can only send a 200 with a noindex tag (Next docs, "Status Codes").
// The proxy asks this before the page starts rendering.
//
// WP-12: the proxy runs on every storefront request, so the answer is
// remembered. A slug that exists is kept for 5 minutes, one that does not for
// 10 seconds, so a flood of made-up URLs costs at most one lookup per slug per
// 10 seconds. Every admin or MCP save calls clearSlugGuard() (via bumpTags), so
// a product published a moment ago never meets a stale "missing". The map lives
// on globalThis and the lookup uses the shared Prisma client (lib/db.ts), so
// the proxy bundle opens no pool of its own. Any database error counts as
// "exists" and is not remembered, so an outage never turns real pages into 404s.

import { prisma } from "@/lib/db";

export type GuardedKind = "products" | "collections" | "categories";

const FOUND_MS = 5 * 60_000;
const MISSING_MS = 10_000;
const MAX_ENTRIES = 2_000;

type Store = Map<string, { found: boolean; until: number }>;
const g = globalThis as unknown as { __slugGuard?: Store };
const store = (): Store => (g.__slugGuard ??= new Map());

/** Forget every remembered answer. Called on each content save. */
export function clearSlugGuard(): void {
  g.__slugGuard?.clear();
}

/** The kind and slug when `path` (locale already stripped) is exactly /<kind>/<slug>. */
export function guardedSlug(path: string): { kind: GuardedKind; slug: string } | null {
  const m = path.match(/^\/(products|collections|categories)\/([^/]+)\/?$/);
  if (!m) return null;
  try {
    return { kind: m[1] as GuardedKind, slug: decodeURIComponent(m[2]) };
  } catch {
    // Malformed percent-encoding can match no slug: keep the raw segment so the lookup misses and the guard answers 404.
    return { kind: m[1] as GuardedKind, slug: m[2] };
  }
}

async function lookup(kind: GuardedKind, slug: string): Promise<boolean> {
  const row =
    kind === "products"
      ? // The same test the page uses (getProduct): published, by id or slug.
        await prisma.product.findFirst({
          where: { status: "published", OR: [{ id: slug }, { slug }] },
          select: { id: true },
        })
      : kind === "collections"
        ? await prisma.collection.findUnique({ where: { slug }, select: { id: true } })
        : await prisma.category.findUnique({ where: { slug }, select: { id: true } });
  return row !== null;
}

export async function slugExists(kind: GuardedKind, slug: string): Promise<boolean> {
  const key = `${kind}:${slug}`;
  const memo = store();
  const hit = memo.get(key);
  if (hit && hit.until > Date.now()) return hit.found;
  try {
    const found = await lookup(kind, slug);
    if (memo.size >= MAX_ENTRIES) memo.clear();
    memo.set(key, { found, until: Date.now() + (found ? FOUND_MS : MISSING_MS) });
    return found;
  } catch {
    return true;
  }
}

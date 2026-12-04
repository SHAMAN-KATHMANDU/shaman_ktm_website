// A real HTTP 404 for an unknown /collections/<slug> or /categories/<slug>.
// app/loading.tsx makes every page stream, so a page-level notFound() can only
// send a 200 with a noindex tag (Next docs, "Status Codes"). The proxy asks
// this before the page starts rendering. One indexed lookup per request; any
// database error counts as "exists", so an outage never turns real pages into 404s.

import { prisma } from "@/lib/db";

export type GuardedKind = "collections" | "categories";

/** The kind and slug when `path` (locale already stripped) is exactly /<kind>/<slug>. */
export function guardedSlug(path: string): { kind: GuardedKind; slug: string } | null {
  const m = path.match(/^\/(collections|categories)\/([^/]+)\/?$/);
  if (!m) return null;
  try {
    return { kind: m[1] as GuardedKind, slug: decodeURIComponent(m[2]) };
  } catch {
    // Malformed percent-encoding can match no slug: keep the raw segment so the lookup misses and the guard answers 404.
    return { kind: m[1] as GuardedKind, slug: m[2] };
  }
}

export async function slugExists(kind: GuardedKind, slug: string): Promise<boolean> {
  try {
    const row =
      kind === "collections"
        ? await prisma.collection.findUnique({ where: { slug }, select: { id: true } })
        : await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    return row !== null;
  } catch {
    return true;
  }
}

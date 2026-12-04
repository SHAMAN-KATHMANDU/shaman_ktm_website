import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { collectionFromRow, resolveI18nField, resolveNullable } from "./dto";
import { CACHE_TAGS } from "./tags";
import type { Collection, CollectionSummary } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/locale";
import { ONLINE_STOCK_LEVEL_SELECT } from "@/lib/stock/constants";

export async function getCollection(
  slug: string,
  locale: Locale = "en",
  limit = 24,
): Promise<Collection | null> {
  const row = await prisma.collection.findUnique({
    where: { slug },
    include: {
      products: {
        where: { product: { status: "published" } },
        orderBy: { position: "asc" },
        take: Math.min(100, Math.max(1, Math.trunc(limit) || 24)),
        include: {
          product: {
            include: {
              variations: { include: { stockLevels: ONLINE_STOCK_LEVEL_SELECT } },
            },
          },
        },
      },
    },
  });
  return row ? collectionFromRow(row, locale) : null;
}

// Read-only list for the Shop panel and collection pages. Counts only what the
// storefront can show; a collection with no published product is left out.
// Locale is a function argument so it joins the cache key.
export const listCollections = unstable_cache(
  async (locale: Locale = "en"): Promise<CollectionSummary[]> => {
    const rows = await prisma.collection.findMany({
      orderBy: [{ position: "asc" }, { title: "asc" }],
      include: {
        _count: {
          select: { products: { where: { product: { status: "published" } } } },
        },
      },
    });
    return rows
      .filter((r) => r._count.products > 0)
      .map((r) => ({
        slug: r.slug,
        title: resolveI18nField(r as Record<string, unknown>, "title", locale),
        subtitle: resolveNullable(r as Record<string, unknown>, "subtitle", locale),
        heroImageUrl: r.heroImageUrl,
        productCount: r._count.products,
      }));
  },
  ["public-collections"],
  { tags: [CACHE_TAGS.collections], revalidate: 60 },
);

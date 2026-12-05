import { findCollectionBySlug, mockCollections } from "@/data/mock/collections";
import type { Collection, CollectionSummary } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/locale";

export async function getCollection(slug: string, locale: Locale = "en"): Promise<Collection> {
  const found = findCollectionBySlug(slug);
  if (!found) throw new Error(`Collection not found: ${slug}`);
  return found;
}

export async function listCollections(): Promise<CollectionSummary[]> {
  return mockCollections
    .filter((c) => c.products.length > 0)
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      subtitle: c.subtitle,
      heroImageUrl: null,
      productCount: c.products.length,
    }));
}

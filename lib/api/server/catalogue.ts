// Listing reads for /products, /categories/[slug] and /collections/[slug].
//
// shortcut: one light row per published product in scope (about 350 today) is
// filtered, ordered and counted in memory, because Prisma cannot order by a
// category rank (D-44) and the facet counts need every row. Only the page's
// own products are then loaded in full. Move to SQL (or a cached index,
// D-112) if the catalogue grows past a few thousand rows.

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { productSummaryFromRow } from "./dto";
import { SUMMARY_INCLUDE } from "./products";
import { ONLINE_STOCK_LEVEL_SELECT, onlineStockOf } from "@/lib/stock/constants";
import {
  facetCounts,
  matches,
  materialFamiliesOf,
  paginate,
  sortRows,
  type CatalogueFacets,
  type CatalogueQuery,
  type CatalogueRow,
} from "@/lib/catalogue/filters";
import type { ProductSummary } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/locale";

export interface CatalogueScope {
  category?: string;
  collection?: string;
}

export interface CatalogueResult {
  products: ProductSummary[];
  total: number;
  page: number;
  pageCount: number;
  facets: CatalogueFacets;
  /** True once any product in scope has a Material value (WP-05 adds the field). */
  hasMaterials: boolean;
}

// The Material column lands in WP-05. Read it only when the generated client
// knows it, so this file needs no change then.
const HAS_MATERIAL = "material" in Prisma.ProductScalarFieldEnum;

export async function listCatalogue(
  scope: CatalogueScope,
  q: CatalogueQuery,
  locale: Locale = "en",
): Promise<CatalogueResult> {
  const collection = scope.collection ?? null;
  const where: Prisma.ProductWhereInput = { status: "published" };
  if (scope.category) where.category = { slug: scope.category };
  if (collection) where.collectionLinks = { some: { collection: { slug: collection } } };

  const select = {
    id: true,
    name: true,
    nameNe: true,
    tags: true,
    position: true,
    createdAt: true,
    price: true,
    priceOnEnquiry: true,
    stockQuantity: true,
    elementSlugs: true,
    category: { select: { slug: true } },
    variations: {
      where: { active: true },
      select: { stockLevels: ONLINE_STOCK_LEVEL_SELECT },
    },
    ...(collection
      ? {
          collectionLinks: {
            where: { collection: { slug: collection } },
            select: { position: true },
          },
        }
      : {}),
    ...(HAS_MATERIAL ? { material: true } : {}),
  } satisfies Prisma.ProductSelect;

  const light = await prisma.product.findMany({ where, select });

  const rows: CatalogueRow[] = light.map((r) => {
    const extra = r as typeof r & {
      material?: string | string[] | null;
      collectionLinks?: { position: number }[];
    };
    return {
      id: r.id,
      position: r.position,
      collectionPosition: extra.collectionLinks?.[0]?.position ?? null,
      createdAt: r.createdAt.getTime(),
      price: r.price,
      priceOnEnquiry: r.priceOnEnquiry,
      // Variant products: any active variation with Online stock. Others: the
      // product-level count; null (untracked) is not ready (D-85).
      ready:
        r.variations.length > 0
          ? r.variations.some((v) => onlineStockOf(v) > 0)
          : (r.stockQuantity ?? 0) > 0,
      elementSlugs: r.elementSlugs,
      categorySlug: r.category?.slug ?? "",
      materials: materialFamiliesOf(extra.material),
      haystack: [r.name, r.nameNe ?? "", ...r.tags].join(" ").toLowerCase(),
    };
  });

  const ordered = sortRows(
    rows.filter((r) => matches(r, q)),
    q.sort,
    collection !== null,
  );
  const { items, page, pageCount } = paginate(ordered, q.page);

  const full = items.length
    ? await prisma.product.findMany({
        where: { id: { in: items.map((r) => r.id) } },
        include: SUMMARY_INCLUDE,
      })
    : [];
  const byId = new Map(full.map((p) => [p.id, p]));

  return {
    products: items.flatMap((r) => {
      const row = byId.get(r.id);
      return row ? [productSummaryFromRow(row, locale)] : [];
    }),
    total: ordered.length,
    page,
    pageCount,
    facets: facetCounts(rows, q),
    hasMaterials: rows.some((r) => r.materials.length > 0),
  };
}

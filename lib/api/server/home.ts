// Everything the WP-04 homepage shows, resolved from HomepageConfig in one
// cached read (D-112: tag-based revalidation, refreshed on every save).
//
// Each section is loaded on its own and fails on its own: one bad query leaves
// that section empty (the page hides it) instead of blanking the homepage.
// Empty config fields fall back as spec 3.5 says: the wall is the shop's first
// 12 in default order, the signature list the next 8, magazine blocks come from
// their collections, material panels from the drafted copy.

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { productSummaryFromRow, blogPostSummaryFromRow, resolveI18nField } from "./dto";
import { SUMMARY_INCLUDE } from "./products";
import { listCatalogue } from "./catalogue";
import { listCollections } from "./collections";
import { listServices } from "./services";
import { listShowrooms } from "./showrooms";
import { getHomepageConfig } from "./homepage";
import { CACHE_TAGS } from "./tags";
import { categoryRank, parseCatalogueQuery } from "@/lib/catalogue/filters";
import { coverSrc } from "@/lib/cover-src";
import { env } from "@/lib/env";
import {
  GIFTS_COLLECTION_SLUG,
  MAGAZINE_DEFAULTS,
  MAGAZINE_PIECES,
  MATERIAL_DEFAULTS,
  NEW_MAX,
  pickMaterialPhoto,
  pickNewArrivals,
  resolveWallAndSignature,
  interleaveUnseen,
  uniqueById,
  type MagazineKey,
} from "@/lib/home-v2";
import type {
  BlogPostSummary,
  CollectionSummary,
  ProductSummary,
  Service,
  Showroom,
} from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/locale";

export interface HomeMagazine {
  key: MagazineKey;
  /** Config text for this locale, or "" to use the drafted copy in the dictionary. */
  heading: string;
  text: string;
  imageUrl: string | null;
  /** Where "View the collection" goes; null for a block of picked products. */
  collectionSlug: string | null;
  products: ProductSummary[];
}

export interface HomeMaterial {
  family: string;
  heading: string;
  text: string;
  imageUrl: string | null;
  /** True when heading and text are drafted defaults the dictionary supplies. */
  defaultKey: string | null;
  /** The shop has pieces for this family, so the panel can link to them. */
  linked: boolean;
}

export interface HomeData {
  wall: ProductSummary[];
  signature: ProductSummary[];
  magazines: HomeMagazine[];
  collections: CollectionSummary[];
  materials: HomeMaterial[];
  newArrivals: ProductSummary[];
  services: Service[];
  gifts: { slug: string; title: string; products: ProductSummary[] } | null;
  showrooms: Showroom[];
  stories: BlogPostSummary[];
}

// next/image refuses a photo on a host that next.config does not list (the
// bucket); one such thumbnail exists in the catalogue. Do not pick it as a default.
const IMAGE_HOST = (() => {
  try {
    return new URL(process.env.S3_PUBLIC_BASE ?? "").hostname;
  } catch {
    return "ims-shaman-photos.s3.ap-south-1.amazonaws.com";
  }
})();
const imageOk = (u: string | null) => {
  if (!u) return false;
  if (u.startsWith("/")) return true;
  try {
    return new URL(u).hostname === IMAGE_HOST;
  } catch {
    return false;
  }
};

async function section<T>(fallback: T, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    // A broken section drops out of the page; say so in the server log.
    console.error("[home] section failed", err);
    return fallback;
  }
}

async function summariesByIds(ids: string[], locale: Locale): Promise<ProductSummary[]> {
  if (ids.length === 0) return [];
  const rows = await prisma.product.findMany({
    where: { id: { in: ids }, status: "published" },
    include: SUMMARY_INCLUDE,
  });
  // Keep the curator's order; ids that are no longer published drop out.
  return ids.flatMap((id) => {
    const r = rows.find((x) => x.id === id);
    return r ? [productSummaryFromRow(r, locale)] : [];
  });
}

async function collectionWithPieces(slug: string, locale: Locale, take: number) {
  const row = await prisma.collection.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      titleNe: true,
      heroImageUrl: true,
      products: {
        where: { product: { status: "published" } },
        orderBy: { position: "asc" },
        take,
        include: { product: { include: SUMMARY_INCLUDE } },
      },
    },
  });
  if (!row) return null;
  return {
    slug: row.slug,
    title: resolveI18nField(row as Record<string, unknown>, "title", locale),
    heroImageUrl: row.heroImageUrl,
    products: row.products.map((cp) => productSummaryFromRow(cp.product, locale)),
  };
}

async function load(locale: Locale): Promise<HomeData> {
  const cfg = await getHomepageConfig();

  const [shop, wallCfg, signatureCfg] = await Promise.all([
    section({ products: [] as ProductSummary[], materialCounts: {} as Record<string, number> }, async () => {
      const r = await listCatalogue({}, parseCatalogueQuery({}), locale);
      return { products: r.products, materialCounts: r.facets.material };
    }),
    section([] as ProductSummary[], () => summariesByIds(cfg.wallProductIds ?? [], locale)),
    section([] as ProductSummary[], () => summariesByIds(cfg.signatureProductIds ?? [], locale)),
  ]);
  const { wall, signature } = resolveWallAndSignature(shop.products, wallCfg, signatureCfg);
  const used = new Set([...wall, ...signature].map((p) => p.id));

  // Magazine blocks: configured picks or the block's collection (next 4 pieces
  // not already shown above), config text for this locale, config image or the
  // collection cover or the first piece's photo.
  const magazines: HomeMagazine[] = [];
  for (let i = 0; i < MAGAZINE_DEFAULTS.length; i++) {
    const def = MAGAZINE_DEFAULTS[i];
    const c = cfg.magazineBlocks?.[i];
    const picked = c?.productIds?.length ? c.productIds : null;
    // A configured collection shows alone; the default draws across the block's collections.
    const slug = picked ? null : c?.collectionSlug || def.collectionSlug;
    const slugs: readonly string[] = c?.collectionSlug ? [c.collectionSlug] : def.slugs;
    const block = await section<HomeMagazine | null>(null, async () => {
      let products: ProductSummary[] = [];
      let cover: string | null = null;
      if (picked) {
        products = (await summariesByIds(picked, locale)).slice(0, MAGAZINE_PIECES);
      } else if (slug) {
        const cols = await Promise.all(slugs.map((sl) => collectionWithPieces(sl, locale, 24)));
        cover = cols.find((x) => x?.slug === slug)?.heroImageUrl ?? null;
        products = interleaveUnseen(
          cols.map((x) => x?.products ?? []),
          used,
          MAGAZINE_PIECES,
        );
      }
      products.forEach((p) => used.add(p.id));
      const en = (k: "heading" | "text") => c?.[k]?.trim() || "";
      const ne = (k: "headingNe" | "textNe") => c?.[k]?.trim() || "";
      return {
        key: def.key,
        heading: locale === "ne" ? ne("headingNe") || en("heading") : en("heading"),
        text: locale === "ne" ? ne("textNe") || en("text") : en("text"),
        imageUrl: c?.imageUrl || cover || products[0]?.thumbnailUrl || null,
        collectionSlug: slug,
        products,
      };
    });
    if (block && block.products.length > 0) magazines.push(block);
  }

  const [collections, newArrivals, services, gifts, showrooms, stories, materialPool] =
    await Promise.all([
      section([] as CollectionSummary[], async () =>
        (await listCollections(locale)).filter((c) => !!c.heroImageUrl),
      ),
      section([] as ProductSummary[], async () => {
        const rows = await prisma.product.findMany({
          where: { status: "published" },
          orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          take: NEW_MAX * 3,
          include: SUMMARY_INCLUDE,
        });
        // `isNewRelease` is not used: it is set on 134 pieces and no longer means new (F-12).
        return pickNewArrivals(
          rows.map((r) => productSummaryFromRow(r, locale)),
          Date.now(),
        );
      }),
      section([] as Service[], async () =>
        [...(await listServices(locale))].sort(
          (a, b) => a.pricePerSession - b.pricePerSession || a.name.localeCompare(b.name),
        ),
      ),
      section<HomeData["gifts"]>(null, async () => {
        const col = await collectionWithPieces(GIFTS_COLLECTION_SLUG, locale, 8);
        return col && col.products.length > 0
          ? { slug: col.slug, title: col.title, products: col.products }
          : null;
      }),
      section([] as Showroom[], async () => listShowrooms(locale)),
      section([] as BlogPostSummary[], async () => {
        const slugs = cfg.storySlugs ?? [];
        const rows = slugs.length
          ? await prisma.blogPost.findMany({
              where: { slug: { in: slugs }, status: "published" },
              include: { category: true },
            })
          : await prisma.blogPost.findMany({
              where: { status: "published" },
              orderBy: { publishedAt: "desc" },
              take: 2,
              include: { category: true },
            });
        const ordered = slugs.length
          ? slugs.flatMap((s) => rows.filter((r) => r.slug === s))
          : rows;
        return ordered.slice(0, 2).map((r) => blogPostSummaryFromRow(r, locale));
      }),
      // Photos for material panels with no picture of their own: the first piece
      // in the shop's order whose name or tags name the family.
      section(
        [] as { name: string; tags: string[]; thumbnailUrl: string | null; position: number; cat: string }[],
        async () => {
          const rows = await prisma.product.findMany({
            where: { status: "published", thumbnailUrl: { not: null } },
            select: {
              name: true,
              tags: true,
              thumbnailUrl: true,
              position: true,
              category: { select: { slug: true } },
            },
          });
          return rows
            .filter((r) => imageOk(r.thumbnailUrl))
            .map((r) => ({ ...r, cat: r.category?.slug ?? "" }))
            .sort((a, b) => categoryRank(a.cat) - categoryRank(b.cat) || a.position - b.position);
        },
      ),
    ]);

  const photoFor = (family: string) => pickMaterialPhoto(materialPool, family);
  const panelCfg = cfg.materialPanels?.filter((p) => !!p.family) ?? [];
  const materials: HomeMaterial[] = (
    panelCfg.length
      ? panelCfg.map((p) => ({
          family: p.family,
          c: p,
          defaultKey: MATERIAL_DEFAULTS.find((d) => d.family === p.family)?.key ?? null,
        }))
      : MATERIAL_DEFAULTS.map((d) => ({ family: d.family as string, c: undefined, defaultKey: d.key as string | null }))
  ).map(({ family, c, defaultKey }) => ({
    family,
    heading: c ? (locale === "ne" ? c.headingNe?.trim() || c.heading?.trim() || "" : c.heading?.trim() || "") : "",
    text: c ? (locale === "ne" ? c.textNe?.trim() || c.text?.trim() || "" : c.text?.trim() || "") : "",
    imageUrl: c?.imageUrl || photoFor(family),
    defaultKey,
    // The shop filter only has pieces for a family once products carry a Material (WP-05).
    linked: (shop.materialCounts[family] ?? 0) > 0,
  }));

  // next/image serves only our bucket and local files; a cover saved as the
  // shop's own https URL becomes its local path, any other host is left out
  // (it would answer 400 on /_next/image and show a broken tile).
  const servable = (u: string | null | undefined) => coverSrc(u, env.S3_PUBLIC_BASE);

  return {
    wall,
    signature,
    magazines: magazines.map((m) => ({ ...m, imageUrl: servable(m.imageUrl) })),
    collections: collections
      .map((c) => ({ ...c, heroImageUrl: servable(c.heroImageUrl) }))
      .filter((c) => !!c.heroImageUrl),
    materials: materials.map((m) => ({ ...m, imageUrl: servable(m.imageUrl) })),
    newArrivals,
    services,
    gifts,
    showrooms,
    stories: uniqueById(stories),
  };
}

export const getHomeData = unstable_cache(
  (locale: Locale = "en") => load(locale),
  ["home-v2"],
  {
    tags: [
      CACHE_TAGS.homepage,
      CACHE_TAGS.products,
      CACHE_TAGS.collections,
      CACHE_TAGS.services,
      CACHE_TAGS.showrooms,
      CACHE_TAGS.blog,
    ],
    revalidate: 60,
  },
);

// Dynamic so the Docker build stage (which has no DATABASE_URL) doesn't
// try to prerender this page. At request time, hits Postgres for fresh URLs.
export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";
import { getSiteModules } from "@/lib/site-modules";
import { withLocales } from "@/lib/sitemap-locales";
import { CATEGORY_MERGES } from "@/lib/category-merges";
import { PHYSICAL_SHOWROOM_WHERE } from "@/lib/stock/constants";

// Runtime-configurable canonical origin (shared resolver — see lib/site-url.ts).
const BASE = siteUrl;

const trim = (s: string) => s.replace(/\/+$/, "");
const ORIGIN = trim(BASE);

const STATIC_URLS: MetadataRoute.Sitemap = [
  { url: trim(BASE) + "/", changeFrequency: "weekly", priority: 1 },
  { url: trim(BASE) + "/products", changeFrequency: "weekly" },
  { url: trim(BASE) + "/energy", changeFrequency: "weekly" },
  { url: trim(BASE) + "/stories", changeFrequency: "weekly" },
  { url: trim(BASE) + "/bundles", changeFrequency: "monthly" },
  { url: trim(BASE) + "/contact", changeFrequency: "monthly" },
  // The one explainer for the six elements (D-47); /nature/<element> redirects to the filter.
  { url: trim(BASE) + "/nature", changeFrequency: "monthly" },
  // Served from the Faq table by app/pages/faq, not a Page row.
  { url: trim(BASE) + "/pages/faq", changeFrequency: "monthly" },
  // No /search: robots.txt disallows it and the page is noindex, so listing
  // it here would only earn a "submitted URL blocked" warning.
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // If Prisma can't reach the DB (e.g. during a Docker image build with no
  // DATABASE_URL), fall back to the static URL list so the build still
  // succeeds. At runtime with a real DB, this branch is never taken.
  try {
    const [products, posts, bundles, collections, pages, categories] = await Promise.all([
      prisma.product.findMany({
        where: { status: "published", noindex: false },
        select: { slug: true, updatedAt: true },
      }),
      prisma.blogPost.findMany({
        where: { status: "published", noindex: false },
        select: { slug: true, updatedAt: true },
      }),
      prisma.bundle.findMany({
        where: { noindex: false },
        select: { slug: true, updatedAt: true },
      }),
      prisma.collection.findMany({
        where: { noindex: false },
        select: { slug: true, updatedAt: true },
      }),
      prisma.page.findMany({
        // "faq" is listed above as a static URL (app/pages/faq shadows the row).
        where: { noindex: false, slug: { not: "faq" } },
        select: { slug: true, updatedAt: true },
      }),
      // Category pages are public and linked from the products filter, but were
      // never advertised — so a real browsable surface was invisible to search.
      prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
    ]);

    const out = [...STATIC_URLS];
    // Only advertise /wholesale once the module is on — the page 404s until
    // then, and a sitemap full of 404s is worse than a smaller sitemap.
    const modules = await getSiteModules();
    if (modules.wholesale) {
      out.push({ url: `${trim(BASE)}/wholesale`, changeFrequency: "weekly" });
    }
    const services = await prisma.service
      .findMany({
        where: { noindex: false },
        select: { slug: true, updatedAt: true },
      })
      .catch(() => []);
    for (const s of services) {
      out.push({
        url: `${trim(BASE)}/energy/${s.slug}`,
        lastModified: s.updatedAt,
      });
    }
    for (const p of products) {
      out.push({
        url: `${trim(BASE)}/products/${p.slug}`,
        lastModified: p.updatedAt,
      });
    }
    for (const c of categories) {
      if (c.slug in CATEGORY_MERGES) continue; // merged: the old address only redirects
      out.push({
        url: `${trim(BASE)}/categories/${c.slug}`,
        lastModified: c.updatedAt,
      });
    }
    for (const p of posts) {
      out.push({
        url: `${trim(BASE)}/stories/${p.slug}`,
        lastModified: p.updatedAt,
      });
    }
    for (const b of bundles) {
      out.push({
        url: `${trim(BASE)}/bundles/${b.slug}`,
        lastModified: b.updatedAt,
      });
    }
    for (const c of collections) {
      out.push({
        url: `${trim(BASE)}/collections/${c.slug}`,
        lastModified: c.updatedAt,
      });
    }
    // One page per open showroom (SEO audit 2026-12).
    const showrooms = await prisma.showroom
      .findMany({ where: { ...PHYSICAL_SHOWROOM_WHERE, active: true }, select: { key: true, updatedAt: true } })
      .catch(() => []);
    for (const r of showrooms) {
      out.push({ url: `${trim(BASE)}/showrooms/${r.key}`, lastModified: r.updatedAt });
    }
    for (const p of pages) {
      out.push({
        url: `${trim(BASE)}/pages/${p.slug}`,
        lastModified: p.updatedAt,
      });
    }
    return withLocales(out, ORIGIN);
  } catch {
    return withLocales(STATIC_URLS, ORIGIN);
  }
}

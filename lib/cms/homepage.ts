// Reference checks for the homepage config: every product id, post id, service
// slug and collection slug it names must exist, or the save fails with
// availableOptions. The admin PUT and the MCP update_homepage_config both run
// this, so neither can store a dangling reference.
//
// `stored` is the config already saved. A reference that is already in it is
// not checked again: if its product, post, service or collection was deleted
// later, the admin editor cannot show or untick it, and checking it would lock
// every save. Only references the save adds are checked. The MCP tool passes
// nothing and stays strict.

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CmsError } from "@/lib/cms/errors";
import { MATERIAL_FAMILIES } from "@/lib/catalogue/filters";
import type { HomepageConfigSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

type HomepageInput = z.output<typeof HomepageConfigSchema>;

/**
 * The WP-04 fields. A save that leaves one of them out keeps its stored value;
 * an explicit null or [] clears it. The admin page that predates them, and any
 * MCP client that does not know them, send the full old shape and must not
 * wipe the new picks.
 */
export const HOMEPAGE_V2_KEYS = [
  "wallProductIds",
  "signatureProductIds",
  "magazineBlocks",
  "materialPanels",
  "storySlugs",
] as const;

export function mergeHomepageConfig(
  incoming: HomepageInput,
  stored: unknown,
): Record<string, unknown> {
  const old = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...incoming };
  for (const k of HOMEPAGE_V2_KEYS) {
    if (out[k] === undefined && old[k] !== undefined) out[k] = old[k];
  }
  return out;
}

/**
 * The one write path for HomepageConfig (admin PUT and update_homepage_config).
 * `tolerateStored` skips the reference check for ids the stored config already
 * holds (the admin editor cannot show or untick a deleted one); the MCP tool
 * stays strict.
 */
export async function saveHomepageConfig(
  d: HomepageInput,
  opts: { tolerateStored?: boolean } = {},
): Promise<unknown> {
  const stored = await prisma.homepageConfig.findUnique({ where: { id: 1 } });
  await assertHomepageReferences(d, opts.tolerateStored ? stored?.data : undefined);
  const data = mergeHomepageConfig(d, stored?.data) as Prisma.InputJsonValue;
  const row = await prisma.homepageConfig.upsert({
    where: { id: 1 },
    update: { data },
    create: { id: 1, data },
  });
  return row.data;
}

function stringLeaves(v: unknown, out = new Set<string>()): Set<string> {
  if (typeof v === "string") out.add(v);
  else if (Array.isArray(v)) v.forEach((x) => stringLeaves(x, out));
  else if (v && typeof v === "object")
    Object.values(v).forEach((x) => stringLeaves(x, out));
  return out;
}

export async function assertHomepageReferences(
  d: HomepageInput,
  stored?: unknown,
): Promise<void> {
  const old = stringLeaves(stored);
  const isNew = (x: string) => !old.has(x);
  // Validate that referenced product ids exist (new releases, hero tiles and
  // the WP-04 wall, signature list and magazine blocks)
  const productIds = [
    ...(d.newReleasesProductIds ?? []),
    ...d.heroTiles
      .map((t) => t.productId)
      .filter((id): id is string => !!id),
    ...(d.wallProductIds ?? []),
    ...(d.signatureProductIds ?? []),
    ...(d.magazineBlocks ?? []).flatMap((b) => b.productIds ?? []),
  ].filter(isNew);
  if (productIds.length > 0) {
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true },
    });
    const foundIds = products.map((p) => p.id);
    const missing = productIds.filter(
      (id) => !foundIds.includes(id),
    );
    if (missing.length > 0) {
      const available = await prisma.product.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      });
      const options = available.map((p) => `${p.id} (${p.name})`);
      throw new CmsError(
        `Product ids not found: ${missing.join(", ")}.`,
        {
          statusCode: 404,
          referenceKind: "Product",
          availableOptions: options,
        },
      );
    }
  }

  // Validate that story slugs exist (WP-04, D-110)
  const storySlugs = (d.storySlugs ?? []).filter(isNew);
  if (storySlugs.length > 0) {
    const found = await prisma.blogPost.findMany({
      where: { slug: { in: storySlugs } },
      select: { slug: true },
    });
    const missing = storySlugs.filter((x) => !found.some((p) => p.slug === x));
    if (missing.length > 0) {
      const available = await prisma.blogPost.findMany({
        orderBy: { title: "asc" },
        select: { slug: true, title: true },
      });
      throw new CmsError(`Story slugs not found: ${missing.join(", ")}.`, {
        statusCode: 404,
        referenceKind: "BlogPost",
        availableOptions: available.map((p) => `${p.slug} (${p.title})`),
      });
    }
  }

  // Validate material panel families (the D-106 slugs)
  const families = (d.materialPanels ?? []).map((p) => p.family).filter(isNew);
  const badFamilies = families.filter(
    (f) => !(MATERIAL_FAMILIES as readonly string[]).includes(f),
  );
  if (badFamilies.length > 0) {
    throw new CmsError(`Material families not found: ${badFamilies.join(", ")}.`, {
      statusCode: 404,
      referenceKind: "MaterialFamily",
      availableOptions: [...MATERIAL_FAMILIES],
    });
  }

  // Validate that referenced post ids exist
  const postIds = (d.featuredPostIds ?? []).filter(isNew);
  if (postIds.length > 0) {
    const posts = await prisma.blogPost.findMany({
      where: { id: { in: postIds } },
      select: { id: true },
    });
    const foundIds = posts.map((p) => p.id);
    const missing = postIds.filter(
      (id) => !foundIds.includes(id),
    );
    if (missing.length > 0) {
      const available = await prisma.blogPost.findMany({
        orderBy: { title: "asc" },
        select: { id: true, title: true },
      });
      const options = available.map((p) => `${p.id} (${p.title})`);
      throw new CmsError(`Post ids not found: ${missing.join(", ")}.`, {
        statusCode: 404,
        referenceKind: "BlogPost",
        availableOptions: options,
      });
    }
  }

  // Validate element spotlight products
  if (
    d.elementSpotlightProductIds &&
    Object.keys(d.elementSpotlightProductIds).length > 0
  ) {
    const allProductIds = Object.values(
      d.elementSpotlightProductIds,
    )
      .flat()
      .filter(isNew);
    if (allProductIds.length > 0) {
      const products = await prisma.product.findMany({
        where: { id: { in: allProductIds } },
        select: { id: true },
      });
      const foundIds = products.map((p) => p.id);
      const missing = allProductIds.filter(
        (id) => !foundIds.includes(id),
      );
      if (missing.length > 0) {
        const available = await prisma.product.findMany({
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        });
        const options = available.map((p) => `${p.id} (${p.name})`);
        throw new CmsError(
          `Element spotlight product ids not found: ${missing.join(", ")}.`,
          {
            statusCode: 404,
            referenceKind: "Product",
            availableOptions: options,
          },
        );
      }
    }
  }

  // Validate services preview slugs
  const serviceSlugs = (d.servicesPreviewSlugs ?? []).filter(isNew);
  if (serviceSlugs.length > 0) {
    const services = await prisma.service.findMany({
      where: { slug: { in: serviceSlugs } },
      select: { slug: true },
    });
    const foundSlugs = services.map((s) => s.slug);
    const missing = serviceSlugs.filter(
      (slug) => !foundSlugs.includes(slug),
    );
    if (missing.length > 0) {
      const available = await prisma.service.findMany({
        orderBy: { name: "asc" },
        select: { slug: true, name: true },
      });
      const options = available.map((s) => `${s.slug} (${s.name})`);
      throw new CmsError(
        `Service slugs not found: ${missing.join(", ")}.`,
        {
          statusCode: 404,
          referenceKind: "Service",
          availableOptions: options,
        },
      );
    }
  }

  // Validate referenced collection slugs (offers cards + campaign + clearance + hero tiles)
  const collectionSlugs = [
    ...d.heroTiles
      .map((t) => t.collectionSlug)
      .filter((s): s is string => !!s),
    ...d.offersCards
      .filter((c) => c.type === "collection")
      .map((c) => c.collectionSlug)
      .filter((s): s is string => !!s),
    ...(d.campaignRail ? [d.campaignRail.collectionSlug] : []),
    ...(d.clearance ? [d.clearance.collectionSlug] : []),
    ...(d.magazineBlocks ?? [])
      .map((b) => b.collectionSlug)
      .filter((s): s is string => !!s),
  ].filter(isNew);
  if (collectionSlugs.length > 0) {
    const found = await prisma.collection.findMany({
      where: { slug: { in: collectionSlugs } },
      select: { slug: true },
    });
    const foundSlugs = found.map((c) => c.slug);
    const missing = collectionSlugs.filter(
      (s) => !foundSlugs.includes(s),
    );
    if (missing.length > 0) {
      const available = await prisma.collection.findMany({
        orderBy: { title: "asc" },
        select: { slug: true, title: true },
      });
      const options = available.map((c) => `${c.slug} (${c.title})`);
      throw new CmsError(
        `Collection slugs not found: ${missing.join(", ")}.`,
        {
          statusCode: 404,
          referenceKind: "Collection",
          availableOptions: options,
        },
      );
    }
  }
}

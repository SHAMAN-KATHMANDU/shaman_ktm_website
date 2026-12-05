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

import { prisma } from "@/lib/db";
import { CmsError } from "@/lib/cms/errors";
import type { HomepageConfigSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

function stringLeaves(v: unknown, out = new Set<string>()): Set<string> {
  if (typeof v === "string") out.add(v);
  else if (Array.isArray(v)) v.forEach((x) => stringLeaves(x, out));
  else if (v && typeof v === "object")
    Object.values(v).forEach((x) => stringLeaves(x, out));
  return out;
}

export async function assertHomepageReferences(
  d: z.output<typeof HomepageConfigSchema>,
  stored?: unknown,
): Promise<void> {
  const old = stringLeaves(stored);
  const isNew = (x: string) => !old.has(x);
  // Validate that referenced product ids exist (new releases + hero tiles)
  const productIds = [
    ...(d.newReleasesProductIds ?? []),
    ...d.heroTiles
      .map((t) => t.productId)
      .filter((id): id is string => !!id),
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

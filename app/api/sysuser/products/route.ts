export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";
import { ProductSchema } from "@/lib/validation/schemas";
import { parseJson, bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { createProduct } from "@/lib/cms/products";
import { CmsError, cmsErrorResponse } from "@/lib/cms/errors";
import { toVariationOptionRows } from "@/lib/cms/variation-options";

export async function GET(req: Request) {
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;
  const { searchParams } = new URL(req.url);
  const light = searchParams.get("light");
  const search = searchParams.get("q") || undefined;

  // Picker data: active variations of non-archived products. ?all=1 also lists
  // inactive variations and archived products (stock can still sit on them).
  if (searchParams.get("view") === "variations") {
    const all = searchParams.get("all") === "1";
    const products = await prisma.product.findMany({
      orderBy: { name: "asc" },
      where: {
        ...(all ? {} : { status: { not: "archived" } }),
        ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
      },
      select: {
        id: true,
        name: true,
        status: true,
        sku: true,
        price: true,
        variations: {
          orderBy: { id: "asc" },
          select: { id: true, label: true, sku: true, price: true, mrp: true, active: true },
        },
      },
    });
    return NextResponse.json({ message: "ok", variations: toVariationOptionRows(products, all) });
  }

  if (light === "1") {
    const rows = await prisma.product.findMany({
      orderBy: { name: "asc" },
      where: search
        ? { name: { contains: search, mode: "insensitive" } }
        : undefined,
      select: {
        id: true,
        slug: true,
        name: true,
        thumbnailUrl: true,
        price: true,
        isFeatured: true,
        isNewRelease: true,
        elementSlugs: true,
        tags: true,
        status: true,
        categoryId: true,
        position: true,
        priceOnEnquiry: true,
      },
    });
    return NextResponse.json({ message: "ok", products: rows });
  }

  const rows = await prisma.product.findMany({
    orderBy: { updatedAt: "desc" },
    where: search
      ? { name: { contains: search, mode: "insensitive" } }
      : undefined,
    include: { variations: true, images: { orderBy: { position: "asc" } } },
  });
  return NextResponse.json({ message: "ok", products: rows });
}

export async function POST(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, ProductSchema);
  if (!parsed.ok) return parsed.response;

  let created;
  try {
    created = await createProduct(parsed.data, g.session.email);
  } catch (err) {
    if (err instanceof CmsError) return cmsErrorResponse(err);
    throw err;
  }

  logAction({
    actor: g.session.email,
    action: "create",
    entity: "Product",
    entityId: created.id,
    summary: created.name,
  });
  bumpTags(CACHE_TAGS.products, CACHE_TAGS.homepage);
  return NextResponse.json({ message: "ok", product: created });
}

export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";
import { parseJson } from "@/lib/api/server/respond";
import { createStaffReview } from "@/lib/cms/reviews";
import { CmsError, cmsErrorResponse } from "@/lib/cms/errors";
import { StaffReviewSchema } from "@/lib/validation/schemas";
import type { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // "pending" | "approved" | "all"
  const productId = searchParams.get("productId") ?? undefined;
  const serviceSlug = searchParams.get("serviceSlug") ?? undefined;
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number(searchParams.get("pageSize") ?? "25") || 25),
  );

  const where: Prisma.ReviewWhereInput = {};
  if (status === "pending") where.isApproved = false;
  else if (status === "approved") where.isApproved = true;
  if (productId) where.productId = productId;
  if (serviceSlug) where.serviceSlug = serviceSlug;

  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        product: { select: { id: true, name: true, slug: true } },
        service: { select: { slug: true, name: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);

  return NextResponse.json({
    message: "ok",
    reviews: rows,
    meta: { total, page, pageSize },
  });
}

/**
 * Staff-entered testimonial: feedback a customer gave on WhatsApp, Google, in
 * person… Saved as approved, with its source recorded so it is never mistaken
 * for a website submission.
 */
export async function POST(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, StaffReviewSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const review = await createStaffReview(parsed.data, g.session.email);
    return NextResponse.json({ message: "ok", review }, { status: 201 });
  } catch (err) {
    if (err instanceof CmsError) return cmsErrorResponse(err);
    throw err;
  }
}

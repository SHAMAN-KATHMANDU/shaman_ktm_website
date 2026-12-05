// A staff-entered testimonial (WhatsApp, Google, in person…): saved approved,
// with its source recorded so it is never mistaken for a website submission.
// Shared by POST /api/sysuser/reviews and the MCP create_review tool.

import { prisma } from "@/lib/db";
import { CmsError } from "@/lib/cms/errors";
import { bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import type { StaffReviewSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

export async function createStaffReview(
  d: z.output<typeof StaffReviewSchema>,
  actor: string,
) {
  const exists = d.productId
    ? await prisma.product.count({ where: { id: d.productId } })
    : await prisma.service.count({ where: { slug: d.serviceSlug } });
  if (!exists) {
    throw new CmsError(d.productId ? "Unknown product" : "Unknown service", {
      statusCode: 404,
      referenceKind: d.productId ? "productId" : "serviceSlug",
    });
  }
  const review = await prisma.review.create({
    data: {
      productId: d.productId ?? null,
      serviceSlug: d.serviceSlug ?? null,
      source: d.source,
      rating: d.rating,
      title: d.title,
      body: d.body,
      authorName: d.authorName,
      isApproved: true,
      approvedAt: new Date(),
      approvedBy: actor,
    },
  });
  logAction({
    actor,
    action: "create",
    entity: "Review",
    entityId: review.id,
    summary: `${review.rating}★ "${review.title}" (${d.source})`,
  });
  bumpTags(CACHE_TAGS.products, CACHE_TAGS.services);
  return review;
}

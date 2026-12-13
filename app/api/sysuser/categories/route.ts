export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";
import { CategorySchema } from "@/lib/validation/schemas";
import { parseJson, bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { definedOnly } from "@/lib/cms/defined-only";

export async function GET() {
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;
  const rows = await prisma.category.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ message: "ok", categories: rows });
}

export async function POST(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, CategorySchema);
  if (!parsed.ok) return parsed.response;
  const row = await prisma.category.create({
    data: {
      slug: parsed.data.slug,
      name: parsed.data.name,
      nameNe: parsed.data.nameNe ?? null,
      imageUrl: parsed.data.imageUrl ?? null,
      ...definedOnly(parsed.data, ["description", "descriptionNe", "seoDescription", "seoDescriptionNe"] as const),
      position: parsed.data.position,
    },
  });
  logAction({
    actor: g.session.email,
    action: "create",
    entity: "Category",
    entityId: row.id,
    summary: row.name,
  });
  bumpTags(CACHE_TAGS.categories);
  return NextResponse.json({ message: "ok", category: row });
}

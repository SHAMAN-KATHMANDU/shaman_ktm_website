export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";
import { HomepageConfigSchema } from "@/lib/validation/schemas";
import { parseJson, bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { saveHomepageConfig } from "@/lib/cms/homepage";
import { CmsError, cmsErrorResponse } from "@/lib/cms/errors";

export async function GET() {
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;
  const row = await prisma.homepageConfig.findUnique({ where: { id: 1 } });
  return NextResponse.json({ message: "ok", homepage: row?.data ?? null });
}

export async function PUT(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, HomepageConfigSchema);
  if (!parsed.ok) return parsed.response;
  let data: unknown;
  try {
    // Fields this save leaves out (the WP-04 blocks) keep their stored value.
    data = await saveHomepageConfig(parsed.data, { tolerateStored: true });
  } catch (err) {
    if (err instanceof CmsError) return cmsErrorResponse(err);
    throw err;
  }
  logAction({
    actor: g.session.email,
    action: "update",
    entity: "HomepageConfig",
  });
  bumpTags(CACHE_TAGS.homepage, CACHE_TAGS.products, CACHE_TAGS.blog);
  return NextResponse.json({ message: "ok", homepage: data });
}

export const dynamic = "force-dynamic";

// Saves the owner's manual shop order (D-96). Body: { ids: string[] } in the new
// order. Only those products' position values are re-dealt among themselves, so
// arranging one category leaves the rest of the catalogue where it was.

import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/guard";
import { parseJson, bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { reorderProducts } from "@/lib/cms/product-order";
import { CmsError, cmsErrorResponse } from "@/lib/cms/errors";

const Body = z.object({ ids: z.array(z.string().min(1)).min(1) });

export async function PUT(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, Body);
  if (!parsed.ok) return parsed.response;
  try {
    const result = await reorderProducts(parsed.data.ids);
    logAction({
      actor: g.session.email,
      action: "update",
      entity: "Product",
      summary: `Arranged shop order: ${result.total} product(s), ${result.moved} position(s) changed`,
    });
    bumpTags(CACHE_TAGS.products, CACHE_TAGS.homepage);
    return NextResponse.json({ message: "ok", ...result });
  } catch (err) {
    if (err instanceof CmsError) return cmsErrorResponse(err);
    throw err;
  }
}

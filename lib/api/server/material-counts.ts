// How many published pieces each material family has (R5-8, D-118). The Shop
// panel and the phone menu list a family only from MIN_FAMILY_PIECES. One light
// read of `material`, cached and refreshed on every product save (tag
// `products`, 60 s fallback), so the menu adds no query per request.

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { materialFamiliesOf } from "@/lib/catalogue/filters";
import { CACHE_TAGS } from "./tags";

export const getMaterialCounts = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const rows = await prisma.product.findMany({
      where: { status: "published" },
      select: { material: true },
    });
    const counts: Record<string, number> = {};
    for (const r of rows)
      for (const f of materialFamiliesOf(r.material)) counts[f] = (counts[f] ?? 0) + 1;
    return counts;
  },
  ["material-counts"],
  { tags: [CACHE_TAGS.products], revalidate: 60 },
);

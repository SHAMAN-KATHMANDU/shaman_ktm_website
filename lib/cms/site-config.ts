// Saving SiteConfig. Both the admin PUT (/api/sysuser/site) and the MCP
// update_site_config go through here.
//
// SiteConfigSchema strips keys it does not know, and `modules` (the feature
// flags, written by their own endpoint) is one of them. Replacing `data` with
// the parsed body therefore wiped every flag on each Brand & SEO save. So a
// save keeps every stored key the schema does not own.

import { prisma } from "@/lib/db";
import { SiteConfigSchema } from "@/lib/validation/schemas";
import type { z } from "zod";

const OWNED_KEYS = new Set(Object.keys(SiteConfigSchema.shape));

/** The parsed config plus whatever stored keys the schema does not own. */
export function mergeSiteConfig(
  stored: unknown,
  parsed: z.output<typeof SiteConfigSchema>,
): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    for (const [k, v] of Object.entries(stored)) {
      if (!OWNED_KEYS.has(k)) kept[k] = v;
    }
  }
  return { ...kept, ...parsed };
}

export async function saveSiteConfig(parsed: z.output<typeof SiteConfigSchema>) {
  const row = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  const data = mergeSiteConfig(row?.data, parsed) as object;
  return prisma.siteConfig.upsert({
    where: { id: 1 },
    update: { data },
    create: { id: 1, data },
  });
}

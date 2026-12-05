// Brand voice guide: one markdown document that governs all customer-facing
// text (owner decision D-86). Shared by the admin route and the MCP tools so
// the two surfaces cannot drift. Singleton row (id = 1); with no row the
// bundled default is served as version 1, so the first save is version 2.

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { logAction } from "@/lib/audit";
import { DEFAULT_BRAND_VOICE_MARKDOWN } from "@/lib/brand-voice/default-text";

export const BrandVoiceSchema = z.object({
  markdown: z
    .string()
    .refine((s) => s.trim().length > 0, "markdown must not be empty")
    .refine((s) => s.length <= 60_000, "markdown must be 60,000 characters or fewer"),
});

export interface BrandVoiceDoc {
  version: number;
  /** ISO time of the last save; null while the bundled default is served. */
  updatedAt: string | null;
  updatedBy: string | null;
  markdown: string;
  /** True while no row is stored and the bundled default is served. */
  isDefault: boolean;
}

export async function getBrandVoice(): Promise<BrandVoiceDoc> {
  const row = await prisma.brandVoice.findUnique({ where: { id: 1 } });
  if (!row)
    return {
      version: 1,
      updatedAt: null,
      updatedBy: null,
      markdown: DEFAULT_BRAND_VOICE_MARKDOWN,
      isDefault: true,
    };
  return {
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
    markdown: row.markdown,
    isDefault: false,
  };
}

/** Saves the guide, raising `version` by one in a single atomic upsert. */
export async function saveBrandVoice(
  markdown: string,
  actor: string,
): Promise<BrandVoiceDoc> {
  const run = () =>
    prisma.brandVoice.upsert({
      where: { id: 1 },
      update: { markdown, updatedBy: actor, version: { increment: 1 } },
      create: { id: 1, markdown, updatedBy: actor, version: 2 },
    });
  let row;
  try {
    row = await run();
  } catch (err) {
    // Two first saves racing: the loser's create hits the unique id, and its
    // retry takes the update path.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      row = await run();
    else throw err;
  }
  logAction({
    actor,
    action: "update",
    entity: "BrandVoice",
    entityId: "1",
    summary: `Brand voice saved as version ${row.version}`,
  });
  return {
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
    updatedBy: row.updatedBy,
    markdown: row.markdown,
    isDefault: false,
  };
}

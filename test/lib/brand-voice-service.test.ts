// Brand voice service: default served as version 1 with no row, first save is
// version 2, every later save raises the version by one and is audit-logged.

import { describe, it, expect, vi, beforeEach } from "vitest";

interface Row {
  id: number;
  markdown: string;
  version: number;
  updatedAt: Date;
  updatedBy: string | null;
}
const store: { row: Row | null } = { row: null };
const adminLogCreate = vi.hoisted(() => vi.fn<(a: unknown) => Promise<object>>(async () => ({})));

vi.mock("@/lib/db", () => ({
  prisma: {
    brandVoice: {
      findUnique: vi.fn(async () => store.row),
      upsert: vi.fn(
        async ({
          update,
          create,
        }: {
          update: { markdown: string; updatedBy: string; version: { increment: number } };
          create: { id: number; markdown: string; updatedBy: string; version: number };
        }) => {
          store.row = store.row
            ? {
                ...store.row,
                markdown: update.markdown,
                updatedBy: update.updatedBy,
                version: store.row.version + update.version.increment,
                updatedAt: new Date(),
              }
            : { ...create, updatedAt: new Date() };
          return store.row;
        },
      ),
    },
    adminLog: { create: adminLogCreate },
  },
}));

import { getBrandVoice, saveBrandVoice, BrandVoiceSchema } from "@/lib/cms/brand-voice";
import { DEFAULT_BRAND_VOICE_MARKDOWN } from "@/lib/brand-voice/default-text";

beforeEach(() => {
  store.row = null;
  adminLogCreate.mockClear();
});

describe("brand voice service", () => {
  it("returns the bundled default as version 1 when no row exists", async () => {
    const doc = await getBrandVoice();
    expect(doc).toMatchObject({ version: 1, updatedAt: null, isDefault: true });
    expect(doc.markdown).toBe(DEFAULT_BRAND_VOICE_MARKDOWN);
  });

  it("first save is version 2, then raises by one and records updatedBy", async () => {
    const a = await saveBrandVoice("# One", "owner@example.com");
    expect(a).toMatchObject({ version: 2, updatedBy: "owner@example.com", isDefault: false });
    const b = await saveBrandVoice("# Two", "mcp:claude");
    expect(b).toMatchObject({ version: 3, updatedBy: "mcp:claude", markdown: "# Two" });
    expect((await getBrandVoice()).version).toBe(3);
  });

  it("logs every save once", async () => {
    await saveBrandVoice("# One", "a@x.com");
    await saveBrandVoice("# Two", "a@x.com");
    expect(adminLogCreate).toHaveBeenCalledTimes(2);
    expect(adminLogCreate.mock.calls[1][0]).toMatchObject({
      data: { actor: "a@x.com", action: "update", entity: "BrandVoice", entityId: "1" },
    });
  });

  it("rejects empty and oversized markdown", () => {
    expect(BrandVoiceSchema.safeParse({ markdown: "   " }).success).toBe(false);
    expect(BrandVoiceSchema.safeParse({ markdown: "x".repeat(60_001) }).success).toBe(false);
    expect(BrandVoiceSchema.safeParse({ markdown: "ok" }).success).toBe(true);
  });
});

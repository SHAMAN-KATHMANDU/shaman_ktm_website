// WP-13 CMS integrity: the site-config save keeps the module flags, wholesale
// can be switched on, and the admin homepage PUT runs the same reference
// checks as the MCP tool.

import { describe, it, expect, vi, beforeEach } from "vitest";

const db: { site: { data: unknown } | null; homepage: { data: unknown } | null; products: string[] } = {
  site: null,
  homepage: null,
  products: ["p1"],
};

vi.mock("@/lib/db", () => ({
  prisma: {
    siteConfig: {
      findUnique: vi.fn(async () => db.site),
      upsert: vi.fn(async ({ update }: { update: { data: unknown } }) => {
        db.site = { data: update.data };
        return db.site;
      }),
    },
    homepageConfig: {
      findUnique: vi.fn(async () => db.homepage),
      upsert: vi.fn(async ({ update }: { update: { data: unknown } }) => {
        db.homepage = { data: update.data };
        return db.homepage;
      }),
    },
    product: {
      findMany: vi.fn(async (args: { where?: { id?: { in: string[] } } }) =>
        (args.where?.id?.in ?? db.products)
          .filter((id) => db.products.includes(id))
          .map((id) => ({ id, name: id })),
      ),
    },
    blogPost: { findMany: vi.fn(async () => []) },
    service: { findMany: vi.fn(async () => []) },
    collection: { findMany: vi.fn(async () => []) },
  },
}));
vi.mock("@/lib/audit", () => ({ logAction: () => {} }));
vi.mock("@/lib/api/server/respond", async (orig) => ({
  ...(await orig<typeof import("@/lib/api/server/respond")>()),
  bumpTags: () => {},
}));
vi.mock("@/lib/auth/guard", () => ({
  requireRole: async () => ({ ok: true, session: { userId: "u1", email: "a@b.c" }, role: "editor" }),
}));

import { SiteConfigSchema, HomepageConfigSchema, ModulesSchema } from "@/lib/validation/schemas";
import { mergeSiteConfig, saveSiteConfig } from "@/lib/cms/site-config";
import { assertHomepageReferences } from "@/lib/cms/homepage";

const site = SiteConfigSchema.parse({
  name: "Shaman",
  tagline: "t",
  branding: { logoUrl: "/l.png", colors: { primary: "#000", secondary: "#111", accent: "#222" } },
  themeTokens: { mode: "light", typography: { fontFamily: "x", baseFontSize: 16 } },
  contact: { email: "a@b.co", phone: "1", address: "a", socials: {} },
  seo: { title: "t", description: "d", ogImage: "/o.png" },
  currency: "NPR",
  locales: ["en"],
  defaultLocale: "en",
});

beforeEach(() => {
  db.site = null;
  db.homepage = null;
});

describe("site config save keeps the module flags", () => {
  it("mergeSiteConfig keeps modules and other unowned keys, parsed keys win", () => {
    const merged = mergeSiteConfig({ name: "Old", modules: { cart: false }, extra: 1 }, site);
    expect(merged.modules).toEqual({ cart: false });
    expect(merged.extra).toBe(1);
    expect(merged.name).toBe("Shaman");
  });

  it("saveSiteConfig does not wipe modules stored earlier", async () => {
    db.site = { data: { name: "Old", modules: { wholesale: true, cart: false } } };
    const row = await saveSiteConfig(site);
    expect((row.data as { modules: unknown }).modules).toEqual({ wholesale: true, cart: false });
    expect((row.data as { name: string }).name).toBe("Shaman");
  });

  it("works when nothing is stored yet", async () => {
    const row = await saveSiteConfig(site);
    expect((row.data as { modules?: unknown }).modules).toBeUndefined();
  });

  it("the admin PUT route keeps modules too", async () => {
    db.site = { data: { modules: { homeFaq: false } } };
    const { PUT } = await import("@/app/api/sysuser/site/route");
    const res = await PUT(new Request("http://x/api/sysuser/site", { method: "PUT", body: JSON.stringify(site) }));
    expect(res.status).toBe(200);
    expect((db.site!.data as { modules: unknown }).modules).toEqual({ homeFaq: false });
  });
});

describe("ModulesSchema", () => {
  it("accepts the wholesale flag", () => {
    expect(ModulesSchema.parse({ wholesale: true })).toEqual({ wholesale: true });
  });
});

describe("homepage reference checks", () => {
  const home = (ids: string[]) => HomepageConfigSchema.parse({ newReleasesProductIds: ids });

  it("passes when every reference exists", async () => {
    await expect(assertHomepageReferences(home(["p1"]))).resolves.toBeUndefined();
  });

  it("rejects an unknown product with availableOptions", async () => {
    await expect(assertHomepageReferences(home(["nope"]))).rejects.toMatchObject({
      statusCode: 404,
      referenceKind: "Product",
    });
  });

  it("the admin PUT route runs the same check (404 and nothing stored)", async () => {
    const { PUT } = await import("@/app/api/sysuser/homepage/route");
    const bad = await PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(home(["nope"])) }));
    expect(bad.status).toBe(404);
    expect(db.homepage).toBeNull();
    const ok = await PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(home(["p1"])) }));
    expect(ok.status).toBe(200);
    expect(db.homepage).not.toBeNull();
  });

  it("tolerates a reference that is already stored (deleted later), still refuses new ones", async () => {
    const stored = home(["gone"]);
    await expect(assertHomepageReferences(stored, stored)).resolves.toBeUndefined();
    await expect(assertHomepageReferences(home(["gone", "nope"]), stored)).rejects.toMatchObject({
      message: expect.stringContaining("nope"),
    });
  });

  it("the admin PUT can save a page whose stored reference was deleted", async () => {
    const { PUT } = await import("@/app/api/sysuser/homepage/route");
    db.homepage = { data: home(["gone"]) };
    const ok = await PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(home(["gone", "p1"])) }));
    expect(ok.status).toBe(200);
    const bad = await PUT(new Request("http://x", { method: "PUT", body: JSON.stringify(home(["gone", "p1", "new-bad"])) }));
    expect(bad.status).toBe(404);
  });
});

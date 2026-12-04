// MCP tools for site config singletons. Mirrors /api/sysuser/site*
// These entities (SiteConfig, HomepageConfig, Modules, Announcement) use upsert
// semantics (always return id=1). Tools must fetch the full object first, modify,
// and send back the entire payload since these are singletons.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { prisma } from "@/lib/db";
import {
  SiteConfigSchema,
  HomepageConfigSchema,
  ModulesSchema,
  AnnouncementSchema,
} from "@/lib/validation/schemas";
import { bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { assertHomepageReferences } from "@/lib/cms/homepage";
import { saveSiteConfig } from "@/lib/cms/site-config";
import { DEFAULT_MODULES } from "@/lib/site-modules";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import type { McpContext } from "../auth";

export function registerSiteConfigTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "get_site_config",
    {
      title: "Get site config",
      description:
        "Fetch the singleton site configuration (name, branding, contact, SEO, nav, theme tokens, locales, etc.). Call this before update_site_config.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "viewer");
        const row = await prisma.siteConfig.findUnique({ where: { id: 1 } });
        const config = row?.data ?? null;
        return mcpJson({ config });
      } catch (err) {
        return mcpError(err, "get_site_config failed");
      }
    },
  );

  server.registerTool(
    "update_site_config",
    {
      title: "Update site config",
      description:
        "Update the singleton site configuration. WARNING: this is a site-wide setting — fetch with get_site_config first, modify the fields you need, and send back the FULL object. Includes branding (logo, colors), contact info, SEO defaults, nav config (the header menu and the footer link columns and legal links are fixed in code and ignore it), locale settings, and WhatsApp templates.",
      inputSchema: SiteConfigSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const d = SiteConfigSchema.parse(args);
        const row = await saveSiteConfig(d);
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "SiteConfig",
        });
        bumpTags(CACHE_TAGS.site);
        return mcpJson({ config: row.data });
      } catch (err) {
        return mcpError(err, "update_site_config failed");
      }
    },
  );

  server.registerTool(
    "get_homepage_config",
    {
      title: "Get homepage config",
      description:
        "Fetch the singleton homepage configuration (hero image/video, hero art-wall tiles, featured product/post ids, element spotlights, services preview, offers-grid cards, seasonal campaign rail, clearance section). Call this before update_homepage_config.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "viewer");
        const row = await prisma.homepageConfig.findUnique({
          where: { id: 1 },
        });
        const config = row?.data ?? null;
        return mcpJson({ config });
      } catch (err) {
        return mcpError(err, "get_homepage_config failed");
      }
    },
  );

  server.registerTool(
    "update_homepage_config",
    {
      title: "Update homepage config",
      description:
        "Update the singleton homepage configuration. WARNING: this is a site-wide setting — fetch with get_homepage_config first, modify the fields you need, and send back the FULL object. heroTiles is up to 4 framed hero tiles, each { productId?, collectionSlug?, imageUrl?, label?, labelNe? }: the tile links to the product (else the collection); its picture is imageUrl, else the collection heroImageUrl, else the product photo; label overrides the caption. An empty heroTiles shows the 4 newest products. Referenced product/post ids and collection slugs (newReleases, heroTiles, offersCards, campaignRail, clearance) must exist or the update fails with availableOptions. campaignRail.memberDiscountPercent is a whole percent (e.g. 10) applied on top of the offer price to compute the displayed member price. sectionAccents sets the editorial accent colour per section (offers/campaign/clearance/trust/who/memberCircle), each one of: gold | green | clay | cream | ink.",
      inputSchema: HomepageConfigSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const d = HomepageConfigSchema.parse(args);

        await assertHomepageReferences(d);

        const row = await prisma.homepageConfig.upsert({
          where: { id: 1 },
          update: { data: d },
          create: { id: 1, data: d },
        });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "HomepageConfig",
        });
        bumpTags(CACHE_TAGS.homepage, CACHE_TAGS.products, CACHE_TAGS.blog);
        return mcpJson({ config: row.data });
      } catch (err) {
        return mcpError(err, "update_homepage_config failed");
      }
    },
  );

  server.registerTool(
    "get_modules",
    {
      title: "Get modules",
      description:
        "Fetch the modules configuration, stored flags over the code defaults (feature flags for homepage sections, blog, bundles, collections, services, reviews, cart, search, announcement bar, etc.). Call this before update_modules.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "viewer");
        const row = await prisma.siteConfig.findUnique({ where: { id: 1 } });
        const stored =
          row?.data && typeof row.data === "object" && "modules" in row.data
            ? ((row.data as { modules?: Record<string, boolean> }).modules ?? {})
            : {};
        return mcpJson({ modules: { ...DEFAULT_MODULES, ...stored } });
      } catch (err) {
        return mcpError(err, "get_modules failed");
      }
    },
  );

  server.registerTool(
    "update_modules",
    {
      title: "Update modules",
      description:
        "Update the modules configuration (feature flags). Only pass the fields you want to change; unspecified fields retain their values. Examples: homeHero, homeBrandStrip, homeNewReleases, homeTagline, homeOffers, homeCampaignRail, homeClearance, homeTrustBand, homeWhoWeAre, homeFaq (its Q&As come from the \"faq\" page), homeMemberCircle, blogIndex, reviews, cart, announcementBar, etc.",
      inputSchema: ModulesSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const d = ModulesSchema.parse(args);

        const row = await prisma.siteConfig.findUnique({ where: { id: 1 } });
        const data = (row?.data as Record<string, unknown> | null) ?? {};
        const next = {
          ...data,
          modules: { ...DEFAULT_MODULES, ...(data.modules as object), ...d },
        };

        await prisma.siteConfig.upsert({
          where: { id: 1 },
          update: { data: next },
          create: { id: 1, data: next },
        });

        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "Modules",
          summary: Object.keys(d).join(", "),
        });
        bumpTags(CACHE_TAGS.site);
        return mcpJson({ modules: next.modules });
      } catch (err) {
        return mcpError(err, "update_modules failed");
      }
    },
  );

  server.registerTool(
    "get_announcement",
    {
      title: "Get announcement",
      description:
        "Fetch the singleton announcement bar configuration (enabled, message, link, colors, dismissable). Call this before update_announcement.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "viewer");
        const announcement = await prisma.announcement.findUnique({
          where: { id: 1 },
        });
        return mcpJson({ announcement: announcement ?? null });
      } catch (err) {
        return mcpError(err, "get_announcement failed");
      }
    },
  );

  server.registerTool(
    "update_announcement",
    {
      title: "Update announcement",
      description:
        "Update the singleton announcement bar. Fields: enabled (bool), message (string), href (optional link), bgColor/fgColor (hex), dismissable (bool). Defaults: bgColor=#c4a35a (gold), fgColor=#0a0806 (dark), dismissable=true.",
      inputSchema: AnnouncementSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const d = AnnouncementSchema.parse(args);
        const row = await prisma.announcement.upsert({
          where: { id: 1 },
          update: { ...d, messageNe: d.messageNe ?? null, href: d.href ?? null },
          create: { id: 1, ...d, messageNe: d.messageNe ?? null, href: d.href ?? null },
        });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "Announcement",
          summary: row.enabled ? "enabled" : "disabled",
        });
        bumpTags(CACHE_TAGS.site);
        return mcpJson({ announcement: row });
      } catch (err) {
        return mcpError(err, "update_announcement failed");
      }
    },
  );
}

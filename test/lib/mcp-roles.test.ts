// D-101: an AI connection gets exactly the rights of the person's admin role.
// So every MCP tool must demand exactly the role its HTTP admin route demands.
//
// Written as a lint over the real files, like route-guards.test.ts: the tool
// side is the first requireMcpRole() in each registerTool block, the route side
// is the requireRole() of the handler for that method. A tool that has no
// single route (or none) is listed with the role it must hold and why.

import { describe, it, expect, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const tools = vi.hoisted(
  () => new Map<string, (args: Record<string, unknown>) => Promise<{ isError?: boolean; content: { text: string }[] }>>(),
);
vi.mock("@modelcontextprotocol/sdk/server/mcp.js", () => ({
  McpServer: class {
    registerTool(name: string, _cfg: unknown, handler: never) {
      tools.set(name, handler);
    }
    registerPrompt() {}
  },
}));
vi.mock("@/lib/db", () => ({ prisma: {} }));

import { createMcpServer } from "@/lib/mcp/server";
import type { McpContext } from "@/lib/mcp/auth";
import { ROLE_RANK, type AdminRole } from "@/lib/auth/roles";

const ROUTES = "app/api/sysuser";
const TOOL_DIRS = ["lib/mcp/tools", "lib/mcp/prompts"];

/** tool -> [route folder under app/api/sysuser, HTTP method] */
const TOOL_ROUTE: Record<string, [string, string]> = {
  list_admin_activity: ["activity", "GET"],
  // content
  list_blog_posts: ["blog/posts", "GET"],
  get_blog_post: ["blog/posts/[id]", "GET"],
  create_blog_post: ["blog/posts", "POST"],
  update_blog_post: ["blog/posts/[id]", "PUT"],
  list_blog_categories: ["blog/categories", "GET"],
  create_blog_category: ["blog/categories", "POST"],
  update_blog_category: ["blog/categories/[slug]", "PUT"],
  list_blog_tags: ["blog/tags", "GET"],
  rename_blog_tag: ["blog/tags", "PUT"],
  get_brand_voice: ["brand-voice", "GET"],
  update_brand_voice: ["brand-voice", "PUT"],
  list_bundles: ["bundles", "GET"],
  get_bundle: ["bundles/[id]", "GET"],
  create_bundle: ["bundles", "POST"],
  update_bundle: ["bundles/[id]", "PUT"],
  list_categories: ["categories", "GET"],
  create_category: ["categories", "POST"],
  update_category: ["categories/[id]", "PUT"],
  list_collections: ["collections", "GET"],
  get_collection: ["collections/[id]", "GET"],
  create_collection: ["collections", "POST"],
  update_collection: ["collections/[id]", "PUT"],
  list_elements: ["elements", "GET"],
  create_element: ["elements", "POST"],
  update_element: ["elements/[slug]", "PUT"],
  list_faqs: ["faqs", "GET"],
  get_faq: ["faqs", "GET"],
  create_faq: ["faqs", "POST"],
  update_faq: ["faqs/[id]", "PUT"],
  list_pages: ["pages", "GET"],
  get_page: ["pages/[slug]", "GET"],
  create_page: ["pages", "POST"],
  update_page: ["pages/[slug]", "PUT"],
  list_practitioners: ["practitioners", "GET"],
  get_practitioner: ["practitioners/[id]", "GET"],
  create_practitioner: ["practitioners", "POST"],
  update_practitioner: ["practitioners/[id]", "PUT"],
  list_products: ["products", "GET"],
  get_product: ["products/[id]", "GET"],
  create_product: ["products", "POST"],
  update_product: ["products/[id]", "PUT"],
  reorder_products: ["products/order", "PUT"],
  list_redirects: ["redirects", "GET"],
  create_redirect: ["redirects", "POST"],
  update_redirect: ["redirects/[id]", "PUT"],
  list_reviews: ["reviews", "GET"],
  set_review_approval: ["reviews/[id]", "PATCH"],
  create_review: ["reviews", "POST"],
  list_services: ["services", "GET"],
  get_service: ["services", "GET"],
  create_service: ["services", "POST"],
  update_service: ["services/[slug]", "PUT"],
  list_showrooms: ["showrooms", "GET"],
  create_showroom: ["showrooms", "POST"],
  update_showroom: ["showrooms/[key]", "PUT"],
  get_site_config: ["site", "GET"],
  update_site_config: ["site", "PUT"],
  get_homepage_config: ["homepage", "GET"],
  update_homepage_config: ["homepage", "PUT"],
  get_modules: ["modules", "GET"],
  update_modules: ["modules", "PUT"],
  get_announcement: ["announcement", "GET"],
  update_announcement: ["announcement", "PUT"],
  // media (product image tools save through the product route, editor)
  upload_media: ["media/sign", "POST"],
  sign_media_upload: ["media/sign", "POST"],
  confirm_media_upload: ["media/confirm", "POST"],
  list_media: ["media", "GET"],
  update_media: ["media/[id]", "PUT"],
  add_product_images: ["products/[id]", "PUT"],
  remove_product_image: ["products/[id]", "PUT"],
  reorder_product_images: ["products/[id]", "PUT"],
  set_entity_image: ["products/[id]", "PUT"],
  // operations
  list_orders: ["orders", "GET"],
  get_order: ["orders/[id]", "GET"],
  update_order_status: ["orders/[id]", "PATCH"],
  list_customers: ["customers", "GET"],
  get_customer: ["customers", "GET"],
  list_member_leads: ["member-leads", "GET"],
  update_member_lead_status: ["member-leads/[id]", "PATCH"],
  promote_member_lead: ["member-leads/[id]/promote", "POST"],
  list_stock: ["stock/levels", "GET"],
  list_stock_movements: ["stock/movements", "GET"],
  record_stock_count: ["stock/movements", "POST"],
  transfer_stock: ["stock/transfers", "POST"],
  list_crm_leads: ["crm", "GET"],
  get_crm_lead: ["crm/[id]", "GET"],
  create_crm_lead: ["crm", "POST"],
  set_crm_lead_status: ["crm/[id]/status", "PATCH"],
  add_crm_followup: ["crm/[id]/followups", "POST"],
  list_sales: ["sales", "GET"],
  get_sale: ["sales/[id]", "GET"],
  create_sale: ["sales", "POST"],
  confirm_sale: ["sales/[id]/confirm", "POST"],
  void_sale: ["sales/[id]/void", "POST"],
  list_b2b_accounts: ["b2b/accounts", "GET"],
  get_b2b_account: ["b2b/accounts/[id]", "GET"],
  list_b2b_deals: ["b2b/deals", "GET"],
  get_b2b_deal: ["b2b/deals/[id]", "GET"],
  list_b2b_payments: ["b2b/accounts/[id]/payments", "GET"],
  list_b2b_tiers: ["b2b/tiers", "GET"],
  convert_lead_to_b2b: ["b2b/convert-lead", "POST"],
  add_b2b_payment: ["b2b/accounts/[id]/payments", "POST"],
  create_b2b_deal: ["b2b/deals", "POST"],
  set_b2b_deal_stage: ["b2b/deals/[id]/stage", "PATCH"],
  set_b2b_quote_lines: ["b2b/deals/[id]/quote-lines", "PUT"],
  list_footfall: ["footfall", "GET"],
  record_footfall: ["footfall", "POST"],
  list_social_metrics: ["marketing/social-metrics", "GET"],
  list_ad_spend: ["marketing/ad-spend", "GET"],
  list_content_log: ["marketing/content-log", "GET"],
  list_delivery_log: ["delivery", "GET"],
  record_delivery_event: ["orders/[id]/delivery", "POST"],
  list_staff: ["staff", "GET"],
  list_lead_sources: ["lead-sources", "GET"],
  list_payment_methods: ["payment-methods", "GET"],
  list_couriers: ["couriers", "GET"],
};

/** Tools with no admin route of their own: the role each must hold, and why. */
const NO_ROUTE: Record<string, AdminRole | "none"> = {
  // Audits every translatable table; reads only. Viewer, like the content lists.
  list_missing_nepali: "viewer",
  // Patches only the *Ne columns of any content row; content writes are editor.
  set_nepali_fields: "editor",
  // The Telegram/web upload-session flow has no /api/sysuser route.
  create_upload_session: "editor",
  attach_upload_slot: "editor",
  cancel_upload_session: "editor",
  get_upload_session: "viewer",
  list_upload_sessions: "viewer",
  // A static SOP text with no data in it.
  get_product_listing_workflow: "none",
};

function toolRoles(): Map<string, AdminRole | "none"> {
  const out = new Map<string, AdminRole | "none">();
  for (const dir of TOOL_DIRS) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      const src = readFileSync(join(dir, f), "utf8");
      const parts = src.split(/server\.registerTool\(\s*/).slice(1);
      for (const part of parts) {
        const name = /^"([a-z_0-9]+)"/.exec(part)?.[1];
        if (!name) continue;
        const role = /requireMcpRole\(ctx,\s*"(\w+)"\)/.exec(part)?.[1];
        out.set(name, (role as AdminRole) ?? "none");
      }
    }
  }
  return out;
}

function routeRole(route: string, method: string): AdminRole | null {
  const src = readFileSync(join(ROUTES, route, "route.ts"), "utf8");
  let current: string | null = null;
  for (const line of src.split("\n")) {
    const m = /export async function (GET|POST|PATCH|PUT|DELETE)/.exec(line);
    if (m) current = m[1];
    const g = /requireRole\("(\w+)"\)/.exec(line);
    if (g && current === method) return g[1] as AdminRole;
  }
  return null;
}

describe("MCP tool roles equal their HTTP route roles", () => {
  const roles = toolRoles();

  it("finds every tool (no silently empty sweep)", () => {
    expect(roles.size).toBeGreaterThan(110);
  });

  it("every tool is either mapped to a route or listed as route-less", () => {
    const unknown = [...roles.keys()].filter((t) => !(t in TOOL_ROUTE) && !(t in NO_ROUTE));
    expect(unknown, "add the tool to TOOL_ROUTE or NO_ROUTE").toEqual([]);
    const stale = [...Object.keys(TOOL_ROUTE), ...Object.keys(NO_ROUTE)].filter((t) => !roles.has(t));
    expect(stale, "mapped tool that no longer exists").toEqual([]);
  });

  it.each(Object.entries(TOOL_ROUTE).map(([t, [r, m]]) => [t, m, r]))("%s requires what %s %s requires", (tool, method, route) => {
    const want = routeRole(route, method);
    expect(want, `no requireRole found for ${method} ${route}`).not.toBeNull();
    expect(roles.get(tool), `${tool} vs ${method} ${route}`).toBe(want);
  });

  it.each(Object.entries(NO_ROUTE))("%s (no route) requires %s", (tool, want) => {
    expect(roles.get(tool)).toBe(want);
  });

  it("the specific D-101 corrections hold", () => {
    expect(roles.get("list_admin_activity")).toBe("owner");
    for (const t of ["list_customers", "get_customer", "list_orders", "get_order", "update_order_status", "update_member_lead_status", "list_crm_leads", "list_sales", "list_b2b_accounts", "list_stock", "list_delivery_log", "list_footfall"])
      expect(roles.get(t), t).toBe("staff");
  });
});

describe("a token below the required role is refused before anything runs", () => {
  const ctx: McpContext = { tokenId: "t", tokenName: "t", role: "viewer", actor: "mcp:t" };
  createMcpServer(ctx);
  const roles = toolRoles();

  const below: Record<string, AdminRole | null> = { viewer: null, staff: "viewer", editor: "staff", owner: "editor" };
  const cases = [...roles.entries()].filter(([, r]) => r !== "none" && r !== "viewer") as [string, AdminRole][];

  it("registers the same tools the lint found", () => {
    expect([...tools.keys()].sort()).toEqual([...roles.keys()].sort());
  });

  it.each(cases)("%s needs %s", async (tool, need) => {
    ctx.role = below[need]!;
    expect(ROLE_RANK[ctx.role]).toBeLessThan(ROLE_RANK[need]);
    const res = await tools.get(tool)!({});
    expect(res.isError).toBe(true);
    const body = JSON.parse(res.content[0].text);
    expect(body.statusCode).toBe(403);
    expect(body.error).toContain(`requires "${need}"`);
  });
});

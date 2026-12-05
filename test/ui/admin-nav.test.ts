import { describe, expect, it } from "vitest";
import { NAV, activeNav, navForRole, sectionPages } from "@/components/sysuser/nav";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

const hrefs = (role?: string) => navForRole(role).flatMap((s) => s.items.map((i) => i.href));

describe("admin nav", () => {
  it("has at most seven top-level sections", () => {
    expect(NAV.length).toBeLessThanOrEqual(7);
  });

  it("highlights exactly one item: the longest match", () => {
    expect(activeNav("/sysuser")?.item.href).toBe("/sysuser");
    expect(activeNav("/sysuser/orders/abc")?.item.href).toBe("/sysuser/orders");
    expect(activeNav("/sysuser/blog/tags")?.item.href).toBe("/sysuser/blog");
    // /sysuser/sales must not match /sysuser/salesX-like prefixes
    expect(activeNav("/sysuser/salesman")).toBeNull();
  });

  it("keeps the old role rules: staff see only operations items", () => {
    const staff = hrefs("staff");
    for (const h of ["/sysuser", "/sysuser/orders", "/sysuser/sales", "/sysuser/stock", "/sysuser/crm", "/sysuser/footfall", "/sysuser/marketing", "/sysuser/staff"]) {
      expect(staff).toContain(h);
    }
    for (const h of ["/sysuser/products", "/sysuser/homepage", "/sysuser/site", "/sysuser/users", "/sysuser/media"]) {
      expect(staff).not.toContain(h);
    }
  });

  it("shows owner-only pages to owners only", () => {
    expect(hrefs("owner")).toContain("/sysuser/users");
    expect(hrefs("owner")).toContain("/sysuser/activity");
    for (const r of ["editor", "viewer", "staff", undefined]) {
      expect(hrefs(r)).not.toContain("/sysuser/users");
      expect(hrefs(r)).not.toContain("/sysuser/activity");
    }
  });

  it("gives every admin page route a nav home (no orphans)", () => {
    const root = path.join(__dirname, "../../app/sysuser/(authed)");
    const topLevel = readdirSync(root).filter(
      (d) => statSync(path.join(root, d)).isDirectory() && !d.startsWith("["),
    );
    const all = hrefs("owner");
    // oauth-consent is a one-off approval screen reached from an AI client, not a page to browse to.
    for (const d of topLevel.filter((d) => d !== "oauth-consent")) {
      const href = `/sysuser/${d}`;
      expect(activeNav(href, navForRole("owner")), `${href} has no nav entry`).not.toBeNull();
      expect(all.some((h) => href === h || href.startsWith(h + "/"))).toBe(true);
    }
  });

  it("shows the seven sections as top tabs, filtered by role, each linking to its first page", () => {
    const owner = navForRole("owner");
    expect(owner.map((s) => s.id)).toEqual(["home", "sell", "stock", "customers", "products", "website", "settings"]);
    expect(navForRole("staff").map((s) => s.id)).toEqual(["home", "sell", "stock", "customers", "website", "settings"]);
    for (const s of owner) expect(s.items[0].href.startsWith("/sysuser")).toBe(true);
  });
});

describe("side bar: the pages of the active section", () => {
  const owner = navForRole("owner");

  it("lists only the section of the current page, with the current page marked", () => {
    const side = sectionPages("/sysuser/orders/abc", owner);
    expect(side?.section.id).toBe("sell");
    expect(side?.section.items.map((i) => i.href)).toEqual([
      "/sysuser/sales",
      "/sysuser/orders",
      "/sysuser/b2b",
      "/sysuser/delivery",
    ]);
    expect(side?.activeHref).toBe("/sysuser/orders");
  });

  it("follows the longest match inside a section (blog tags are the Blog page of Website)", () => {
    const side = sectionPages("/sysuser/blog/tags", owner);
    expect(side?.section.id).toBe("website");
    expect(side?.activeHref).toBe("/sysuser/blog");
  });

  it("never lists a page from another section", () => {
    for (const s of owner) {
      for (const item of s.items) {
        const side = sectionPages(item.href, owner);
        if (!side) continue;
        expect(side.section.id).toBe(s.id);
        expect(side.section.items.map((i) => i.href)).toContain(item.href);
        expect(side.activeHref).toBe(item.href);
      }
    }
  });

  it("is left out for one-page sections: the top tab already says where you are", () => {
    expect(sectionPages("/sysuser", owner)).toBeNull();
    expect(sectionPages("/sysuser/stock", owner)).toBeNull();
  });

  it("has no side bar on a page without a nav home (the AI approval screen)", () => {
    expect(sectionPages("/sysuser/oauth-consent/abc", owner)).toBeNull();
  });

  it("applies the role filter to the pages it lists", () => {
    const staff = navForRole("staff");
    const customers = sectionPages("/sysuser/crm", staff);
    expect(customers?.section.items.map((i) => i.href)).toEqual([
      "/sysuser/customers",
      "/sysuser/crm",
      "/sysuser/footfall",
      "/sysuser/member-leads",
    ]);
    // Reviews is not a staff page
    expect(sectionPages("/sysuser/reviews", staff)).toBeNull();
    // Website shrinks to one page for staff, so no side bar
    expect(sectionPages("/sysuser/marketing", staff)).toBeNull();
    expect(sectionPages("/sysuser/marketing", owner)?.section.items.length).toBeGreaterThan(1);
    // Settings for staff: Staff and My account
    expect(sectionPages("/sysuser/account", staff)?.section.items.map((i) => i.href)).toEqual([
      "/sysuser/staff",
      "/sysuser/account",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import { NAV, activeNav, navForRole } from "@/components/sysuser/nav";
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
});

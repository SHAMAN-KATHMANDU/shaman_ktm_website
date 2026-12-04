import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { NAV } from "@/components/sysuser/nav";

// The h1 of every nav page is its nav label (staff words, one name per page).
const root = path.join(__dirname, "../../app/sysuser/(authed)");

function sourceOf(href: string): string {
  const dir = path.join(root, href.replace("/sysuser", ""));
  return readdirSync(dir)
    .filter((f) => f.endsWith(".tsx"))
    .map((f) => readFileSync(path.join(dir, f), "utf8"))
    .join("\n");
}

describe("admin page titles", () => {
  for (const item of NAV.flatMap((s) => s.items)) {
    it(`${item.href} is titled "${item.label}"`, () => {
      const label = item.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      expect(sourceOf(item.href)).toMatch(new RegExp(`<PageHeader\\s[^]{0,200}?\\btitle="${label}"`));
    });
  }

  it("uses each nav label and each page once", () => {
    const items = NAV.flatMap((s) => s.items);
    expect(new Set(items.map((i) => i.href)).size).toBe(items.length);
    expect(new Set(items.map((i) => i.label)).size).toBe(items.length);
  });
});

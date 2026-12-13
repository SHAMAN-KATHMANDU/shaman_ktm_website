// WP-04 guards: nothing on the new homepage waits at opacity 0 (D-31), the wall
// carries the page's single h1, the drafted copy uses no banned word (D-77) and
// every drafted text exists in both languages.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import en from "@/lib/i18n/messages/en.json";
import ne from "@/lib/i18n/messages/ne.json";

const read = (p: string) => readFileSync(join(__dirname, "..", "..", p), "utf8");
const FILES = [
  "home-page",
  "product-wall",
  "rail",
  "dark-band",
  "magazine-block",
  "collection-cover",
  "material-panel",
  "session-card",
  "showroom-card",
  "story-card",
  "campaign-strip",
].map((f) => `components/site/home/${f}.tsx`);

describe("new homepage (WP-04)", () => {
  it("nothing starts hidden: no opacity-0, reveal or scroll observer", () => {
    for (const f of FILES) {
      const src = read(f);
      expect(src, f).not.toMatch(/opacity-0|data-reveal|ScrollReveal|IntersectionObserver|hero-load/);
    }
  });

  // SEO audit 2026-12: the h1 is visible (it was sr-only) and names what the shop sells.
  it("HomePage holds the only h1, visible, outside any switchable section", () => {
    const page = read("components/site/home/home-page.tsx");
    expect(page).toMatch(/<h1 className="[^"]*font-display[^"]*">\{t\.introTitle\}/);
    expect(page).not.toMatch(/<h1 className="sr-only">/);
    expect(page.indexOf("<h1")).toBeLessThan(page.indexOf("modules.homeHero"));
    for (const f of FILES.filter((x) => !x.includes("home-page"))) {
      expect(read(f), f).not.toContain("<h1");
    }
  });

  it("the page imports no gold or retired element cards", () => {
    const src = FILES.map(read).join("\n");
    expect(src).not.toMatch(/seal-gold|text-metal|bg-metal|ElementsGrid|HomeFaq|TrustBand/);
    // globals.css carries an old under-construction rule for .bg-line / .fg-line (top: 30%).
    expect(src).not.toMatch(/\b(bg|fg)-line\b/);
  });

  it("drafted copy has no banned word, no exclamation mark, and a Nepali twin", () => {
    const banned = /luxury|premium|exquisite|stunning|vibes|good energy/i;
    for (const k of [
      "magazineA", "magazineB", "magazineC",
      "materialWood", "materialBrassMetal", "materialShellPearl", "materialBambooRope",
    ] as const) {
      for (const f of ["heading", "text"] as const) {
        const e = en.homeSections[k][f];
        const n = ne.homeSections[k][f];
        expect(e, `${k}.${f}`).not.toMatch(banned);
        expect(e, `${k}.${f}`).not.toContain("!");
        expect(n.trim().length, `${k}.${f} ne`).toBeGreaterThan(f === "heading" ? 3 : 30);
      }
    }
  });
});

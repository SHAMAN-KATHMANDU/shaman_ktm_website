// R5-8 (D-118) and R5-7 (D-117): the Shop panel and the phone menu list a
// material family only from 5 published pieces; the eighth family is "other".
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { ShopLinks } from "@/components/site/layout/shop-links";
import { EMPTY_CHROME } from "@/lib/site-nav";

const render = (counts: Record<string, number>, layout: "panel" | "sheet", locale: "en" | "ne" = "en") =>
  renderToStaticMarkup(
    createElement(ShopLinks, { chrome: { ...EMPTY_CHROME, materialCounts: counts }, locale, layout }),
  );

describe("Shop panel and phone menu material list", () => {
  const counts = { wood: 121, "brass-metal": 96, "shell-pearl": 56, "stone-crystal": 40, "bamboo-rope": 43, textile: 22, clay: 1, other: 29 };

  it("lists a family with at least 5 pieces and leaves out one with fewer (clay has 1)", () => {
    for (const layout of ["panel", "sheet"] as const) {
      const html = render(counts, layout);
      expect(html).toContain('href="/products?material=wood"');
      expect(html).toContain('href="/products?material=other"');
      expect(html).not.toContain("material=clay");
    }
  });

  it("lists exactly at the threshold of 5, not at 4", () => {
    expect(render({ clay: 5 }, "panel")).toContain("material=clay");
    expect(render({ clay: 4 }, "panel")).not.toContain("material=clay");
  });

  it("hides the whole By material group while no family qualifies", () => {
    expect(render({}, "panel")).not.toContain("By material");
    expect(render(counts, "panel")).toContain("By material");
  });

  it("names the eighth family in English and Nepali", () => {
    expect(render(counts, "sheet")).toContain("Other materials");
    expect(render(counts, "sheet", "ne")).toContain("अन्य सामग्री");
  });
});

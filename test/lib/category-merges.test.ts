// R5-9 (D-119): four small categories merge by permanent redirect, English and Nepali.
import { describe, expect, it } from "vitest";
import { CATEGORY_MERGES, categoryMergeRedirects } from "@/lib/category-merges";

describe("category merges", () => {
  it("maps the four old categories to the agreed new ones", () => {
    expect(CATEGORY_MERGES).toEqual({
      mirrors: "wall-decor",
      "hanging-decoration": "wall-decor",
      "seashell-items": "home-and-altar",
      "boxes-and-storage": "furniture",
    });
  });

  it("redirects each old address, and its /ne twin, permanently", () => {
    const r = categoryMergeRedirects();
    expect(r).toHaveLength(8);
    expect(r).toContainEqual({ source: "/categories/mirrors", destination: "/categories/wall-decor", permanent: true });
    expect(r).toContainEqual({ source: "/ne/categories/boxes-and-storage", destination: "/ne/categories/furniture", permanent: true });
    expect(r.every((x) => x.permanent)).toBe(true);
  });

  it("never redirects a category to itself or to another merged one", () => {
    for (const [from, to] of Object.entries(CATEGORY_MERGES)) {
      expect(to).not.toBe(from);
      expect(CATEGORY_MERGES[to]).toBeUndefined();
    }
  });
});

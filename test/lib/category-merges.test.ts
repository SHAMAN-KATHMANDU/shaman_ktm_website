// R5-9 (D-119): four small categories merge by permanent redirect, English and Nepali.
import { describe, expect, it } from "vitest";
import {
  CATEGORY_MERGES,
  PLANNED_CATEGORY_MERGES,
  PLANNED_STORY_SLUG_REDIRECTS,
  STORY_SLUG_REDIRECTS,
  categoryMergeRedirects,
  legacyRedirects,
} from "@/lib/category-merges";

describe("category merges", () => {
  it("ships with no live redirect until the CMS moves are done (runbook)", () => {
    expect(CATEGORY_MERGES).toEqual({});
    expect(STORY_SLUG_REDIRECTS).toEqual({});
    expect(legacyRedirects()).toEqual([]);
  });

  it("maps the four old categories to the agreed new ones", () => {
    expect(PLANNED_CATEGORY_MERGES).toEqual({
      mirrors: "wall-decor",
      "hanging-decoration": "wall-decor",
      "seashell-items": "home-and-altar",
      "boxes-and-storage": "furniture",
    });
  });

  it("redirects each old address, and its /ne twin, permanently", () => {
    const r = categoryMergeRedirects(PLANNED_CATEGORY_MERGES);
    expect(r).toHaveLength(8);
    expect(r).toContainEqual({ source: "/categories/mirrors", destination: "/categories/wall-decor", permanent: true });
    expect(r).toContainEqual({ source: "/ne/categories/boxes-and-storage", destination: "/ne/categories/furniture", permanent: true });
    expect(r.every((x) => x.permanent)).toBe(true);
  });

  it("never redirects a category to itself or to another merged one", () => {
    for (const [from, to] of Object.entries(PLANNED_CATEGORY_MERGES)) {
      expect(to).not.toBe(from);
      expect(PLANNED_CATEGORY_MERGES[to]).toBeUndefined();
    }
  });

  it("also redirects the renamed showrooms story, English and Nepali (R4-7)", () => {
    const r = legacyRedirects(PLANNED_CATEGORY_MERGES, PLANNED_STORY_SLUG_REDIRECTS);
    expect(r).toHaveLength(10);
    expect(r).toContainEqual({
      source: "/stories/visit-our-four-showrooms-in-the-kathmandu-valley",
      destination: "/stories/visit-our-showrooms-in-the-kathmandu-valley",
      permanent: true,
    });
    expect(r).toContainEqual({
      source: "/ne/stories/visit-our-four-showrooms-in-the-kathmandu-valley",
      destination: "/ne/stories/visit-our-showrooms-in-the-kathmandu-valley",
      permanent: true,
    });
  });
});

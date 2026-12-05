import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/messages/en.json";
import ne from "@/lib/i18n/messages/ne.json";
import {
  FOOTER_EXPLORE,
  FOOTER_LEGAL,
  FOOTER_SUPPORT,
  MATERIAL_FAMILIES,
  PRIMARY_NAV,
  isSection,
  materialHref,
  visibleFooterLinks,
} from "@/lib/site-nav";

describe("site nav config (WP-02)", () => {
  it("main navigation is Shop, Sessions, Stories, Showrooms (D-83), Showrooms opens /contact (D-104)", () => {
    expect(PRIMARY_NAV.map((i) => i.key)).toEqual([
      "shop",
      "sessions",
      "stories",
      "showrooms",
    ]);
    expect(PRIMARY_NAV.find((i) => i.key === "showrooms")?.href).toBe("/contact");
    expect(PRIMARY_NAV.filter((i) => i.panel).map((i) => i.key)).toEqual(["shop"]);
  });

  it("every label has an English and a Nepali string", () => {
    for (const dict of [en, ne] as Array<typeof en>) {
      for (const i of PRIMARY_NAV) expect(dict.nav[i.key]).toBeTruthy();
      for (const l of [...FOOTER_EXPLORE, ...FOOTER_SUPPORT, ...FOOTER_LEGAL]) {
        const group = l.from === "nav" ? dict.nav : dict.footer;
        expect((group as Record<string, unknown>)[l.label], l.label).toBeTruthy();
      }
      for (const m of MATERIAL_FAMILIES) expect(dict.nav.materials[m], m).toBeTruthy();
    }
  });

  it("links the eight material families through ?material=", () => {
    expect(MATERIAL_FAMILIES).toHaveLength(8);
    expect(materialHref("brass-metal")).toBe("/products?material=brass-metal");
  });

  it("hides Bundles while there is none, and Wholesale while the module is off", () => {
    const labels = (flags: { bundles: boolean; wholesale: boolean }) =>
      visibleFooterLinks(FOOTER_EXPLORE, flags).map((l) => l.label);
    expect(labels({ bundles: false, wholesale: false })).toEqual([
      "shop",
      "sessions",
      "stories",
    ]);
    expect(labels({ bundles: true, wholesale: true })).toContain("bundles");
  });

  it("footer carries the Exchange Policy link", () => {
    expect(FOOTER_SUPPORT.map((l) => l.href)).toContain("/pages/exchange");
  });

  it("marks the Shop section for collection, category and product paths", () => {
    const shop = PRIMARY_NAV[0].sections;
    expect(isSection("/products/x", shop)).toBe(true);
    expect(isSection("/categories/statues", shop)).toBe(true);
    expect(isSection("/energy", shop)).toBe(false);
  });
});

// WP-08: the material proposal for the owner (docs/rebuild/WP-08-materials.json)
// must agree with the storefront's own family matcher, so what the owner reads
// is what the shop does once the values are loaded.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { materialFamiliesOf } from "@/lib/catalogue/filters";

interface Row {
  slug: string;
  name: string;
  material: string;
  materialNe: string;
  family: string[];
  basis: string;
}
const rows: Row[] = JSON.parse(readFileSync("docs/rebuild/WP-08-materials.json", "utf8"));

describe("WP-08 material proposal", () => {
  it("has one row per slug", () => {
    expect(new Set(rows.map((r) => r.slug)).size).toBe(rows.length);
  });

  it("family is exactly what the storefront derives from the Material text", () => {
    for (const r of rows) expect({ slug: r.slug, family: materialFamiliesOf(r.material) }).toEqual({ slug: r.slug, family: r.family });
  });

  it("has a Nepali twin and a stated basis for every filled material, and no family for an empty one", () => {
    for (const r of rows) {
      if (r.material) {
        expect(r.materialNe, r.slug).not.toBe("");
        expect(r.basis, r.slug).not.toBe("");
      } else {
        expect(r.family, r.slug).toEqual([]);
      }
    }
  });

  it("keeps maker, origin and sales words out of the Material text (D-88, brand voice)", () => {
    for (const r of rows) expect(r.material, r.slug).not.toMatch(/kathmandu|handmade|premium|luxury|curated|sustainab/i);
  });
});

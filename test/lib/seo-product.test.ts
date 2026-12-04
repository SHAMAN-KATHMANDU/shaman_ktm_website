// WP-12: product titles and descriptions follow brand voice 9.11, and the
// Product JSON-LD never says InStock for a piece that only offers Reserve.

import { describe, expect, it } from "vitest";
import { productSeoDescription, productSeoTitle } from "@/lib/seo";
import { productJsonLd } from "@/lib/structured-data";
import {
  META_AVAILABILITY,
  SCHEMA_AVAILABILITY,
  availabilityOf,
  productUnits,
} from "@/lib/stock/availability";

describe("productSeoTitle (9.11: Name | Shaman Kathmandu, 60 at most)", () => {
  it("is the name, a pipe and the brand", () => {
    expect(productSeoTitle("Ganesha Statue, Saur Wood")).toBe("Ganesha Statue, Saur Wood | Shaman Kathmandu");
  });
  it("cuts a long name at a word so the whole title stays within 60", () => {
    const t = productSeoTitle("Hand-carved Wooden Ganesha Statue With Lotus Base And Brass Inlay Detail");
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t.endsWith(" | Shaman Kathmandu")).toBe(true);
    expect(t).not.toMatch(/\|.*\|/);
  });
});

describe("productSeoDescription (9.11: opening line plus material and Kathmandu, 155 at most)", () => {
  it("adds the material and Kathmandu after the opening line", () => {
    expect(productSeoDescription("A quiet bowl for the table. More text follows here.", "Bronze")).toBe(
      "A quiet bowl for the table. Bronze, Kathmandu.",
    );
  });
  it("without a material it is the opening line alone", () => {
    expect(productSeoDescription("A quiet bowl for the table. More text.", null)).toBe("A quiet bowl for the table.");
  });
  it("never passes 155 characters, and keeps the material and Kathmandu when it cuts", () => {
    const long = "word ".repeat(80) + ".";
    const d = productSeoDescription(long, "Saur wood");
    expect(d.length).toBeLessThanOrEqual(155);
    expect(d.endsWith("Saur wood, Kathmandu.")).toBe(true);
  });
  it("flattens markdown", () => {
    expect(productSeoDescription("A [bowl](https://x.test) for **you**. Next.", "Brass")).toBe(
      "A bowl for you. Brass, Kathmandu.",
    );
  });
});

describe("availability: untracked never reads as in stock", () => {
  it("maps units to the three states", () => {
    expect(availabilityOf(3)).toBe("in_stock");
    expect(availabilityOf(0)).toBe("out_of_stock");
    expect(availabilityOf(null)).toBe("reserve_only");
  });
  it("sums variation stock; no variations use the product count; null stays untracked", () => {
    expect(productUnits(null, [2, 0, 1])).toBe(3);
    expect(productUnits(5, [])).toBe(5);
    expect(productUnits(undefined, [])).toBeNull();
    expect(productUnits(null, [0, 0])).toBe(0);
  });
  it("schema.org and Meta values", () => {
    expect(SCHEMA_AVAILABILITY.reserve_only).toBe("https://schema.org/InStoreOnly");
    expect(META_AVAILABILITY.reserve_only).toBe("available for order");
    expect(META_AVAILABILITY.in_stock).toBe("in stock");
    expect(META_AVAILABILITY.out_of_stock).toBe("out of stock");
  });
});

const base = {
  url: "https://www.shamankathmandu.com/products/bowl",
  name: "Bowl",
  description: "A bowl.",
  images: ["/a.jpg", null],
  price: 4500,
  currency: "NPR",
  priceOnEnquiry: false,
};

const availabilityOfOffer = (ld: ReturnType<typeof productJsonLd>) =>
  (ld.offers as { availability: string }).availability;

describe("productJsonLd", () => {
  it("InStock only when units > 0", () => {
    expect(availabilityOfOffer(productJsonLd({ ...base, units: 2 }))).toBe("https://schema.org/InStock");
  });
  it("an untracked piece is InStoreOnly, a counted-out one OutOfStock", () => {
    expect(availabilityOfOffer(productJsonLd({ ...base, units: null }))).toBe("https://schema.org/InStoreOnly");
    expect(availabilityOfOffer(productJsonLd({ ...base, units: 0 }))).toBe("https://schema.org/OutOfStock");
  });
  it("price on enquiry has no offer; images are absolute; a JSON round trip keeps the shape", () => {
    expect(productJsonLd({ ...base, priceOnEnquiry: true, units: 1 }).offers).toBeUndefined();
    const parsed = JSON.parse(JSON.stringify(productJsonLd({ ...base, units: 1 })));
    expect(parsed["@type"]).toBe("Product");
    expect(parsed.image).toHaveLength(1);
    expect(parsed.image[0]).toMatch(/^https?:\/\/.*\/a\.jpg$/);
    expect(parsed.offers).toMatchObject({ "@type": "Offer", price: 4500, priceCurrency: "NPR" });
  });
});

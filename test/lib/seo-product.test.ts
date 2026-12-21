// WP-12: product titles and descriptions follow brand voice 9.11, and the
// Product JSON-LD never says InStock for a piece that only offers Reserve.

import { describe, expect, it } from "vitest";
import { buildMetadata, fitSeoTitle, productSeoDescription, seoTitleFor } from "@/lib/seo";
import { buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { organizationJsonLd, productJsonLd, showroomJsonLd } from "@/lib/structured-data";
import {
  META_AVAILABILITY,
  SCHEMA_AVAILABILITY,
  availabilityOf,
  productUnits,
} from "@/lib/stock/availability";

describe("seoTitleFor (9.11: Name | Shaman Kathmandu, 60 at most)", () => {
  it("is the name, a pipe and the brand", () => {
    expect(seoTitleFor("Ganesha Statue, Saur Wood")).toBe("Ganesha Statue, Saur Wood | Shaman Kathmandu");
  });
  it("cuts a long name at a word so the whole title stays within 60", () => {
    const t = seoTitleFor("Hand-carved Wooden Ganesha Statue With Lotus Base And Brass Inlay Detail");
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t.endsWith(" | Shaman Kathmandu")).toBe(true);
    expect(t).not.toMatch(/\|.*\|/);
  });
});

describe("built titles and descriptions are cut to 9.11, typed CMS values are not", () => {
  it("fitSeoTitle keeps the brand tail and cuts the name at a word", () => {
    const t = fitSeoTitle("Sound Healing Session (Private) in Kathmandu | Shaman Kathmandu");
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t.endsWith(" | Shaman Kathmandu")).toBe(true);
    expect(fitSeoTitle("Short | Shaman Kathmandu")).toBe("Short | Shaman Kathmandu");
  });
  it("buildMetadata cuts a fallback, leaves a CMS value alone", () => {
    const long = "Word ".repeat(40);
    const built = buildMetadata({ fallbackTitle: `${long} | Shaman Kathmandu`, fallbackDescription: long, path: "/x" });
    expect(String(built.title).length).toBeLessThanOrEqual(60);
    expect(String(built.description).length).toBeLessThanOrEqual(155);
    const typed = buildMetadata({ seoTitle: long, seoDescription: long, fallbackTitle: "x", path: "/x" });
    expect(typed.title).toBe(long.trim());
    expect(typed.description).toBe(long.trim());
  });
});

describe("productSeoDescription (9.11, D-120: opening line plus the material, no city, 155 at most)", () => {
  it("adds the material after the opening line, with no city", () => {
    expect(productSeoDescription("A quiet bowl for the table. More text follows here.", "Bronze")).toBe(
      "A quiet bowl for the table. Bronze.",
    );
  });
  it("never ends with Kathmandu, in English or Nepali", () => {
    expect(productSeoDescription("A quiet bowl.", "कांसा")).toBe("A quiet bowl. कांसा.");
    expect(productSeoDescription("A quiet bowl.", "Brass")).not.toMatch(/Kathmandu|काठमाडौं/);
  });
  it("without a material it is the opening line alone", () => {
    expect(productSeoDescription("A quiet bowl for the table. More text.", null)).toBe("A quiet bowl for the table.");
  });
  it("never passes 155 characters, and keeps the material when it cuts", () => {
    const long = "word ".repeat(80) + ".";
    const d = productSeoDescription(long, "Saur wood");
    expect(d.length).toBeLessThanOrEqual(155);
    expect(d.endsWith("Saur wood.")).toBe(true);
  });
  it("flattens markdown", () => {
    expect(productSeoDescription("A [bowl](https://x.test) for **you**. Next.", "Brass")).toBe(
      "A bowl for you. Brass.",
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

// Structured data of the other page kinds parses and has the fields search engines need.
describe("JSON-LD of the other page kinds", () => {
  const roundTrip = <T,>(v: T) => JSON.parse(JSON.stringify(v).replace(/</g, "\\u003c")) as T;

  it("Organization", () => {
    const o = roundTrip(organizationJsonLd({ sameAs: [], contact: null }));
    expect(o["@type"]).toBe("Organization");
    expect(o.name).toBe("Shaman Kathmandu");
    expect(o.logo).toMatch(/^https?:\/\//);
  });

  it("each showroom is a LocalBusiness (Store is its schema.org subtype) with an address and a parent", () => {
    const s = roundTrip(
      showroomJsonLd({ key: "thamel", name: "Thamel", address: "Sherbhawan, Thamel, Kathmandu 44600", whatsapp: "9779820151135" } as never),
    );
    expect(["Store", "LocalBusiness"]).toContain(s["@type"]);
    expect(s.address).toMatchObject({ "@type": "PostalAddress", postalCode: "44600", addressCountry: "NP" });
    expect(s.parentOrganization).toBeTruthy();
    expect(s["@id"]).toMatch(/\/showrooms\/thamel#store$/);
    expect(s.url).toMatch(/\/showrooms\/thamel$/);
    // Nothing invented: no hours, geo or map until the owner enters them.
    expect(s.openingHours).toBeUndefined();
    expect(s.geo).toBeUndefined();
    expect(s.hasMap).toBeUndefined();
  });

  it("a showroom with hours, coordinates and a map link carries them (SEO audit 2026-12)", () => {
    const s = roundTrip(
      showroomJsonLd({
        key: "thamel", name: "Thamel", address: "Sherbhawan, Thamel, Kathmandu 44600", whatsapp: "9779820151135",
        openingHours: "Mo-Fr 10:00-19:00, Sa 11:00-17:00", latitude: 27.7152, longitude: 85.3101,
        mapUrl: "https://maps.app.goo.gl/abc",
      } as never),
    );
    expect(s.openingHours).toEqual(["Mo-Fr 10:00-19:00", "Sa 11:00-17:00"]);
    expect(s.geo).toEqual({ "@type": "GeoCoordinates", latitude: 27.7152, longitude: 85.3101 });
    expect(s.hasMap).toBe("https://maps.app.goo.gl/abc");
  });

  it("BreadcrumbList numbers its items from 1", () => {
    const b = roundTrip(buildBreadcrumbList([{ name: "Home", url: "https://x.test/" }, { name: "Shop", url: "https://x.test/products" }]));
    expect(b["@type"]).toBe("BreadcrumbList");
    expect(b.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2]);
  });
});

describe("SEO audit 2026-12: titles and descriptions", () => {
  it("never leaves an en dash where a long name is cut", () => {
    expect(seoTitleFor("Laughing Buddha Wooden Sculpture – 22×22×22 cm")).toBe("Laughing Buddha Wooden Sculpture | Shaman Kathmandu");
  });
  it("drops a dangling dash from a title", () => {
    expect(seoTitleFor("Laughing Buddha Wooden Sculpture –")).toBe("Laughing Buddha Wooden Sculpture | Shaman Kathmandu");
  });
  it("leads with the name, so two pieces sharing a description differ", () => {
    const text = "Hand-carved from solid saur wood. It ages well.";
    const a = productSeoDescription(text, "Saur wood", "Pushpamala Ganapati");
    const b = productSeoDescription(text, "Saur wood", "Vrikshaadhipa Ganapati");
    expect(a.startsWith("Pushpamala Ganapati. Hand-carved")).toBe(true);
    expect(a).not.toBe(b);
  });
  it("replaces a symbol-only description with the name and stays within 155", () => {
    expect(productSeoDescription("ॐ.", "Wood", "Om Wood Wall Art")).toBe("Om Wood Wall Art. Wood.");
    expect(productSeoDescription("", null, "Cowrie Earrings")).toBe("Cowrie Earrings.");
    expect(productSeoDescription("word ".repeat(80) + ".", "Saur wood", "Name").length).toBeLessThanOrEqual(155);
  });
  it("adds the next sentences while under 70 characters", () => {
    expect(productSeoDescription("An owl. Made of cowrie shells. Hangs on a wall. Extra sentence that is long enough to stop.", null, "Cowrie Owl")).toBe(
      "Cowrie Owl. An owl. Made of cowrie shells. Hangs on a wall. Extra sentence that is long enough to stop.",
    );
  });
});

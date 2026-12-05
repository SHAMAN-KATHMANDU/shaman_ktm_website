// WP-03 guard: one product card, a 4:5 tile with the photo, the name and the
// price, and nothing else (D-50 to D-52).

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(join(__dirname, "..", "..", p), "utf8");
const card = read("components/site/cards/product-card.tsx");

describe("product card (WP-03)", () => {
  it("is a 4:5 tile on the surface colour with a centred cover photo", () => {
    expect(card).toMatch(/aspect-\[4\/5\][^"]*bg-surface|bg-surface[^"]*aspect-\[4\/5\]/);
    expect(card).toContain("object-cover object-center");
  });

  it("grades the tile photo (D-122) but never the product page gallery", () => {
    expect(card).toMatch(/className="photo-grade /);
    expect(read("components/site/product/product-gallery.tsx")).not.toContain("photo-grade");
  });

  it("has no chips, wishlist, WhatsApp line or badges", () => {
    expect(card).not.toMatch(/WishlistButton|Badge|elementSlugs|enquireOnWhatsapp|ctaLabel/);
  });

  it("zooms slowly on hover, and only when motion is allowed", () => {
    expect(card).toContain("motion-safe:group-hover:scale-[1.03]");
    expect(card).toContain("motion-safe:duration-[600ms]");
  });

  it("prices through PriceDual", () => {
    expect(card).toContain("<PriceDual");
  });

  it("every product list goes through ProductGrid", () => {
    for (const f of [
      "components/site/shop/catalogue-view.tsx",
      "components/site/product/related-products.tsx",
      "components/site/home/new-releases.tsx",
      "components/site/home/featured-products.tsx",
      "components/site/home/clearance-section.tsx",
      "app/energy/[slug]/page.tsx",
      "app/stories/[slug]/page.tsx",
    ]) {
      expect(read(f), f).toContain("<ProductGrid");
    }
  });
});

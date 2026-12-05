import { describe, expect, it } from "vitest";
import { ProductUpdateSchema } from "@/lib/validation/schemas";
import { buildProductPayload, editingFromApi } from "@/lib/sysuser/product-editor";

// What GET /api/sysuser/products/:id returns for a product that carries every
// field, including the ones the editor has no input for.
const apiProduct = {
  id: "p1",
  slug: "singing-bowl",
  name: "Singing bowl",
  nameNe: "गाउने कचौरा",
  description: "## How to use",
  descriptionNe: "प्रयोग",
  sku: "SB",
  price: 4500,
  compareAtPrice: 5000,
  currency: "NPR",
  stockQuantity: 3,
  dimensions: { length: 12, width: null, height: null, diameter: 14, weight: 620, unit: "cm", weightUnit: "g", note: "H 12" },
  thumbnailUrl: "/a.jpg",
  audioUrl: "",
  vendorId: "v9",
  elementSlugs: ["metal"],
  categoryId: "c1",
  isFeatured: true,
  isNewRelease: false,
  priceOnEnquiry: false,
  wholesaleEnabled: true,
  wholesalePrice: 3000,
  moq: 4,
  position: 2,
  status: "published",
  publishedAt: "2026-01-01T00:00:00.000Z",
  tags: ["bowl"],
  seoTitle: "T",
  seoTitleNe: "शीर्षक",
  seoDescription: "D",
  seoDescriptionNe: "विवरण",
  ogImageUrl: null,
  canonicalUrl: null,
  noindex: false,
  twitterCard: "summary_large_image",
  legacyImsCode: "IMS-0042",
  qrPayload: "SKM:IMS-0042",
  images: [{ url: "/a.jpg", alt: "a", altNe: "क", position: 0, variationId: "v1" }],
  variations: [
    { id: "v1", sku: "SB-1", price: 4500, stock: 3, aggregateStock: 3, onlineStock: 1, attributes: { finish: "brass" }, label: "Small", color: null, size: null, dimensions: null, mrp: 6000, costPrice: 2000, wholesalePrice: 3000, active: true },
  ],
};

describe("product editor round-trip", () => {
  const state = editingFromApi(apiProduct);
  const body = buildProductPayload(state, state);

  it("sends back the fields the editor has no input for", () => {
    expect(body.legacyImsCode).toBe("IMS-0042");
    expect(body.qrPayload).toBe("SKM:IMS-0042");
    expect(body.seoTitleNe).toBe("शीर्षक");
    expect(body.seoDescriptionNe).toBe("विवरण");
    expect(body.images[0].variationSku).toBe("SB-1");
    expect(body.variations[0]).toMatchObject({ mrp: 6000, costPrice: 2000, wholesalePrice: 3000 });
  });

  it("sends every key the PUT schema accepts, so none is written as null", () => {
    for (const key of Object.keys(ProductUpdateSchema.shape)) {
      expect(body, key).toHaveProperty(key);
    }
  });

  it("validates against the PUT schema unchanged", () => {
    expect(ProductUpdateSchema.safeParse(body).success).toBe(true);
  });
});

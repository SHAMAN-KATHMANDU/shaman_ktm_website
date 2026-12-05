// The product editor's state model and the two conversions around it: what GET
// /api/sysuser/products/:id returns -> editor state, and editor state -> the PUT
// body. Pure on purpose, so test/ui/product-editor-roundtrip.test.ts can guard
// the one rule that matters: updateProduct() maps an omitted field to null, so
// every field the API returns and the PUT accepts must be sent back, or an
// ordinary save erases it.

import type { ElementSlug } from "@/lib/api/types";
import { detailsFromApi, detailsToPayload, type DetailsState } from "@/components/sysuser/rebuild/product-details-fields";

export interface SeoState {
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  noindex: boolean;
  twitterCard: "summary" | "summary_large_image";
}

export const emptySeo = (): SeoState => ({
  seoTitle: "",
  seoDescription: "",
  ogImageUrl: "",
  canonicalUrl: "",
  noindex: false,
  twitterCard: "summary_large_image",
});

export interface ProductImageState {
  url: string;
  alt: string | null;
  altNe: string | null;
  position: number;
  // Named by SKU, never by id (see ProductImageSchema). null = a gallery photo.
  variationSku: string | null;
}

// attributes is a Record<string, string> on the wire, but an editable list has
// to keep row identity while a key is being retyped, so it is held as ordered
// pairs and serialized back on save.
export interface AttributeRow {
  key: string;
  value: string;
}

export interface DimensionsState {
  length: number | null;
  width: number | null;
  height: number | null;
  diameter: number | null;
  weight: number | null;
  unit: "cm" | "in";
  weightUnit: "g" | "kg";
  note: string;
}

export interface ProductVariationState {
  id: string | null;
  sku: string;
  price: number;
  stock: number;
  aggregateStock: number;
  onlineStock: number;
  attributes: AttributeRow[];
  label: string;
  color: string;
  size: string;
  dimensions: DimensionsState;
  mrp: number | null;
  costPrice: number | null;
  wholesalePrice: number | null;
  active: boolean;
}

export interface Editing {
  slug: string;
  name: string;
  nameNe: string | null;
  description: string;
  descriptionNe: string | null;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  currency: string;
  stockQuantity: number | null;
  dimensions: DimensionsState;
  details?: DetailsState; // unset until loaded; see product-details-fields
  thumbnailUrl: string;
  audioUrl: string;
  vendorId: string;
  elementSlugs: ElementSlug[];
  categoryId: string;
  isFeatured: boolean;
  isNewRelease: boolean;
  priceOnEnquiry: boolean;
  wholesaleEnabled: boolean;
  wholesalePrice: number | null;
  moq: number | null;
  position: number;
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  tags: string[];
  images: ProductImageState[];
  variations: ProductVariationState[];
  seo: SeoState;
  // Carried through untouched (no field edits them, or only read-only): the
  // Telegram sales bot resolves products by qrPayload / legacyImsCode, and the
  // Nepali SEO text is edited on the Website tab.
  legacyImsCode: string | null;
  qrPayload: string | null;
  seoTitleNe: string | null;
  seoDescriptionNe: string | null;
}

export const emptyDimensions = (): DimensionsState => ({
  length: null,
  width: null,
  height: null,
  diameter: null,
  weight: null,
  unit: "cm",
  weightUnit: "g",
  note: "",
});

export const attributeRows = (
  attrs: Record<string, string> | null | undefined,
): AttributeRow[] =>
  Object.entries(attrs ?? {}).map(([key, value]) => ({
    key,
    value: String(value ?? ""),
  }));

export const attributeRecord = (rows: AttributeRow[]): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (key) out[key] = row.value;
  }
  return out;
};

// Normalizing on load is what guarantees the value sent back validates, even
// when the stored Json blob came from somewhere else.
export const dimensionsFromApi = (
  d: Partial<DimensionsState> | null | undefined,
): DimensionsState => ({
  length: d?.length ?? null,
  width: d?.width ?? null,
  height: d?.height ?? null,
  diameter: d?.diameter ?? null,
  weight: d?.weight ?? null,
  unit: d?.unit ?? "cm",
  weightUnit: d?.weightUnit ?? "g",
  note: d?.note ?? "",
});

export const dimensionsToPayload = (dims: DimensionsState) => {
  const hasDims =
    dims.length != null ||
    dims.width != null ||
    dims.height != null ||
    dims.diameter != null ||
    dims.weight != null ||
    dims.note.trim() !== "";
  if (!hasDims) return null;
  return {
    length: dims.length,
    width: dims.width,
    height: dims.height,
    diameter: dims.diameter,
    weight: dims.weight,
    unit: dims.unit,
    weightUnit: dims.weightUnit,
    note: dims.note.trim() || null,
  };
};

export const ELEMENT_SLUGS: ElementSlug[] = [
  "metal",
  "earth",
  "wood",
  "plant",
  "water",
  "air",
];

export function normalizeElementSlugs(p: {
  elementSlugs?: string[];
  elementSlug?: string | null;
}): ElementSlug[] {
  const valid = new Set<string>(ELEMENT_SLUGS);
  const fromArr = (p.elementSlugs ?? []).filter((s): s is ElementSlug => valid.has(s));
  if (fromArr.length > 0) return fromArr;
  if (p.elementSlug && valid.has(p.elementSlug)) return [p.elementSlug as ElementSlug];
  return [];
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the API row is untyped JSON */
export function editingFromApi(p: any): Editing {
  const skuByVariationId = new Map<string, string>(
    ((p.variations ?? []) as { id: string; sku: string }[]).map((v) => [v.id, v.sku]),
  );
  return {
    slug: p.slug,
    name: p.name,
    nameNe: p.nameNe ?? null,
    description: p.description ?? "",
    descriptionNe: p.descriptionNe ?? null,
    sku: p.sku ?? "",
    price: p.price ?? 0,
    compareAtPrice: p.compareAtPrice ?? null,
    currency: p.currency ?? "NPR",
    stockQuantity: p.stockQuantity ?? null,
    dimensions: dimensionsFromApi(p.dimensions),
    details: detailsFromApi(p),
    thumbnailUrl: p.thumbnailUrl ?? "",
    audioUrl: p.audioUrl ?? "",
    vendorId: p.vendorId ?? "",
    elementSlugs: normalizeElementSlugs(p),
    categoryId: p.categoryId ?? "",
    isFeatured: !!p.isFeatured,
    isNewRelease: !!p.isNewRelease,
    priceOnEnquiry: !!p.priceOnEnquiry,
    wholesaleEnabled: !!p.wholesaleEnabled,
    wholesalePrice: p.wholesalePrice ?? null,
    moq: p.moq ?? null,
    position: p.position ?? 0,
    status: p.status ?? "published",
    publishedAt: p.publishedAt ?? null,
    tags: p.tags ?? [],
    images: (p.images ?? []).map((img: any) => ({
      url: img.url,
      alt: img.alt ?? null,
      altNe: img.altNe ?? null,
      position: img.position,
      // The API returns the raw row (variationId); the write contract speaks SKU.
      variationSku: skuByVariationId.get(img.variationId ?? "") ?? null,
    })),
    variations: (p.variations ?? []).map((v: any) => ({
      id: v.id,
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      aggregateStock: v.aggregateStock,
      onlineStock: v.onlineStock,
      attributes: attributeRows(v.attributes),
      label: v.label ?? "",
      color: v.color ?? "",
      size: v.size ?? "",
      dimensions: dimensionsFromApi(v.dimensions),
      mrp: v.mrp ?? null,
      costPrice: v.costPrice ?? null,
      wholesalePrice: v.wholesalePrice ?? null,
      active: v.active ?? true,
    })),
    seo: {
      seoTitle: p.seoTitle ?? "",
      seoDescription: p.seoDescription ?? "",
      ogImageUrl: p.ogImageUrl ?? "",
      canonicalUrl: p.canonicalUrl ?? "",
      noindex: !!p.noindex,
      twitterCard: p.twitterCard ?? "summary_large_image",
    },
    legacyImsCode: p.legacyImsCode ?? null,
    qrPayload: p.qrPayload ?? null,
    seoTitleNe: p.seoTitleNe ?? null,
    seoDescriptionNe: p.seoDescriptionNe ?? null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * The PUT body. `base` is the state as loaded (or last saved): the server
 * applies only the stock difference, so orders placed while the form was open
 * are not erased.
 */
export function buildProductPayload(state: Editing, base: Editing | null) {
  const liveVariationSkus = new Set(state.variations.map((v) => v.sku));
  return {
    slug: state.slug,
    name: state.name,
    nameNe: state.nameNe || null,
    description: state.description,
    descriptionNe: state.descriptionNe || null,
    sku: state.sku || null,
    price: state.price,
    compareAtPrice: state.compareAtPrice ?? null,
    currency: state.currency,
    stockQuantity: state.stockQuantity,
    ...(base ? { stockQuantityBase: base.stockQuantity } : {}),
    dimensions: dimensionsToPayload(state.dimensions),
    ...detailsToPayload(state.details),
    thumbnailUrl: state.thumbnailUrl || null,
    audioUrl: state.audioUrl || null,
    vendorId: state.vendorId || null,
    elementSlugs: state.elementSlugs,
    categoryId: state.categoryId || null,
    isFeatured: state.isFeatured,
    isNewRelease: state.isNewRelease,
    priceOnEnquiry: state.priceOnEnquiry,
    wholesaleEnabled: state.wholesaleEnabled,
    wholesalePrice: state.wholesalePrice ?? null,
    moq: state.moq ?? null,
    position: state.position,
    status: state.status,
    publishedAt: state.publishedAt,
    tags: state.tags,
    images: state.images.map((img, idx) => ({
      url: img.url,
      alt: img.alt,
      altNe: img.altNe,
      position: idx,
      // A SKU whose variation this payload no longer contains would be rejected
      // (resolveImageVariationIds throws 400); demoting the photo to the gallery
      // is what the database does on its own (ON DELETE SET NULL).
      variationSku:
        img.variationSku && liveVariationSkus.has(img.variationSku)
          ? img.variationSku
          : null,
    })),
    variations: state.variations.map((v) => ({
      id: v.id ?? undefined,
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      attributes: attributeRecord(v.attributes),
      label: v.label.trim() || null,
      color: v.color.trim() || null,
      size: v.size.trim() || null,
      dimensions: dimensionsToPayload(v.dimensions),
      mrp: v.mrp ?? null,
      costPrice: v.costPrice ?? null,
      wholesalePrice: v.wholesalePrice ?? null,
      active: v.active,
    })),
    seoTitle: state.seo.seoTitle || null,
    seoDescription: state.seo.seoDescription || null,
    ogImageUrl: state.seo.ogImageUrl || null,
    canonicalUrl: state.seo.canonicalUrl || null,
    noindex: state.seo.noindex,
    twitterCard: state.seo.twitterCard,
    // Carried through: omitting these makes updateProduct write null.
    legacyImsCode: state.legacyImsCode,
    qrPayload: state.qrPayload,
    seoTitleNe: state.seoTitleNe || null,
    seoDescriptionNe: state.seoDescriptionNe || null,
  };
}

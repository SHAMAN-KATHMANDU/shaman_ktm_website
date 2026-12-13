// ============================================================
// Mirrors the Public Data API response shapes verbatim.
// See: /Users/roshanpandey/PROJECTS/shaman/projectX/docs/PUBLIC-DATA-API.md
// ============================================================

// === API: /site ===
export interface SiteConfig {
  name: string;
  tagline: string;
  branding: {
    logoUrl: string;
    colors: { primary: string; secondary: string; accent: string };
  };
  themeTokens: {
    mode: "light" | "dark";
    typography: { fontFamily: string; baseFontSize: number };
  };
  contact: {
    email: string;
    phone: string;
    address: string;
    socials: Record<string, string>;
  };
  seo: { title: string; description: string; ogImage: string };
  currency: string;
  locales: string[];
  defaultLocale: string;
}

/** Six nature elements — used by products, services, and the /products element filter. */
export type ElementSlug =
  | "metal"
  | "earth"
  | "wood"
  | "plant"
  | "water"
  | "air";

// === API: /products ===
/**
 * A gallery photo: its URL plus alt text already resolved to the request
 * locale (null when none was captured). The public API resolves ne/en
 * server-side like every other translatable field, so clients never see the
 * pair.
 */
export interface ProductImageRef {
  url: string;
  alt: string | null;
}

export interface ProductVariation {
  id: string;
  sku: string;
  price: number;
  /** Units available to checkout from the dedicated Online pool. */
  stock: number;
  attributes: Record<string, string>;
  /**
   * Photos assigned to this variation, ordered by position. ABSENT (not empty)
   * when the endpoint did not load the relation — the product LIST endpoint
   * does not, only the detail endpoint does. An empty array therefore means
   * "this variation genuinely has no photos", which is what the storefront
   * falls back on.
   */
  images?: ProductImageRef[];
}

/** Product-level physical dimensions. Every measurement is optional. */
export interface Dimensions {
  length?: number | null;
  width?: number | null;
  height?: number | null;
  diameter?: number | null;
  weight?: number | null;
  /** Linear unit for length/width/height/diameter. */
  unit: "cm" | "in";
  /** Unit for weight. */
  weightUnit: "g" | "kg";
  note?: string | null;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  /** Optional product-level SKU (distinct from per-variant SKUs). */
  sku?: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  /** Product-level stock. null/undefined = untracked (always available). */
  stockQuantity?: number | null;
  thumbnailUrl: string;
  categoryId: string;
  vendorId: string | null;
  variations: ProductVariation[];
  createdAt: string;
  tags?: string[];
  /** When true, public surfaces hide the price and show "Price on enquiry". */
  priceOnEnquiry?: boolean;
  /** Nature elements this product belongs to (order = primary first for UI). */
  elementSlugs: ElementSlug[];
}

export interface ProductDetail extends ProductSummary {
  description: string; // markdown
  images: string[];
  category: { id: string; name: string; slug?: string };
  tags: string[];
  /** Physical dimensions spec, or null when none captured. */
  dimensions?: Dimensions | null;
  /** Details block (D-97), resolved to the request locale (Nepali, else English). */
  material?: string | null;
  care?: string | null;
  /** oiled | polished | brushed | painted | plated | natural, or null. */
  finish?: string | null;
  /** MP3/M4A sound sample (e.g. a singing bowl), or null. */
  audioUrl?: string | null;
}

export type ProductSort = "newest" | "price_asc" | "price_desc" | "relevance";

export interface ListProductsParams {
  page?: number;
  limit?: number;
  categoryId?: string;
  /** Frontend convenience — resolved to categoryId before live request. */
  categorySlug?: string;
  /** Filter published products that include this element in elementSlugs. */
  elementSlug?: ElementSlug;
  search?: string;
  sort?: ProductSort;
  minPrice?: number;
  maxPrice?: number;
  vendorId?: string;
  attr?: string;
  includeFacets?: boolean;
}

export interface ProductListResponse {
  products: ProductSummary[];
  total: number;
  page: number;
  limit: number;
  facets: Record<string, unknown> | null;
}

// === API: /products/:id/reviews ===
export interface Review {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  createdAt: string;
}

export interface ReviewListResponse {
  reviews: Review[];
  total: number;
  page: number;
  limit: number;
}

// === API: /categories ===
export interface Category {
  id: string;
  slug: string;
  name: string;
  productCount: number;
  imageUrl: string | null;
  /** Intro copy (markdown) and search snippet; null until written. */
  description?: string | null;
  seoDescription?: string | null;
}

// === API: /collections/:slug ===
export interface Collection {
  slug: string;
  title: string;
  subtitle: string | null;
  products: ProductSummary[];
}

/** Collection list row (Shop panel, collection pages): no products inline. */
export interface CollectionSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  heroImageUrl: string | null;
  productCount: number;
}

// === API: /bundles ===
export interface BundleItem {
  productId: string;
  name: string;
  quantity: number;
  thumbnailUrl: string;
}

export interface BundleSummary {
  id: string;
  slug: string;
  title: string;
  price: number;
  items: BundleItem[];
}

export interface BundleDetail extends BundleSummary {
  description: string;
  compareAtPrice?: number;
}

// === API: /blog ===
export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  heroImageUrl: string;
  /** YouTube/Vimeo embed URL — when present, replaces the hero image with an iframe. */
  heroVideoEmbedUrl?: string;
  authorName: string;
  category: { slug: string; name: string };
  tags: string[];
  publishedAt: string;
  readingMinutes: number;
}

export interface BlogPostDetail extends BlogPostSummary {
  bodyMarkdown: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface BlogPostListResponse {
  posts: BlogPostSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface BlogPostDetailResponse {
  post: BlogPostDetail;
  related: BlogPostSummary[];
}

export interface BlogCategory {
  slug: string;
  name: string;
  description: string | null;
  postCount: number;
}

export interface ListBlogPostsParams {
  page?: number;
  limit?: number;
  categorySlug?: string;
  tag?: string;
  q?: string;
}

// === API: /pages ===
export interface PageSummary {
  slug: string;
  title: string;
  publishedAt: string;
}

export interface PageDetail extends PageSummary {
  bodyMarkdown: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

// ============================================================
// Frontend display layer (not API)
// ============================================================

export interface ElementMeta {
  slug: ElementSlug;
  name: string;
  /** Glyph for badges. Demo uses ◈ ▣ ❖ ✿ ≋ ❋. */
  icon: string;
  /** Hex accent color. */
  accent: string;
  natureSource: string;
  energyDescription: string;
  // Nepali twins — resolved with pickLocalized(); fall back to English.
  nameNe?: string;
  natureSourceNe?: string;
  energyDescriptionNe?: string;
}

export interface Service {
  slug: string;
  name: string;
  element: ElementSlug;
  duration: string;
  pricePerSession: number;
  hero: string;
  summary: string;
  whatToExpect: string[];
  relatedProductSlugs: string[];
}

export interface Showroom {
  key: string;
  name: string;
  address: string;
  /** E.164 without leading +. */
  whatsapp: string;
  mapEmbedUrl: string;
  /** Showroom page fields (SEO audit 2026-12); null until the owner fills them in. */
  hours?: string | null;
  openingHours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string | null;
  directions?: string | null;
  imageUrl?: string | null;
}

// ============================================================
// Local-only (localStorage) — not API, not from CMS
// ============================================================

export interface CartItem {
  nameAtAdd: string;
  priceAtAdd: number;
  productId: string;
  productSlug: string;
  quantity: number;
  thumbnailAtAdd: string;
  variationId?: string;
  variationSku?: string;
}

export interface Cart {
  items: CartItem[];
  updatedAt: string;
}

export type DeliveryZone = "thamel" | "jhamsikhel" | "gongabu" | "shipping";
export type PaymentMethod = "esewa" | "khalti" | "cod" | "bank" | "fonepay";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  thumbnailUrl: string | null;
  variationId: string | null;
  variationSku: string | null;
  quantity: number;
  priceAtOrder: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  notes: string | null;
  createdAt: string;
}

export interface Order {
  number: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  status: OrderStatus;
  delivery: {
    name: string;
    phone: string;
    address: string;
    zone: DeliveryZone;
    notes: string | null;
  };
  payment: { method: PaymentMethod; status: "pending" | "completed" | "refund_owed" };
  statusEvents: OrderStatusEvent[];
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
}

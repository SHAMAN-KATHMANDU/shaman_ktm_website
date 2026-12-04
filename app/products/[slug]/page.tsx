import { notFound } from "next/navigation";
import { getProduct, listShowrooms } from "@/lib/api";
import { getUniqueSkus } from "@/lib/api/server/products";
import { WA_NUMBER } from "@/lib/contact";
import { getSiteModules } from "@/lib/site-modules";
import { getLocale } from "@/lib/i18n/server";
import { prisma } from "@/lib/db";
import {
  ONLINE_STOCK_LEVEL_SELECT,
} from "@/lib/stock/constants";
import { SITE_NAME, buildMetadata, metaDescription, siteUrl } from "@/lib/seo";
import { ORGANIZATION_ID } from "@/lib/structured-data";
import { catalogItemId } from "@/lib/catalog-id";
import { formatMetaPrice } from "@/lib/meta-format";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { ELEMENT_BY_SLUG } from "@/data/mock/elements";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { ProductDetailView } from "@/components/site/product/product-detail-view";
import { ProductDetailsList, type DetailRow } from "@/components/site/product/product-details-list";
import { RelatedProducts } from "@/components/site/product/related-products";
import { ReviewsSection } from "@/components/site/shared/reviews-section";
import { renderMarkdown } from "@/lib/markdown";
import { dimensionsText, extractDetailLines, isFinish } from "@/lib/product-details";
import type { ElementSlug } from "@/lib/api/types";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const row = await prisma.product
    .findFirst({
      where: { slug, status: "published" },
      select: {
        name: true,
        nameNe: true,
        description: true,
        descriptionNe: true,
        thumbnailUrl: true,
        price: true,
        currency: true,
        priceOnEnquiry: true,
        seoTitle: true,
        seoTitleNe: true,
        seoDescription: true,
        seoDescriptionNe: true,
        ogImageUrl: true,
        canonicalUrl: true,
        noindex: true,
        twitterCard: true,
        variations: {
          select: { stockLevels: ONLINE_STOCK_LEVEL_SELECT },
        },
      },
    })
    .catch(() => null);
  if (!row) return {};
  const pick = (en: string | null, ne: string | null) =>
    locale === "ne" && ne && ne.trim() !== "" ? ne : en;
  const name = pick(row.name, row.nameNe) ?? row.name;
  const description = pick(row.description, row.descriptionNe) ?? row.description;
  return buildMetadata({
    seoTitle: pick(row.seoTitle, row.seoTitleNe),
    seoDescription: pick(row.seoDescription, row.seoDescriptionNe),
    ogImageUrl: row.ogImageUrl,
    canonicalUrl: row.canonicalUrl,
    noindex: row.noindex,
    twitterCard: row.twitterCard,
    fallbackTitle: `${name} — Shaman Kathmandu`,
    fallbackDescription: metaDescription(description),
    fallbackImage: row.thumbnailUrl,
    path: locale === "ne" ? `/ne/products/${slug}` : `/products/${slug}`,
    // The page component renders og:type=product + product:* microdata as
    // real property-based meta tags; this only suppresses og:type=website.
    isProduct: true,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = await (await import("@/lib/i18n/getDictionary")).getDictionary(locale);
  let product;
  try {
    product = await getProduct(slug, locale);
  } catch {
    notFound();
  }

  const primaryElement = product.elementSlugs?.[0] as ElementSlug | undefined;
  const elementMeta = primaryElement ? ELEMENT_BY_SLUG[primaryElement] : undefined;
  const [modules, showrooms, uniqueSkus] = await Promise.all([
    getSiteModules(),
    listShowrooms(locale).catch(() => []),
    getUniqueSkus(product.id, [product.sku, ...product.variations.map((v) => v.sku)]).catch(
      () => [],
    ),
  ]);

  // Description text and the details list (D-75). Listings written before the
  // fields existed carry the details as "Material: ..." lines in the
  // description: lift them out so nothing shows twice, and use them for a row
  // whose own field is still empty (the field always wins).
  const { text: descriptionText, lines: detailLines } = extractDetailLines(product.description);
  const detailRows: DetailRow[] = [
    { label: t.product.detailMaterial, value: product.material?.trim() || detailLines.Material },
    {
      label: t.product.dimensionsHeading,
      value: dimensionsText(product.dimensions, t.product) || detailLines.Dimensions,
    },
    {
      label: t.product.detailElement,
      value: (product.elementSlugs ?? [])
        .map((e) => (locale === "ne" ? ELEMENT_BY_SLUG[e]?.nameNe : undefined) ?? ELEMENT_BY_SLUG[e]?.name ?? e)
        .join(", ") || detailLines.Element,
    },
    { label: t.product.detailCare, value: product.care?.trim() || detailLines.Care },
    {
      label: t.product.detailFinish,
      value: isFinish(product.finish)
        ? t.product[`finish${product.finish[0].toUpperCase()}${product.finish.slice(1)}` as "finishOiled"]
        : detailLines.Finish,
    },
  ].filter((r): r is DetailRow => !!r.value);

  // The public DTO maps variation.stock from the Online pool, so this value is
  // exactly what checkout can honour (physical showroom stock is excluded).
  // variation-less products fall back to product-level stockQuantity (null =
  // untracked → available).
  const inStock =
    product.variations.length > 0
      ? product.variations.reduce((sum, v) => sum + v.stock, 0) > 0
      : product.stockQuantity == null || product.stockQuantity > 0;

  // schema.org dimension fields (QuantitativeValue), included only when present.
  const d = product.dimensions;
  const qv = (value: number | null | undefined, unitText: string) =>
    value != null
      ? { "@type": "QuantitativeValue", value, unitText }
      : undefined;
  const dimensionLd = d
    ? {
        height: qv(d.height, d.unit),
        width: qv(d.width, d.unit),
        depth: qv(d.length, d.unit),
        weight: qv(d.weight, d.weightUnit),
      }
    : {};

  // Same approved-only set the ProductReviews section renders, so the rating
  // in search results always matches reviews a visitor can read on the page.
  const ratings = await prisma.review
    .aggregate({
      where: { product: { slug: product.slug }, isApproved: true },
      _avg: { rating: true },
      _count: { _all: true },
    })
    .catch(() => null);
  const reviewCount = ratings?._count._all ?? 0;

  const productUrl = `${siteUrl}/products/${product.slug}`;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    url: productUrl,
    name: product.name,
    description: metaDescription(product.description, 500),
    image: product.images.length ? product.images : [product.thumbnailUrl],
    // sku stays: Merchant listings read it; it is machine data, never shown on the page.
    sku: product.variations[0]?.sku,
    material: product.material || undefined,
    brand: { "@type": "Brand", name: SITE_NAME },
    category: product.category?.name,
    ...dimensionLd,
    aggregateRating:
      reviewCount > 0 && ratings?._avg.rating != null
        ? {
            "@type": "AggregateRating",
            ratingValue: Math.round(ratings._avg.rating * 10) / 10,
            reviewCount,
          }
        : undefined,
    offers: product.priceOnEnquiry
      ? undefined
      : {
          "@type": "Offer",
          priceCurrency: product.currency,
          price: product.price,
          itemCondition: "https://schema.org/NewCondition",
          availability: inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          url: productUrl,
          seller: { "@id": ORGANIZATION_ID },
        },
  };
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: t.breadcrumbs.home, url: `${siteUrl}/` },
    { name: t.breadcrumbs.ourProducts, url: `${siteUrl}/products` },
    ...(primaryElement && elementMeta
      ? [
          {
            name: elementMeta.name,
            url: `${siteUrl}/products?element=${primaryElement}`,
          },
        ]
      : []),
    ...(product.category?.slug && product.category.name
      ? [
          {
            name: product.category.name,
            url: `${siteUrl}/categories/${product.category.slug}`,
          },
        ]
      : []),
    { name: product.name, url: `${siteUrl}/products/${product.slug}` },
  ]);

  return (
    <>
      {/* Open Graph product microdata for Meta — property-based (Facebook
          ignores name=-based og tags). retailer_item_id must equal the pixel
          content_ids and the feed <g:id>: the first variation's id for
          variant products, the slug otherwise (lib/catalog-id). React 19
          hoists these to <head>. */}
      <meta property="og:type" content="product" />
      <meta
        property="product:retailer_item_id"
        content={catalogItemId(product.slug, product.variations[0]?.id)}
      />
      <meta property="product:brand" content="Shaman Kathmandu" />
      <meta
        property="product:availability"
        content={inStock ? "in stock" : "out of stock"}
      />
      {!product.priceOnEnquiry && (
        <>
          {/* Meta wants 2-decimal amounts — must match the feed's "4500.00". */}
          <meta
            property="product:price:amount"
            content={formatMetaPrice(product.price)}
          />
          <meta
            property="product:price:currency"
            content={product.currency}
          />
        </>
      )}
      <SiteProviders>
        <SiteShell>
          <JsonLd data={productJsonLd} />
          <JsonLd data={breadcrumbJsonLd} />
        <article
          data-element={primaryElement}
          className="px-6 md:px-10 mx-auto max-w-[1400px]"
        >
          <div className="pt-10 pb-6">
            <Breadcrumbs
              items={[
                { href: "/", label: t.breadcrumbs.home },
                { href: "/products", label: t.breadcrumbs.ourProducts },
                primaryElement
                  ? {
                      href: `/products?element=${primaryElement}`,
                      label: elementMeta?.name ?? primaryElement,
                    }
                  : { label: t.breadcrumbs.catalog },
                ...(product.category?.slug && product.category.name
                  ? [
                      {
                        href: `/categories/${product.category.slug}`,
                        label: product.category.name,
                      },
                    ]
                  : []),
                { label: product.name },
              ]}
            />
          </div>
          <ProductDetailView
            product={product}
            images={
              product.images.length ? product.images : [product.thumbnailUrl]
            }
            showPrices={modules.showPrices}
            cartEnabled={modules.cart}
            concierge={{
              // Absolute, on the canonical host (SITE_ORIGIN); this locale's path.
              productUrl: `${siteUrl}${locale === "ne" ? "/ne" : ""}/products/${product.slug}`,
              uniqueSkus,
              showrooms: showrooms.map((r) => ({ key: r.key, name: r.name, whatsapp: r.whatsapp })),
              mainNumber: WA_NUMBER,
            }}
          >
            {descriptionText && (
              <div
                className="max-w-prose text-ink"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(descriptionText) }}
              />
            )}
            <ProductDetailsList heading={t.product.detailsHeading} rows={detailRows} />
          </ProductDetailView>
          <RelatedProducts productSlug={product.slug} />
          <ReviewsSection productId={product.id} productSlug={product.slug} />
          <div className="h-20" />
        </article>
      </SiteShell>
    </SiteProviders>
    </>
  );
}

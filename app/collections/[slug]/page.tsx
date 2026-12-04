import { notFound } from "next/navigation";
import { getCollection, listCategories } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { prisma } from "@/lib/db";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { productListJsonLd } from "@/lib/structured-data";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { SectionHeading } from "@/components/site/shared/section-heading";
import { getSiteModules } from "@/lib/site-modules";
import { CatalogueView } from "@/components/site/shop/catalogue-view";
import { listElementsLive } from "@/lib/api/server/elements";
import { listCatalogue } from "@/lib/api/server/catalogue";
import { parseCatalogueQuery } from "@/lib/catalogue/filters";
import { getDictionary } from "@/lib/i18n/getDictionary";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page } = parseCatalogueQuery(await searchParams);
  const locale = await getLocale();
  const row = await prisma.collection
    .findUnique({
      where: { slug },
      select: {
        title: true,
        subtitle: true,
        heroImageUrl: true,
        seoTitle: true,
        seoDescription: true,
        ogImageUrl: true,
        canonicalUrl: true,
        noindex: true,
        twitterCard: true,
      },
    })
    .catch(() => null);
  if (!row) return {};
  return buildMetadata({
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    ogImageUrl: row.ogImageUrl,
    canonicalUrl: row.canonicalUrl,
    noindex: row.noindex,
    twitterCard: row.twitterCard,
    fallbackTitle: `${row.title} — Shaman Kathmandu`,
    fallbackDescription: row.subtitle,
    fallbackImage: row.heroImageUrl,
    // Only pagination is self-canonical, as on /products.
    path: `${locale === "ne" ? "/ne" : ""}/collections/${slug}${page > 1 ? `?page=${page}` : ""}`,
  });
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { showPrices } = await getSiteModules();
  const { slug } = await params;
  const query = parseCatalogueQuery(await searchParams);
  const locale = await getLocale();
  const t = await getDictionary(locale);
  let collection;
  try {
    // Title and subtitle only; the products on the page come from listCatalogue.
    collection = await getCollection(slug, locale);
  } catch {
    notFound();
  }
  const [result, categories, elements] = await Promise.all([
    listCatalogue({ collection: slug }, query, locale),
    listCategories(locale),
    listElementsLive(),
  ]);
  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd
          data={productListJsonLd(
            collection.title,
            `${siteUrl}/collections/${slug}`,
            result.products,
            collection.subtitle ?? undefined,
          )}
        />
        <JsonLd
          data={buildBreadcrumbList([
            { name: t.breadcrumbs.home, url: `${siteUrl}/` },
            { name: collection.title, url: `${siteUrl}/collections/${slug}` },
          ])}
        />
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs
            items={[
              { href: "/", label: t.breadcrumbs.home },
              { label: collection.title },
            ]}
          />
        </section>
        <section className="px-6 md:px-10 mx-auto max-w-[1400px]">
          <SectionHeading
            eyebrow={t.collections.eyebrow}
            title={collection.title}
            subtitle={collection.subtitle ?? undefined}
            as="h1"
          />
        </section>
        <CatalogueView
          basePath={`/collections/${slug}`}
          query={query}
          result={result}
          categories={categories}
          elements={elements}
          locale={locale}
          showPrice={showPrices}
          emptyMessage={t.emptyStates.noItemsInCollection}
        />
      </SiteShell>
    </SiteProviders>
  );
}

import { notFound } from "next/navigation";
import { listCategories } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { buildMetadata, seoTitleFor, siteUrl } from "@/lib/seo";
import { productListJsonLd } from "@/lib/structured-data";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { ListingHeader } from "@/components/site/shop/listing-header";
import { getCollectionHead } from "@/lib/api/server/collections";
import { getSiteModules } from "@/lib/site-modules";
import { CatalogueView } from "@/components/site/shop/catalogue-view";
import { listElementsLive } from "@/lib/api/server/elements";
import { listCatalogue } from "@/lib/api/server/catalogue";
import { parseCatalogueQuery } from "@/lib/catalogue/filters";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { Markdown } from "@/components/site/blog/markdown";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page } = parseCatalogueQuery(await searchParams);
  const locale = await getLocale();
  const head = await getCollectionHead(slug, locale).catch(() => null);
  if (!head) return {};
  return buildMetadata({
    ...head.seo,
    fallbackTitle: seoTitleFor(head.title),
    // A one-line subtitle is too thin for a snippet (SEO audit 2026-12): the intro is used when it is short.
    fallbackDescription: (head.subtitle?.length ?? 0) >= 70 ? head.subtitle : (head.description ?? head.subtitle),
    fallbackImage: head.heroImageUrl,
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
  // Title, subtitle and cover only; the products on the page come from listCatalogue.
  const collection = await getCollectionHead(slug, locale);
  if (!collection) notFound();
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
            collection.seo.seoDescription ?? collection.subtitle ?? undefined,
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
        <ListingHeader
          eyebrow={t.collections.eyebrow}
          title={collection.title}
          subtitle={collection.subtitle}
          coverUrl={collection.heroImageUrl}
        />
        {collection.description && (
          <section className="px-6 md:px-10 mx-auto max-w-[1400px] pt-6 text-body text-ink-soft">
            <Markdown source={collection.description} />
          </section>
        )}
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

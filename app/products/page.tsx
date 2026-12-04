import { listCategories } from "@/lib/api";
import { listElementsLive } from "@/lib/api/server/elements";
import { listCatalogue } from "@/lib/api/server/catalogue";
import { parseCatalogueQuery } from "@/lib/catalogue/filters";
import { getLocale } from "@/lib/i18n/server";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { CatalogueView } from "@/components/site/shop/catalogue-view";
import { getSiteModules } from "@/lib/site-modules";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { pageMetadata } from "@/lib/seo";

interface Props {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ searchParams }: Props) {
  const locale = await getLocale();
  const { page } = parseCatalogueQuery(await searchParams);

  // Only pagination is self-canonical: page 2+ lists different products and
  // must stay indexable so crawlers reach them. Search / sort / price / filter
  // variants canonicalise to the plain listing (or its page) — they are
  // re-orderings of the same catalogue, not distinct documents.
  const path = page > 1 ? `/products?page=${page}` : "/products";
  return pageMetadata(getDictionary(locale).seo.products, path, locale);
}

export default async function ProductsPage({ searchParams }: Props) {
  const query = parseCatalogueQuery(await searchParams);
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [result, categories, elements, modules] = await Promise.all([
    listCatalogue({}, query, locale),
    listCategories(locale),
    listElementsLive(),
    getSiteModules(),
  ]);

  return (
    <SiteProviders>
      <SiteShell>
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs
            items={[{ href: "/", label: t.breadcrumbs.home }, { label: t.breadcrumbs.ourProducts }]}
          />
        </section>
        <section className="px-6 md:px-10 mx-auto max-w-[1400px]">
          <h1 className="font-display text-h1 text-ink">{t.breadcrumbs.ourProducts}</h1>
        </section>
        <CatalogueView
          basePath="/products"
          query={query}
          result={result}
          categories={categories}
          elements={elements}
          locale={locale}
          showPrice={modules.showPrices}
          emptyMessage={t.emptyStates.noProductsMatchFilters}
        />
      </SiteShell>
    </SiteProviders>
  );
}

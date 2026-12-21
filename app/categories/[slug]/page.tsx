import { notFound } from "next/navigation";
import { listCategories } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { getSiteModules } from "@/lib/site-modules";
import { CatalogueView } from "@/components/site/shop/catalogue-view";
import { listElementsLive } from "@/lib/api/server/elements";
import { listCatalogue } from "@/lib/api/server/catalogue";
import { parseCatalogueQuery } from "@/lib/catalogue/filters";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref } from "@/lib/i18n/locale";
import { fillSeo, pageMetadata, siteUrl } from "@/lib/seo";
import { productListJsonLd } from "@/lib/structured-data";
import { listFaqs } from "@/lib/faq-data";
import { buildFaqPage, FAQ_SCHEMA_MIN_ITEMS } from "@/lib/faq";
import { FaqAccordion } from "@/components/site/shared/faq-accordion";
import { Markdown } from "@/components/site/blog/markdown";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page } = parseCatalogueQuery(await searchParams);
  const locale = await getLocale();
  const cats = await listCategories(locale);
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) return {};
  const seo = fillSeo(getDictionary(locale).seo.category, cat.name);
  return pageMetadata(
    cat.seoDescription ? { ...seo, description: cat.seoDescription } : seo,
    // Only pagination is self-canonical, as on /products.
    page > 1 ? `/categories/${slug}?page=${page}` : `/categories/${slug}`,
    locale,
    { image: cat.imageUrl },
  );
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { showPrices } = await getSiteModules();
  const { slug } = await params;
  // The page is the category; a stray ?category= is ignored.
  const query = { ...parseCatalogueQuery(await searchParams), category: undefined };
  const locale = await getLocale();
  const [cats, t] = await Promise.all([
    listCategories(locale),
    (await import("@/lib/i18n/getDictionary")).getDictionary(locale),
  ]);
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) notFound();

  const [result, elements, faqs] = await Promise.all([
    listCatalogue({ category: slug }, query, locale),
    listElementsLive(),
    listFaqs({ categoryId: cat.id }, locale),
  ]);
  const { products } = result;

  const url = `${siteUrl}${localizeHref(`/categories/${slug}`, locale)}`;
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: t.breadcrumbs.home, url: `${siteUrl}/` },
    { name: t.breadcrumbs.ourProducts, url: `${siteUrl}/products` },
    { name: cat.name, url },
  ]);

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd
          data={[
            productListJsonLd(
              cat.name,
              url,
              products,
              cat.seoDescription ?? fillSeo(t.seo.category, cat.name).description,
            ),
            breadcrumbJsonLd,
            ...(faqs.length >= FAQ_SCHEMA_MIN_ITEMS ? [buildFaqPage(faqs)] : []),
          ]}
        />
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs
            items={[
              { href: "/", label: t.breadcrumbs.home },
              { href: "/products", label: t.breadcrumbs.ourProducts },
              { label: cat.name },
            ]}
          />
        </section>
        <section className="px-6 md:px-10 mx-auto max-w-[1400px]">
          <h1 className="font-display text-h1 text-ink">{cat.name}</h1>
          {cat.description && (
            <div className="mt-4 max-w-3xl text-body text-ink-soft">
              <Markdown source={cat.description} />
            </div>
          )}
        </section>
        <CatalogueView
          basePath={`/categories/${slug}`}
          query={query}
          result={result}
          categories={cats}
          elements={elements}
          locale={locale}
          showPrice={showPrices}
          hideCategory
          emptyMessage={t.emptyStates.noProductsInCategory}
        />
        {faqs.length > 0 && (
          <section className="px-6 md:px-10 mx-auto max-w-[900px] pb-20">
            <h2 className="display-heading font-display text-3xl md:text-4xl text-ink mb-8">
              {t.faqPage.categoryHeading.replace("{name}", cat.name)}
            </h2>
            <FaqAccordion items={faqs} />
          </section>
        )}
      </SiteShell>
    </SiteProviders>
  );
}

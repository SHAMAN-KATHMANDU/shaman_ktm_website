import { listBlogCategories, listBlogPosts } from "@/lib/api";
import Image from "next/image";
import { getLocale } from "@/lib/i18n/server";
import { pickLocalized } from "@/lib/i18n/locale";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { StoriesFilter } from "./stories-filter";
import { getHomeCopy } from "@/lib/site-content";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { pageMetadata } from "@/lib/seo";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { productListJsonLd } from "@/lib/structured-data";
import { siteUrl } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata(getDictionary(locale).seo.stories, "/stories", locale);
}

export default async function StoriesPage() {
  const locale = await getLocale();
  const [list, categories, homeCopy, t] = await Promise.all([
    listBlogPosts({ limit: 24 }, locale),
    listBlogCategories(),
    getHomeCopy(),
    (await import("@/lib/i18n/getDictionary")).getDictionary(locale),
  ]);
  const top = list.posts[0];

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd
          data={[
            productListJsonLd(
              t.breadcrumbs.stories,
              `${siteUrl}/stories`,
              list.posts.map((p) => ({ slug: p.slug, name: p.title })),
              t.seo.stories.description,
              "/stories",
            ),
            buildBreadcrumbList([
              { name: t.breadcrumbs.home, url: `${siteUrl}/` },
              { name: t.breadcrumbs.stories, url: `${siteUrl}/stories` },
            ]),
          ]}
        />
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs items={[{ href: "/", label: t.breadcrumbs.home }, { label: t.breadcrumbs.stories }]} />
        </section>

        {/* Banner — image only, text sits below */}
        <section className="relative w-full overflow-hidden">
          <div className="relative aspect-[21/9] md:aspect-[16/6] w-full">
            <Image
              src="/stories-banner.jpeg"
              alt="Shaman Stories"
              fill
              sizes="100vw"
              loading="eager"
              fetchPriority="high"
              className="object-cover"
            />
          </div>
        </section>

        {/* Description below the banner */}
        <section className="px-6 md:px-10 mx-auto max-w-[1400px] pt-12 pb-6">
          <p className="label-eyebrow text-accent-deep mb-3">
            {pickLocalized(homeCopy, "storiesPageEyebrow", locale)}
          </p>
          <h1 className="font-display text-4xl md:text-6xl text-ink leading-tight max-w-3xl mb-6">
            {pickLocalized(homeCopy, "storiesPageHeading", locale)}
          </h1>
          {pickLocalized(homeCopy, "storiesPageSubheading", locale) && (
            <p className="text-ink text-base md:text-lg max-w-2xl leading-relaxed">
              {pickLocalized(homeCopy, "storiesPageSubheading", locale)}
            </p>
          )}
          {pickLocalized(homeCopy, "storiesPageNepaliCouplet", locale) && (
            <p className="mt-4 text-ink-soft font-display text-base md:text-lg max-w-2xl leading-relaxed whitespace-pre-line">
              {pickLocalized(homeCopy, "storiesPageNepaliCouplet", locale)}
            </p>
          )}
        </section>

        <section className="px-6 md:px-10 mx-auto max-w-[1400px] py-10">
          {top?.heroVideoEmbedUrl && (
            <div className="mb-12">
              <p className="label-eyebrow text-accent-deep mb-3">
                {t.pages.featured} · {top.category.name}
              </p>
              <div className="relative w-full aspect-video border border-line overflow-hidden bg-ink">
                <iframe
                  src={top.heroVideoEmbedUrl}
                  title={top.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full"
                />
              </div>
              <h3 className="mt-4 font-display text-2xl md:text-4xl text-ink leading-tight max-w-3xl">
                {top.title}
              </h3>
            </div>
          )}
          <StoriesFilter
            initialPosts={list.posts}
            categories={categories}
            locale={locale}
          />
        </section>
      </SiteShell>
    </SiteProviders>
  );
}

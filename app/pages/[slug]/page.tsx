import { notFound } from "next/navigation";
import { getPage } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { prisma } from "@/lib/db";
import { buildMetadata, seoTitleFor } from "@/lib/seo";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { Markdown } from "@/components/site/blog/markdown";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { siteUrl } from "@/lib/seo";
import { getHomeCopy } from "@/lib/site-content";
import { pickLocalized } from "@/lib/i18n/locale";
import { extractFaqItems, buildFaqPage, FAQ_SCHEMA_MIN_ITEMS } from "@/lib/faq";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const row = await prisma.page
    .findUnique({
      where: { slug },
      select: {
        title: true,
        titleNe: true,
        seoTitle: true,
        seoTitleNe: true,
        seoDescription: true,
        seoDescriptionNe: true,
        ogImageUrl: true,
        canonicalUrl: true,
        noindex: true,
        twitterCard: true,
      },
    })
    .catch(() => null);
  if (!row) return {};
  // Nepali where it is written, English otherwise (D-111).
  const pick = (en: string | null, ne: string | null) =>
    locale === "ne" && ne && ne.trim() !== "" ? ne : en;
  return buildMetadata({
    seoTitle: pick(row.seoTitle, row.seoTitleNe),
    seoDescription: pick(row.seoDescription, row.seoDescriptionNe),
    ogImageUrl: row.ogImageUrl,
    canonicalUrl: row.canonicalUrl,
    noindex: row.noindex,
    twitterCard: row.twitterCard,
    fallbackTitle: seoTitleFor(pick(row.title, row.titleNe) ?? row.title),
    path: locale === "ne" ? `/ne/pages/${slug}` : `/pages/${slug}`,
  });
}

export default async function CmsPage({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = await (await import("@/lib/i18n/getDictionary")).getDictionary(locale);
  const page = await getPage(slug, locale).catch(() => null);
  if (!page) notFound();
  // Any page written as `## Question?` sections (the FAQ, but also a shipping
  // or care guide) gets FAQPage markup without a separate admin field.
  const faqItems = extractFaqItems(page.bodyMarkdown);
  // The values text ("Sourced short", "Priced honest", ...) left the homepage in
  // WP-04; it lives on About, from the same homeCopy.trustItems field.
  const values =
    slug === "about" ? (pickLocalized(await getHomeCopy(), "trustItems", locale) ?? []) : [];
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: t.breadcrumbs.home, url: `${siteUrl}/` },
    { name: page.title, url: `${siteUrl}/pages/${slug}` },
  ]);
  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd data={breadcrumbJsonLd} />
        {faqItems.length >= FAQ_SCHEMA_MIN_ITEMS && <JsonLd data={buildFaqPage(faqItems)} />}
        <article className="px-6 md:px-10 mx-auto max-w-[900px]">
          <div className="pt-10 pb-6">
            <Breadcrumbs items={[{ href: "/", label: t.breadcrumbs.home }, { label: page.title }]} />
          </div>
          <header className="py-8">
            <h1 className="display-heading font-display text-4xl md:text-6xl text-ink leading-tight mb-6">
              {page.title}
            </h1>
          </header>
          <div className="pb-20">
            <Markdown source={page.bodyMarkdown} />
            {values.length > 0 && (
              <section className="mt-12 border-t border-line pt-8" aria-labelledby="about-values">
                <h2 id="about-values" className="font-display text-h2 text-ink">
                  {t.homeSections.valuesHeading}
                </h2>
                <dl className="mt-6 grid gap-6 md:grid-cols-3">
                  {values.map((v, i) => (
                    <div key={`${v.title}-${i}`}>
                      <dt className="font-display text-h3 text-ink">{v.title}</dt>
                      <dd className="mt-2 text-body text-ink-soft">{v.body}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </article>
      </SiteShell>
    </SiteProviders>
  );
}

import { LocaleLink } from "@/components/site/locale-link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getBlogPost, listProducts } from "@/lib/api";
import { prisma } from "@/lib/db";
import { buildMetadata, metaDescription, seoTitleFor, siteUrl } from "@/lib/seo";
import { ORGANIZATION_ID } from "@/lib/structured-data";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { Markdown } from "@/components/site/blog/markdown";
import { PostMeta } from "@/components/site/blog/post-meta";
import { StoryCard } from "@/components/site/cards/story-card";
import { getSiteModules } from "@/lib/site-modules";
import { ProductGrid } from "@/components/site/shared/product-grid";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/getDictionary";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const row = await prisma.blogPost
    .findFirst({
      where: { slug, status: "published" },
      select: {
        title: true,
        titleNe: true,
        excerpt: true,
        excerptNe: true,
        bodyMarkdown: true,
        heroImageUrl: true,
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
    // A post with no excerpt describes itself with its opening text.
    fallbackDescription: metaDescription(pick(row.excerpt, row.excerptNe) || row.bodyMarkdown),
    fallbackImage: row.heroImageUrl,
    path: locale === "ne" ? `/ne/stories/${slug}` : `/stories/${slug}`,
    ogType: "article",
  });
}

const productSlugsFromTags = (tags: string[]): string[] =>
  tags
    .filter((t) => t.startsWith("product:"))
    .map((t) => t.slice("product:".length));

export default async function StoryPage({ params }: Props) {
  const { showPrices } = await getSiteModules();
  const { slug } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const data = await getBlogPost(slug, locale).catch(() => null);
  if (!data) notFound();
  const { post, related } = data;

  const productSlugs = productSlugsFromTags(post.tags);
  let featuredProducts: Awaited<ReturnType<typeof listProducts>>["products"] = [];
  if (productSlugs.length > 0) {
    const all = await listProducts({ limit: 100 });
    const set = new Set(productSlugs);
    featuredProducts = all.products.filter((p) => set.has(p.slug));
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: post.heroImageUrl ? [post.heroImageUrl] : undefined,
    author: { "@type": "Person", name: post.authorName },
    publisher: { "@id": ORGANIZATION_ID },
    datePublished: post.publishedAt,
    mainEntityOfPage: `${siteUrl}/stories/${post.slug}`,
  };
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: "Home", url: `${siteUrl}/` },
    { name: "Shaman Stories", url: `${siteUrl}/stories` },
    { name: post.title, url: `${siteUrl}/stories/${post.slug}` },
  ]);

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd data={articleJsonLd} />
        <JsonLd data={breadcrumbJsonLd} />
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs
            items={[
              { href: "/", label: t.breadcrumbs.home },
              { href: "/stories", label: t.breadcrumbs.stories },
              { label: post.title },
            ]}
          />
        </section>

        {/* Brand banner — same as the Shaman Stories index */}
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

        <article className="px-6 md:px-10 mx-auto max-w-[1100px]">
          <header className="py-12">
            <h1 className="display-heading font-display text-4xl md:text-6xl text-ink leading-tight mb-6">
              {post.title}
            </h1>
            <PostMeta
              post={post}
              minReadLabel={t.blog.minRead}
              byLabel={t.blog.by}
            />
          </header>
          {post.heroVideoEmbedUrl && (
            <div className="relative aspect-video mb-12 border border-line overflow-hidden bg-ink">
              <iframe
                src={post.heroVideoEmbedUrl}
                title={post.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 w-full h-full"
              />
            </div>
          )}
          <Markdown source={post.bodyMarkdown} />

          {featuredProducts.length > 0 && (
            <section className="mt-20 border-t border-line pt-12">
              <p className="label-eyebrow mb-3">{t.pages.featuredInStory}</p>
              <h2 className="font-display text-3xl text-ink mb-8">
                {t.pages.objectsFrom}{" "}
                <em className="text-accent not-italic">{post.title}</em>
              </h2>
              <ProductGrid
                products={featuredProducts.slice(0, 4)}
                showPrice={showPrices}
                className="grid-cols-2 md:grid-cols-4"
              />
            </section>
          )}

          {related.length > 0 && (
            <section className="mt-20 border-t border-line pt-12">
              <p className="label-eyebrow mb-3">{t.blog.moreStories}</p>
              <h2 className="font-display text-3xl text-ink mb-8">
                {t.blog.moreFrom.replace("{name}", post.category.name)}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {related.slice(0, 3).map((p) => (
                  <StoryCard key={p.id} post={p} />
                ))}
              </div>
            </section>
          )}

          <div className="mt-16 text-center pb-20">
            <LocaleLink
              href="/stories"
              className="inline-flex min-h-11 items-center label-nav text-xs text-ink-soft hover:text-accent"
            >
              {t.blog.backToStories}
            </LocaleLink>
          </div>
        </article>
      </SiteShell>
    </SiteProviders>
  );
}

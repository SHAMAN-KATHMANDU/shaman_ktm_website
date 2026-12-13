import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { pickLocalized } from "@/lib/i18n/locale";
import { pageMetadata, seoTitleFor } from "@/lib/seo";
import { listElementsLive } from "@/lib/api/server/elements";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { LocaleLink } from "@/components/site/locale-link";
import { ListingHeader } from "@/components/site/shop/listing-header";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { siteUrl } from "@/lib/seo";

// D-47: the six elements are told once, here, and used as a filter in the shop.
// Not in the main navigation; reached from the "About the elements" link in the
// Element filter. Each element links to /products?element=<slug>.
export async function generateMetadata() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageMetadata(
    { title: seoTitleFor(t.nature.title), description: t.nature.seoDescription },
    "/nature",
    locale,
  );
}

export default async function NaturePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const elements = await listElementsLive();
  const counts = await Promise.all(
    elements.map((e) =>
      prisma.product
        .count({ where: { status: "published", elementSlugs: { has: e.slug } } })
        .catch(() => null),
    ),
  );

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd
          data={buildBreadcrumbList([
            { name: t.breadcrumbs.home, url: `${siteUrl}/` },
            { name: t.nature.title, url: `${siteUrl}/nature` },
          ])}
        />
        <section className="px-6 md:px-10 pt-10 pb-6 mx-auto max-w-[1400px]">
          <Breadcrumbs
            items={[{ href: "/", label: t.breadcrumbs.home }, { label: t.nature.title }]}
          />
        </section>
        <ListingHeader eyebrow={t.nature.eyebrow} title={t.nature.title} subtitle={t.nature.intro} />
        <section className="px-6 md:px-10 mx-auto max-w-[1400px] py-14">
          <ul className="border-t border-line">
            {elements.map((el, i) => {
              const n = counts[i];
              return (
                <li
                  key={el.slug}
                  className="grid gap-4 border-b border-line py-8 md:grid-cols-[220px_1fr_auto] md:items-baseline md:gap-12"
                >
                  <div>
                    <h2 className="font-display text-h2 text-ink">
                      {pickLocalized(el, "name", locale)}
                    </h2>
                    <p className="mt-1 text-small text-mute">
                      {pickLocalized(el, "natureSource", locale)}
                    </p>
                  </div>
                  <div className="max-w-xl">
                    <p className="text-body text-ink-soft">
                      {pickLocalized(el, "energyDescription", locale)}
                    </p>
                  </div>
                  <LocaleLink
                    href={`/products?element=${el.slug}`}
                    className="label-nav inline-flex min-h-11 items-center text-[11px] text-ink hover:text-accent"
                  >
                    {t.elements.explore.replace("{name}", pickLocalized(el, "name", locale))}
                    {n != null && (
                      <>
                        {" "}
                        <span className="ml-3 text-mute tabular-nums">
                          {n} {n === 1 ? t.common.object : t.common.objects}
                        </span>
                      </>
                    )}
                  </LocaleLink>
                </li>
              );
            })}
          </ul>
        </section>
      </SiteShell>
    </SiteProviders>
  );
}

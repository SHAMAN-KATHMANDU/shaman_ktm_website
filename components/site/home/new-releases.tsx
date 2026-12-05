import { SectionHeading } from "@/components/site/shared/section-heading";
import { Button } from "@/components/site/shared/button";
import { ProductGrid } from "@/components/site/shared/product-grid";
import { getCuratedNewReleases } from "@/lib/api/server/homepage";
import { getSiteModules } from "@/lib/site-modules";
import { pickLocalized, localizeHref, type Locale } from "@/lib/i18n/locale";
import type { NavConfig, HomeCopy } from "@/lib/site-content";

export async function NewReleases({
  nav,
  homeCopy,
  locale,
}: {
  nav: NavConfig;
  homeCopy: HomeCopy;
  locale: Locale;
}) {
  const [products, modules] = await Promise.all([
    getCuratedNewReleases(8, locale),
    getSiteModules(),
  ]);
  if (products.length === 0) return null;
  return (
    <section className="py-20 md:py-28 px-6 md:px-10 bg-cream">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          eyebrow={pickLocalized(homeCopy, "newReleasesEyebrow", locale)}
          title={pickLocalized(homeCopy, "newReleasesHeading", locale)}
          subtitle={pickLocalized(homeCopy, "newReleasesSubheading", locale) || undefined}
          className="mb-12"
        />
        <ProductGrid products={products} showPrice={modules.showPrices} />
        {pickLocalized(nav, "newReleasesAllCta", locale).label && (
          <div className="mt-12 text-center">
            <Button
              href={localizeHref(pickLocalized(nav, "newReleasesAllCta", locale).href, locale)}
              external={pickLocalized(nav, "newReleasesAllCta", locale).external}
              variant="outline"
            >
              {pickLocalized(nav, "newReleasesAllCta", locale).label}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

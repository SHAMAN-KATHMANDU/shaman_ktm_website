import { SectionHeading } from "@/components/site/shared/section-heading";
import { ProductGrid } from "@/components/site/shared/product-grid";
import { getSiteModules } from "@/lib/site-modules";
import { getFeaturedProducts } from "@/lib/api/server/homepage";
import { pickLocalized, type Locale } from "@/lib/i18n/locale";
import type { NavConfig, HomeCopy } from "@/lib/site-content";

export async function FeaturedProducts({
  homeCopy,
  locale,
}: {
  nav: NavConfig;
  homeCopy: HomeCopy;
  locale: Locale;
}) {
  const [products, { showPrices }] = await Promise.all([
    getFeaturedProducts(8),
    getSiteModules(),
  ]);
  if (products.length === 0) return null;
  return (
    <section className="py-20 md:py-28 px-6 md:px-10">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          eyebrow={pickLocalized(homeCopy, "featuredProductsEyebrow", locale)}
          title={pickLocalized(homeCopy, "featuredProductsHeading", locale)}
          subtitle={pickLocalized(homeCopy, "featuredProductsSubheading", locale) || undefined}
          className="mb-12"
        />
        <ProductGrid products={products} showPrice={showPrices} />
      </div>
    </section>
  );
}

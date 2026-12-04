import Link from "next/link";
import { ProductCard } from "@/components/site/cards/product-card";
import { Rail } from "./rail";
import { localizeHref, type Locale } from "@/lib/i18n/locale";
import type { ProductSummary } from "@/lib/api/types";

// An active campaign or clearance (still set in /sysuser/homepage) as its own
// quiet rail. WP-03 removed the card badges, so the campaign is marked here:
// its label is the rail heading, and the cards are plain product cards.
export function CampaignStrip({
  heading,
  collectionSlug,
  products,
  viewAll,
  prevLabel,
  nextLabel,
  showPrice,
  locale,
}: {
  heading: string;
  collectionSlug: string;
  products: ProductSummary[];
  viewAll: string;
  prevLabel: string;
  nextLabel: string;
  showPrice: boolean;
  locale: Locale;
}) {
  return (
    <section className="mx-auto max-w-[1400px] px-4 py-8 md:px-10 md:py-10">
      <Rail
        title={heading}
        prevLabel={prevLabel}
        nextLabel={nextLabel}
        itemClassName="w-[42vw] max-w-[200px] md:w-[180px] md:max-w-none"
        action={
          <Link
            href={localizeHref(`/collections/${collectionSlug}`, locale)}
            className="inline-flex min-h-11 items-center text-small text-accent underline underline-offset-4"
          >
            {viewAll}
          </Link>
        }
      >
        {products.map((p) => (
          <ProductCard key={p.id} product={p} showPrice={showPrice} sizes="(max-width: 768px) 42vw, 180px" />
        ))}
      </Rail>
    </section>
  );
}

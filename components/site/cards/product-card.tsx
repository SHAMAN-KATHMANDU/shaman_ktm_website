"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { LocaleLink } from "@/components/site/locale-link";
import { PriceDual } from "@/components/site/shared/price-dual";
import type { ProductSummary } from "@/lib/api/types";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { formatNpr } from "@/lib/format";

interface Props {
  product: ProductSummary;
  className?: string;
  /** Render the price (the showPrices module flag). */
  showPrice?: boolean;
  /** Today's rate is WP-07's; until it passes a figure only NPR shows. */
  usd?: number | null;
}

/** D-50 to D-52: a 4:5 tile with the photo, then name and price. Nothing else. */
export function ProductCard({ product, className = "", showPrice = false, usd }: Props) {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  const onSale = product.compareAtPrice != null && product.compareAtPrice > product.price;
  return (
    <LocaleLink
      href={`/products/${product.slug}`}
      data-product-tile
      className={`group block ${className}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-surface">
        {product.thumbnailUrl && (
          <Image
            src={product.thumbnailUrl}
            // The name is the heading right below; an empty alt keeps it from being read twice.
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 350px"
            loading="lazy"
            className="object-cover object-center motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-lux motion-safe:group-hover:scale-[1.03]"
          />
        )}
      </div>
      <h3 className="mt-4 font-display text-body leading-snug text-ink line-clamp-2">
        {product.name}
      </h3>
      {showPrice && (
        <p className="mt-1 text-small text-ink">
          {product.priceOnEnquiry ? (
            <span className="text-mute">{t.product.priceOnEnquiry}</span>
          ) : (
            <>
              {onSale && (
                <span className="mr-2 text-mute line-through tabular-nums">
                  {formatNpr(product.compareAtPrice!)}
                </span>
              )}
              <PriceDual npr={product.price} usd={usd} />
            </>
          )}
        </p>
      )}
    </LocaleLink>
  );
}

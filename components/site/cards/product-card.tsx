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
  /** `sizes` for the photo; the default suits a 2 / 3 / 4 column grid. */
  sizes?: string;
  /** Above the fold: load the photo now instead of lazily (first wall row only). */
  eager?: boolean;
  /** fetchpriority high; defaults to eager. A grid sets it on the first row only. */
  priority?: boolean;
  /** Tighter text for the narrow product-wall tiles (homepage hero). */
  compact?: boolean;
}

/** D-50 to D-52: a 4:5 tile with the photo, then name and price. Nothing else. D-122: the photo carries the approved grade. */
export function ProductCard({
  product,
  className = "",
  showPrice = false,
  sizes = "(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 350px",
  eager = false,
  priority = eager,
  compact = false,
}: Props) {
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
            // Named for Google Images (SEO audit 2026-12); screen readers hear the name twice, which is acceptable.
            alt={product.name}
            fill
            sizes={sizes}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className="photo-grade object-cover object-center motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-lux motion-safe:group-hover:scale-[1.03]"
          />
        )}
      </div>
      <h3
        className={`font-display leading-snug text-ink line-clamp-2 ${
          compact ? "mt-2 px-2 text-[12px] sm:text-small" : "mt-4 text-body"
        }`}
      >
        {product.name}
      </h3>
      {showPrice && (
        <p className={`mt-1 text-ink ${compact ? "px-2 pb-1 text-[11px] leading-4 sm:text-small" : "text-small"}`}>
          {product.priceOnEnquiry ? (
            <span className="text-mute">{t.product.priceOnEnquiry}</span>
          ) : (
            <>
              {onSale && (
                <span className="mr-2 text-mute line-through tabular-nums">
                  {formatNpr(product.compareAtPrice!)}
                </span>
              )}
              <PriceDual npr={product.price} />
            </>
          )}
        </p>
      )}
    </LocaleLink>
  );
}

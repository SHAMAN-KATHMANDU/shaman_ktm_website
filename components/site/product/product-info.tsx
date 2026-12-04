"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { FxNote, PriceDual } from "@/components/site/shared/price-dual";
import type {
  ProductDetail,
  ProductImageRef,
  ProductVariation,
} from "@/lib/api/types";
import {
  isImageValue,
  variationImages,
  variationThumbnail,
} from "@/lib/product-images";
import { ProductActions, type ConciergeData } from "./product-actions";
import { canBuyOnline, onlineUnits } from "@/lib/stock/buyable";
import { WishlistButton } from "./wishlist-button";
import { formatNpr } from "@/lib/format";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { trackViewContent } from "@/lib/pixel";
import { catalogItemId } from "@/lib/catalog-id";

interface Props {
  product: ProductDetail;
  /** Module flag from CMS — when true, the public price block is rendered. */
  showPrices?: boolean;
  /** Module flag from CMS — when true (and prices show), add-to-cart renders. */
  cartEnabled?: boolean;
  /** Server-computed inputs of the concierge message and panels (WP-06). */
  concierge: ConciergeData;
  /** Emitted when the selected variant's photos change, so a parent can swap
   *  the gallery. Receives the variant's images (real rows, else the single
   *  legacy attributes photo), or an empty list when it has none. */
  onVariantImagesChange?: (images: ProductImageRef[]) => void;
}

/** At or below this many units left, show a "Only N left" low-stock warning. */
const LOW_STOCK_THRESHOLD = 5;

/**
 * Ordered attribute groups (key -> distinct values) derived from variants,
 * excluding image-valued attributes (those drive the gallery, not text chips).
 */
function optionGroups(
  variations: ProductVariation[],
): { key: string; values: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const v of variations) {
    for (const [key, value] of Object.entries(v.attributes ?? {})) {
      if (!value || isImageValue(value)) continue;
      const vals = groups.get(key) ?? [];
      if (!vals.includes(value)) vals.push(value);
      groups.set(key, vals);
    }
  }
  return [...groups.entries()].map(([key, values]) => ({ key, values }));
}

/**
 * Pick the variant best matching a newly chosen `key=value`, preferring one that
 * also keeps the most of the currently selected attributes. Always returns a real
 * variant so the UI can never land on an invalid attribute combination.
 */
function pickVariant(
  variations: ProductVariation[],
  current: Record<string, string>,
  key: string,
  value: string,
): ProductVariation | undefined {
  const candidates = variations.filter((v) => v.attributes?.[key] === value);
  if (candidates.length === 0) return undefined;
  let best = candidates[0];
  let bestScore = -1;
  for (const v of candidates) {
    let score = 0;
    for (const [k, val] of Object.entries(current)) {
      if (k !== key && v.attributes?.[k] === val) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

export function ProductInfo({
  product,
  showPrices = false,
  cartEnabled = false,
  concierge,
  onVariantImagesChange,
}: Props) {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const isShowroomOnly = product.tags.includes("showroom-only");

  const variations = useMemo(
    () => product.variations ?? [],
    [product.variations],
  );
  const groups = useMemo(() => optionGroups(variations), [variations]);
  // Variants that carry an image but expose no text attribute to choose by.
  // Real images count here too, not just the legacy attributes photo — a
  // variation whose only photo is a real row would otherwise vanish from the
  // selector entirely, leaving the product with no way to switch variant.
  const imageOnlyVariants = useMemo(
    () =>
      groups.length === 0
        ? variations.filter((v) => variationThumbnail(v))
        : [],
    [groups.length, variations],
  );
  // Show a selector when there's a text option to pick or image-only variants.
  const hasOptions = groups.length > 0 || imageOnlyVariants.length > 1;

  // Open on the first option checkout would accept, so a piece listed as
  // "Ready to ship" does not open on a sold-out colour.
  const [selectedId, setSelectedId] = useState<string | undefined>(
    (
      variations.find((v) =>
        canBuyOnline(onlineUnits({ hasVariations: true, variationStock: v.stock })),
      ) ?? variations[0]
    )?.id,
  );
  const selectedVariant =
    variations.find((v) => v.id === selectedId) ?? variations[0];
  const selectedAttrs = selectedVariant?.attributes ?? {};

  // The headline price follows the product's base price — the field edited in
  // the admin. Variant rows can carry their own price in the data model, but the
  // public price reflects the base so price edits always show through.
  const displayPrice = product.price;

  // Units checkout can honour: the selected variation's Online pool, else the
  // product count. null = untracked, which is reserved, not bought (D-85).
  const availableStock = onlineUnits({
    hasVariations: variations.length > 0,
    stockQuantity: product.stockQuantity,
    variationStock: selectedVariant?.stock,
  });
  const canBuy = canBuyOnline(availableStock);
  const stockLabel =
    availableStock === null
      ? null
      : availableStock === 0
        ? t.common.outOfStock
        : availableStock <= LOW_STOCK_THRESHOLD
          ? t.common.onlyNLeft.replace("{n}", String(availableStock))
          : t.common.inStockCount.replace("{n}", String(availableStock));

  // Tell the parent (gallery) which photos to show for the selected variant.
  useEffect(() => {
    onVariantImagesChange?.(variationImages(selectedVariant));
  }, [selectedId, variations, selectedVariant, onVariantImagesChange]);

  // Meta Pixel ViewContent — once per product. Uses the representative
  // (first) variation's catalog id so it matches a feed item; AddToCart below
  // uses the actually-selected variation.
  useEffect(() => {
    trackViewContent({
      contentId: catalogItemId(product.slug, variations[0]?.id),
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceOnEnquiry: product.priceOnEnquiry,
    });
    // Fire once per product; variant switches don't refire.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  /** Representative image for an attribute value (for swatch thumbnails). */
  const imageForValue = (key: string, value: string): string | null =>
    variationThumbnail(variations.find((v) => v.attributes?.[key] === value));

  const optionLabel = (i: number) => t.product.optionN.replace("{n}", String(i + 1));

  const swatchClass = (on: boolean) =>
    `relative block w-16 h-16 overflow-hidden border-2 transition ${
      on
        ? "border-accent"
        : "border-line hover:border-mute"
    }`;
  const chipClass = (on: boolean) =>
    ` border px-3 py-2 text-xs font-medium transition ${
      on
        ? "border-accent bg-accent-tint text-accent"
        : "border-line text-ink-soft hover:border-mute"
    }`;

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <h1 className="font-display text-h1 text-ink leading-tight break-words">
          {product.name}
        </h1>
        <WishlistButton
          tone="plain"
          className="shrink-0"
          product={{
            productId: product.id,
            slug: product.slug,
            name: product.name,
            thumbnailUrl: product.thumbnailUrl,
          }}
        />
      </div>

      {isShowroomOnly && (
        <div className="border border-accent bg-accent-tint p-4 mb-6">
          <p className="label-eyebrow mb-2">{t.common.showroomOnly}</p>
          <p className="text-sm text-ink-soft">
            {t.product.showroomOnlyNote}
          </p>
        </div>
      )}

      {showPrices && !product.priceOnEnquiry && (
        <div className="mb-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <PriceDual
              npr={displayPrice}
              className="font-display text-3xl text-ink"
              usdClassName="font-sans text-base"
            />
            {product.compareAtPrice && (
              <span className="text-lg text-ink-soft line-through tabular-nums">
                {formatNpr(product.compareAtPrice)}
              </span>
            )}
          </div>
          <FxNote className="mt-2" />
        </div>
      )}

      {product.audioUrl && (
        <div className="mb-6">
          <p className="label-eyebrow mb-2">{t.product.listen}</p>
          {/* preload="none": nothing downloads until the visitor presses play. */}
          <audio
            controls
            preload="none"
            src={product.audioUrl}
            aria-label={`${t.product.listen}: ${product.name}`}
            className="w-full"
          />
        </div>
      )}

      {hasOptions && (
        <div className="mb-6 space-y-5">
          {groups.map((group) => (
            <div key={group.key}>
              <p className="label-eyebrow mb-3 capitalize">
                {group.key}
                {selectedAttrs[group.key] && (
                  <span className="ml-2 normal-case text-ink opacity-80">
                    {selectedAttrs[group.key]}
                  </span>
                )}
              </p>
              <div className="flex flex-wrap gap-3">
                {group.values.map((value) => {
                  const on = selectedAttrs[group.key] === value;
                  const img = imageForValue(group.key, value);
                  const select = () => {
                    const next = pickVariant(
                      variations,
                      selectedAttrs,
                      group.key,
                      value,
                    );
                    if (next) setSelectedId(next.id);
                  };
                  return img ? (
                    <button
                      key={value}
                      type="button"
                      onClick={select}
                      aria-pressed={on}
                      title={value}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span className={swatchClass(on)}>
                        <Image
                          src={img}
                          alt={value}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </span>
                      <span
                        className={`max-w-[72px] truncate text-[10px] ${
                          on
                            ? "text-ink"
                            : "text-ink-soft"
                        }`}
                      >
                        {value}
                      </span>
                    </button>
                  ) : (
                    <button
                      key={value}
                      type="button"
                      onClick={select}
                      aria-pressed={on}
                      className={chipClass(on)}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {groups.length === 0 &&
            imageOnlyVariants.length > 1 &&
            (() => {
              return (
                <div className="flex flex-wrap gap-3">
                  {imageOnlyVariants.map((v, i) => {
                    const on = v.id === selectedVariant?.id;
                    const img = variationThumbnail(v)!;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedId(v.id)}
                        aria-pressed={on}
                        title={optionLabel(i)}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <span className={swatchClass(on)}>
                          <Image
                            src={img}
                            alt={optionLabel(i)}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
        </div>
      )}

      {/* Availability: a count and a low-stock warning. An untracked piece has
          no count to show (it is reserved, D-85). */}
      {stockLabel && (
        <div className="mb-6 flex items-center gap-3 text-xs text-ink-soft">
          <span className={(availableStock ?? 0) > LOW_STOCK_THRESHOLD ? "text-accent-deep" : "text-rakta"}>
            {stockLabel}
          </span>
        </div>
      )}

      <ProductActions
        product={product}
        selectedVariant={selectedVariant}
        canBuy={canBuy}
        showPrices={showPrices}
        cartEnabled={cartEnabled}
        concierge={concierge}
      />
    </div>
  );
}

"use client";

// The buying actions of the product page, kept in one component so WP-06 (the
// concierge button, D-63) can replace this file and nothing else. Below `md` it
// is the sticky bar at the bottom of the screen; from `md` up it is an ordinary
// block in the buy box. The bar leaves the right-hand corner free for the
// WhatsApp float and slides away while the footer is on screen.

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import type { ProductDetail, ProductVariation } from "@/lib/api/types";
import { buildEnquireUrl } from "@/lib/whatsapp";
import { siteUrl } from "@/lib/site-url";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { trackAddToCart } from "@/lib/pixel";
import { catalogItemId } from "@/lib/catalog-id";

interface Props {
  product: ProductDetail;
  selectedVariant?: ProductVariation;
  inStock: boolean;
  showPrices: boolean;
  cartEnabled: boolean;
  /** CMS-driven label for the WhatsApp CTA. */
  enquireLabel?: string;
}

export function ProductActions({
  product,
  selectedVariant,
  inStock,
  showPrices,
  cartEnabled,
  enquireLabel,
}: Props) {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  const { add: addToCart } = useCart();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [footerInView, setFooterInView] = useState(false);

  // Slide the bar away once the footer's top edge is on screen.
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const check = () => setFooterInView(footer.getBoundingClientRect().top < window.innerHeight);
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  const priced = showPrices && !product.priceOnEnquiry;
  const enquireUrl = buildEnquireUrl({
    productName: product.name,
    productSku: selectedVariant?.sku || product.sku,
    productPrice: priced ? `${product.currency} ${product.price.toLocaleString()}` : undefined,
    productUrl:
      typeof window !== "undefined"
        ? window.location.href
        : `${siteUrl}/products/${product.slug}`,
  });

  const handleAddToCart = () => {
    setAdding(true);
    try {
      // Snapshot the price checkout will actually charge: the selected
      // variation's own price when one exists, else the base price.
      addToCart({
        nameAtAdd: product.name,
        priceAtAdd: selectedVariant?.price ?? product.price,
        productId: product.id,
        productSlug: product.slug,
        quantity: 1,
        thumbnailAtAdd: product.images?.[0] || product.thumbnailUrl || "",
        variationId: selectedVariant?.id,
        variationSku: selectedVariant?.sku,
      });
      trackAddToCart({
        contentId: catalogItemId(product.slug, selectedVariant?.id),
        name: product.name,
        price: selectedVariant?.price ?? product.price,
        quantity: 1,
        currency: product.currency,
      });
      toast.show(t.cart.addedToCart, { variant: "success" });
    } catch {
      toast.show(t.cart.addFailed, { variant: "error" });
    }
    setAdding(false);
  };

  return (
    <>
      <div
        data-action-bar
        className={`fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-ground py-3 pl-4 pr-[4.5rem] pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ${footerInView ? "translate-y-full" : ""} md:static md:z-auto md:mb-3 md:block md:translate-y-0 md:border-0 md:bg-transparent md:p-0`}
      >
        {cartEnabled && priced && (
          <Button
            onClick={handleAddToCart}
            variant="primary"
            size="lg"
            className="min-w-0 flex-1 max-md:!px-2 max-md:!tracking-[0.06em] md:mb-3 md:w-full"
            disabled={adding || !inStock}
          >
            {adding ? t.common.loading : t.product.addToCart}
          </Button>
        )}
        {/* WhatsApp always speaks jade — gold stays reserved for the seal. */}
        <Button
          href={enquireUrl}
          external
          variant="jade"
          size="lg"
          className="min-w-0 flex-1 text-center leading-tight max-md:!px-2 max-md:!tracking-[0.06em] md:w-full"
        >
          {enquireLabel ?? t.product.enquireOnWhatsapp}
        </Button>
      </div>
      <p className="text-xs text-ink-soft leading-relaxed">
        {priced
          ? "We’ll confirm availability and arrange pickup or shipping."
          : "Pricing on enquiry. We’ll respond with availability, price, and pickup or shipping details."}
      </p>
    </>
  );
}

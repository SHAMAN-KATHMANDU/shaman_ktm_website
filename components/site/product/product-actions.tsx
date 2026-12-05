"use client";

// The buying actions of the product page (WP-06): Add to cart only when checkout
// would accept the order (lib/stock/buyable), "Reserve this piece" on every
// product (D-63, D-64, D-84, D-85), an optional preferred showroom (D-108) and
// the two concierge panels (D-65). Below `md` the buttons are the sticky bar at
// the bottom of the screen; from `md` up they are an ordinary block in the buy
// box. The bar leaves the right-hand corner free for the WhatsApp float and
// slides away while the footer is on screen.

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import type { ProductDetail, ProductVariation } from "@/lib/api/types";
import {
  buildConciergeMessage,
  conciergeNumber,
  whatsappLink,
  type ConciergeLabels,
} from "@/lib/concierge";
import { ConciergePanel } from "./concierge-panel";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { trackAddToCart } from "@/lib/pixel";
import { catalogItemId } from "@/lib/catalog-id";

/** Server-computed inputs of the concierge message. */
export interface ConciergeData {
  /** Absolute product URL on the canonical host (this locale's path). */
  productUrl: string;
  /** Own SKUs (product and variations) that no other product or variation shares. */
  uniqueSkus: string[];
  /** Active showrooms from the CMS. */
  showrooms: { key: string; name: string; whatsapp: string }[];
  /** The site's main WhatsApp number. */
  mainNumber: string;
}

interface Props {
  product: ProductDetail;
  selectedVariant?: ProductVariation;
  /** Checkout would accept this piece (lib/stock/buyable). */
  canBuy: boolean;
  showPrices: boolean;
  cartEnabled: boolean;
  concierge: ConciergeData;
}

const SHOWROOM_STORAGE_KEY = "shaman.preferredShowroom";
type Panel = "viewing" | "delivery" | null;

// sessionStorage can throw (private windows, blocked storage): fall back to memory.
let memoryShowroom = "";
const showroomListeners = new Set<() => void>();
const subscribeShowroom = (cb: () => void) => {
  showroomListeners.add(cb);
  return () => void showroomListeners.delete(cb);
};
function readShowroom(): string {
  try {
    return sessionStorage.getItem(SHOWROOM_STORAGE_KEY) ?? memoryShowroom;
  } catch {
    return memoryShowroom;
  }
}
function writeShowroom(key: string) {
  memoryShowroom = key;
  try {
    if (key) sessionStorage.setItem(SHOWROOM_STORAGE_KEY, key);
    else sessionStorage.removeItem(SHOWROOM_STORAGE_KEY);
  } catch {}
  showroomListeners.forEach((f) => f());
}

export function ProductActions({
  product,
  selectedVariant,
  canBuy,
  showPrices,
  cartEnabled,
  concierge,
}: Props) {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  const { add: addToCart } = useCart();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);

  // The choice is remembered for the visit (D-108). The server snapshot is "",
  // so the first client render agrees with the server.
  const savedShowroom = useSyncExternalStore(subscribeShowroom, readShowroom, () => "");
  const showroomKey = concierge.showrooms.some((r) => r.key === savedShowroom) ? savedShowroom : "";
  const chooseShowroom = writeShowroom;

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
  const showroom = concierge.showrooms.find((r) => r.key === showroomKey) ?? null;
  const p = t.product;
  const labels: Omit<ConciergeLabels, "greeting"> = {
    price: p.msgPrice,
    priceOnEnquiry: p.msgPriceOnEnquiry,
    sku: p.msgSku,
    showroom: p.msgShowroom,
  };
  const number = conciergeNumber(concierge.mainNumber, showroom);
  // D-107: the chosen option's SKU, and only when nothing else shares it.
  const ownSku = selectedVariant ? selectedVariant.sku : product.sku;
  const sku = ownSku && concierge.uniqueSkus.includes(ownSku) ? ownSku : null;
  const link = (greeting: string, extra: { withPrice?: boolean } = {}) =>
    whatsappLink(
      number,
      buildConciergeMessage({
        labels: { ...labels, greeting },
        name: product.name,
        url: concierge.productUrl,
        price: extra.withPrice ? (priced ? product.price : "enquiry") : undefined,
        sku: extra.withPrice ? sku : null,
        showroomName: showroom?.name,
      }),
    );
  const reserveUrl = link(p.msgReserve, { withPrice: true });
  const canAddToCart = cartEnabled && priced && canBuy;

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
        {canAddToCart && (
          <Button
            onClick={handleAddToCart}
            variant="primary"
            size="lg"
            className="min-w-0 flex-1 max-md:!px-2 max-md:!tracking-[0.06em] md:mb-3 md:w-full"
            disabled={adding}
          >
            {adding ? t.common.loading : p.addToCart}
          </Button>
        )}
        {/* One primary per view: Reserve takes over when there is no Add to cart. */}
        <Button
          href={reserveUrl}
          external
          variant={canAddToCart ? "outline" : "primary"}
          size="lg"
          className="min-w-0 flex-1 text-center leading-tight max-md:!px-2 max-md:!tracking-[0.06em] md:w-full"
        >
          {p.reserve}
        </Button>
      </div>
      {concierge.showrooms.length > 0 && (
        <label className="mb-4 block text-xs text-ink-soft">
          <span className="label-eyebrow mb-2 block">{p.reserveShowroom}</span>
          <select
            value={showroomKey}
            onChange={(e) => chooseShowroom(e.target.value)}
            className="select-flat w-full border border-line bg-ground px-3 py-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <option value="">{p.reserveShowroomAny}</option>
            {concierge.showrooms.map((r) => (
              <option key={r.key} value={r.key}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="mb-4 flex flex-col items-start gap-2 text-sm">
        {(["viewing", "delivery"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setPanel(id)}
            className="min-h-11 py-2.5 text-left text-accent underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {id === "viewing" ? p.viewingLink : p.deliveryLink}
          </button>
        ))}
      </div>
      <p className="text-xs text-ink-soft leading-relaxed">
        {priced ? p.reserveNotePriced : p.reserveNoteEnquiry}
      </p>
      <ConciergePanel
        open={panel === "viewing"}
        onClose={() => setPanel((cur) => (cur === "viewing" ? null : cur))}
        title={p.viewingLink}
        body={p.viewingBody}
        ctaLabel={p.viewingCta}
        href={link(p.msgViewing)}
        closeLabel={p.viewerClose}
      />
      <ConciergePanel
        open={panel === "delivery"}
        onClose={() => setPanel((cur) => (cur === "delivery" ? null : cur))}
        title={p.deliveryLink}
        body={p.deliveryBody}
        ctaLabel={p.deliveryCta}
        href={link(p.msgDelivery)}
        closeLabel={p.viewerClose}
      />
    </>
  );
}

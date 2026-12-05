"use client";

import { usePathname } from "next/navigation";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/site/shared/button";
import { useCart } from "@/context/cart-context";
import { useToast } from "@/context/toast-context";
import { FxNote, PriceDual } from "@/components/site/shared/price-dual";
import { NumberInput } from "@/components/ui/number-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";
import { MAX_QUANTITY } from "@/lib/orders/constants";
import { LocaleLink } from "@/components/site/locale-link";

function CartPageInner() {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const toast = useToast();
  const { items, subtotal, hydrated, remove, setQuantity } = useCart();

  // The cart lives in this browser. Until it has been read, show the page's
  // shape instead of flashing "Your cart is empty".
  if (!hydrated) {
    return (
      <section
        role="status"
        aria-busy="true"
        aria-label={t.common.loading}
        className="px-6 md:px-10 mx-auto max-w-[1100px] py-12"
      >
        <Skeleton className="mb-10 h-10 w-64" />
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
        <h1 className="font-display text-h1 text-ink mb-8">{t.cart.title}</h1>
        <EmptyState
          surface
          title={t.cart.emptyMessage}
          description={t.cart.emptyHint}
          action={
            <Button href={localizeHref("/products", locale)} variant="primary">
              {t.cart.continueShopping}
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
      <h1 className="font-display text-h1 text-ink mb-10">{t.cart.title}</h1>

      <div className="grid md:grid-cols-[1fr_320px] gap-8">
        <ul className="space-y-4">
          {items.map((item) => {
            const lineKey = `${item.productId}:${item.variationId ?? "default"}`;
            return (
              <li key={lineKey} className="flex gap-4 border border-line bg-surface p-4">
                <LocaleLink
                  href={`/products/${item.productSlug}`}
                  aria-hidden
                  tabIndex={-1}
                  className="block shrink-0"
                >
                  {item.thumbnailAtAdd ? (
                    <Image
                      src={item.thumbnailAtAdd}
                      alt=""
                      width={96}
                      height={96}
                      className="h-20 w-20 object-cover sm:h-24 sm:w-24"
                    />
                  ) : (
                    <div className="h-20 w-20 bg-cream sm:h-24 sm:w-24" />
                  )}
                </LocaleLink>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <LocaleLink
                        href={`/products/${item.productSlug}`}
                        className="font-display text-lg text-ink hover:text-accent"
                      >
                        {item.nameAtAdd}
                      </LocaleLink>
                      {item.variationId && (
                        <p className="mt-1 text-xs text-ink-soft">
                          {t.cart.variation}: {item.variationSku ?? item.variationId}
                        </p>
                      )}
                      <p className="mt-1 text-xs tabular-nums text-ink-soft">
                        <PriceDual npr={item.priceAtAdd} /> {t.cart.perUnit}
                      </p>
                    </div>
                    <p className="shrink-0 font-display text-ink tabular-nums">
                      <PriceDual npr={item.priceAtAdd * item.quantity} stacked usdClassName="font-body text-small" />
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="w-36">
                      <NumberInput
                        variant="storefront"
                        aria-label={t.cart.quantityFor.replace("{name}", item.nameAtAdd)}
                        value={item.quantity}
                        min={1}
                        max={MAX_QUANTITY}
                        decreaseLabel={t.common.decreaseLabel}
                        increaseLabel={t.common.increaseLabel}
                        onChange={(n) => {
                          if (n !== null) setQuantity(item.productId, item.variationId, n);
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        remove(item.productId, item.variationId);
                        toast.show(t.cart.removed.replace("{name}", item.nameAtAdd));
                      }}
                      aria-label={t.cart.removeItem.replace("{name}", item.nameAtAdd)}
                      className="inline-flex min-h-11 items-center gap-2 px-2 label-nav text-ink-soft hover:text-ink"
                    >
                      <Trash2 size={14} aria-hidden />
                      {t.cart.remove}
                    </button>
                  </div>
                  {item.quantity >= MAX_QUANTITY && (
                    <p className="mt-2 text-xs text-ink-soft">
                      {t.cart.maxNote.replace("{n}", String(MAX_QUANTITY))}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="space-y-4 md:sticky md:top-24 md:self-start">
          <div className="border border-line bg-surface p-5 space-y-4">
            <h2 className="label-eyebrow">{t.cart.summary}</h2>
            <div className="flex justify-between text-sm">
              <span className="text-ink-soft">{t.cart.subtotal}</span>
              <PriceDual npr={subtotal} className="justify-end text-ink" />
            </div>
            <FxNote />
            <div className="pt-4 border-t border-line">
              <Button href={localizeHref("/checkout", locale)} variant="primary" size="lg" className="w-full">
                {t.cart.checkout}
              </Button>
            </div>
          </div>
          <Button href={localizeHref("/products", locale)} variant="ghost" size="lg" className="w-full">
            {t.cart.continueShopping}
          </Button>
        </aside>
      </div>
    </section>
  );
}

export default function CartPage() {
  return <CartPageInner />;
}

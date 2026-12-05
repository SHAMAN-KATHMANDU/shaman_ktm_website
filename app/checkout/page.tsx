"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { isPhone } from "@/lib/form-checks";
import { LocaleLink } from "@/components/site/locale-link";
import { useCart } from "@/context/cart-context";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { formatNpr } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { trackInitiateCheckout, trackPurchase } from "@/lib/pixel";
import { catalogItemId } from "@/lib/catalog-id";
import type { DeliveryZone } from "@/lib/api/types";

// Jhamsikhel closed (R4-1, D-130): not offered for new orders; past orders keep
// their zone label (lib/orders/constants still accepts it).
const DELIVERY_ZONES: DeliveryZone[] = ["thamel", "gongabu", "shipping"];

function CheckoutPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const toast = useToast();

  const { items, subtotal, clear } = useCart();
  const { user, hydrated } = useAuth();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zone, setZone] = useState<DeliveryZone>("thamel");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "fonepay">("cod");
  const [fonepayEnabled, setFonepayEnabled] = useState(false);
  // Inline errors sit next to their field and stay until the field is fixed.
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string }>({});
  // A refused order is a banner at the top of the form, not a toast that fades.
  const [formError, setFormError] = useState<string | null>(null);
  // Set once the order is accepted: clearing the cart empties `items`, and the
  // "nothing in your cart" redirect below must not win over the order page.
  const [placed, setPlaced] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);

  // Offer Fonepay only when the server has gateway credentials configured.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/customer/payment/fonepay/config", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { enabled: false }))
      .then((data) => {
        if (!cancelled && data?.enabled) setFonepayEnabled(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Populate form with user data if available
  useEffect(() => {
    if (user) {
      setFullName(user.name || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  // Redirect if not logged in
  useEffect(() => {
    if (hydrated && !user) {
      router.replace(localizeHref("/account/login?next=/checkout", locale));
    }
  }, [hydrated, user, router, locale]);

  // Redirect if no items in cart
  useEffect(() => {
    if (hydrated && items.length === 0 && !placed) {
      router.replace(localizeHref("/cart", locale));
    }
  }, [hydrated, items, router, locale, placed]);

  // Meta Pixel InitiateCheckout — once, when the customer reaches checkout
  // with a non-empty cart.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !hydrated || items.length === 0) return;
    checkoutTracked.current = true;
    trackInitiateCheckout(
      items.map((i) => ({
        contentId: catalogItemId(i.productSlug, i.variationId),
        quantity: i.quantity,
        itemPrice: i.priceAtAdd,
      })),
      subtotal,
    );
  }, [hydrated, items, subtotal]);

  useEffect(() => {
    if (formError) bannerRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [formError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Same rules as before (all three required, phone of 10 or more digits),
    // now said next to the field.
    const next: typeof errors = {};
    if (!fullName.trim()) next.name = t.forms.required;
    if (!phone.trim()) next.phone = t.forms.required;
    else if (!isPhone(phone)) next.phone = t.forms.phoneInvalid;
    // The order API asks for at least 5 characters of address.
    if (!address.trim()) next.address = t.forms.required;
    else if (address.trim().length < 5) next.address = t.forms.tooShort;
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) {
      const first = next.name ? "full-name" : next.phone ? "phone" : "address";
      document.getElementById(first)?.focus();
      return;
    }

    setLoading(true);
    try {
      const orderItems = items.map((item) => ({
        productId: item.productId,
        variationId: item.variationId,
        quantity: item.quantity,
      }));

      const res = await fetch("/api/customer/orders", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: orderItems,
          delivery: {
            name: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            zone,
            notes: notes.trim() || null,
          },
          paymentMethod,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        const order = data.order;
        const orderNumber = order?.number;
        if (paymentMethod === "fonepay") {
          // The order isn't a purchase until Fonepay confirms the payment —
          // the Purchase pixel fires on the pay page after settlement.
          setPlaced(true);
          clear();
          router.push(localizeHref(`/checkout/pay/${orderNumber}`, locale));
          return;
        }
        // Meta Pixel Purchase — fired here (not on the order page) so it can't
        // refire on refresh; value/ids come from the authoritative response.
        if (order?.number) {
          trackPurchase({
            orderNumber: order.number,
            items: (order.items ?? []).map(
              (it: {
                productSlug: string;
                variationId: string | null;
                quantity: number;
                priceAtOrder: number;
              }) => ({
                contentId: catalogItemId(it.productSlug, it.variationId),
                quantity: it.quantity,
                itemPrice: it.priceAtOrder,
              }),
            ),
            value: order.total,
          });
        }
        setPlaced(true);
        clear();
        toast.show(t.checkout.orderPlaced, { variant: "success" });
        router.push(localizeHref(`/account/orders/${orderNumber}?placed=1`, locale));
      } else {
        setFormError(data.message || t.checkout.failed);
      }
    } catch {
      setFormError(t.common.networkError);
    }
    setLoading(false);
  };

  const getZoneLabel = (z: DeliveryZone) => {
    const zoneMap: Record<DeliveryZone, string> = {
      thamel: t.account.deliveryZones.thamel,
      jhamsikhel: t.account.deliveryZones.jhamsikhel,
      gongabu: t.account.deliveryZones.gongabu,
      shipping: t.account.deliveryZones.shipping,
    };
    return zoneMap[z] || z;
  };

  if (!hydrated || !user || (items.length === 0 && !placed)) {
    return (
      <section
        role="status"
        aria-busy="true"
        aria-label={t.common.loading}
        className="px-6 md:px-10 mx-auto max-w-[1100px] py-12"
      >
        <Skeleton className="mb-10 h-10 w-56" />
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </section>
    );
  }

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
      <LocaleLink
        href="/cart"
        className="inline-flex min-h-11 items-center label-nav text-ink-soft hover:text-accent"
      >
        ← {t.checkout.backToCart}
      </LocaleLink>
      <h1 className="font-display text-h1 text-ink mt-2 mb-8">{t.checkout.title}</h1>

      {formError && (
        <div ref={bannerRef} className="mb-8">
          <Banner tone="error" title={t.checkout.errorTitle}>
            {formError}
            <span className="block">{t.checkout.errorHint}</span>
          </Banner>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={loading}
        className="grid md:grid-cols-[1fr_320px] gap-8"
      >
        <div className="space-y-10">
          {/* Order Summary */}
          <div>
            <h2 className="font-display text-h2 text-ink mb-4">{t.checkout.orderSummary}</h2>
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={`${item.productId}:${item.variationId ?? "default"}`}
                  className="flex gap-4 border border-line bg-surface p-4"
                >
                  {item.thumbnailAtAdd ? (
                    <Image
                      src={item.thumbnailAtAdd}
                      alt=""
                      width={64}
                      height={64}
                      className="w-16 h-16 object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-cream flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-ink">{item.nameAtAdd}</p>
                    <p className="text-xs text-ink-soft">
                      {t.cart.quantity}: {item.quantity}
                    </p>
                  </div>
                  <p className="text-ink font-display tabular-nums">
                    {formatNpr(item.priceAtAdd * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Delivery Info */}
          <fieldset disabled={loading} className="min-w-0 space-y-5">
            <legend className="font-display text-h2 text-ink mb-4">{t.checkout.deliveryInfo}</legend>
            <Field label={t.checkout.fullName} required eyebrow error={errors.name}>
              <TextInput
                variant="storefront"
                id="full-name"
                name="name"
                type="text"
                autoComplete="name"
                aria-required="true"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                }}
              />
            </Field>
            <Field
              label={t.checkout.phone}
              required
              eyebrow
              error={errors.phone}
              hint={t.checkout.phoneHint}
            >
              <TextInput
                variant="storefront"
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                aria-required="true"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                }}
              />
            </Field>
            <Field
              label={t.checkout.address}
              required
              eyebrow
              error={errors.address}
              hint={t.checkout.addressHint}
            >
              <Textarea
                variant="storefront"
                id="address"
                name="address"
                rows={3}
                autoComplete="street-address"
                aria-required="true"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (errors.address) setErrors((p) => ({ ...p, address: undefined }));
                }}
              />
            </Field>
            <Field label={t.checkout.zone} required eyebrow>
              <RadioGroup
                id="zone"
                variant="card"
                tone="storefront"
                value={zone}
                onChange={setZone}
                options={DELIVERY_ZONES.map((z) => ({ value: z, label: getZoneLabel(z) }))}
              />
            </Field>
            <Field label={t.checkout.notes} eyebrow>
              <Textarea
                variant="storefront"
                id="notes"
                name="notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
          </fieldset>

          {/* Payment Method */}
          <fieldset disabled={loading} className="min-w-0">
            <legend className="font-display text-h2 text-ink mb-4">{t.checkout.paymentMethod}</legend>
            <RadioGroup
              variant="card"
              tone="storefront"
              aria-label={t.checkout.paymentMethod}
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={[
                { value: "cod" as const, label: t.checkout.cod },
                ...(fonepayEnabled
                  ? [
                      {
                        value: "fonepay" as const,
                        label: t.checkout.fonepay,
                        description: t.checkout.fonepayHint,
                        // Fonepay's own red: their brand mark, exempt from the token rule (D-113).
                        icon: <span aria-hidden className="inline-block h-2 w-2 bg-[#ce2027]" />,
                      },
                    ]
                  : []),
              ]}
            />
          </fieldset>
        </div>

        {/* Order Total Sidebar */}
        <aside>
          <div className="border border-line bg-surface p-5 space-y-4 md:sticky md:top-24">
            <h2 className="label-eyebrow">{t.checkout.summary}</h2>
            <div className="flex justify-between text-sm">
              <span className="text-ink-soft">{t.checkout.subtotal}</span>
              <span className="text-ink tabular-nums">{formatNpr(subtotal)}</span>
            </div>
            <div className="pt-4 border-t border-line">
              <div className="flex justify-between mb-4">
                <span className="font-display text-lg text-ink">{t.checkout.total}</span>
                <span className="font-display text-lg text-ink tabular-nums">{formatNpr(subtotal)}</span>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={loading}
              >
                {loading ? t.checkout.processing : t.checkout.placeOrder}
              </Button>
            </div>
          </div>
        </aside>
      </form>
    </section>
  );
}

export default function CheckoutPage() {
  return <CheckoutPageInner />;
}

"use client";

import { use, useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { formatDate, formatNpr } from "@/lib/format";
import { buildEnquireUrl } from "@/lib/whatsapp";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { LocaleLink } from "@/components/site/locale-link";
import {
  StatusPill,
  ORDER_STATUS_TONE,
} from "@/components/shared/status-pill";
import type {
  Order,
  OrderStatus,
  DeliveryZone,
} from "@/lib/api/types";

function OrderDetailInner({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const { user, hydrated } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const placed = searchParams.get("placed") === "1";

  useEffect(() => {
    if (hydrated && !user) {
      router.replace(localizeHref("/account/login", locale));
    }
  }, [hydrated, user, router, locale]);

  useEffect(() => {
    if (user && orderNumber) {
      const fetchOrder = async () => {
        setLoading(true);
        setFailed(false);
        try {
          const res = await fetch(`/api/customer/orders/${orderNumber}`, {
            credentials: "same-origin",
          });
          if (res.ok) {
            const data = await res.json();
            setOrder(data.order);
          } else if (res.status === 404) {
            setOrder(null);
          } else {
            setFailed(true);
          }
        } catch {
          setFailed(true);
        }
        setLoading(false);
      };
      fetchOrder();
    }
  }, [user, orderNumber, attempt]);

  const getStatusLabel = (status: OrderStatus) => {
    const statusMap: Record<OrderStatus, string> = {
      pending: t.account.orderStatuses.pending,
      confirmed: t.account.orderStatuses.confirmed,
      shipped: t.account.orderStatuses.shipped,
      delivered: t.account.orderStatuses.delivered,
      cancelled: t.account.orderStatuses.cancelled,
    };
    return statusMap[status] || status;
  };

  const getZoneLabel = (zone: DeliveryZone) => {
    const zoneMap: Record<DeliveryZone, string> = {
      thamel: t.account.deliveryZones.thamel,
      jhamsikhel: t.account.deliveryZones.jhamsikhel,
      gongabu: t.account.deliveryZones.gongabu,
      shipping: t.account.deliveryZones.shipping,
    };
    return zoneMap[zone] || zone;
  };

  if (!hydrated || loading) {
    return (
      <section
        role="status"
        aria-busy="true"
        aria-label={t.common.loading}
        className="px-6 md:px-10 mx-auto max-w-[900px] py-12"
      >
        <Skeleton className="mb-3 h-3 w-32" />
        <Skeleton className="mb-10 h-10 w-64" />
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </section>
    );
  }
  if (!user) return null;

  // A failed request is not "order not found": say what failed and offer a retry.
  if (failed) {
    return (
      <section className="px-6 md:px-10 mx-auto max-w-[700px] py-20">
        <ErrorState
          title={t.account.orders.loadFailed}
          description={t.forms.loadFailedBody}
          retryLabel={t.common.retry}
          onRetry={() => setAttempt((n) => n + 1)}
          action={
            <Button href={localizeHref("/account/dashboard", locale)} variant="ghost" size="sm">
              {t.account.orders.backToDashboard}
            </Button>
          }
        />
      </section>
    );
  }

  if (order === null) {
    return (
      <section className="px-6 md:px-10 mx-auto max-w-[700px] py-20 text-center">
        <h1 className="font-display text-3xl text-ink mb-4">
          {t.account.orders.notFound}
        </h1>
        <p className="text-ink-soft mb-8">
          {t.account.orders.notFoundMessage}
        </p>
        <Button href={localizeHref("/account/dashboard", locale)} variant="primary">
          {t.account.orders.backToDashboard}
        </Button>
      </section>
    );
  }

  const enquireUrl = buildEnquireUrl({
    message: t.account.orders.enquireMessage.replace("{number}", order.number),
  });

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[900px] py-12">
      {placed && (
        <div className="mb-6">
          <Banner tone="success" title={t.account.orders.placedTitle}>
            {t.account.orders.placedBody.replace("{number}", order.number)}
          </Banner>
        </div>
      )}

      <LocaleLink
        href="/account/dashboard"
        className="inline-flex min-h-11 items-center label-nav text-ink-soft hover:text-accent"
      >
        ← {t.account.orders.backToDashboard}
      </LocaleLink>

      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mt-2 mb-10">
        <div>
          <p className="label-eyebrow mb-2">{t.account.orders.title}</p>
          <h1 className="font-display text-h1 text-ink">
            {order.number}
          </h1>
          <p className="text-sm text-ink-soft mt-1">
            {t.account.orders.placedOn.replace("{date}", formatDate(order.createdAt))}
          </p>
        </div>
        <StatusPill
          tone={ORDER_STATUS_TONE[order.status] ?? "neutral"}
          className="self-start md:self-center"
        >
          {getStatusLabel(order.status)}
        </StatusPill>
      </header>

      <div className="grid md:grid-cols-[1fr_320px] gap-8">
        <div className="space-y-4">
          <h2 className="font-display text-2xl text-ink mb-4">
            {t.account.orders.items}
          </h2>
          {order.items.map((item) => (
            <div
              key={`${item.productId}:${item.variationId ?? "default"}`}
              className="flex gap-4 border border-line bg-surface p-4"
            >
              {item.thumbnailUrl ? (
                <Image
                  src={item.thumbnailUrl}
                  alt={item.productName}
                  width={80}
                  height={80}
                  className="w-20 h-20 object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 bg-line flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <LocaleLink
                  href={`/products/${item.productSlug}`}
                  className="font-display text-lg text-ink hover:text-accent"
                >
                  {item.productName}
                </LocaleLink>
                <p className="text-xs text-ink-soft mt-1">
                  {t.cart.quantity}: {item.quantity}
                </p>
                {item.variationSku && (
                  <p className="text-xs text-ink-soft">
                    {t.common.sku}: {item.variationSku}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-display text-ink tabular-nums">
                  {formatNpr(item.priceAtOrder * item.quantity)}
                </p>
                <p className="text-xs text-ink-soft">
                  {formatNpr(item.priceAtOrder)} {t.account.orders.each}
                </p>
              </div>
            </div>
          ))}
        </div>

        <aside className="space-y-6">
          <div className="border border-line bg-surface p-5">
            <h3 className="label-eyebrow mb-4">
              {t.account.orders.statusTimeline}
            </h3>
            <ol className="space-y-0">
              {order.statusEvents.map((event, i) => {
                const last = i === order.statusEvents.length - 1;
                return (
                  <li key={`${event.status}:${event.createdAt}`} className="relative pl-6 pb-5 last:pb-0">
                    {!last && (
                      <span className="absolute left-[5px] top-3 bottom-0 w-px bg-line" />
                    )}
                    <span
                      className={`absolute left-0 top-1.5 h-[11px] w-[11px] border ${
                        last
                          ? "border-accent bg-accent"
                          : "border-ink-soft bg-surface"
                      }`}
                    />
                    <p
                      className={`text-sm ${
                        last
                          ? "text-accent"
                          : "text-ink"
                      }`}
                    >
                      {getStatusLabel(event.status)}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {formatDate(event.createdAt)}
                    </p>
                    {event.notes && (
                      <p className="text-xs text-ink-soft mt-1">
                        {event.notes}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="border border-line bg-surface p-5 space-y-3">
            <h3 className="label-eyebrow">{t.account.orders.orderSummary}</h3>
            <div className="flex justify-between text-sm">
              <span className="text-ink-soft">{t.account.orders.subtotal}</span>
              <span className="text-ink tabular-nums">
                {formatNpr(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-line">
              <span className="font-display text-lg text-ink">
                {t.account.orders.total}
              </span>
              <span className="font-display text-lg text-ink tabular-nums">
                {formatNpr(order.total)}
              </span>
            </div>
          </div>

          <div className="border border-line bg-surface p-5 space-y-2">
            <h3 className="label-eyebrow">{t.account.orders.deliveryDetails}</h3>
            <p className="text-sm text-ink">
              {order.delivery.name}
            </p>
            <p className="text-sm text-ink-soft">
              {order.delivery.phone}
            </p>
            <p className="text-sm text-ink-soft break-words">
              {order.delivery.address}
            </p>
            <p className="text-xs text-ink-soft uppercase tracking-[0.15em] mt-2">
              {getZoneLabel(order.delivery.zone)}
            </p>
            {order.delivery.notes && (
              <p className="text-xs text-ink-soft mt-2">
                {order.delivery.notes}
              </p>
            )}
          </div>

          <div className="border border-line bg-surface p-5 space-y-2">
            <h3 className="label-eyebrow">{t.account.orders.paymentDetails}</h3>
            <p className="text-sm text-ink">
              {(t.account.orders.paymentMethods as Record<string, string>)[order.payment.method] ?? order.payment.method}
            </p>
            <p className="text-xs text-ink-soft">
              {order.payment.status === "completed"
                ? t.account.orders.paymentCompleted
                : t.account.orders.paymentPending}
            </p>
          </div>

          {order.payment.method === "fonepay" &&
            order.payment.status !== "completed" &&
            order.status !== "cancelled" && (
              <Button
                href={localizeHref(`/checkout/pay/${order.number}`, locale)}
                variant="primary"
                className="w-full"
              >
                {t.account.orders.payNow}
              </Button>
            )}

          <Button href={enquireUrl} external variant="jade" className="w-full">
            {t.account.orders.askAboutOrder}
          </Button>
          <Button href={localizeHref("/products", locale)} variant="ghost" className="w-full">
            {t.cart.continueShopping}
          </Button>
        </aside>
      </div>
    </section>
  );
}

export default function OrderDetailPage(props: { params: Promise<{ number: string }> }) {
  const params = use(props.params);
  return (
    <OrderDetailInner orderNumber={params.number} />
  );
}

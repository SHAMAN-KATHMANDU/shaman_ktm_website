"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { AccountNav } from "@/components/site/layout/account-nav";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { formatDate, formatNpr } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { LocaleLink } from "@/components/site/locale-link";
import {
  StatusPill,
  ORDER_STATUS_TONE,
} from "@/components/shared/status-pill";
import type { Order, OrderStatus } from "@/lib/api/types";

function DashboardInner() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const { user, hydrated, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace(localizeHref("/account/login", locale));
    }
  }, [hydrated, user, router, locale]);

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      setLoadingOrders(true);
      setFailed(false);
      try {
        const res = await fetch("/api/customer/orders?page=1&limit=50", {
          credentials: "same-origin",
        });
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders || []);
        } else if (res.status === 401) {
          // Session expired between the guard above and this request.
          // Showing an empty list would read as "your orders are gone".
          router.replace(
            localizeHref("/account/login?next=/account/dashboard", locale),
          );
        } else {
          setFailed(true);
        }
      } catch {
        setFailed(true);
      }
      setLoadingOrders(false);
    };
    fetchOrders();
  }, [user, router, locale, attempt]);

  const handleLogout = async () => {
    await logout();
    router.replace(localizeHref("/account/login", locale));
  };

  const getStatusLabel = (status: OrderStatus) => t.account.orderStatuses[status] ?? status;
  const methodLabel = (m: string) =>
    (t.account.orders.paymentMethods as Record<string, string>)[m] ?? m;

  if (!hydrated || !user) {
    return (
      <section
        role="status"
        aria-busy="true"
        aria-label={t.common.loading}
        className="px-6 md:px-10 mx-auto max-w-[1100px] py-12"
      >
        <Skeleton className="mb-3 h-3 w-24" />
        <Skeleton className="mb-10 h-10 w-80 max-w-full" />
        <Skeleton className="h-24 w-full" />
      </section>
    );
  }

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
      <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <p className="label-eyebrow mb-2">{t.account.dashboard.title}</p>
          <h1 className="font-display text-h1 text-ink">
            {t.account.dashboard.greeting.replace("{name}", user.name)}
          </h1>
          <p className="text-sm text-ink-soft mt-1">{user.email}</p>
          {user.phone && <p className="text-sm text-ink-soft">{user.phone}</p>}
        </div>
        <Button onClick={handleLogout} variant="ghost" className="self-start">
          {t.account.dashboard.logout}
        </Button>
      </header>

      <AccountNav />

      <h2 className="font-display text-h2 text-ink mb-6">
        {t.account.dashboard.yourOrders}
      </h2>
      {loadingOrders ? (
        <div role="status" aria-busy="true" aria-label={t.common.loading} className="space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : failed ? (
        <ErrorState
          title={t.account.dashboard.loadFailed}
          description={t.forms.loadFailedBody}
          retryLabel={t.common.retry}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          surface
          title={t.account.dashboard.noOrders}
          action={
            <Button href={localizeHref("/products", locale)} variant="primary">
              {t.account.dashboard.browseProducts}
            </Button>
          }
        />
      ) : (
        <ul className="space-y-4">
          {orders.map((o) => (
            <li key={o.number}>
              <LocaleLink
                href={`/account/orders/${o.number}`}
                className="border border-line bg-surface p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:border-mute transition-colors"
              >
                <div>
                  <p className="font-display text-lg text-accent">{o.number}</p>
                  <p className="text-xs text-ink-soft mt-1">
                    {formatDate(o.createdAt)} · {o.items.length}{" "}
                    {o.items.length === 1 ? t.cart.item : t.cart.items} · {methodLabel(o.payment.method)}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 md:flex-col md:items-end md:gap-1">
                  <p className="font-display text-xl text-ink tabular-nums">{formatNpr(o.total)}</p>
                  <StatusPill tone={ORDER_STATUS_TONE[o.status] ?? "neutral"}>
                    {getStatusLabel(o.status)}
                  </StatusPill>
                </div>
              </LocaleLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function DashboardPage() {
  return <DashboardInner />;
}

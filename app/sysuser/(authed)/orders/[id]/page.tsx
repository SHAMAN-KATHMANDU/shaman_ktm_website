"use client";

import { Suspense, use, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock } from "lucide-react";
import { attemptBadgeLabel, attemptBadgeTone, paymentMethodLabel } from "@/lib/orders/payment-display";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Field, Textarea } from "@/components/ui/field";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { StatusActions, type StatusAction } from "@/components/ui/status-actions";
import { useToast } from "@/components/ui/toast";
import { DataTable, type Column } from "@/components/ui/data-table";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatNpr, formatDate } from "@/lib/format";
import { STATUS_TRANSITIONS, type OrderStatus } from "@/lib/orders/constants";
import { DeliveryLogPanel } from "@/components/sysuser/orders/delivery-log-panel";
import {
  ORDER_ACTION_LABEL,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_LABEL,
  paymentStatusTone,
  statusChangedMessage,
} from "@/components/sysuser/orders/order-status";
import type { Order, OrderItem, OrderStatusEvent } from "@/lib/api/types";

interface PaymentAttempt {
  id: string;
  provider: string;
  referenceLabel: string;
  prn: string | null;
  amount: number;
  status: string;
  verified: boolean;
  refundOwed?: boolean;
  fonepayTraceId: string | null;
  errorMessage: string | null;
  createdAt: string;
}

interface OrderDetail extends Order {
  customer: { id: string; email: string; name: string; phone?: string };
  paymentTransactions?: PaymentAttempt[];
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="mb-0.5 text-xs text-ink-soft">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Phone({ value }: { value: string }) {
  return (
    <a href={`tel:${value}`} className="font-mono text-xs text-metal-text hover:underline">
      {value}
    </a>
  );
}

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <OrderDetailView id={id} />
    </Suspense>
  );
}

function OrderDetailView({ id }: { id: string }) {
  const toast = useToast();
  const from = useSearchParams().get("from");
  // `from` is the list's query string (or the Deliveries page path), so Back
  // returns to the same filters.
  const back = from?.startsWith("/sysuser/delivery")
    ? { href: from, label: "Deliveries" }
    : { href: from ? `/sysuser/orders?${from}` : "/sysuser/orders", label: "Online orders" };

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"missing" | "failed" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [deliveryDirty, setDeliveryDirty] = useState(false);
  // On a shipped order the delivery log records "Delivered" with the cash, so the
  // bare "Mark delivered" button would be a second, weaker way to do the same move.
  const [logOffersDelivered, setLogOffersDelivered] = useState(false);
  const onOfferable = useCallback((events: string[]) => setLogOffersDelivered(events.includes("delivered")), []);

  useUnsavedGuard(notes.trim() !== "" || deliveryDirty);

  const reload = useCallback(async () => {
    try {
      const res = await fetch(`/api/sysuser/orders/${id}`);
      if (res.status === 404) {
        setLoadError("missing");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setOrder((await res.json()).order);
      setLoadError(null);
    } catch {
      setLoadError("failed");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const changeStatus = async (to: OrderStatus) => {
    if (!order) return;
    setActionError(null);
    const res = await fetch(`/api/sysuser/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: to, notes: notes.trim() || undefined }),
    }).catch(() => null);
    const j = (await res?.json().catch(() => null)) as {
      message?: string;
      order?: { paymentWarning?: string | null };
    } | null;
    if (!res || !res.ok) {
      setActionError(j?.message ?? "Could not update the order. Check your connection and try again.");
      return;
    }
    toast.success(statusChangedMessage(order.number, to));
    // e.g. COD delivered without the full cash recorded: payment stays pending.
    if (j?.order?.paymentWarning) toast.error(j.order.paymentWarning);
    setNotes("");
    await reload();
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Order" back={back} />
        <div className="space-y-4">
          <Skeleton className="h-24" />
          <SkeletonRows rows={3} label="Loading order" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div>
        <PageHeader title="Order" back={back} />
        {loadError === "missing" ? (
          <ErrorState
            title="Order not found"
            description="It may have been removed, or the link is wrong."
          />
        ) : (
          <ErrorState
            title="Could not load this order"
            onRetry={() => {
              setLoading(true);
              void reload();
            }}
          />
        )}
      </div>
    );
  }

  const actions: StatusAction<OrderStatus>[] = (STATUS_TRANSITIONS[order.status] ?? [])
    .filter((to) => !(to === "delivered" && logOffersDelivered))
    .map((to) =>
    to === "cancelled"
      ? {
          to,
          label: ORDER_ACTION_LABEL[to],
          danger: true,
          confirmTitle: `Cancel order ${order.number}?`,
          confirmDescription:
            "The stock goes back on the shelf and the customer is emailed that the order was cancelled.",
        }
      : { to, label: ORDER_ACTION_LABEL[to] },
    );
  const hasForwardMove = actions.some((a) => !a.danger);

  const itemColumns: Column<OrderItem>[] = [
    {
      key: "productName",
      header: "Product",
      mobile: "title",
      render: (item) => (
        <div>
          <div className="text-sm font-medium">{item.productName}</div>
          {item.variationSku && <div className="text-xs text-ink-soft">SKU: {item.variationSku}</div>}
        </div>
      ),
    },
    {
      key: "quantity",
      header: "Quantity",
      width: "100px",
      align: "center",
      render: (item) => <span className="tabular-nums">{item.quantity}</span>,
    },
    {
      key: "priceAtOrder",
      header: "Price",
      width: "120px",
      align: "right",
      render: (item) => <span className="font-mono tabular-nums">{formatNpr(item.priceAtOrder)}</span>,
    },
    {
      key: "lineTotal",
      header: "Line total",
      width: "140px",
      align: "right",
      render: (item) => (
        <span className="font-mono font-medium tabular-nums">
          {formatNpr(item.priceAtOrder * item.quantity)}
        </span>
      ),
    },
  ];

  const timeline: OrderStatusEvent[] = order.statusEvents ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        back={back}
        title={`Order ${order.number}`}
        meta={
          <>
            <Badge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_LABEL[order.status]}</Badge>
            <Badge tone={paymentStatusTone(order.payment.status)}>
              {PAYMENT_STATUS_LABEL[order.payment.status] ?? order.payment.status}
            </Badge>
            <span>{formatDate(order.createdAt)}</span>
          </>
        }
      />

      {actions.length > 0 && (
        <Card title={hasForwardMove ? "Next step" : "Cancel this order"} className="border-metal/30">
          <div className="space-y-4">
            {actionError && <Banner tone="error" title="Order not updated">{actionError}</Banner>}
            <Field
              label="Note (optional)"
              hint="Saved on the timeline with the next status change. Every status change emails the customer."
            >
              <Textarea
                rows={2}
                value={notes}
                maxLength={500}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal note about this change"
                className="resize-none"
              />
            </Field>
            <StatusActions actions={actions} onChange={changeStatus} />
          </div>
        </Card>
      )}

      <DeliveryLogPanel
        orderId={id}
        orderNumber={order.number}
        orderStatus={order.status}
        orderTotal={order.total}
        onRecorded={reload}
        onDirtyChange={setDeliveryDirty}
        onOfferable={onOfferable}
        codDue={order.payment.method === "cod" && order.payment.status !== "completed" ? order.total : null}
        primary={!hasForwardMove}
      />

      <div className="grid gap-6 md:grid-cols-3">
        <Card title="Customer">
          <dl className="space-y-3 text-sm">
            <Detail label="Name">
              <span className="font-medium">{order.customer.name}</span>
            </Detail>
            <Detail label="Email">
              <span className="break-all font-mono text-xs">{order.customer.email}</span>
            </Detail>
            {order.customer.phone && (
              <Detail label="Phone">
                <Phone value={order.customer.phone} />
              </Detail>
            )}
          </dl>
        </Card>

        <Card title="Ship to">
          <dl className="space-y-3 text-sm">
            <Detail label="Name">
              <span className="font-medium">{order.delivery.name}</span>
            </Detail>
            <Detail label="Phone">
              <Phone value={order.delivery.phone} />
            </Detail>
            <Detail label="Zone">
              <span className="font-medium capitalize">{order.delivery.zone}</span>
            </Detail>
            <Detail label="Address">
              <span className="text-xs leading-relaxed">{order.delivery.address}</span>
            </Detail>
            {order.delivery.notes && (
              <Detail label="Delivery notes">
                <span className="text-xs italic leading-relaxed">{order.delivery.notes}</span>
              </Detail>
            )}
          </dl>
        </Card>

        <Card title="Summary">
          <dl className="space-y-3 text-sm">
            <Detail label="Items">{order.items.length}</Detail>
            <Detail label="Subtotal">
              <span className="font-mono tabular-nums">{formatNpr(order.subtotal)}</span>
            </Detail>
            <div className="border-t border-line pt-3">
              <Detail label="Total">
                <span className="font-display text-xl font-medium tabular-nums">{formatNpr(order.total)}</span>
              </Detail>
            </div>
            <Detail label="Payment method">{paymentMethodLabel(order.payment.method)}</Detail>
            <Detail label="Payment status">
              <Badge tone={paymentStatusTone(order.payment.status)}>
                {PAYMENT_STATUS_LABEL[order.payment.status] ?? order.payment.status}
              </Badge>
            </Detail>
          </dl>
          {(order.paymentTransactions ?? []).length > 0 && (
            <div className="mt-3 space-y-3 border-t border-line pt-3">
              <div className="text-xs text-ink-soft">Payment attempts</div>
              {(order.paymentTransactions ?? []).map((t) => (
                <div key={t.id} className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono">{t.referenceLabel}</span>
                    <Badge tone={attemptBadgeTone(t.verified, t.status)}>{attemptBadgeLabel(t.verified)}</Badge>
                    {/* The gateway word is context, never the verdict: on an
                        amount mismatch Fonepay reports "success" while the
                        server refuses to settle. */}
                    {!t.verified && <span className="text-ink-soft">gateway: {t.status}</span>}
                    {t.refundOwed && <Badge tone="danger">refund owed</Badge>}
                  </div>
                  {t.fonepayTraceId && <div className="text-ink-soft">Trace: {t.fonepayTraceId}</div>}
                  {t.errorMessage && <div className="text-rakta">{t.errorMessage}</div>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <section aria-labelledby="order-items">
        <h2 id="order-items" className="mb-3 font-display text-lg">
          Items
        </h2>
        <DataTable
          label="Order items"
          columns={itemColumns}
          rows={order.items}
          rowKey={(item) => `${item.productId}:${item.variationId ?? item.variationSku ?? ""}`}
        />
      </section>

      <Card
        title="Timeline"
        actions={<Clock size={16} className="text-ink-soft" aria-hidden />}
      >
        {timeline.length === 0 ? (
          <div className="text-xs text-ink-soft">No status events recorded.</div>
        ) : (
          <ol className="space-y-4">
            {timeline.map((event, idx) => (
              <li key={idx} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="h-3 w-3 bg-metal" />
                  {idx < timeline.length - 1 && <div className="h-12 w-0.5 bg-line" />}
                </div>
                <div className="flex-1 pb-4 pt-0.5">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <Badge tone={ORDER_STATUS_TONE[event.status]}>{ORDER_STATUS_LABEL[event.status]}</Badge>
                    <span className="text-xs text-ink-soft">{`${formatDate(event.createdAt)} ${new Date(event.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`}</span>
                  </div>
                  {event.notes && <div className="mt-2 text-sm italic text-ink-soft">{event.notes}</div>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

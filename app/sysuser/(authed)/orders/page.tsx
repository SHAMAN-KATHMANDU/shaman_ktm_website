"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { Tab, TabList, Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { formatDate, formatNpr } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/orders/payment-display";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/orders/constants";
import {
  ORDER_ACTION_LABEL,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_TONE,
  PAYMENT_STATUS_LABEL,
  nextOrderStatus,
  paymentStatusTone,
  statusChangedMessage,
} from "@/components/sysuser/orders/order-status";

interface OrderRow {
  id: string;
  number: string;
  customer: { id: string; email: string; name: string };
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  itemCount: number;
  deliveryZone: string;
  createdAt: string;
}

const PAGE_SIZE = 25;
const DEFAULTS = { q: "", status: "all", page: "1" };

export default function OrdersListPage() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}

function OrdersList() {
  const toast = useToast();
  const { state, set, clear, isFiltered } = useListState(DEFAULTS);
  const status = (ORDER_STATUSES as readonly string[]).includes(state.status)
    ? (state.status as OrderStatus)
    : "all";
  const page = Math.max(1, Number(state.page) || 1);

  const [rows, setRows] = useState<OrderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (status !== "all") params.set("status", status);
      if (state.q.trim()) params.set("search", state.q.trim());
      try {
        const res = await fetch(`/api/sysuser/orders?${params}`);
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        if (cancelled) return;
        setRows(j.orders ?? []);
        setTotal(j.total ?? 0);
        setCounts(j.counts ?? {});
        setFailed(false);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, state.q, page, reloadKey]);

  useScrollRestore(!loading);

  // The detail page's back link returns to this exact list (filters and page).
  const query = useSearchParams().toString();
  const rowHref = useCallback(
    (o: OrderRow) => `/sysuser/orders/${o.id}${query ? `?from=${encodeURIComponent(query)}` : ""}`,
    [query],
  );

  const advance = async (o: OrderRow, to: OrderStatus) => {
    setBusyId(o.id);
    try {
      const res = await fetch(`/api/sysuser/orders/${o.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: to }),
      });
      const j = (await res.json().catch(() => null)) as {
        message?: string;
        order?: { paymentWarning?: string | null };
      } | null;
      if (!res.ok) {
        toast.error(`Could not update order ${o.number}`, j?.message ?? "Try again.");
        return;
      }
      toast.success(statusChangedMessage(o.number, to));
      if (j?.order?.paymentWarning) toast.error(j.order.paymentWarning);
      setReloadKey((k) => k + 1);
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<OrderRow>[] = [
    {
      key: "number",
      header: "Order",
      mobile: "title",
      render: (o) => <span className="font-medium text-metal-text">{o.number}</span>,
    },
    {
      key: "customer",
      header: "Customer",
      render: (o) => (
        <div>
          <div className="text-sm font-medium">{o.customer.name}</div>
          <div className="break-all text-xs text-ink-soft">{o.customer.email}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "110px",
      mobile: "badge",
      render: (o) => <Badge tone={ORDER_STATUS_TONE[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge>,
    },
    {
      key: "next",
      header: "Next step",
      width: "150px",
      mobile: "badge",
      render: (o) => {
        const next = nextOrderStatus(o.status);
        if (!next) return null;
        return (
          <Button
            size="sm"
            variant="secondary"
            loading={busyId === o.id}
            disabled={busyId !== null && busyId !== o.id}
            onClick={() => void advance(o, next)}
          >
            {ORDER_ACTION_LABEL[next]}
          </Button>
        );
      },
    },
    {
      key: "payment",
      header: "Payment",
      width: "150px",
      mobile: "hide",
      render: (o) => (
        <div className="space-y-1">
          <Badge tone={paymentStatusTone(o.paymentStatus)}>
            {PAYMENT_STATUS_LABEL[o.paymentStatus] ?? o.paymentStatus}
          </Badge>
          <div className="text-[10px] uppercase tracking-wide text-ink-soft">
            {paymentMethodLabel(o.paymentMethod)}
          </div>
        </div>
      ),
    },
    {
      key: "total",
      header: "Total",
      width: "130px",
      align: "right",
      render: (o) => (
        <div>
          <span className="font-mono">{formatNpr(o.total)}</span>
          <span className="block text-xs text-ink-soft">
            {o.itemCount} {o.itemCount === 1 ? "item" : "items"}
          </span>
        </div>
      ),
    },
    {
      key: "deliveryZone",
      header: "Zone",
      width: "100px",
      render: (o) => <span className="text-sm capitalize">{o.deliveryZone}</span>,
    },
    {
      key: "createdAt",
      header: "Date",
      width: "110px",
      render: (o) => <span className="text-sm">{formatDate(o.createdAt)}</span>,
    },
  ];

  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
  const tabCount = (n: number | undefined) =>
    n === undefined ? null : <span className="text-xs font-normal tabular-nums text-ink-soft">{n}</span>;

  return (
    <div>
      <PageHeader title="Online orders" />

      <Tabs
        defaultValue="all"
        value={status}
        onValueChange={(v) => set({ status: v })}
      >
        <TabList>
          <Tab value="all" badge={tabCount(Object.keys(counts).length ? allCount : undefined)}>
            All
          </Tab>
          {ORDER_STATUSES.map((s) => (
            <Tab key={s} value={s} badge={tabCount(Object.keys(counts).length ? (counts[s] ?? 0) : undefined)}>
              {ORDER_STATUS_LABEL[s]}
            </Tab>
          ))}
        </TabList>
      </Tabs>

      <div className="mt-4">
        <ListToolbar
          search={
            <SearchInput
              value={state.q}
              onChange={(q) => set({ q })}
              placeholder="Search order number, name or email"
              aria-label="Search orders"
            />
          }
          count={failed || (loading && rows.length === 0) ? null : `${total} ${total === 1 ? "order" : "orders"}`}
          onClear={isFiltered ? clear : null}
        />

        {failed ? (
          <ErrorState
            title="Could not load orders"
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        ) : (
          <div className={loading && rows.length > 0 ? "opacity-60 transition" : "transition"}>
            <DataTable
              label="Online orders"
              columns={columns}
              rows={rows}
              rowKey={(o) => o.id}
              rowHref={rowHref}
              loading={loading}
              empty={
                isFiltered ? (
                  <EmptyState
                    icon={<ShoppingCart size={20} />}
                    title="No orders match these filters"
                    description="Try another status or search."
                    action={
                      <Button variant="secondary" onClick={clear}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={<ShoppingCart size={20} />}
                    title="No online orders yet"
                    description="Orders placed on the website appear here, newest first."
                  />
                )
              }
            />
            {total > PAGE_SIZE && (
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

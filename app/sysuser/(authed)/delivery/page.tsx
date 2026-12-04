"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Truck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DateInput } from "@/components/ui/date-input";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FilterField, ListToolbar } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { formatNpr, formatDate } from "@/lib/format";
import {
  DELIVERY_EVENTS,
  DELIVERY_EVENT_LABELS,
  isDeliveryEvent,
  type DeliveryEventName,
} from "@/lib/fulfilment/constants";
import { DELIVERY_EVENT_TONE } from "@/components/sysuser/orders/order-status";
import { deliveryRange, type DeliveryPeriod } from "@/components/sysuser/orders/delivery-range";

// The delivery report. Read-only by design: events are recorded against an
// order (Online orders → the order → Delivery log), so there is no way to
// write a delivery that isn't attached to a parcel.

interface EventRow {
  id: string;
  event: DeliveryEventName;
  orderId: string;
  trackingRef: string | null;
  codCollected: number | null;
  landmark: string | null;
  note: string | null;
  createdAt: string;
  dateBs: string;
  order: { id: string; number: string; deliveryZone: string; total: number };
  courier: { id: string; label: string } | null;
  staff: { id: string; name: string } | null;
}

const PERIODS: { value: DeliveryPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
];

const PAGE_SIZE = 50;
// Daily work is reconciling today's parcels, so the page opens on today.
const DEFAULTS = { period: "today", event: "all", courier: "all", from: "", to: "", page: "1" };

export default function DeliveryLogPage() {
  return (
    <Suspense>
      <DeliveryLog />
    </Suspense>
  );
}

function DeliveryLog() {
  const { state, set, clear, isFiltered } = useListState(DEFAULTS);
  const query = useSearchParams().toString();
  const period = (PERIODS.some((p) => p.value === state.period) ? state.period : "today") as DeliveryPeriod;
  const event = isDeliveryEvent(state.event) ? state.event : "all";
  const page = Math.max(1, Number(state.page) || 1);

  const [rows, setRows] = useState<EventRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [couriers, setCouriers] = useState<{ id: string; label: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/sysuser/couriers").catch(() => null);
      if (res?.ok) setCouriers((await res.json()).couriers ?? []);
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (event !== "all") qs.set("event", event);
      if (state.courier !== "all") qs.set("courierId", state.courier);
      const r = deliveryRange(period, { from: state.from, to: state.to });
      if (r.from) qs.set("from", r.from);
      if (r.to) qs.set("to", r.to);
      try {
        const res = await fetch(`/api/sysuser/delivery?${qs}`);
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        if (cancelled) return;
        setRows(j.events ?? []);
        setCounts(j.counts ?? {});
        setTotal(j.total ?? 0);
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
  }, [period, event, state.courier, state.from, state.to, page, reloadKey]);

  useScrollRestore(!loading);

  const courierOptions = useMemo(
    () => [{ value: "all", label: "All couriers" }, ...couriers.map((c) => ({ value: c.id, label: c.label }))],
    [couriers],
  );

  const columns: Column<EventRow>[] = [
    {
      key: "order",
      header: "Order",
      mobile: "title",
      render: (r) => <span className="font-medium text-metal-text">{r.order.number}</span>,
    },
    {
      key: "event",
      header: "Event",
      mobile: "badge",
      render: (r) => <Badge tone={DELIVERY_EVENT_TONE[r.event]}>{DELIVERY_EVENT_LABELS[r.event] ?? r.event}</Badge>,
    },
    { key: "zone", header: "Zone", mobile: "hide", render: (r) => <span className="capitalize">{r.order.deliveryZone}</span> },
    { key: "courier", header: "Courier", render: (r) => r.courier?.label ?? "—" },
    { key: "tracking", header: "Tracking", render: (r) => r.trackingRef ?? "—" },
    {
      key: "cod",
      header: "Collected",
      render: (r) => (r.codCollected != null ? formatNpr(r.codCollected) : "—"),
    },
    { key: "staff", header: "By", mobile: "hide", render: (r) => r.staff?.name ?? "—" },
    {
      key: "when",
      header: "When",
      render: (r) => (
        <span className="whitespace-nowrap">
          {formatDate(r.createdAt)}
          <span className="text-ink-soft"> · {r.dateBs}</span>
        </span>
      ),
    },
    { key: "note", header: "Note", render: (r) => r.note ?? "—" },
  ];

  const shown = Object.keys(counts).length > 0;
  // "Today" is the default, but it still narrows the list: say so when empty.
  const narrowed = period !== "all" || event !== "all" || state.courier !== "all";

  return (
    <div>
      <PageHeader title="Deliveries" description="Every real thing that happened to a parcel, newest first." />

      <ListToolbar
        filters={
          <>
            <FilterField label="Period">
              <SegmentedControl
                aria-label="Period"
                value={period}
                onChange={(p) => set({ period: p, from: "", to: "" })}
                options={PERIODS}
              />
            </FilterField>
            {period === "custom" && (
              <>
                <FilterField label="From">
                  <DateInput aria-label="From date" value={state.from} max={state.to || undefined} onChange={(v) => set({ from: v ?? "" })} />
                </FilterField>
                <FilterField label="To">
                  <DateInput aria-label="To date" value={state.to} min={state.from || undefined} onChange={(v) => set({ to: v ?? "" })} />
                </FilterField>
              </>
            )}
            <FilterField label="Event">
              <Select
                aria-label="Event"
                value={event}
                onChange={(v) => set({ event: v })}
                options={[
                  { value: "all", label: "All events" },
                  ...DELIVERY_EVENTS.map((e) => ({ value: e, label: DELIVERY_EVENT_LABELS[e] })),
                ]}
              />
            </FilterField>
            <FilterField label="Courier" wide={courierOptions.length <= 5}>
              {courierOptions.length <= 5 ? (
                <SegmentedControl
                  aria-label="Courier"
                  value={state.courier}
                  onChange={(v) => set({ courier: v })}
                  options={courierOptions}
                />
              ) : (
                <Select aria-label="Courier" value={state.courier} onChange={(v) => set({ courier: v })} options={courierOptions} />
              )}
            </FilterField>
          </>
        }
        count={failed || (loading && rows.length === 0) ? null : `${total} ${total === 1 ? "event" : "events"}`}
        onClear={isFiltered ? clear : null}
      />

      {/* The period's figures, derived rather than tallied. They ignore the event filter. */}
      {shown && !failed && (
        <div className="mb-4 flex flex-wrap gap-2">
          {DELIVERY_EVENTS.filter((e) => counts[e]).map((e) => (
            <div key={e} className="flex items-baseline gap-2 border border-line bg-bone px-3 py-1.5">
              <span className="text-xs uppercase tracking-wide text-ink-soft">{DELIVERY_EVENT_LABELS[e]}</span>
              <span className="font-mono text-base tabular-nums text-metal-text">{counts[e]}</span>
            </div>
          ))}
        </div>
      )}

      {failed ? (
        <ErrorState title="Could not load deliveries" onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <div className={loading && rows.length > 0 ? "opacity-60 transition" : "transition"}>
          <DataTable
            label="Deliveries"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            rowHref={(r) => `/sysuser/orders/${r.orderId}?from=${encodeURIComponent(`/sysuser/delivery${query ? `?${query}` : ""}`)}`}
            loading={loading}
            empty={
              <EmptyState
                icon={<Truck size={20} />}
                title={narrowed ? "Nothing logged for these filters" : "No delivery events yet"}
                description="Delivery events are recorded on an order, under Online orders → the order → Delivery log."
                action={
                  narrowed ? (
                    <Button
                      variant="secondary"
                      onClick={() => set({ period: "all", event: "all", courier: "all", from: "", to: "" })}
                    >
                      Show all time, events and couriers
                    </Button>
                  ) : undefined
                }
              />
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
  );
}

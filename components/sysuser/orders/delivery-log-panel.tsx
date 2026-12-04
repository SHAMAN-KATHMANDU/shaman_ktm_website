"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { MoneyInput } from "@/components/ui/money-input";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { confirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { DELIVERY_EVENT_TONE } from "@/components/sysuser/orders/order-status";
import { lastUsed, rememberLastUsed } from "@/components/sysuser/use-me";
import { formatNpr, formatDate } from "@/lib/format";
import { ORDER_STATUSES, STATUS_TRANSITIONS, type OrderStatus } from "@/lib/orders/constants";
import {
  DELIVERY_EVENTS,
  DELIVERY_EVENT_LABELS,
  DELIVERY_EVENT_ORDER_STATUS,
  DELIVERY_EVENT_REQUIRES,
  type DeliveryEventName,
} from "@/lib/fulfilment/constants";

interface LoggedEvent {
  id: string;
  event: DeliveryEventName;
  trackingRef: string | null;
  codCollected: number | null;
  landmark: string | null;
  recipientPhone: string | null;
  note: string | null;
  createdAt: string;
  dateBs: string;
  courier: { id: string; label: string } | null;
  staff: { id: string; name: string } | null;
}

interface Courier {
  id: string;
  label: string;
}

// Cash only changes hands when a parcel is handed over or the attempt fails.
const CASH_EVENTS: DeliveryEventName[] = ["delivered", "failed_attempt"];

/** The event that most likely comes next, given what is in the log. */
function suggestNext(events: LoggedEvent[], orderStatus: string): DeliveryEventName | null {
  const seen = new Set(events.map((e) => e.event));
  // Marked shipped from the status buttons: the log has no dispatch to build on.
  if (!seen.has("dispatched") && (orderStatus === "shipped" || orderStatus === "delivered")) {
    return "dispatched";
  }
  const last = events[0]?.event; // newest first
  if (!last) return "packed";
  if (last === "packed") return "dispatched";
  if (last === "dispatched" || last === "out_for_delivery" || last === "failed_attempt") {
    return "delivered";
  }
  return null;
}

/**
 * The delivery log for one order: what has happened, and a form to record the
 * next thing. There is deliberately no edit or delete — a mistake is corrected
 * by recording what actually happened next, which is what makes the log worth
 * reading a month later.
 */
export function DeliveryLogPanel({
  orderId,
  orderNumber,
  orderStatus,
  orderTotal,
  codDue = null,
  onRecorded,
  onDirtyChange,
  onOfferable,
  primary = true,
}: {
  orderId: string;
  /** Named in the confirm before a return. */
  orderNumber: string;
  orderStatus: string;
  /** Cash collected can never exceed this (the server refuses it too). */
  orderTotal: number;
  /** Cash on delivery still owed (the order total), to prefill "Cash collected". */
  codDue?: number | null;
  /** The order may have moved to shipped/delivered as a result. */
  onRecorded: () => void;
  /** Lets the page warn before leaving with a half-filled form. */
  onDirtyChange?: (dirty: boolean) => void;
  /** Which events this form offers right now, once the log has loaded. */
  onOfferable?: (events: DeliveryEventName[]) => void;
  /** One primary button per screen: the page turns this off while it has its own. */
  primary?: boolean;
}) {
  const toast = useToast();
  const [events, setEvents] = useState<LoggedEvent[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // null = "not touched": the field shows its default (the likely next event,
  // the courier used on this order or last time, the tracking ref so far).
  const [event, setEvent] = useState<DeliveryEventName | null>(null);
  const [courierId, setCourierId] = useState<string | null>(null);
  const [trackingRef, setTrackingRef] = useState<string | null>(null);
  const [codCollected, setCodCollected] = useState<number | null | undefined>(undefined);
  const [landmark, setLandmark] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [note, setNote] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  // `loading` starts true for the first paint; a reload after recording an
  // event refreshes in place instead of blanking the log.
  const load = useCallback(async () => {
    try {
      const [logRes, courierRes] = await Promise.all([
        fetch(`/api/sysuser/orders/${orderId}/delivery`),
        fetch("/api/sysuser/couriers"),
      ]);
      if (!logRes.ok) throw new Error(String(logRes.status));
      setEvents((await logRes.json()).events ?? []);
      if (courierRes.ok) setCouriers((await courierRes.json()).couriers ?? []);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const reset = () => {
    setEvent(null);
    setCourierId(null);
    setTrackingRef(null);
    setCodCollected(undefined);
    setLandmark("");
    setRecipientPhone("");
    setNote("");
    setMoreOpen(false);
  };

  const dirty =
    event !== null ||
    courierId !== null ||
    trackingRef !== null ||
    codCollected !== undefined ||
    landmark.trim() !== "" ||
    recipientPhone.trim() !== "" ||
    note.trim() !== "";
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);

  const orderIdx = ORDER_STATUSES.indexOf(orderStatus as OrderStatus);
  // Mirror of the server rules, so an impossible event is not offered. The
  // server still enforces them; this only saves a round trip and an error.
  const seen = new Set(events.map((e) => e.event));
  const moveAllowed = (e: DeliveryEventName) => {
    const implied = DELIVERY_EVENT_ORDER_STATUS[e];
    if (!implied || orderIdx >= ORDER_STATUSES.indexOf(implied)) return true;
    return (STATUS_TRANSITIONS[orderStatus as OrderStatus] ?? []).includes(implied);
  };
  const offerable = DELIVERY_EVENTS.filter(
    (e) =>
      DELIVERY_EVENT_REQUIRES[e].every((r) => seen.has(r)) &&
      moveAllowed(e) &&
      // Packing comes before dispatch; nobody packs a parcel that already left.
      !(e === "packed" && (seen.has("packed") || seen.has("dispatched"))),
  );
  const offerableKey = offerable.join(",");
  useEffect(() => {
    if (!loading && !failed) onOfferable?.(offerableKey ? (offerableKey.split(",") as DeliveryEventName[]) : []);
  }, [loading, failed, offerableKey, onOfferable]);
  const needsConfirm = orderStatus === "pending";
  const missingDispatch =
    !seen.has("dispatched") && (orderStatus === "shipped" || orderStatus === "delivered");

  const suggested = suggestNext(events, orderStatus);
  const chosen: DeliveryEventName | null =
    event ?? (suggested && offerable.includes(suggested) ? suggested : null);

  const lastWith = <K extends "courier" | "trackingRef">(k: K) =>
    events.find((e) => e[k])?.[k] ?? null;
  const rememberedCourier = lastUsed("courier");
  const defaultCourier =
    lastWith("courier")?.id ??
    (couriers.some((c) => c.id === rememberedCourier) ? rememberedCourier : "");
  const courierValue = courierId ?? defaultCourier;
  const trackingValue = trackingRef ?? lastWith("trackingRef") ?? "";

  const showShipping = chosen !== null && chosen !== "packed";
  const showCash = chosen !== null && CASH_EVENTS.includes(chosen);
  // A COD order is normally paid in full on handover; failed attempts collect nothing.
  const cashValue = codCollected === undefined ? (chosen === "delivered" ? codDue : null) : codCollected;
  const cashTooHigh = cashValue !== null && cashValue > orderTotal;
  const detailsOpen =
    moreOpen || chosen === "failed_attempt" || !!(landmark || recipientPhone || note);

  const submit = async () => {
    if (!chosen || cashTooHigh) return;
    if (chosen === "returned") {
      const ok = await confirm({
        title: `Record order ${orderNumber} as returned?`,
        description:
          "The items go back on the shelf, a paid order is marked refund owed and its sale is voided. This cannot be edited afterwards.",
        confirmLabel: "Record returned",
        cancelLabel: "Keep as is",
        variant: "danger",
      });
      if (!ok) return;
    }
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/sysuser/orders/${orderId}/delivery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: chosen,
        courierId: showShipping ? courierValue || null : null,
        trackingRef: showShipping ? trackingValue.trim() || null : null,
        codCollected: showCash ? cashValue : null,
        landmark: landmark.trim() || null,
        recipientPhone: recipientPhone.trim() || null,
        note: note.trim() || null,
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      const j = (await res?.json().catch(() => null)) as { message?: string } | null;
      setError(j?.message ?? "Could not record that. Check your connection and try again.");
      return;
    }
    const j = (await res.json().catch(() => null)) as { statusWarning?: string | null } | null;
    if (showShipping && courierValue) rememberLastUsed("courier", courierValue);
    const implied = DELIVERY_EVENT_ORDER_STATUS[chosen];
    const moved = !!implied && orderIdx < ORDER_STATUSES.indexOf(implied);
    if (j?.statusWarning) {
      // Recorded, but the customer's view lagged. Say which half worked.
      toast.error(j.statusWarning);
    } else {
      toast.success(
        `Logged: ${DELIVERY_EVENT_LABELS[chosen]}`,
        moved ? `The order is now ${implied} and the customer was emailed.` : undefined,
      );
    }
    reset();
    await load();
    onRecorded();
  };

  const cancelled = orderStatus === "cancelled";

  return (
    <Card title="Delivery log">
      {loading ? (
        <SkeletonRows rows={2} label="Loading delivery log" />
      ) : failed ? (
        <ErrorState
          title="Could not load the delivery log"
          onRetry={() => {
            setLoading(true);
            void load();
          }}
        />
      ) : (
        <div className="space-y-6">
          {cancelled ? (
            <p className="text-sm text-ink-soft">
              This order is cancelled, so nothing more happens to it.
            </p>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              {missingDispatch && (
                <Banner tone="info" title="This order is marked shipped, but no dispatch is logged.">
                  Record Dispatched with the courier and tracking so the log is complete.
                </Banner>
              )}
              {error && <Banner tone="error" title="Not recorded">{error}</Banner>}

              <div role="group" aria-label="What happened" className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                  What happened
                </div>
                <RadioGroup
                  variant="card"
                  cols={3}
                  value={chosen ?? undefined}
                  onChange={setEvent}
                  options={offerable.map((e) => ({ value: e, label: DELIVERY_EVENT_LABELS[e] }))}
                />
                {needsConfirm && (
                  <p className="text-xs text-ink-soft">
                    Confirm the order to dispatch or deliver it.
                  </p>
                )}
              </div>

              {showShipping && (
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Courier">
                    <Select
                      value={courierValue}
                      onChange={setCourierId}
                      placeholder="No courier"
                      options={[
                        { value: "", label: "No courier" },
                        ...couriers.map((c) => ({ value: c.id, label: c.label })),
                      ]}
                    />
                  </Field>
                  <Field label="Tracking reference">
                    <TextInput
                      value={trackingValue}
                      onChange={(e) => setTrackingRef(e.target.value)}
                      placeholder="From the courier"
                      autoComplete="off"
                    />
                  </Field>
                </div>
              )}

              {showCash && (
                <Field
                  label="Cash collected"
                  hint={`Only if money changed hands. Order total ${formatNpr(orderTotal)}.`}
                  error={cashTooHigh ? `More than the order total (${formatNpr(orderTotal)}). Check for an extra digit.` : null}
                >
                  <MoneyInput value={cashValue} onChange={setCodCollected} />
                </Field>
              )}

              {chosen !== null &&
                (detailsOpen ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 md:grid-cols-2">
                      <Field label="Landmark">
                        <TextInput
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Near the temple"
                        />
                      </Field>
                      <Field label="Recipient phone" hint="If not the buyer's number.">
                        <TextInput
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={recipientPhone}
                          onChange={(e) => setRecipientPhone(e.target.value)}
                        />
                      </Field>
                    </div>
                    <Field label="Note">
                      <Textarea
                        rows={2}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Phone off, nobody home, left with the neighbour…"
                        className="resize-none"
                      />
                    </Field>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    iconRight={<ChevronDown size={14} />}
                    onClick={() => setMoreOpen(true)}
                  >
                    Landmark, recipient phone, note
                  </Button>
                ))}

              <Button type="submit" variant={primary ? "primary" : "secondary"} loading={saving} disabled={!chosen || cashTooHigh}>
                {chosen ? `Record ${DELIVERY_EVENT_LABELS[chosen].toLowerCase()}` : "Record event"}
              </Button>
            </form>
          )}

          <div>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              History
            </h3>
            {events.length === 0 ? (
              <p className="text-sm text-ink-soft">
                Nothing logged yet. Record the packing when it is boxed.
              </p>
            ) : (
              <ul className="space-y-3">
                {events.map((e) => (
                  <li
                    key={e.id}
                    className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line pb-3 last:border-0"
                  >
                    <Badge tone={DELIVERY_EVENT_TONE[e.event]}>{DELIVERY_EVENT_LABELS[e.event] ?? e.event}</Badge>
                    <span className="text-sm">
                      {formatDate(e.createdAt)}{" "}
                      {new Date(e.createdAt).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      <span className="text-ink-soft"> · {e.dateBs} BS</span>
                    </span>
                    {e.courier && <span className="text-sm">{e.courier.label}</span>}
                    {e.trackingRef && <span className="text-sm text-ink-soft">{e.trackingRef}</span>}
                    {e.codCollected != null && (
                      <span className="text-sm text-metal-text">
                        {formatNpr(e.codCollected)} collected
                      </span>
                    )}
                    <span className="text-sm text-ink-soft">{e.staff?.name ?? "—"}</span>
                    {(e.landmark || e.recipientPhone) && (
                      <span className="basis-full text-xs text-ink-soft">
                        {[e.landmark, e.recipientPhone].filter(Boolean).join(" · ")}
                      </span>
                    )}
                    {e.note && <span className="basis-full text-sm text-ink-soft">{e.note}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

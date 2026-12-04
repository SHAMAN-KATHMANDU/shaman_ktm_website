"use client";

// Record money received from (or returned to) a trade account.

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { confirm } from "@/components/ui/confirm";
import { DateInput, todayLocal } from "@/components/ui/date-input";
import { Drawer } from "@/components/ui/drawer";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { MoneyInput } from "@/components/ui/money-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useLoad } from "@/components/sysuser/use-load";
import { lastUsed, rememberLastUsed } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatNpr } from "@/lib/format";

export function PaymentDrawer({
  accountId,
  onClose,
  onSaved,
}: {
  accountId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const methods =
    useLoad<{ paymentMethods: { id: string; label: string }[] }>("/api/sysuser/payment-methods").data
      ?.paymentMethods ?? [];

  const [direction, setDirection] = useState<"in" | "out">("in");
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(todayLocal());
  // null = not chosen yet: fall back to the method used last time on this browser.
  const [method, setMethod] = useState<string | null>(null);
  const [advance, setAdvance] = useState(false);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const last = lastUsed("payment").toLowerCase();
  const remembered = methods.find((m) => m.id === last || m.label.toLowerCase() === last)?.id ?? "";
  const methodId = method ?? remembered;

  useUnsavedGuard(dirty);
  const touch = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setDirty(true);
  };

  const close = async () => {
    if (dirty) {
      const ok = await confirm({
        title: "Discard this payment?",
        description: "It has not been recorded.",
        confirmLabel: "Discard",
        cancelLabel: "Keep editing",
        variant: "danger",
      });
      if (!ok) return;
    }
    onClose();
  };

  const amountError = amount && amount > 0 ? null : "Enter the amount in whole rupees.";

  const save = async () => {
    setSubmitted(true);
    if (amountError || !amount) return;
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/sysuser/b2b/accounts/${accountId}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: direction === "out" ? -amount : amount,
        isAdvance: advance,
        paymentMethodId: methodId || null,
        reference: reference.trim() || null,
        note: note.trim() || null,
        // Today is "now" on the server; an earlier day is noon local time.
        ...(date && date !== todayLocal() ? { paidAt: new Date(`${date}T12:00:00`).toISOString() } : {}),
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      const j = await res?.json().catch(() => null);
      setError(j?.message ?? "The payment was not recorded. Check your connection and try again.");
      return;
    }
    if (methodId) rememberLastUsed("payment", methodId);
    setDirty(false);
    toast.success(direction === "out" ? `Refund of ${formatNpr(amount)} recorded` : `${formatNpr(amount)} received`);
    onSaved();
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && close()}
      title="Record payment"
      description="Money received from this account, or returned to it."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            {direction === "out" ? "Record refund" : "Record payment"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <Banner tone="error" title="The payment was not recorded">
            {error}
          </Banner>
        )}
        <SegmentedControl
          aria-label="Direction"
          value={direction}
          onChange={touch(setDirection)}
          options={[
            { value: "in", label: "Received" },
            { value: "out", label: "Refund" },
          ]}
        />
        <Field label="Amount" required error={submitted ? amountError : null}>
          <MoneyInput value={amount} onChange={touch(setAmount)} />
        </Field>
        <Field label="Date">
          <DateInput value={date} onChange={touch(setDate)} max={todayLocal()} showToday />
        </Field>
        <Field label="Method">
          <Select
            value={methodId}
            onChange={touch((v: string) => setMethod(v))}
            options={[{ value: "", label: "Not recorded" }, ...methods.map((m) => ({ value: m.id, label: m.label }))]}
          />
        </Field>
        <Checkbox
          checked={advance}
          onChange={touch(setAdvance)}
          label="Advance"
          description={
            direction === "out"
              ? "Tick when this refund returns an advance, so the advances figure goes down."
              : "Received before delivery. Counts as money in hand and shows separately."
          }
        />
        <Field label="Reference" hint="Cheque or transfer number.">
          <TextInput value={reference} onChange={(e) => touch(setReference)(e.target.value)} />
        </Field>
        <Field label="Note">
          <Textarea rows={2} value={note} onChange={(e) => touch(setNote)(e.target.value)} />
        </Field>
      </div>
    </Drawer>
  );
}

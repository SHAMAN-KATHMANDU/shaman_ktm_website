"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput } from "@/components/ui/field";
import { prompt } from "@/components/ui/prompt";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StatusActions, type StatusAction } from "@/components/ui/status-actions";
import { useToast } from "@/components/ui/toast";
import { lastUsed, rememberLastUsed, useMe } from "@/components/sysuser/use-me";
import { formatNpr } from "@/lib/format";
import { STATUS_LABEL, STATUS_TONE, channelLabel } from "@/lib/sales/ui";
import { apiErrorMessage } from "@/components/sysuser/api-error";

interface LineRow {
  id: string;
  productId: string;
  variationId: string | null;
  productName: string;
  variantLabel: string | null;
  sku: string | null;
  qty: number;
  unitMrp: number | null;
  unitPrice: number;
  lineDiscount: number;
  lineTotal: number;
  note: string | null;
}

interface SaleDetail {
  id: string;
  saleNo: string;
  channel: string;
  status: string;
  dateAd: string;
  dateBs: string;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentRef: string | null;
  paymentEvidenceUrl: string | null;
  inputSource: string;
  enteredAt: string;
  confirmedAt: string | null;
  voidedAt: string | null;
  notes: string | null;
  showroomKey: string | null;
  b2bAccountId: string | null;
  showroom: { key: string; name: string } | null;
  paymentMethod: { id: string; label: string; channel: string } | null;
  enteredByStaff: { id: string; name: string } | null;
  crmLead: { id: string; name: string; status: string } | null;
  customer: { id: string; name: string; email: string } | null;
  orderId: string | null;
  reverses: { id: string; saleNo: string } | null;
  reversedBy: { id: string; saleNo: string } | null;
  staff: { role: string; staff: { id: string; name: string } }[];
  lines: LineRow[];
}

type SaleAction = "confirm" | "discard" | "void";

export default function SaleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const me = useMe();
  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"missing" | "failed" | null>(null);
  const [showrooms, setShowrooms] = useState<{ key: string; name: string; active?: boolean }[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ id: string; label: string }[]>([]);
  const [listQuery, setListQuery] = useState("");
  const [accountName, setAccountName] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ showroomKey: "", paymentMethodId: "", paymentRef: "", closeCrmLead: true });
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/sysuser/sales/${params.id}`);
      if (res.status === 404) {
        setSale(null);
        setLoadError("missing");
      } else if (!res.ok) {
        throw new Error(String(res.status));
      } else {
        const j = await res.json();
        setSale(j.sale ?? null);
        if (!j.sale) setLoadError("missing");
      }
    } catch {
      setLoadError("failed");
    }
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    // load() flips the loading flag before fetching: that is the skeleton.
    load();
  }, [load]);

  useEffect(() => {
    fetch("/api/sysuser/showrooms")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setShowrooms((j?.showrooms ?? []).filter((s: { active?: boolean }) => s.active !== false)))
      .catch(() => setShowrooms([]));
    fetch("/api/sysuser/payment-methods")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setPaymentMethods(j?.paymentMethods ?? []))
      .catch(() => setPaymentMethods([]));
    try {
      setListQuery(sessionStorage.getItem("sk-list:sales") ?? "");
    } catch {}
  }, []);

  const accountId = sale?.b2bAccountId ?? null;
  useEffect(() => {
    if (!accountId) return;
    let live = true;
    fetch(`/api/sysuser/b2b/accounts/${accountId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setAccountName(j?.account?.companyName ?? null))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [accountId]);

  const back = { href: `/sysuser/sales${listQuery ? `?${listQuery}` : ""}`, label: "Sales" };

  // Confirms the draft. Only fields the person set are sent: an untouched
  // payment method or reference must not be cleared on the sale.
  const postConfirm = async (payload: Record<string, unknown>) => {
    const res = await fetch(`/api/sysuser/sales/${params.id}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setError(await apiErrorMessage(res, "Could not confirm the sale."));
      return false;
    }
    const j = await res.json().catch(() => null);
    const outletName = showrooms.find((x) => x.key === j.sale.showroomKey)?.name ?? j.sale.showroomKey;
    toast.success(`Confirmed ${j.sale.saleNo}. Stock moved out of ${outletName}.`);
    return true;
  };

  const openDrawer = (s: SaleDetail) => {
    setError(null);
    const remembered = lastUsed("payment");
    setForm({
      showroomKey: s.showroomKey ?? me?.staff?.defaultShowroomKey ?? "",
      paymentMethodId: s.paymentMethod?.id ?? (paymentMethods.some((m) => m.id === remembered) ? remembered : ""),
      paymentRef: s.paymentRef ?? "",
      closeCrmLead: true,
    });
    setDrawerOpen(true);
  };

  const confirmFromDrawer = async () => {
    if (!form.showroomKey) {
      setError("Pick the outlet the stock leaves from.");
      return;
    }
    setConfirming(true);
    setError(null);
    // Send a field only when it differs from what the sale holds, and null
    // when the person emptied it: an untouched field is never cleared, a
    // cleared one really is.
    const ref = form.paymentRef.trim();
    const ok = await postConfirm({
      showroomKey: form.showroomKey,
      paymentMethodId:
        form.paymentMethodId === (sale?.paymentMethod?.id ?? "") ? undefined : form.paymentMethodId || null,
      paymentRef: ref === (sale?.paymentRef ?? "") ? undefined : ref || null,
      closeCrmLead: sale?.crmLead ? form.closeCrmLead : undefined,
    });
    setConfirming(false);
    if (ok) {
      rememberLastUsed("payment", form.paymentMethodId);
      setDrawerOpen(false);
      load();
    }
  };

  const act = async (to: SaleAction) => {
    if (!sale) return;
    setError(null);
    if (to === "confirm") {
      // The record-a-sale page needs the trade account to confirm a wholesale
      // sale, and a saved draft cannot take one afterwards.
      if (sale.channel === "wholesale_b2b" && !sale.b2bAccountId) {
        setError("This wholesale draft has no trade account, and one cannot be added to a saved draft. Discard it and record the sale again with the account.");
        return;
      }
      // One tap when outlet and payment are already on the draft; a linked
      // lead is decided in the drawer, so it is never closed silently.
      if (sale.showroomKey && sale.paymentMethod && !sale.crmLead) {
        if (await postConfirm({})) load();
      } else openDrawer(sale);
      return;
    }
    if (to === "discard") {
      const res = await fetch(`/api/sysuser/sales/${params.id}`, { method: "DELETE" });
      if (!res.ok) {
        setError(await apiErrorMessage(res, "Could not discard the draft."));
        return;
      }
      toast.success("Draft discarded");
      router.push(back.href);
      return;
    }
    const reason = await prompt({
      title: `Why is ${sale.saleNo} being voided?`,
      label: "Reason",
      placeholder: "Wrong item scanned; customer returned everything.",
      description: "It is recorded on the reversing sale.",
      confirmLabel: "Void sale",
      validate: (v) => (v ? null : "A reason is required."),
    });
    if (!reason) return;
    const res = await fetch(`/api/sysuser/sales/${params.id}/void`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      setError(await apiErrorMessage(res, "Could not void the sale."));
      return;
    }
    const j = await res.json().catch(() => null);
    toast.success(`Voided. Reversal ${j.reversal.saleNo} created and stock restored.`);
    load();
  };

  if (loading && !sale) {
    return (
      <div>
        <PageHeader title="Sale" back={back} />
        <SkeletonRows rows={4} label="Loading sale" />
      </div>
    );
  }
  if (!sale) {
    return (
      <div>
        <PageHeader title="Sale" back={back} />
        {loadError === "missing" ? (
          <Card>
            <p className="text-sm text-ink-soft">This sale no longer exists. It may have been a draft that was discarded.</p>
          </Card>
        ) : (
          <ErrorState title="Could not load this sale" onRetry={load} />
        )}
      </div>
    );
  }

  const isDraft = sale.status === "draft";
  const isConfirmed = sale.status === "confirmed";
  const isReversal = !!sale.reverses;

  const actions: StatusAction<SaleAction>[] = [];
  if (isDraft) {
    actions.push({ to: "confirm", label: "Confirm sale" });
    actions.push({
      to: "discard",
      label: "Discard draft",
      danger: true,
      confirmTitle: `Discard this draft of ${formatNpr(sale.totalAmount)}?`,
      confirmDescription: `Its ${sale.lines.length} item${sale.lines.length === 1 ? "" : "s"} are deleted. No stock has moved.`,
    });
  } else if (isConfirmed && !isReversal) {
    actions.push({
      to: "void",
      label: "Void sale",
      danger: true,
      confirmTitle: `Void sale ${sale.saleNo}?`,
      confirmDescription: "Creates a reversing sale and puts the stock back. The original stays on record.",
    });
  }

  const lineColumns: Column<LineRow>[] = [
    {
      key: "item",
      header: "Item",
      mobile: "title",
      render: (l) => (
        <div>
          <div className="font-medium">{l.productName}</div>
          <div className="text-xs font-normal text-ink-soft">{[l.variantLabel, l.sku].filter(Boolean).join(" · ")}</div>
        </div>
      ),
    },
    { key: "qty", header: "Qty", align: "right", mobile: "badge", render: (l) => `× ${l.qty}` },
    {
      key: "mrp",
      header: "MRP",
      align: "right",
      mobile: "hide",
      render: (l) => (l.unitMrp ? <span className="text-ink-soft">{formatNpr(l.unitMrp)}</span> : <span className="text-xs text-ink-soft">None</span>),
    },
    { key: "unit", header: "Unit price", align: "right", render: (l) => formatNpr(l.unitPrice) },
    { key: "discount", header: "Discount", align: "right", mobile: "hide", render: (l) => (l.lineDiscount ? formatNpr(l.lineDiscount) : "None") },
    { key: "total", header: "Line total", align: "right", mobile: "badge", render: (l) => formatNpr(l.lineTotal) },
  ];

  const detail = (label: string, value: React.ReactNode) => (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-ink-soft">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );

  return (
    <div>
      <PageHeader
        title={isDraft ? "Draft sale" : sale.saleNo}
        back={back}
        meta={
          <>
            <Badge tone={STATUS_TONE[sale.status] ?? "neutral"}>{STATUS_LABEL[sale.status] ?? sale.status}</Badge>
            <span>
              {sale.dateBs} ({new Date(sale.dateAd).toLocaleDateString()})
            </span>
            <span>
              {channelLabel(sale.channel)}
              {sale.showroom ? ` · ${sale.showroom.name}` : ""}
            </span>
          </>
        }
        actions={<StatusActions actions={actions} onChange={act} />}
      />

      <div className="space-y-4">
        {error && !drawerOpen && <Banner tone="error" title={error} />}
        {isConfirmed && !isReversal && !sale.reversedBy && (
          <Banner title="Confirmed sales cannot be edited.">Correct one by voiding it: the original keeps its month and the reversal lands today.</Banner>
        )}
        {isReversal && sale.reverses && (
          <Banner title="This is a reversal.">
            It reverses{" "}
            <Link href={`/sysuser/sales/${sale.reverses.id}`} className="underline">
              {sale.reverses.saleNo}
            </Link>
            . Its amounts are negative on purpose, so a period adds up to the corrected figure.
          </Banner>
        )}
        {sale.reversedBy && (
          <Banner tone="warning" title="This sale was voided.">
            Reversed by{" "}
            <Link href={`/sysuser/sales/${sale.reversedBy.id}`} className="underline">
              {sale.reversedBy.saleNo}
            </Link>
            .
          </Banner>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <DataTable label="Items" columns={lineColumns} rows={sale.lines} rowKey={(l) => l.id} />
            <div className="space-y-1 border border-t-0 border-line bg-bone p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-ink-soft">Subtotal</span>
                <span className="tabular-nums">{formatNpr(sale.subtotal)}</span>
              </div>
              {sale.discountAmount !== 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-soft">Sale discount</span>
                  <span className="tabular-nums">−{formatNpr(Math.abs(sale.discountAmount))}</span>
                </div>
              )}
              {sale.deliveryFee !== 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-soft">Delivery</span>
                  <span className="tabular-nums">{formatNpr(sale.deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-1 font-medium">
                <span>Total</span>
                <span className="tabular-nums">{formatNpr(sale.totalAmount)}</span>
              </div>
            </div>
          </div>

          <Card>
            <dl className="grid gap-4">
              {detail("Payment", sale.paymentMethod?.label ?? "Not recorded")}
              {sale.paymentRef && detail("Reference", sale.paymentRef)}
              {sale.paymentEvidenceUrl &&
                detail(
                  "Evidence",
                  <a href={sale.paymentEvidenceUrl} target="_blank" rel="noreferrer" className="underline">
                    View screenshot
                  </a>,
                )}
              {detail("Recorded by", sale.enteredByStaff?.name ?? "system")}
              {sale.staff.length > 0 &&
                detail(
                  "Staff",
                  <ul className="space-y-0.5">
                    {sale.staff.map((s) => (
                      <li key={`${s.staff.id}-${s.role}`}>
                        {s.staff.name} <span className="text-ink-soft">({s.role.replace("_", " ")})</span>
                      </li>
                    ))}
                  </ul>,
                )}
              {sale.crmLead &&
                detail(
                  "Lead",
                  <Link href={`/sysuser/crm/${sale.crmLead.id}`} className="underline">
                    {sale.crmLead.name} ({sale.crmLead.status})
                  </Link>,
                )}
              {sale.b2bAccountId &&
                detail(
                  "Trade account",
                  <Link href={`/sysuser/b2b/${sale.b2bAccountId}`} className="underline">
                    {accountName ?? "Open the account"}
                  </Link>,
                )}
              {sale.customer && detail("Customer", sale.customer.name)}
              {sale.orderId &&
                detail(
                  "Online order",
                  <Link href={`/sysuser/orders/${sale.orderId}`} className="underline">
                    Open the order
                  </Link>,
                )}
              {detail("Entered", `${new Date(sale.enteredAt).toLocaleString()} via ${sale.inputSource}`)}
              {sale.confirmedAt && detail("Confirmed", new Date(sale.confirmedAt).toLocaleString())}
              {sale.voidedAt && detail("Voided", new Date(sale.voidedAt).toLocaleString())}
              {sale.notes && detail("Notes", <span className="whitespace-pre-wrap">{sale.notes}</span>)}
            </dl>
          </Card>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Confirm sale"
        description="Stock leaves the outlet and the sale is locked."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmFromDrawer} loading={confirming}>
              Confirm sale
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error && <Banner tone="error" title={error} />}
          <div className="border border-line p-3 text-sm">
            <div className="mb-1 text-[10px] uppercase tracking-wider text-ink-soft">Stock impact</div>
            <ul className="space-y-0.5">
              {sale.lines.map((l) => (
                <li key={l.id}>
                  {l.variationId ? (
                    <>
                      −{l.qty} × {l.productName}
                      {l.variantLabel ? ` (${l.variantLabel})` : ""}
                    </>
                  ) : (
                    <span className="text-ink-soft">{l.productName}: no variation, so no stock pool to draw from</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          {showrooms.length === 0 && <Banner tone="warning" title="Outlets did not load. Close this and reopen it, or reload the page." />}
          <Field label="Outlet" required hint="The stock comes out of this outlet.">
            {showrooms.length >= 2 && showrooms.length <= 5 ? (
              <SegmentedControl
                value={form.showroomKey}
                onChange={(v) => setForm({ ...form, showroomKey: v })}
                options={showrooms.map((s) => ({ value: s.key, label: s.name }))}
                aria-label="Outlet"
              />
            ) : (
              <Select
                value={form.showroomKey}
                onChange={(v) => setForm({ ...form, showroomKey: v })}
                options={showrooms.map((s) => ({ value: s.key, label: s.name }))}
                placeholder="Select outlet…"
              />
            )}
          </Field>
          <Field label="Payment method">
            <Select
              value={form.paymentMethodId}
              onChange={(v) => setForm({ ...form, paymentMethodId: v })}
              options={[{ value: "", label: "Not recorded yet" }, ...paymentMethods.map((m) => ({ value: m.id, label: m.label }))]}
            />
          </Field>
          <Field label="Payment reference">
            <TextInput value={form.paymentRef} onChange={(e) => setForm({ ...form, paymentRef: e.target.value })} />
          </Field>
          {sale.crmLead && (
            <Checkbox
              checked={form.closeCrmLead}
              onChange={(v) => setForm({ ...form, closeCrmLead: v })}
              label={`Mark ${sale.crmLead.name} as purchased`}
              description="Moves the linked lead to purchased and records it in the lead's history."
            />
          )}
        </div>
      </Drawer>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Banner } from "@/components/ui/banner";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { MoneyInput } from "@/components/ui/money-input";
import { NumberInput } from "@/components/ui/number-input";
import { Section } from "@/components/ui/section";
import { Select, type SelectOption } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SkeletonRows } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { useToast } from "@/components/ui/toast";
import { lastUsed, rememberLastUsed, useMe } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatNpr } from "@/lib/format";
import { CHANNELS } from "@/lib/sales/ui";

interface ProductRow {
  id: string;
  name: string;
  price: number;
  status: string;
  variations: { id: string; sku: string; price: number; label: string | null; active: boolean }[];
}

// What picking one option in the product search adds to the sale.
interface Pick {
  productId: string;
  variationId: string | null;
  name: string;
  variant: string | null;
  price: number;
}

interface Line extends Pick {
  key: string;
  qty: number | null;
  unitPrice: number | null; // null = catalog price
  lineDiscount: number | null;
}

type Errors = { lines?: string; outlet?: string; account?: string; discount?: string };

const unit = (l: Line) => l.unitPrice ?? l.price;
const lineTotal = (l: Line) => unit(l) * (l.qty ?? 0) - (l.lineDiscount ?? 0);

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

// 2-5 options are shown side by side; more become a searchable list.
function Choice({
  value,
  onChange,
  options,
  label,
  placeholder,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  label: string;
  placeholder?: string;
  id?: string;
}) {
  if (options.length >= 2 && options.length <= 5) {
    return <SegmentedControl value={value} onChange={onChange} options={options} aria-label={label} />;
  }
  return <Select id={id} value={value} onChange={onChange} options={options} placeholder={placeholder} aria-label={label} />;
}

export default function NewSalePage() {
  const toast = useToast();
  const me = useMe();

  const [products, setProducts] = useState<ProductRow[]>([]);
  const [showrooms, setShowrooms] = useState<{ key: string; name: string; active?: boolean }[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<{ id: string; label: string }[]>([]);
  const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [channel, setChannel] = useState("showroom");
  const [outletChoice, setOutletChoice] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [paymentChoice, setPaymentChoice] = useState(() => lastUsed("payment"));
  const [paymentRef, setPaymentRef] = useState("");
  const [discount, setDiscount] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<number | null>(null);
  const [soldByChoice, setSoldByChoice] = useState<string | null>(null);
  const [accountId, setAccountId] = useState("");
  const [leadId, setLeadId] = useState("");
  const [markLead, setMarkLead] = useState(true);
  const [notes, setNotes] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  const [accounts, setAccounts] = useState<{ id: string; companyName: string }[] | null>(null);
  const [accountsFailed, setAccountsFailed] = useState(false);
  const [leads, setLeads] = useState<{ id: string; name: string; status: string }[] | null>(null);

  const [errors, setErrors] = useState<Errors>({});
  const [banner, setBanner] = useState<{ message: string; draftId?: string } | null>(null);
  const [busy, setBusy] = useState<"draft" | "confirm" | null>(null);
  const [done, setDone] = useState<{ id: string; saleNo: string | null; total: number; outlet: string } | null>(null);
  const draftRef = useRef<{ id: string; key: string } | null>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const [listQuery, setListQuery] = useState("");

  const loadAll = useCallback(() => {
    setLoading(true);
    setLoadFailed(false);
    Promise.all([
      getJson<{ products: ProductRow[] }>("/api/sysuser/products"),
      getJson<{ showrooms: { key: string; name: string; active?: boolean }[] }>("/api/sysuser/showrooms"),
      getJson<{ paymentMethods: { id: string; label: string }[] }>("/api/sysuser/payment-methods"),
      getJson<{ staff: { id: string; name: string }[] }>("/api/sysuser/staff?active=1"),
    ])
      .then(([p, s, pm, st]) => {
        setProducts(p.products ?? []);
        setShowrooms((s.showrooms ?? []).filter((x) => x.active !== false));
        setPaymentMethods(pm.paymentMethods ?? []);
        setStaff(st.staff ?? []);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // loadAll() flips the loading flag before fetching: that is the skeleton.
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    try {
      setListQuery(sessionStorage.getItem("sk-list:sales") ?? "");
    } catch {}
  }, []);

  useEffect(() => {
    if (channel !== "wholesale_b2b" || accounts) return;
    let live = true;
    // shortcut: only the newest 200 accounts load, upgrade to a server-side search when there are more
    getJson<{ accounts: { id: string; companyName: string }[] }>("/api/sysuser/b2b/accounts?limit=200")
      .then((j) => live && setAccounts(j.accounts ?? []))
      .catch(() => live && setAccountsFailed(true));
    return () => {
      live = false;
    };
  }, [channel, accounts]);

  useEffect(() => {
    if (!moreOpen || leads) return;
    let live = true;
    // shortcut: only the newest 200 leads load, upgrade to a server-side search when there are more
    getJson<{ leads: { id: string; name: string; status: string }[] }>("/api/sysuser/crm?limit=200")
      .then((j) => live && setLeads(j.leads ?? []))
      .catch(() => live && setLeads([]));
    return () => {
      live = false;
    };
  }, [moreOpen, leads]);

  // Product search options: one per active variation (a product without
  // variations is a single option). Search matches name, variant and SKU.
  const picks = useMemo(() => {
    const map = new Map<string, Pick>();
    const opts: SelectOption[] = [];
    const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name));
    for (const p of sorted) {
      if (p.status === "archived") continue;
      const add = (key: string, pick: Pick, sku: string | null) => {
        map.set(key, pick);
        opts.push({
          value: key,
          label: [pick.name, pick.variant, formatNpr(pick.price)].filter(Boolean).join(" - "),
          description: sku && sku !== pick.variant ? sku : undefined,
        });
      };
      if (p.variations.length === 0) {
        add(`${p.id}:`, { productId: p.id, variationId: null, name: p.name, variant: null, price: p.price }, null);
      } else {
        for (const v of p.variations) {
          if (v.active === false) continue;
          const variant = v.label ?? (p.variations.length > 1 ? v.sku : null);
          add(`${p.id}:${v.id}`, { productId: p.id, variationId: v.id, name: p.name, variant, price: v.price }, v.sku);
        }
      }
    }
    return { map, opts };
  }, [products]);

  useEffect(() => {
    if (loading || done || focused.current) return;
    focused.current = true;
    document.getElementById("sale-product")?.focus();
  }, [loading, done]);

  const defaultOutlet =
    me?.staff?.defaultShowroomKey && showrooms.some((s) => s.key === me.staff!.defaultShowroomKey)
      ? me.staff.defaultShowroomKey
      : showrooms.length === 1
        ? showrooms[0].key
        : "";
  const outlet = outletChoice ?? defaultOutlet;
  const soldBy = soldByChoice ?? me?.staff?.id ?? "";
  const payment = paymentMethods.some((m) => m.id === paymentChoice) ? paymentChoice : "";
  const outletName = showrooms.find((s) => s.key === outlet)?.name ?? "";

  const subtotal = lines.reduce((sum, l) => sum + lineTotal(l), 0);
  const total = subtotal - (discount ?? 0) + (delivery ?? 0);
  const itemCount = lines.reduce((sum, l) => sum + (l.qty ?? 0), 0);

  useUnsavedGuard(lines.length > 0 && !done);

  const addPick = (key: string) => {
    const pick = picks.map.get(key);
    if (!pick) return;
    setLines((prev) =>
      prev.some((l) => l.key === key)
        ? prev.map((l) => (l.key === key ? { ...l, qty: (l.qty ?? 0) + 1 } : l))
        : [...prev, { ...pick, key, qty: 1, unitPrice: pick.price, lineDiscount: null }],
    );
    setErrors((e) => ({ ...e, lines: undefined }));
  };
  const patchLine = (key: string, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const body = {
    channel,
    showroomKey: outlet || null,
    b2bAccountId: channel === "wholesale_b2b" ? accountId || null : null,
    crmLeadId: leadId || null,
    lines: lines.map((l) => ({
      productId: l.productId,
      variationId: l.variationId,
      qty: l.qty ?? 0,
      unitPrice: l.unitPrice ?? undefined,
      lineDiscount: l.lineDiscount || undefined,
    })),
    discountAmount: discount || undefined,
    deliveryFee: delivery || undefined,
    paymentMethodId: payment || null,
    paymentRef: paymentRef.trim() || null,
    notes: notes.trim() || null,
    staff: soldBy ? [{ staffId: soldBy, role: "sold_by" }] : undefined,
  };
  const bodyKey = JSON.stringify(body);

  const validate = (confirmNow: boolean): Errors => {
    const e: Errors = {};
    if (lines.length === 0) e.lines = "Add at least one item.";
    else if (lines.some((l) => !l.qty || l.qty < 1 || !Number.isInteger(l.qty)))
      e.lines = "Every item needs a quantity of 1 or more.";
    else {
      const over = lines.find((l) => lineTotal(l) < 0);
      if (over) e.lines = `The discount on ${over.name} is more than the item total.`;
    }
    if ((confirmNow || channel === "showroom") && !outlet) e.outlet = "Pick the outlet the stock leaves from.";
    if (confirmNow && channel === "wholesale_b2b" && !accountId) e.account = "Pick the trade account this is invoiced to.";
    if (!e.lines && (discount ?? 0) > subtotal) e.discount = "More than the items add up to.";
    return e;
  };

  const submit = async (confirmNow: boolean) => {
    const e = validate(confirmNow);
    setErrors(e);
    const first = Object.values(e).find(Boolean);
    if (first) {
      setBanner({ message: first });
      return;
    }
    setBanner(null);
    setBusy(confirmNow ? "confirm" : "draft");
    try {
      let id = draftRef.current?.key === bodyKey ? draftRef.current.id : null;
      if (!id) {
        // The form changed after a failed confirm: replace the stale draft.
        if (draftRef.current) {
          await fetch(`/api/sysuser/sales/${draftRef.current.id}`, { method: "DELETE" }).catch(() => {});
          draftRef.current = null;
        }
        const res = await fetch("/api/sysuser/sales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: bodyKey,
        });
        const j = await res.json().catch(() => null);
        if (!res.ok) {
          setBanner({ message: j?.message ?? "Could not save the sale. Nothing was recorded." });
          return;
        }
        id = j.sale.id as string;
        draftRef.current = { id, key: bodyKey };
      }
      rememberLastUsed("payment", payment);
      if (!confirmNow) {
        toast.success("Draft saved. Stock moves when you confirm it.");
        setDone({ id, saleNo: null, total, outlet: outletName });
        return;
      }
      const res = await fetch(`/api/sysuser/sales/${id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showroomKey: outlet,
          paymentMethodId: payment || undefined,
          paymentRef: paymentRef.trim() || undefined,
          closeCrmLead: leadId ? markLead : undefined,
        }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setBanner({ message: j?.message ?? "Could not confirm the sale.", draftId: id });
        return;
      }
      toast.success(`Sale ${j.sale.saleNo} confirmed`);
      setDone({ id, saleNo: j.sale.saleNo, total: j.sale.totalAmount, outlet: outletName });
    } catch {
      setBanner({ message: "Could not reach the server. Check your connection and try again.", draftId: draftRef.current?.id });
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (banner) bannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [banner]);

  const newSale = () => {
    // Outlet, channel, payment method and "sold by" stay for the next customer.
    setLines([]);
    setDiscount(null);
    setDelivery(null);
    setPaymentRef("");
    setNotes("");
    setLeadId("");
    setAccountId("");
    setMarkLead(true);
    setMoreOpen(false);
    setErrors({});
    setBanner(null);
    setDone(null);
    draftRef.current = null;
    focused.current = false;
    window.scrollTo(0, 0);
  };

  const back = { href: `/sysuser/sales${listQuery ? `?${listQuery}` : ""}`, label: "Sales" };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Record sale" back={back} />
        <SkeletonRows rows={4} label="Loading products" />
      </div>
    );
  }
  if (loadFailed) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Record sale" back={back} />
        <ErrorState
          title="Could not load the sale form"
          description="The product list or outlets did not load. Nothing was recorded."
          onRetry={loadAll}
        />
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title="Record sale" back={back} />
        <Card>
          <div className="space-y-4 text-center">
            <Banner
              tone="success"
              title={done.saleNo ? `Sale ${done.saleNo} confirmed` : "Draft saved"}
            >
              {done.saleNo
                ? `${formatNpr(done.total)}. Stock moved out of ${done.outlet}.`
                : `${formatNpr(done.total)}. No stock has moved yet: confirm the draft when it is paid.`}
            </Banner>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={newSale}>New sale</Button>
              <Link
                href={`/sysuser/sales/${done.id}`}
                className="inline-flex h-9 items-center justify-center border border-line bg-bone px-4 text-sm font-medium text-ink transition hover:border-ink hover:bg-surface pointer-coarse:h-11"
              >
                Open sale
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const outletOptions = showrooms.map((s) => ({ value: s.key, label: s.name }));
  const staffOptions = staff.map((s) => ({ value: s.id, label: s.name }));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Record sale" back={back} />

      <div className="space-y-6">
        {banner && (
          <div ref={bannerRef}>
            <Banner
              tone="error"
              title={banner.message}
              action={
                banner.draftId ? (
                  <Link href={`/sysuser/sales/${banner.draftId}`} className="text-sm text-metal-text underline">
                    Open the saved draft
                  </Link>
                ) : undefined
              }
            >
              {banner.draftId ? "The sale is saved as a draft and nothing left stock. Fix it and confirm again." : undefined}
            </Banner>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Channel">
            <SegmentedControl value={channel} onChange={setChannel} options={CHANNELS} aria-label="Channel" />
          </Field>
          <Field label="Outlet" required error={errors.outlet}>
            <Choice
              value={outlet}
              onChange={(v) => {
                setOutletChoice(v);
                setErrors((e) => ({ ...e, outlet: undefined }));
              }}
              options={outletOptions}
              label="Outlet"
              placeholder="Select outlet…"
            />
          </Field>
        </div>

        {channel === "wholesale_b2b" && (
          <Field
            label="Trade account"
            required
            error={errors.account ?? (accountsFailed ? "Could not load trade accounts. Reload the page." : undefined)}
            hint="The sale is invoiced to this account."
          >
            <Select
              value={accountId}
              onChange={(v) => {
                setAccountId(v);
                setErrors((e) => ({ ...e, account: undefined }));
              }}
              options={(accounts ?? []).map((a) => ({ value: a.id, label: a.companyName }))}
              placeholder={accounts ? "Select account…" : "Loading accounts…"}
              searchable
            />
          </Field>
        )}

        <Section title="1. Items">
          <Field label="Add a product" error={errors.lines}>
            <Select
              id="sale-product"
              value=""
              onChange={addPick}
              options={picks.opts}
              placeholder="Search by name, variant or SKU…"
              searchable
              emptyLabel="No product matches"
            />
          </Field>

          {lines.length > 0 && (
            <ul className="divide-y divide-line border border-line bg-bone">
              {lines.map((l) => (
                <li key={l.key} className="space-y-3 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 text-sm">
                      <div className="font-medium text-ink">{l.name}</div>
                      {l.variant && <div className="text-xs text-ink-soft">{l.variant}</div>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="text-sm tabular-nums">{formatNpr(lineTotal(l))}</span>
                      <IconButton
                        icon={<Trash2 size={14} />}
                        label={`Remove ${l.name}`}
                        tone="danger"
                        onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <Field label="Qty">
                      <NumberInput value={l.qty} min={1} onChange={(v) => patchLine(l.key, { qty: v })} />
                    </Field>
                    <Field label="Unit price">
                      <MoneyInput value={l.unitPrice} placeholder={String(l.price)} onChange={(v) => patchLine(l.key, { unitPrice: v })} />
                    </Field>
                    <div className="col-span-2 sm:col-span-1">
                      <Field label="Discount">
                        <MoneyInput value={l.lineDiscount} onChange={(v) => patchLine(l.key, { lineDiscount: v })} />
                      </Field>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="2. Payment">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Payment method">
              <Select
                value={payment}
                onChange={setPaymentChoice}
                options={[{ value: "", label: "Not recorded yet" }, ...paymentMethods.map((m) => ({ value: m.id, label: m.label }))]}
              />
            </Field>
            <Field label="Payment reference">
              <TextInput value={paymentRef} onChange={(e) => setPaymentRef(e.target.value)} placeholder="Receipt or transaction no." />
            </Field>
            <Field label="Sale discount" error={errors.discount}>
              <MoneyInput value={discount} onChange={setDiscount} />
            </Field>
            <Field label="Delivery fee">
              <MoneyInput value={delivery} onChange={setDelivery} />
            </Field>
            <Field label="Sold by">
              <Select value={soldBy} onChange={setSoldByChoice} options={staffOptions} aria-label="Sold by" placeholder="Select staff…" />
            </Field>
          </div>
        </Section>

        <div>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink pointer-coarse:min-h-11"
          >
            {moreOpen ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
            More: link to a lead, notes
          </button>
          {moreOpen && (
            <div className="mt-3 space-y-4">
              <Field label="Link to a lead" hint="Ties this sale to an enquiry so it counts as won.">
                <Select
                  value={leadId}
                  onChange={setLeadId}
                  options={[
                    { value: "", label: "No lead" },
                    ...(leads ?? []).map((l) => ({ value: l.id, label: l.name, description: l.status })),
                  ]}
                  searchable
                />
              </Field>
              {leadId && (
                <Checkbox
                  checked={markLead}
                  onChange={setMarkLead}
                  label="Mark the lead as purchased when the sale is confirmed"
                />
              )}
              <Field label="Notes">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
              </Field>
            </div>
          )}
        </div>
      </div>

      <div
        role="region"
        aria-label="Sale total"
        className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line bg-bone/95 px-4 py-3 shadow-card backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0"
      >
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Total{itemCount > 0 ? ` · ${itemCount} item${itemCount === 1 ? "" : "s"}` : ""}
          </div>
          <div className="font-display text-2xl tabular-nums text-ink">{formatNpr(total)}</div>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button variant="secondary" className="flex-1 sm:flex-none" onClick={() => submit(false)} loading={busy === "draft"} disabled={busy !== null}>
            Save as draft
          </Button>
          <Button className="flex-1 sm:flex-none" onClick={() => submit(true)} loading={busy === "confirm"} disabled={busy !== null}>
            Confirm sale
          </Button>
        </div>
      </div>
    </div>
  );
}

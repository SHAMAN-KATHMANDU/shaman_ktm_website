"use client";

import { Suspense, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { BadgeDollarSign, Pencil, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Menu, type MenuItem } from "@/components/ui/menu";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StatusActions, type StatusAction } from "@/components/ui/status-actions";
import { confirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { useLoad } from "@/components/sysuser/use-load";
import { formatNpr } from "@/lib/format";
import { ACCOUNT_TYPES, type AccountValues } from "../account-form";
import { AccountDrawer } from "../account-drawer";
import { CLOSED_STAGES, MoveDealDrawer, NewDealDrawer, stageLabel } from "./deal-drawers";
import { PaymentDrawer } from "./payment-drawer";
import { QuoteDrawer } from "./quote-drawer";

interface QuoteLine {
  id: string;
  productId: string;
  variationId: string | null;
  productName: string;
  variantLabel: string | null;
  sku: string | null;
  qty: number;
  mrp: number;
  wholesaleRate: number;
  discountAmount: number;
  discountPct: number;
  lineTotalMrp: number;
  lineTotalWholesale: number;
  marginAmount: number | null;
  marginPct: number | null;
  note: string | null;
}

interface StageRow {
  id: string;
  fromStage: string | null;
  toStage: string;
  note: string | null;
  createdAt: string;
  changedByStaff: { id: string; name: string };
}

interface DealRow {
  id: string;
  dealName: string;
  stage: string;
  quoteAmount: number | null;
  expectedCloseDate: string | null;
  tierApplied: number | null;
  dateBs: string;
  notes: string | null;
  ownerStaff: { id: string; name: string } | null;
  tierData: { label: string; discountPct: number } | null;
  quoteLines: QuoteLine[];
  stageHistory: StageRow[];
}

interface PaymentRow {
  id: string;
  amount: number;
  isAdvance: boolean;
  reference: string | null;
  note: string | null;
  paidAt: string;
  dateBs: string;
  saleId: string | null;
  paymentMethod: { id: string; label: string } | null;
  recordedByStaff: { id: string; name: string };
}

interface AccountDetail extends AccountValues {
  tierData: {
    label: string;
    discountPct: number;
    targetMarginPct: number;
    commissionPct: number;
  } | null;
  sourceCrmLead: { id: string; name: string; status: string } | null;
  deals: DealRow[];
  payments: PaymentRow[];
  sales: { id: string; saleNo: string; status: string; totalAmount: number; dateBs: string }[];
  balance: { invoiced: number; paid: number; advances: number; outstanding: number };
}

const PIPELINE = ["contacted", "meeting_set", "samples_sent", "quoted", "negotiating"];

const STAGE_TONE: Record<string, "neutral" | "gold" | "success" | "danger" | "muted"> = {
  contacted: "neutral",
  meeting_set: "neutral",
  samples_sent: "gold",
  quoted: "gold",
  negotiating: "gold",
  won: "success",
  lost: "danger",
  deferred: "muted",
};

const STATUS_TONE: Record<string, "gold" | "success" | "muted" | "danger"> = {
  prospect: "gold",
  active: "success",
  dormant: "muted",
  lost: "danger",
};

// The stage a deal sat at before it was deferred, won or lost.
const previousStage = (d: DealRow) =>
  [...d.stageHistory].reverse().find((h) => h.toStage === d.stage && h.fromStage && !CLOSED_STAGES.includes(h.fromStage))
    ?.fromStage ?? "contacted";

function quoteColumns(): Column<QuoteLine>[] {
  return [
    {
      key: "item",
      header: "Item",
      mobile: "title",
      render: (l) => (
        <div>
          {l.productName}
          {l.variantLabel && (
            <span className="block text-xs font-normal text-ink-soft">
              {l.variantLabel} · {l.sku}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "qty",
      header: "Qty",
      align: "right",
      mobile: "badge",
      render: (l) => <span className="tabular-nums">x {l.qty}</span>,
    },
    { key: "mrp", header: "MRP", align: "right", mobile: "hide", render: (l) => formatNpr(l.mrp) },
    { key: "rate", header: "Trade rate", align: "right", render: (l) => formatNpr(l.wholesaleRate) },
    {
      key: "discount",
      header: "Discount",
      align: "right",
      mobile: "hide",
      render: (l) => (
        <span>
          {formatNpr(l.discountAmount)}
          <span className="ml-1 text-xs text-ink-soft">({l.discountPct}%)</span>
        </span>
      ),
    },
    { key: "total", header: "Line total", align: "right", render: (l) => formatNpr(l.lineTotalWholesale) },
    {
      key: "margin",
      header: "Margin",
      align: "right",
      mobile: "hide",
      render: (l) =>
        l.marginAmount != null ? (
          <span>
            {formatNpr(l.marginAmount)}
            <span className="ml-1 text-xs text-ink-soft">({l.marginPct}%)</span>
          </span>
        ) : (
          <span className="text-xs text-ink-soft">cost unknown</span>
        ),
    },
  ];
}

function AccountPage() {
  const params = useParams<{ id: string }>();
  const back = useSearchParams().get("back");
  const toast = useToast();
  const { data, loading, failed, status, reload } = useLoad<{ account: AccountDetail }>(
    `/api/sysuser/b2b/accounts/${params.id}`,
  );
  const account = data?.account;

  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [newDeal, setNewDeal] = useState(false);
  const [moving, setMoving] = useState<{ deal: DealRow; initial: string } | null>(null);
  const [quoting, setQuoting] = useState<DealRow | null>(null);

  const backLink = { href: `/sysuser/b2b${back ? `?${back}` : ""}`, label: "Wholesale" };

  if (!account) {
    return (
      <div>
        <PageHeader title="Trade account" back={backLink} />
        {loading ? (
          <SkeletonRows label="Loading account" />
        ) : failed && status === 404 ? (
          <EmptyState title="This account no longer exists" description="It may have been removed. Go back to the list." />
        ) : (
          <ErrorState title="Could not load this account" onRetry={reload} />
        )}
      </div>
    );
  }

  const b = account.balance;
  const stageChange = async (d: DealRow, to: string, opts: { reopen?: boolean } = {}) => {
    const res = await fetch(`/api/sysuser/b2b/deals/${d.id}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toStage: to, reopen: !!opts.reopen }),
    }).catch(() => null);
    if (!res || !res.ok) {
      const j = await res?.json().catch(() => null);
      toast.error("Deal not moved", j?.message ?? "The update failed. Try again.");
      return;
    }
    toast.success(`${d.dealName} is now ${stageLabel(to).toLowerCase()}`);
    reload();
  };

  const dealActions = (d: DealRow): StatusAction<string>[] => {
    const lost: StatusAction<string> = {
      to: "lost",
      label: "Mark lost",
      danger: true,
      confirmTitle: `Mark "${d.dealName}" as lost?`,
      confirmDescription: "It stays in the history and can be reopened.",
    };
    if (CLOSED_STAGES.includes(d.stage)) return [{ to: previousStage(d), label: "Reopen" }];
    const out: StatusAction<string>[] = [];
    if (d.stage === "deferred") out.push({ to: previousStage(d), label: `Resume at ${stageLabel(previousStage(d)).toLowerCase()}` });
    const i = PIPELINE.indexOf(d.stage);
    if (i >= 0 && i < PIPELINE.length - 1) out.push({ to: PIPELINE[i + 1], label: `Move to ${stageLabel(PIPELINE[i + 1]).toLowerCase()}` });
    out.push({ to: "won", label: "Mark won" }, lost);
    return out;
  };

  const onDealAction = async (d: DealRow, to: string) => {
    if (to === "won") return setMoving({ deal: d, initial: "won" });
    await stageChange(d, to, { reopen: CLOSED_STAGES.includes(d.stage) });
  };

  const dealMenu = (d: DealRow): MenuItem[] => {
    const closed = CLOSED_STAGES.includes(d.stage);
    return [
      ...(closed ? [] : [{ label: d.quoteLines.length ? "Edit quote" : "Add quote lines", onSelect: () => setQuoting(d) }]),
      ...(!closed && d.stage !== "deferred" ? [{ label: "Defer", onSelect: () => stageChange(d, "deferred") }] : []),
      { label: closed ? "Reopen at another stage" : "Move to another stage", onSelect: () => setMoving({ deal: d, initial: closed ? previousStage(d) : (PIPELINE[PIPELINE.indexOf(d.stage) + 1] ?? "negotiating") }) },
    ];
  };

  const typeLabel = ACCOUNT_TYPES.find((t) => t.value === account.accountType)?.label ?? account.accountType;

  return (
    <div className="space-y-6">
      <PageHeader
        back={backLink}
        title={account.companyName}
        meta={
          <>
            <Badge tone={STATUS_TONE[account.status] ?? "muted"}><span className="capitalize">{account.status}</span></Badge>
            <span>{typeLabel}</span>
            {account.tierData && (
              <span>
                {account.tierData.label}, {account.tierData.discountPct}% off
              </span>
            )}
          </>
        }
        description={[account.contactPerson, account.phone, account.email].filter(Boolean).join(" · ") || undefined}
        actions={
          <>
            <Button variant="secondary" icon={<Pencil size={14} />} onClick={() => setEditing(true)}>
              Edit account
            </Button>
            <Button variant="secondary" icon={<Plus size={14} />} onClick={() => setNewDeal(true)}>
              New deal
            </Button>
            <Button variant="secondary" icon={<BadgeDollarSign size={14} />} onClick={() => setPaying(true)}>
              Record payment
            </Button>
          </>
        }
      />

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {[
          { label: "Invoiced", value: formatNpr(b.invoiced) },
          { label: "Received", value: formatNpr(b.paid) },
          { label: "of which advance", value: formatNpr(b.advances) },
          {
            label: "Outstanding",
            value: b.outstanding === 0 ? "Settled" : b.outstanding > 0 ? formatNpr(b.outstanding) : `${formatNpr(Math.abs(b.outstanding))} in credit`,
          },
        ].map((s) => (
          <Card key={s.label}>
            <div className="text-[10px] uppercase tracking-wider text-ink-soft">{s.label}</div>
            <div className="font-display text-xl">{s.value}</div>
          </Card>
        ))}
      </div>

      <section className="border border-line bg-bone">
        <dl className="grid gap-4 p-4 sm:grid-cols-3">
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-ink-soft">Tier terms</dt>
            <dd className="text-sm">
              {account.tierData
                ? `${account.tierData.label} · ${account.tierData.discountPct}% off · ${account.tierData.commissionPct}% commission · target ${account.tierData.targetMarginPct}% margin`
                : "Not agreed"}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider text-ink-soft">Owner</dt>
            <dd className="text-sm">{account.ownerStaff?.name ?? "Unassigned"}</dd>
          </div>
          {account.panNo && (
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-ink-soft">PAN</dt>
              <dd className="text-sm">{account.panNo}</dd>
            </div>
          )}
          {account.sourceCrmLead && (
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-ink-soft">Converted from lead</dt>
              <dd>
                <Link href={`/sysuser/crm/${account.sourceCrmLead.id}`} className="text-sm underline">
                  {account.sourceCrmLead.name}
                </Link>
              </dd>
            </div>
          )}
          {account.address && (
            <div>
              <dt className="text-[10px] uppercase tracking-wider text-ink-soft">Address</dt>
              <dd className="text-sm">{account.address}</dd>
            </div>
          )}
        </dl>
        {account.notes && (
          <div className="border-t border-line p-4">
            <div className="text-[10px] uppercase tracking-wider text-ink-soft">Notes</div>
            <p className="whitespace-pre-wrap text-sm">{account.notes}</p>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-display text-xl">Deals ({account.deals.length})</h2>
        {account.deals.length === 0 ? (
          <EmptyState
            title="No deals yet"
            description="Open one to start the pipeline for this account."
            action={
              <Button icon={<Plus size={14} />} onClick={() => setNewDeal(true)}>
                New deal
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {account.deals.map((d) => {
              const closed = CLOSED_STAGES.includes(d.stage);
              // One primary button per screen: only the first open deal's next move is primary.
              const primaryDeal = d.id === account.deals.find((x) => !CLOSED_STAGES.includes(x.stage))?.id;
              return (
                <section key={d.id} className="border border-line bg-bone">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{d.dealName}</span>
                        <Badge tone={STAGE_TONE[d.stage] ?? "neutral"}>{stageLabel(d.stage)}</Badge>
                        {d.tierData && (
                          <span className="text-xs text-ink-soft">
                            {d.tierData.label} ({d.tierData.discountPct}% off)
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-ink-soft">
                        {d.dateBs}
                        {d.quoteAmount != null && ` · quote ${formatNpr(d.quoteAmount)}`}
                        {d.expectedCloseDate && ` · expected ${new Date(d.expectedCloseDate).toLocaleDateString()}`}
                        {d.ownerStaff && ` · ${d.ownerStaff.name}`}
                      </div>
                      {d.notes && <p className="mt-1 text-sm text-ink-soft">{d.notes}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {primaryDeal ? (
                        <StatusActions size="sm" actions={dealActions(d)} onChange={(to) => onDealAction(d, to)} />
                      ) : (
                        <SecondaryActions actions={dealActions(d)} onChange={(to) => onDealAction(d, to)} />
                      )}
                      <Menu items={dealMenu(d)} label="More" />
                    </div>
                  </div>

                  <div className="border-b border-line p-4">
                    {d.quoteLines.length > 0 ? (
                      <DataTable label={`Quote lines for ${d.dealName}`} columns={quoteColumns()} rows={d.quoteLines} rowKey={(l) => l.id} />
                    ) : closed ? (
                      <p className="text-sm text-ink-soft">No quote lines were recorded.</p>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-ink-soft">No quote lines yet.</p>
                        <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => setQuoting(d)}>
                          Add quote lines
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="mb-2 text-[10px] uppercase tracking-wider text-ink-soft">Stage history (append-only)</div>
                    <ol className="space-y-1 text-sm">
                      {d.stageHistory.map((h) => (
                        <li key={h.id} className="flex flex-wrap items-center gap-2">
                          <span className="text-ink-soft">{h.fromStage ? `${stageLabel(h.fromStage)} →` : "Opened as"}</span>
                          <Badge tone={STAGE_TONE[h.toStage] ?? "neutral"}>{stageLabel(h.toStage)}</Badge>
                          <span className="text-xs text-ink-soft">
                            {new Date(h.createdAt).toLocaleString()} · {h.changedByStaff.name}
                          </span>
                          {h.note && <span className="text-xs text-ink-soft">— {h.note}</span>}
                        </li>
                      ))}
                    </ol>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="border border-line bg-bone">
          <div className="border-b border-line p-4 text-xs font-medium uppercase tracking-wider text-ink-soft">
            Payments ({account.payments.length})
          </div>
          {account.payments.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 p-4">
              <p className="text-sm text-ink-soft">Nothing received yet.</p>
              <Button size="sm" variant="secondary" onClick={() => setPaying(true)}>
                Record payment
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {account.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-2 p-4 text-sm">
                  <span className={p.amount < 0 ? "text-rakta" : ""}>{formatNpr(p.amount)}</span>
                  {p.amount < 0 && <Badge tone="danger">refund</Badge>}
                  {p.isAdvance && <Badge tone="gold">advance</Badge>}
                  {p.paymentMethod && <span className="text-xs text-ink-soft">{p.paymentMethod.label}</span>}
                  <span className="text-xs text-ink-soft">
                    {p.dateBs} · {p.recordedByStaff.name}
                  </span>
                  {p.reference && <span className="text-xs text-ink-soft">ref {p.reference}</span>}
                  {p.note && <span className="w-full text-xs text-ink-soft">{p.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-line bg-bone">
          <div className="border-b border-line p-4 text-xs font-medium uppercase tracking-wider text-ink-soft">
            Invoiced sales ({account.sales.length})
          </div>
          {account.sales.length === 0 ? (
            <div className="p-4 text-sm text-ink-soft">No sales booked to this account yet.</div>
          ) : (
            <ul className="divide-y divide-line">
              {account.sales.map((s) => (
                <li key={s.id} className="flex items-center gap-2 p-4 text-sm">
                  <Link href={`/sysuser/sales/${s.id}`} className="underline">
                    {s.status === "draft" ? "(draft)" : s.saleNo}
                  </Link>
                  <Badge tone={s.status === "confirmed" ? "success" : "muted"}>{s.status}</Badge>
                  <span className="ml-auto">{formatNpr(s.totalAmount)}</span>
                  <span className="text-xs text-ink-soft">{s.dateBs}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editing && (
        <AccountDrawer
          account={account}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
        />
      )}
      {paying && (
        <PaymentDrawer
          accountId={account.id}
          onClose={() => setPaying(false)}
          onSaved={() => {
            setPaying(false);
            reload();
          }}
        />
      )}
      {newDeal && (
        <NewDealDrawer
          accountId={account.id}
          onClose={() => setNewDeal(false)}
          onSaved={(id, name) => {
            setNewDeal(false);
            reload();
            toast.toast({
              title: `${name} opened at Contacted`,
              variant: "success",
              action: {
                label: "Add quote",
                onClick: () => setQuoting({ id, dealName: name, stage: "contacted", quoteAmount: null, expectedCloseDate: null, tierApplied: account.tier, dateBs: "", notes: null, ownerStaff: null, tierData: account.tierData, quoteLines: [], stageHistory: [] }),
              },
            });
          }}
        />
      )}
      {moving && (
        <MoveDealDrawer
          deal={moving.deal}
          initialStage={moving.initial}
          sales={account.sales}
          onClose={() => setMoving(null)}
          onSaved={() => {
            setMoving(null);
            reload();
          }}
        />
      )}
      {quoting && (
        <QuoteDrawer
          dealId={quoting.id}
          dealName={quoting.dealName}
          existing={quoting.quoteLines}
          tierLabel={quoting.tierData?.label ?? null}
          onClose={() => setQuoting(null)}
          onSaved={() => {
            setQuoting(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

export default function B2bAccountPage() {
  return (
    <Suspense>
      <AccountPage />
    </Suspense>
  );
}

// Same moves as StatusActions, but never a primary button (shared request: a `variant` prop on StatusActions).
function SecondaryActions({ actions, onChange }: { actions: StatusAction<string>[]; onChange: (to: string) => Promise<void> | void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const run = async (a: StatusAction<string>) => {
    if (a.danger) {
      const ok = await confirm({ title: a.confirmTitle ?? `${a.label}?`, description: a.confirmDescription, confirmLabel: a.label, cancelLabel: "Keep as is", variant: "danger" });
      if (!ok) return;
    }
    setBusy(a.to);
    try {
      await onChange(a.to);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((a) => (
        <Button key={a.to} size="sm" variant={a.danger ? "danger" : "secondary"} loading={busy === a.to} disabled={busy !== null && busy !== a.to} onClick={() => run(a)}>
          {a.label}
        </Button>
      ))}
    </div>
  );
}

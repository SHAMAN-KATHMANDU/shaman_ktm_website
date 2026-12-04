"use client";

import { Suspense, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useLoad } from "@/components/sysuser/use-load";
import { formatNpr } from "@/lib/format";
import { ACCOUNT_STATUSES, ACCOUNT_TYPES } from "./account-form";

interface AccountRow {
  id: string;
  companyName: string;
  contactPerson: string | null;
  phone: string | null;
  accountType: string;
  status: string;
  tier: number | null;
  tierData: { tier: number; label: string; discountPct: number } | null;
  ownerStaff: { id: string; name: string } | null;
  _count: { deals: number; payments: number };
  balance: { invoiced: number; paid: number; advances: number; outstanding: number };
}

const STATUS_TONE: Record<string, "neutral" | "gold" | "success" | "danger" | "muted"> = {
  prospect: "gold",
  active: "success",
  dormant: "muted",
  lost: "danger",
};

const DEFAULTS = { status: "all", type: "", tier: "", q: "", page: "1", size: "50" };

function WholesaleList() {
  const router = useRouter();
  const { state, set, clear } = useListState(DEFAULTS);
  const isFiltered = state.status !== "all" || !!state.type || !!state.tier || !!state.q;
  const page = Math.max(1, Number(state.page) || 1);
  const pageSize = Number(state.size) || 50;

  const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
  if (state.status !== "all") qs.set("status", state.status);
  if (state.type) qs.set("accountType", state.type);
  if (state.tier) qs.set("tier", state.tier);
  if (state.q) qs.set("q", state.q);
  const { data, loading, failed, reload } = useLoad<{ accounts: AccountRow[]; total: number }>(
    `/api/sysuser/b2b/accounts?${qs}`,
  );
  const tiers =
    useLoad<{ tiers: { tier: number; label: string; discountPct: number; commissionPct: number }[] }>(
      "/api/sysuser/b2b/tiers",
    ).data?.tiers ?? [];
  const rows = data?.accounts ?? [];
  const total = data?.total ?? 0;
  const totalOutstanding = rows.reduce((s, r) => s + r.balance.outstanding, 0);

  useScrollRestore(!loading);
  const onSearch = useCallback((q: string) => set({ q }), [set]);

  // Record pages link back to this list with its filters.
  const listQuery = (() => {
    const p = new URLSearchParams();
    for (const k of Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]) {
      if (state[k] !== DEFAULTS[k]) p.set(k, state[k]);
    }
    return p.toString();
  })();

  const tierOptions = [
    { value: "", label: "Any tier" },
    ...tiers.map((t) => ({ value: String(t.tier), label: t.label })),
  ];

  const columns: Column<AccountRow>[] = [
    {
      key: "company",
      header: "Account",
      mobile: "title",
      render: (r) => (
        <div>
          <div className="font-medium">{r.companyName}</div>
          <div className="text-xs font-normal text-ink-soft">
            {[r.contactPerson, r.phone].filter(Boolean).join(" · ") || "No contact yet"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      mobile: "badge",
      render: (r) => <Badge tone={STATUS_TONE[r.status] ?? "neutral"}><span className="capitalize">{r.status}</span></Badge>,
    },
    {
      key: "outstanding",
      header: "Owes",
      align: "right",
      render: (r) =>
        r.balance.outstanding === 0 ? (
          <span className="text-ink-soft">Settled</span>
        ) : r.balance.outstanding > 0 ? (
          <span className="font-medium text-metal-text">{formatNpr(r.balance.outstanding)}</span>
        ) : (
          <span className="text-accent-deep">{formatNpr(Math.abs(r.balance.outstanding))} in credit</span>
        ),
    },
    {
      key: "type",
      header: "Type",
      render: (r) => ACCOUNT_TYPES.find((t) => t.value === r.accountType)?.label ?? r.accountType,
    },
    {
      key: "tier",
      header: "Tier",
      render: (r) =>
        r.tierData ? (
          <span>
            {r.tierData.label}
            <span className="ml-1 text-xs text-ink-soft">({r.tierData.discountPct}% off)</span>
          </span>
        ) : (
          <span className="text-xs text-ink-soft">Not agreed</span>
        ),
    },
    { key: "deals", header: "Deals", align: "right", render: (r) => r._count.deals },
    {
      key: "invoiced",
      header: "Invoiced",
      align: "right",
      mobile: "hide",
      render: (r) => formatNpr(r.balance.invoiced),
    },
    {
      key: "paid",
      header: "Received",
      align: "right",
      mobile: "hide",
      render: (r) => (
        <span>
          {formatNpr(r.balance.paid)}
          {r.balance.advances !== 0 && (
            <span className="block text-[10px] text-ink-soft">incl. {formatNpr(r.balance.advances)} advance</span>
          )}
        </span>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      render: (r) => r.ownerStaff?.name ?? <span className="text-xs text-ink-soft">Unassigned</span>,
    },
  ];

  const newAccount = (variant: "primary" | "secondary") => (
    <Button variant={variant} icon={<Plus size={14} />} onClick={() => router.push("/sysuser/b2b/new")}>
      New account
    </Button>
  );

  return (
    <div>
      <PageHeader
        title="Wholesale"
        description="Trade accounts, their deals, and what each one still owes."
        actions={newAccount("primary")}
      />

      <Card>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-ink-soft">Outstanding on this page</div>
          <div className="font-display text-2xl">{formatNpr(totalOutstanding)}</div>
          <p className="mt-1 text-xs text-ink-soft">Sales booked to the account minus money received. Advances count as received.</p>
        </div>
      </Card>

      <div className="mt-6">
        <Tabs defaultValue="all" value={state.status} onValueChange={(v) => set({ status: v })}>
          <TabList>
            <Tab value="all">All</Tab>
            {ACCOUNT_STATUSES.map((s) => (
              <Tab key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </Tab>
            ))}
          </TabList>
        </Tabs>
      </div>

      <div className="mt-4">
        <ListToolbar
          search={<SearchInput value={state.q} onChange={onSearch} placeholder="Search company, contact or phone" />}
          filters={
            <>
              <FilterField label="Type">
                <Select
                  value={state.type}
                  onChange={(v) => set({ type: v })}
                  options={[{ value: "", label: "Any type" }, ...ACCOUNT_TYPES]}
                  aria-label="Type"
                />
              </FilterField>
              {tiers.length > 0 && (
                <FilterField label="Tier" wide>
                  {tierOptions.length <= 5 ? (
                    <SegmentedControl
                      aria-label="Tier"
                      value={state.tier}
                      onChange={(v) => set({ tier: v })}
                      options={tierOptions}
                    />
                  ) : (
                    <Select value={state.tier} onChange={(v) => set({ tier: v })} options={tierOptions} aria-label="Tier" />
                  )}
                </FilterField>
              )}
            </>
          }
          count={failed ? undefined : `${total} ${total === 1 ? "account" : "accounts"}`}
          onClear={isFiltered ? clear : null}
        />
      </div>

      {failed ? (
        <ErrorState
          title="Could not load trade accounts"
          description="The list did not load. Check your connection and try again."
          onRetry={reload}
        />
      ) : (
        <div>
          <DataTable
            label="Trade accounts"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            rowHref={(r) => `/sysuser/b2b/${r.id}${listQuery ? `?back=${encodeURIComponent(listQuery)}` : ""}`}
            loading={loading}
            empty={
              isFiltered ? (
                <EmptyState
                  icon={<Building2 size={20} />}
                  title="No trade accounts match these filters"
                  action={
                    <Button variant="secondary" onClick={clear}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Building2 size={20} />}
                  title="No trade accounts yet"
                  description="Add the first one, or turn a wholesale enquiry into an account."
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {newAccount("secondary")}
                      <Link href="/sysuser/crm?interest=wholesale_b2b" className="text-sm text-metal-text underline">
                        Find a wholesale lead in Leads
                      </Link>
                    </div>
                  }
                />
              )
            }
          />
          {total > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(p) => set({ page: String(p) })}
              onPageSizeChange={(s) => set({ size: String(s) })}
            />
          )}
        </div>
      )}

    </div>
  );
}

export default function WholesalePage() {
  return (
    <Suspense>
      <WholesaleList />
    </Suspense>
  );
}

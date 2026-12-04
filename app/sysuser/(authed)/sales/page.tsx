"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FilterField, ListToolbar } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { formatNpr } from "@/lib/format";
import { CHANNELS, PERIODS, STATUS_LABEL, STATUS_TONE, channelLabel, periodFrom } from "@/lib/sales/ui";

interface SaleRow {
  id: string;
  saleNo: string;
  channel: string;
  status: string;
  dateAd: string;
  dateBs: string;
  totalAmount: number;
  reversesSaleId: string | null;
  showroom: { key: string; name: string } | null;
  paymentMethod: { id: string; label: string } | null;
  enteredByStaff: { id: string; name: string } | null;
  staff: { role: string; staff: { id: string; name: string } }[];
  _count: { lines: number };
}

const PAGE_SIZES = [10, 25, 50, 100];
const DEFAULTS = { q: "", status: "all", channel: "", showroomKey: "", period: "all", page: "1", limit: "50" };

function SalesList() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, set, clear } = useListState(DEFAULTS);
  const page = Math.max(1, Number(state.page) || 1);
  const pageSize = PAGE_SIZES.includes(Number(state.limit)) ? Number(state.limit) : 50;
  // The page size is a view setting, not a filter.
  const isFiltered = !!(state.q || state.channel || state.showroomKey || state.status !== "all" || state.period !== "all");

  const [rows, setRows] = useState<SaleRow[]>([]);
  const [total, setTotal] = useState(0);
  const [netRevenue, setNetRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [showrooms, setShowrooms] = useState<{ key: string; name: string; active?: boolean }[]>([]);

  // The detail page's back link returns to this exact filtered view.
  const query = params.toString();
  useEffect(() => {
    try {
      sessionStorage.setItem("sk-list:sales", query);
    } catch {}
  }, [query]);

  const { q, status, channel, showroomKey, period } = state;
  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setFailed(false);
      const qs = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (status !== "all") qs.set("status", status);
      if (channel) qs.set("channel", channel);
      if (showroomKey) qs.set("showroomKey", showroomKey);
      if (q) qs.set("q", q);
      const from = periodFrom(period);
      if (from) qs.set("from", from);
      try {
        const res = await fetch(`/api/sysuser/sales?${qs}`, { signal });
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        setRows(j.sales ?? []);
        setTotal(j.total ?? 0);
        setNetRevenue(j.netRevenue ?? 0);
        setLoading(false);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setFailed(true);
        setLoading(false);
      }
    },
    [status, channel, showroomKey, q, period, page, pageSize],
  );

  useEffect(() => {
    const ac = new AbortController();
    // load() flips the loading flag before fetching: that is the skeleton.
    load(ac.signal);
    return () => ac.abort();
  }, [load]);

  useEffect(() => {
    fetch("/api/sysuser/showrooms")
      .then((r) => (r.ok ? r.json() : null))
      // Inactive outlets stay: a retired outlet's past sales can still be filtered.
      .then((j) => setShowrooms(j?.showrooms ?? []))
      .catch(() => setShowrooms([]));
  }, []);

  useScrollRestore(!loading && !failed);

  // The shared scroll restore loses the position when a record opens (Next
  // scrolls to the top first), so the list keeps its own copy per view.
  const scrollKey = `sk-sales-back:${query}`;
  const rememberScroll = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    try {
      sessionStorage.setItem(scrollKey, String(window.scrollY));
    } catch {}
  };
  const ready = !loading && !failed;
  useEffect(() => {
    if (!ready) return;
    let y = 0;
    try {
      y = Number(sessionStorage.getItem(scrollKey) ?? 0);
      sessionStorage.removeItem(scrollKey);
    } catch {}
    if (y > 0) window.requestAnimationFrame(() => window.scrollTo(0, y));
  }, [ready, scrollKey]);

  const outletOptions = [{ value: "", label: "All outlets" }, ...showrooms.map((s) => ({ value: s.key, label: s.name }))];

  const columns: Column<SaleRow>[] = [
    {
      key: "saleNo",
      header: "Sale",
      mobile: "title",
      render: (r) => (
        <div>
          <div className="font-medium">{r.status === "draft" ? "Draft" : r.saleNo}</div>
          <div className="text-xs font-normal text-ink-soft">
            {r.dateBs} · {r._count.lines} item{r._count.lines === 1 ? "" : "s"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      mobile: "badge",
      render: (r) => (
        <div className="flex flex-col items-start gap-1">
          <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{STATUS_LABEL[r.status] ?? r.status}</Badge>
          {r.reversesSaleId && <span className="text-[10px] uppercase tracking-wider text-ink-soft">reversal</span>}
        </div>
      ),
    },
    { key: "channel", header: "Channel", render: (r) => channelLabel(r.channel) },
    {
      key: "showroom",
      header: "Outlet",
      render: (r) => r.showroom?.name ?? <span className="text-xs text-ink-soft">None</span>,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      mobile: "badge",
      render: (r) => <span className={`tabular-nums ${r.totalAmount < 0 ? "text-rakta" : ""}`}>{formatNpr(r.totalAmount)}</span>,
    },
    {
      key: "payment",
      header: "Payment",
      mobile: "hide",
      render: (r) => r.paymentMethod?.label ?? <span className="text-xs text-ink-soft">None</span>,
    },
    {
      key: "who",
      header: "Recorded by",
      mobile: "hide",
      render: (r) => {
        const soldBy = r.staff.filter((s) => s.role === "sold_by").map((s) => s.staff.name).join(", ");
        return (
          <div className="text-xs text-ink-soft">
            {r.enteredByStaff?.name ?? "system"}
            {soldBy && <div>sold by {soldBy}</div>}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales"
        actions={
          <Button icon={<Plus size={14} />} onClick={() => router.push("/sysuser/sales/new")}>
            Record sale
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border border-line bg-bone px-4 py-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Net revenue, drafts excluded</div>
          <div className="font-display text-2xl tabular-nums">{loading && rows.length === 0 ? "…" : formatNpr(netRevenue)}</div>
        </div>
        <p className="text-xs text-ink-soft">Follows period, channel, outlet and search. A void keeps its month; its reversal subtracts it today.</p>
      </div>

      <Tabs defaultValue="all" value={status} onValueChange={(v) => set({ status: v })}>
        <TabList>
          <Tab value="all">All</Tab>
          <Tab value="draft">Drafts</Tab>
          <Tab value="confirmed">Confirmed</Tab>
          <Tab value="void">Void</Tab>
        </TabList>
      </Tabs>

      <div className="mt-4">
        <ListToolbar
          search={<SearchInput value={q} onChange={(v) => set({ q: v })} placeholder="Search sale no., item, lead or reference" />}
          filters={
            <>
              <FilterField label="Period" wide>
                <SegmentedControl size="sm" value={period} onChange={(v) => set({ period: v })} options={PERIODS} aria-label="Period" />
              </FilterField>
              <FilterField label="Channel" wide>
                <SegmentedControl
                  size="sm"
                  value={channel}
                  onChange={(v) => set({ channel: v })}
                  options={[{ value: "", label: "All" }, ...CHANNELS]}
                  aria-label="Channel"
                />
              </FilterField>
              <FilterField label="Outlet" wide>
                {outletOptions.length <= 5 ? (
                  <SegmentedControl size="sm" value={showroomKey} onChange={(v) => set({ showroomKey: v })} options={outletOptions} aria-label="Outlet" />
                ) : (
                  <Select value={showroomKey} onChange={(v) => set({ showroomKey: v })} options={outletOptions} aria-label="Outlet" />
                )}
              </FilterField>
            </>
          }
          count={failed || (loading && rows.length === 0) ? undefined : `${total} sale${total === 1 ? "" : "s"}`}
          onClear={isFiltered ? clear : null}
        />
      </div>

      {failed ? (
        <ErrorState title="Could not load sales" description="Check your connection and try again." onRetry={() => load()} />
      ) : (
        <div onClickCapture={rememberScroll}>
          <DataTable
            label="Sales"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            rowHref={(r) => `/sysuser/sales/${r.id}`}
            loading={loading}
            empty={
              isFiltered ? (
                <EmptyState
                  title="No sales match these filters"
                  description="Widen the period or clear a filter."
                  action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
                />
              ) : (
                <EmptyState
                  title="No sales yet"
                  description="Every sale you record lands here, on every channel."
                  action={<Button variant="secondary" onClick={() => router.push("/sysuser/sales/new")}>Record the first sale</Button>}
                />
              )
            }
          />
          {rows.length > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              pageSizes={PAGE_SIZES}
              total={total}
              onPageChange={(n) => set({ page: String(n) }, { resetPage: false })}
              onPageSizeChange={(n) => set({ limit: String(n) })}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function SalesPage() {
  return (
    <Suspense fallback={<SkeletonRows label="Loading sales" />}>
      <SalesList />
    </Suspense>
  );
}

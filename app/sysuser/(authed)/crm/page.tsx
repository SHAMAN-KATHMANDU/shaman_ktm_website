"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, ContactRound } from "lucide-react";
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
import { NewLeadDrawer, type Option } from "./new-lead-drawer";
import {
  INTERESTS,
  LIST_RETURN_KEY,
  STATUSES,
  STATUS_LABEL,
  STATUS_TONE,
  TERMINAL,
  fmtDay,
  interestLabel,
  nepalDate,
} from "./shared";

interface LeadRow {
  id: string;
  name: string;
  phone: string;
  phoneAlt: string | null;
  interest: string;
  status: string;
  followUpDate: string | null;
  createdAt: string;
  source: { id: string; label: string };
  assignedStaff: { id: string; name: string } | null;
  createdByStaff: { id: string; name: string };
  showroom: { key: string; name: string } | null;
  _count: { followups: number };
}

const DEFAULTS = { q: "", status: "all", interest: "", sourceId: "", due: "", page: "1", limit: "50" };

export default function CrmPage() {
  return (
    <Suspense
      fallback={
        <div>
          <PageHeader title="Leads" />
          <SkeletonRows label="Loading leads" />
        </div>
      }
    >
      <Leads />
    </Suspense>
  );
}

function Leads() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, set, clear } = useListState(DEFAULTS);
  // Page size is a view setting, not a filter.
  const isFiltered = (Object.keys(DEFAULTS) as (keyof typeof DEFAULTS)[]).some(
    (k) => k !== "page" && k !== "limit" && state[k] !== DEFAULTS[k],
  );
  const page = Math.max(1, Number(state.page) || 1);
  const limit = Number(state.limit) || 50;

  const [rows, setRows] = useState<LeadRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const [sources, setSources] = useState<Option[]>([]);
  const [staff, setStaff] = useState<Option[]>([]);
  const [showrooms, setShowrooms] = useState<Option[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (state.status !== "all") qs.set("status", state.status);
    if (state.interest) qs.set("interest", state.interest);
    if (state.sourceId) qs.set("sourceId", state.sourceId);
    if (state.q) qs.set("q", state.q);
    if (state.due === "1") qs.set("due", "1");
    try {
      const res = await fetch(`/api/sysuser/crm?${qs}`);
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      setRows(j.leads ?? []);
      setCounts(j.counts ?? {});
      setTotal(j.total ?? 0);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [state.status, state.interest, state.sourceId, state.q, state.due, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useScrollRestore(!loading && !failed);

  // Local workaround: the shared hook's saved position is overwritten with 0 when Next scrolls the
  // opened lead to the top, so remember the position at the moment a row is opened and restore it.
  const rowScrollKey = `sk-crm-row-scroll:${params.toString()}`;
  const rememberScroll = () => {
    try {
      sessionStorage.setItem(rowScrollKey, String(window.scrollY));
    } catch {}
  };
  useEffect(() => {
    if (loading || failed) return;
    try {
      const y = Number(sessionStorage.getItem(rowScrollKey) ?? 0);
      sessionStorage.removeItem(rowScrollKey);
      if (y > 0) window.requestAnimationFrame(() => window.scrollTo(0, y));
    } catch {}
  }, [loading, failed, rowScrollKey]);

  // Lookups for the filters and the New lead drawer.
  useEffect(() => {
    const get = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    get("/api/sysuser/lead-sources").then((j) =>
      setSources((j?.leadSources ?? []).map((s: { id: string; label: string }) => ({ value: s.id, label: s.label }))),
    );
    get("/api/sysuser/staff?active=1").then((j) =>
      setStaff((j?.staff ?? []).map((s: { id: string; name: string }) => ({ value: s.id, label: s.name }))),
    );
    get("/api/sysuser/showrooms").then((j) =>
      setShowrooms((j?.showrooms ?? []).map((s: { key: string; name: string }) => ({ value: s.key, label: s.name }))),
    );
  }, []);

  // ?new=1 opens the drawer, then leaves the URL so Back does not reopen it.
  const wantsNew = params.get("new") === "1";
  useEffect(() => {
    if (!wantsNew) return;
    setDrawerOpen(true);
    const next = new URLSearchParams(params.toString());
    next.delete("new");
    const qs = next.toString();
    router.replace(qs ? `/sysuser/crm?${qs}` : "/sysuser/crm", { scroll: false });
  }, [wantsNew, params, router]);

  // The lead page's back link returns to this exact list.
  const listQuery = params.toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(LIST_RETURN_KEY, listQuery);
    } catch {}
  }, [listQuery]);

  const totalAll = STATUSES.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const today = nepalDate(new Date().toISOString()) ?? ""; // the API's "due" day is Nepal's

  const columns: Column<LeadRow>[] = [
    {
      key: "name",
      header: "Lead",
      mobile: "title",
      render: (r) => (
        <>
          <div className="font-medium">{r.name}</div>
          <div className="text-xs font-normal text-ink-soft">
            {r.phone}
            {r.phoneAlt ? ` · ${r.phoneAlt}` : ""}
          </div>
        </>
      ),
    },
    {
      key: "status",
      header: "Status",
      mobile: "badge",
      render: (r) => (
        <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{STATUS_LABEL[r.status] ?? r.status}</Badge>
      ),
    },
    { key: "interest", header: "Interest", render: (r) => interestLabel(r.interest) },
    { key: "source", header: "Source", mobile: "hide", render: (r) => r.source.label },
    {
      key: "showroom",
      header: "Outlet",
      mobile: "hide",
      render: (r) => r.showroom?.name ?? <span className="text-xs text-ink-soft">—</span>,
    },
    {
      key: "assigned",
      header: "Assigned",
      render: (r) => r.assignedStaff?.name ?? <span className="text-xs text-ink-soft">Unassigned</span>,
    },
    {
      key: "followUp",
      header: "Follow-up",
      render: (r) => {
        if (!r.followUpDate) return <span className="text-xs text-ink-soft">—</span>;
        const due = !TERMINAL.includes(r.status) && (nepalDate(r.followUpDate) ?? "") <= today;
        return <span className={due ? "font-medium text-rakta" : ""}>{fmtDay(r.followUpDate)}</span>;
      },
    },
    {
      key: "followups",
      header: "Logged",
      align: "right",
      mobile: "hide",
      render: (r) => r._count.followups,
    },
    {
      key: "createdAt",
      header: "Recorded",
      mobile: "hide",
      render: (r) => (
        <div className="text-xs text-ink-soft">
          {fmtDay(r.createdAt)}
          <div>by {r.createdByStaff.name}</div>
        </div>
      ),
    },
  ];

  const newLeadButton = (
    <Button icon={<Plus size={14} />} onClick={() => setDrawerOpen(true)}>
      New lead
    </Button>
  );

  return (
    <div className="space-y-6" onClickCapture={rememberScroll}>
      <PageHeader title="Leads" actions={newLeadButton} />

      <div className="space-y-4">
        <Tabs
          defaultValue="all"
          value={state.status}
          onValueChange={(v) => set({ status: v })}
        >
          <TabList>
            <Tab value="all">All ({totalAll})</Tab>
            {STATUSES.map((s) => (
              <Tab key={s} value={s}>
                {STATUS_LABEL[s]} ({counts[s] ?? 0})
              </Tab>
            ))}
          </TabList>
        </Tabs>

        <ListToolbar
          search={
            <SearchInput
              value={state.q}
              onChange={(q) => set({ q })}
              placeholder="Search name or phone"
            />
          }
          filters={
            <>
              <FilterField label="Interest">
                <SegmentedControl
                  aria-label="Interest"
                  value={state.interest}
                  onChange={(v) => set({ interest: v })}
                  options={[{ value: "", label: "Any" }, ...INTERESTS]}
                />
              </FilterField>
              <FilterField label="Source">
                <Select
                  aria-label="Source"
                  value={state.sourceId}
                  onChange={(v) => set({ sourceId: v })}
                  options={[{ value: "", label: "Any source" }, ...sources]}
                />
              </FilterField>
              <FilterField label="Follow-up">
                <SegmentedControl
                  aria-label="Follow-up"
                  value={state.due === "1" ? "due" : ""}
                  onChange={(v) => set({ due: v === "due" ? "1" : "" })}
                  options={[
                    { value: "", label: "Any" },
                    { value: "due", label: "Due today or earlier" },
                  ]}
                />
              </FilterField>
            </>
          }
          count={loading || failed ? undefined : `${total} ${total === 1 ? "lead" : "leads"}`}
          onClear={isFiltered ? clear : null}
        />

        {failed ? (
          <ErrorState
            title="Could not load leads"
            description="Check your connection and try again."
            onRetry={load}
          />
        ) : (
          <>
            <DataTable
              label="Leads"
              columns={columns}
              rows={rows}
              rowKey={(r) => r.id}
              rowHref={(r) => `/sysuser/crm/${r.id}`}
              loading={loading}
              empty={
                isFiltered ? (
                  <EmptyState
                    icon={<ContactRound size={20} />}
                    title="No leads match these filters"
                    description="Try another status or search, or clear the filters."
                    action={
                      <Button variant="secondary" onClick={clear}>
                        Clear filters
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={<ContactRound size={20} />}
                    title="No leads yet"
                    description="Every enquiry from WhatsApp, a call or the counter is one lead."
                    action={newLeadButton}
                  />
                )
              }
            />
            {rows.length > 0 && (
              <Pagination
                page={page}
                pageSize={limit}
                total={total}
                onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
                onPageSizeChange={(n) => set({ limit: String(n) })}
              />
            )}
          </>
        )}
      </div>

      <NewLeadDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={load}
        sources={sources}
        staff={staff}
        showrooms={showrooms}
      />
    </div>
  );
}

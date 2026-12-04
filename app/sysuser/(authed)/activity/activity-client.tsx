"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { History } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Button } from "@/components/ui/button";
import { FilterField, ListToolbar } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Select } from "@/components/ui/select";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { readApiError } from "@/components/sysuser/people-api";

interface Entry {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string | null;
  summary: string | null;
  createdAt: string;
}

const PAGE_SIZE = 50;
const ACTIONS = [
  "create",
  "update",
  "delete",
  "publish",
  "unpublish",
  "login",
  "logout",
  "login_failed",
  "change_password",
  "upload",
  "export",
  "bulk_update",
];
const ACTION_OPTIONS = [{ value: "", label: "All actions" }, ...ACTIONS.map((a) => ({ value: a, label: a.replace(/_/g, " ") }))];

function tone(action: string): "neutral" | "success" | "danger" | "gold" {
  if (action === "create" || action === "publish") return "success";
  if (action === "delete" || action === "login_failed") return "danger";
  if (action === "feature") return "gold";
  return "neutral";
}

function ActivityPage() {
  const { state, set, clear, isFiltered } = useListState({ q: "", action: "", page: "1" });
  const page = Math.max(1, Number(state.page) || 1);
  const [rows, setRows] = useState<Entry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String((page - 1) * PAGE_SIZE) });
      if (state.q) qs.set("q", state.q);
      if (state.action) qs.set("action", state.action);
      const res = await fetch(`/api/sysuser/activity?${qs}`);
      if (!res.ok) throw new Error((await readApiError(res, "")).message || `Request failed (${res.status})`);
      const j = await res.json();
      if (id !== reqId.current) return;
      setRows(j.entries ?? []);
      setTotal(j.total ?? (j.entries ?? []).length);
      // A deep link past the last page lands on the last one, not on an empty list.
      if (page > 1 && (j.total ?? 0) > 0 && (j.entries ?? []).length === 0)
        set({ page: String(Math.ceil(j.total / PAGE_SIZE)) });
    } catch (e) {
      if (id === reqId.current) setError(e instanceof Error && e.message ? e.message : "Check your connection and try again.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [page, state.q, state.action, set]);

  useEffect(() => {
    load();
  }, [load]);

  useScrollRestore(!loading);

  const setQ = useCallback((q: string) => set({ q }), [set]);

  const columns: Column<Entry>[] = [
    {
      key: "when",
      header: "When",
      mobile: "meta",
      render: (e) => <span className="whitespace-nowrap text-xs">{new Date(e.createdAt).toLocaleString()}</span>,
    },
    { key: "actor", header: "Who", mobile: "title", render: (e) => e.actor },
    { key: "action", header: "Action", mobile: "badge", render: (e) => <Badge tone={tone(e.action)}>{e.action.replace(/_/g, " ")}</Badge> },
    { key: "entity", header: "What", render: (e) => e.entity },
    { key: "summary", header: "Details", render: (e) => e.summary ?? <span className="text-xs text-ink-soft">—</span> },
  ];

  const body = () => {
    if (error) return <ErrorState title="Could not load the activity log" description={error} onRetry={load} />;
    if (loading) return <SkeletonRows label="Loading the activity log" />;
    if (rows.length === 0)
      return isFiltered ? (
        <EmptyState
          icon={<History size={20} />}
          title="Nothing matches"
          description="No activity fits this search."
          action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <EmptyState
          icon={<History size={20} />}
          title="No activity yet"
          description="Edits to products, posts, pages and logins show up here."
        />
      );
    return (
      <>
        <DataTable columns={columns} rows={rows} rowKey={(e) => e.id} label="Activity log" />
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={(p) => set({ page: String(p) })} />
      </>
    );
  };

  return (
    <div>
      <PageHeader title="Activity log" />
      <ListToolbar
        search={<SearchInput value={state.q} onChange={setQ} placeholder="Search who, what or details" aria-label="Search the activity log" />}
        filters={
          <FilterField label="Action">
            <Select
              value={state.action}
              onChange={(v) => set({ action: v })}
              options={ACTION_OPTIONS}
              aria-label="Action"
            />
          </FilterField>
        }
        count={!loading && !error ? `${total} ${total === 1 ? "entry" : "entries"}` : undefined}
        onClear={isFiltered ? clear : null}
      />
      {body()}
    </div>
  );
}

export default function ActivityClient() {
  return (
    <Suspense>
      <ActivityPage />
    </Suspense>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Wrench } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { slugifyLite } from "@/components/ui/slug-input";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { readApiError } from "@/components/sysuser/web-form-errors";

// The whole row as the server sends it. Reorder writes it back unchanged
// (apart from position), so no field, Nepali ones included, is lost.
type Service = {
  slug: string;
  name: string;
  element: string;
  duration: string;
  pricePerSession: number;
  summary: string;
  position: number;
} & Record<string, unknown>;

const LIST_URL_KEY = "sk-services-list";

export default function ServicesPage() {
  return (
    <Suspense>
      <ServicesList />
    </Suspense>
  );
}

function ServicesList() {
  const router = useRouter();
  const toast = useToast();
  const { state, set, clear, isFiltered } = useListState({ q: "", page: "1", limit: "25" });
  const [rows, setRows] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  // The prompt's Enter keypress re-activates "New service" once focus returns to it;
  // ignore a create() that starts right after the last prompt closed.
  const promptClosedAt = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/services");
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { services?: Service[] };
      setRows(j.services ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);

  // The record page's back link returns to this search and page.
  const search = useSearchParams().toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(LIST_URL_KEY, search);
    } catch {}
  }, [search]);

  // Same order the website uses: position, then name.
  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
    [rows],
  );

  const q = state.q.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? sorted.filter((r) =>
            [r.name, r.slug, r.summary].some((v) => String(v ?? "").toLowerCase().includes(q)),
          )
        : sorted,
    [sorted, q],
  );
  const pageSize = [10, 25, 50, 100].includes(Number(state.limit)) ? Number(state.limit) : 25;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const put = async (row: Service) => {
    const res = await fetch(`/api/sysuser/services/${row.slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(row),
    });
    return res.ok;
  };

  const move = async (slug: string, dir: -1 | 1) => {
    const i = sorted.findIndex((r) => r.slug === slug);
    const j = i + dir;
    if (busy || i < 0 || j < 0 || j >= sorted.length) return;
    const a = sorted[i]!;
    const b = sorted[j]!;
    let changed: Service[];
    if (a.position !== b.position) {
      changed = [
        { ...a, position: b.position },
        { ...b, position: a.position },
      ];
    } else {
      // Equal positions: swapping them would change nothing, so number the list.
      const order = [...sorted];
      [order[i], order[j]] = [b, a];
      changed = order
        .map((r, idx) => ({ ...r, position: idx }))
        .filter((r) => sorted.find((o) => o.slug === r.slug)!.position !== r.position);
    }
    setRows((cur) => cur.map((r) => changed.find((c) => c.slug === r.slug) ?? r));
    setBusy(true);
    const ok = (await Promise.all(changed.map(put))).every(Boolean);
    setBusy(false);
    if (ok) toast.success("Order saved");
    else {
      toast.error("Could not save the new order");
      void load();
    }
  };

  const create = async () => {
    if (Date.now() - promptClosedAt.current < 500) return;
    const name = await askPrompt({
      title: "New service",
      label: "Name",
      placeholder: "e.g. Tibetan Bowl Therapy",
      confirmLabel: "Create",
      validate: (v) => (v.trim() ? null : "Name is required"),
    });
    promptClosedAt.current = Date.now();
    if (!name) return;
    const res = await fetch("/api/sysuser/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: slugifyLite(name),
        name: name.trim(),
        element: "metal",
        duration: "60 min",
        pricePerSession: 0,
        summary: "",
        whatToExpect: [],
        relatedProductSlugs: [],
        position: sorted.length ? Math.max(...sorted.map((r) => r.position)) + 1 : 0,
      }),
    });
    if (!res.ok) {
      const err = await readApiError(res, "Could not create the service");
      toast.error("Create failed", err.fields.slug ?? err.message);
      return;
    }
    const j = (await res.json()) as { service?: { slug?: string } };
    if (j.service?.slug) router.push(`/sysuser/services/${j.service.slug}`);
    else void load();
  };

  const sortable = !q && !busy;
  const columns: Column<Service>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (s) => (
        <div>
          <div className="font-medium text-ink">{s.name}</div>
          <div className="text-xs font-normal text-ink-soft">{s.slug}</div>
        </div>
      ),
    },
    {
      key: "element",
      header: "Element",
      mobile: "badge",
      render: (s) => <Badge tone="neutral" className="capitalize">{s.element}</Badge>,
    },
    { key: "duration", header: "Duration", render: (s) => s.duration || "–" },
    {
      key: "price",
      header: "Price",
      render: (s) => `NPR ${s.pricePerSession.toLocaleString("en-US")}`,
    },
    {
      key: "order",
      header: "Order",
      width: "7rem",
      render: (s) => {
        const i = sorted.findIndex((r) => r.slug === s.slug);
        return (
          <div className="flex items-center">
            <IconButton
              label={`Move ${s.name} up`}
              icon={<ArrowUp size={14} />}
              disabled={!sortable || i <= 0}
              onClick={() => void move(s.slug, -1)}
            />
            <IconButton
              label={`Move ${s.name} down`}
              icon={<ArrowDown size={14} />}
              disabled={!sortable || i >= sorted.length - 1}
              onClick={() => void move(s.slug, 1)}
            />
          </div>
        );
      },
    },
  ];

  const empty = isFiltered ? (
    <EmptyState
      title="No services match"
      description="Nothing matches that search."
      action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
    />
  ) : (
    <EmptyState
      icon={<Wrench size={20} />}
      title="No services yet"
      description="Services are the energy sessions shown on the website. Add the first one."
      action={<Button icon={<Plus size={14} />} onClick={() => void create()}>New service</Button>}
    />
  );

  return (
    <div>
      <PageHeader
        title="Services"
        actions={
          rows.length > 0 && (
            <Button icon={<Plus size={14} />} onClick={() => void create()}>
              New service
            </Button>
          )
        }
      />

      {failed ? (
        <ErrorState title="Could not load services" onRetry={() => void load()} />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchInput
                value={state.q}
                onChange={(v) => set({ q: v })}
                placeholder="Search by name, slug or summary"
              />
            }
            count={!loading && rows.length > 0 ? `${filtered.length} of ${rows.length} services` : undefined}
            onClear={isFiltered ? clear : null}
          />
          <DataTable
            label="Services"
            columns={columns}
            rows={paged}
            rowKey={(s) => s.slug}
            rowHref={(s) => `/sysuser/services/${s.slug}`}
            loading={loading}
            empty={empty}
          />
          {filtered.length > 10 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              onPageSizeChange={(n) => set({ limit: String(n) })}
            />
          )}
        </>
      )}
    </div>
  );
}

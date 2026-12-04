"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Package, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { SearchInput } from "@/components/ui/search-input";
import { slugifyLite } from "@/components/ui/slug-input";
import { useToast } from "@/components/ui/toast";
import { useRememberListQuery } from "@/components/sysuser/list-return";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";

interface Row {
  id: string;
  slug: string;
  title: string;
  price: number;
  items: { quantity?: number; product: { name: string } }[];
}

const PAGE_SIZE = 25;

export default function BundlesPage() {
  return (
    <Suspense fallback={null}>
      <Bundles />
    </Suspense>
  );
}

function Bundles() {
  const toast = useToast();
  const router = useRouter();
  const { state, set, clear, isFiltered } = useListState({ q: "", page: "1" });
  const page = Math.max(1, Number(state.page) || 1);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/bundles");
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      setRows(j.bundles ?? []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);
  useRememberListQuery();

  const q = state.q.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? rows.filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.slug.toLowerCase().includes(q) ||
              c.items.some((i) => i.product.name.toLowerCase().includes(q)),
          )
        : rows,
    [rows, q],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const effectivePage = Math.min(page, totalPages);
  const paged = filtered.slice((effectivePage - 1) * PAGE_SIZE, effectivePage * PAGE_SIZE);

  const create = async () => {
    const title = await askPrompt({
      title: "New bundle",
      label: "Title",
      placeholder: "e.g. Singing bowls",
      confirmLabel: "Create and open",
      validate: (v) =>
        !v.trim()
          ? "Title is required"
          : !slugifyLite(v)
            ? "Use at least one letter or number (a-z, 0-9)."
            : rows.some((r) => r.slug === slugifyLite(v))
              ? "A bundle with this name already exists. Use another name."
              : null,
    });
    if (!title) return;
    const res = await fetch("/api/sysuser/bundles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: slugifyLite(title), title: title.trim(), price: 0, items: [] }),
    });
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { message?: string } | null;
      toast.error("Could not create the bundle", j?.message ?? "Check the title is not already used.");
      return;
    }
    const j = await res.json();
    router.push(`/sysuser/bundles/${j.bundle.id}`);
  };

  const columns: Column<Row>[] = [
    {
      key: "title",
      header: "Bundle",
      mobile: "title",
      render: (c) => (
        <span className="block min-w-0">
          <span className="block truncate text-ink">{c.title}</span>
          <span className="block truncate text-xs font-normal text-ink-soft">{c.slug}</span>
        </span>
      ),
    },
    {
      key: "price",
      header: "Price",
      mobile: "badge",
      width: "9rem",
      align: "right",
      render: (c) => <span className="tabular-nums">NPR {c.price.toLocaleString()}</span>,
    },
    {
      key: "items",
      header: "Contains",
      render: (c) => (
        <span className="block max-w-md truncate text-xs text-ink-soft">
          {c.items.map((i) => i.product.name).join(" · ") || "No products yet"}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Bundles"
        actions={
          <Button icon={<Plus size={14} />} onClick={() => void create()}>
            New bundle
          </Button>
        }
      />
      <ListToolbar
        search={
          <SearchInput
            value={state.q}
            onChange={(v) => set({ q: v })}
            placeholder="Search by title, slug or product name…"
          />
        }
        count={!loading && !failed ? `${filtered.length} ${filtered.length === 1 ? "bundle" : "bundles"}` : undefined}
        onClear={isFiltered ? clear : null}
      />
      {failed ? (
        <ErrorState title="Could not load the bundles" onRetry={() => void load()} />
      ) : (
        <>
          <DataTable
            label="Bundles"
            columns={columns}
            rows={paged}
            rowKey={(c) => c.id}
            rowHref={(c) => `/sysuser/bundles/${c.id}`}
            loading={loading}
            empty={
              isFiltered ? (
                <EmptyState
                  icon={<Package size={20} />}
                  title="No bundles match"
                  description="Try another word, or use Clear filters above."
                />
              ) : (
                <EmptyState
                  icon={<Package size={20} />}
                  title="No bundles yet"
                  description="A bundle sells several products together at one price."
                  action={<Button variant="secondary" onClick={() => void create()}>New bundle</Button>}
                />
              )
            }
          />
          {filtered.length > PAGE_SIZE && (
            <Pagination
              page={effectivePage}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
            />
          )}
        </>
      )}
    </div>
  );
}

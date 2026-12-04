"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { slugifyLite } from "@/components/ui/slug-input";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { apiErrorMessage } from "@/lib/sysuser/api-error";

interface PageRow {
  slug: string;
  title: string;
  updatedAt: string;
}

// The editor's back link reads this, so "Pages" returns to the same search.
const LIST_QUERY_KEY = "sk-pages-list";

export default function PagesListPage() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const { state, set } = useListState({ q: "", page: "1", size: "25" });
  const [rows, setRows] = useState<PageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/pages");
      if (!res.ok) throw new Error("pages");
      setRows(((await res.json()) as { pages?: PageRow[] }).pages ?? []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading && !failed);

  const qs = params.toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(LIST_QUERY_KEY, qs);
    } catch {}
  }, [qs]);

  const pageSize = Number(state.size) || 25;
  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    return q ? rows.filter((r) => r.title.toLowerCase().includes(q) || r.slug.includes(q)) : rows;
  }, [rows, state.q]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const create = async () => {
    const title = await askPrompt({
      title: "New page",
      label: "Title",
      placeholder: "e.g. Shipping and returns",
      description: "The web address is made from the title. You can change it in the editor.",
      confirmLabel: "Create",
      validate: (v) => (v ? null : "Title is required"),
    });
    if (!title) return;
    const taken = new Set(rows.map((r) => r.slug));
    const base = slugifyLite(title) || `page-${Date.now().toString(36)}`;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const res = await fetch("/api/sysuser/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, title, bodyMarkdown: "" }),
    });
    if (!res.ok) {
      toast.error("Could not create the page", await apiErrorMessage(res, "Try again."));
      return;
    }
    router.push(`/sysuser/pages/${slug}`);
  };

  const newButton = (
    <Button onClick={create} icon={<Plus size={12} />}>
      New page
    </Button>
  );

  const columns: Column<PageRow>[] = [
    {
      key: "title",
      header: "Page",
      mobile: "title",
      render: (p) => (
        <>
          <div className="text-metal-text">{p.title}</div>
          <div className="font-mono text-[10px] text-ink-soft">/pages/{p.slug}</div>
        </>
      ),
    },
    {
      key: "updatedAt",
      header: "Updated",
      width: "160px",
      render: (p) => <span className="text-xs text-ink-soft">{new Date(p.updatedAt).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div>
      <PageHeader title="Pages" actions={newButton} />

      {failed ? (
        <ErrorState title="Could not load pages" onRetry={load} />
      ) : (
        <>
          {rows.length > 0 && (
            <ListToolbar
              search={
                <SearchInput
                  value={state.q}
                  onChange={(q) => set({ q })}
                  placeholder="Search by title or address…"
                  aria-label="Search pages"
                />
              }
              count={!loading ? `${filtered.length} page${filtered.length === 1 ? "" : "s"}` : undefined}
              onClear={state.q ? () => set({ q: "" }) : null}
            />
          )}
          <DataTable
            label="Pages"
            columns={columns}
            rows={paged}
            rowKey={(p) => p.slug}
            rowHref={(p) => `/sysuser/pages/${p.slug}`}
            loading={loading}
            empty={
              state.q ? (
                <EmptyState
                  icon={<FileText size={20} />}
                  title="No pages match"
                  description="Nothing fits this search."
                  action={
                    <Button variant="secondary" onClick={() => set({ q: "" })}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<FileText size={20} />}
                  title="No pages yet"
                  description="Pages such as About, Privacy and Terms live at /pages/<address>."
                  action={newButton}
                />
              )
            }
          />
          {!loading && filtered.length > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              onPageSizeChange={(s) => set({ size: String(s) })}
            />
          )}
        </>
      )}
    </div>
  );
}

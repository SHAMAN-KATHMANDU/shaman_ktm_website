"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Tag, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Menu } from "@/components/ui/menu";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { confirm } from "@/components/ui/confirm";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { BlogTabs } from "../blog-tabs";

interface Row {
  name: string;
  postCount: number;
}

export default function BlogTagsPage() {
  const toast = useToast();
  const { state, set } = useListState({ q: "", page: "1", size: "25" });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/blog/tags");
      if (!res.ok) throw new Error("tags");
      setRows(((await res.json()) as { tags?: Row[] }).tags ?? []);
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

  const pageSize = Number(state.size) || 25;
  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    return q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
  }, [rows, state.q]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const rename = async (r: Row) => {
    const next = await askPrompt({
      title: `Rename tag "${r.name}"`,
      description: "Renaming to a tag that already exists merges the two.",
      label: "New name",
      initial: r.name,
      confirmLabel: "Rename",
      validate: (v) => (v ? null : "Name is required"),
    });
    if (!next || next === r.name) return;
    const res = await fetch("/api/sysuser/blog/tags", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: r.name, to: next }),
    });
    if (!res.ok) {
      toast.error("Could not rename the tag", await apiErrorMessage(res, "Try again."));
      return;
    }
    const j = (await res.json()) as { updated: number };
    toast.success(`Renamed to "${next}"`, `${j.updated} post${j.updated === 1 ? "" : "s"} updated.`);
    void load();
  };

  const remove = async (r: Row) => {
    const ok = await confirm({
      title: `Delete tag "${r.name}"?`,
      description: `It is removed from ${r.postCount} post${r.postCount === 1 ? "" : "s"}. The posts stay.`,
      variant: "danger",
      confirmLabel: "Delete tag",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/blog/tags/${encodeURIComponent(r.name)}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete the tag", await apiErrorMessage(res, "Try again."));
      return;
    }
    toast.success("Tag deleted", r.name);
    void load();
  };

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Tag",
      mobile: "title",
      render: (r) => <span className="font-mono text-sm text-metal-text">{r.name}</span>,
    },
    {
      key: "posts",
      header: "Posts",
      width: "120px",
      render: (r) => `${r.postCount} post${r.postCount === 1 ? "" : "s"}`,
    },
    {
      key: "actions",
      header: "",
      width: "70px",
      align: "right",
      mobile: "badge",
      render: (r) => (
        <Menu
          iconOnly
          label={`More for tag ${r.name}`}
          items={[
            { label: "Rename…", icon: <Pencil size={12} />, onSelect: () => rename(r) },
            { label: "Delete tag…", icon: <Trash2 size={12} />, danger: true, onSelect: () => remove(r) },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Blog" />
      <BlogTabs />

      {failed ? (
        <ErrorState title="Could not load tags" onRetry={load} />
      ) : (
        <>
          {rows.length > 0 && (
            <ListToolbar
              search={
                <SearchInput
                  value={state.q}
                  onChange={(q) => set({ q })}
                  placeholder="Search tags…"
                  aria-label="Search tags"
                />
              }
              count={!loading ? `${filtered.length} tag${filtered.length === 1 ? "" : "s"}` : undefined}
              onClear={state.q ? () => set({ q: "" }) : null}
            />
          )}
          <DataTable
            label="Blog tags"
            columns={columns}
            rows={paged}
            rowKey={(r) => r.name}
            rowHref={(r) => `/sysuser/blog?tag=${encodeURIComponent(r.name)}`}
            loading={loading}
            empty={
              state.q ? (
                <EmptyState
                  icon={<Tag size={20} />}
                  title="No tags match"
                  description="Nothing fits this search."
                  action={
                    <Button variant="secondary" onClick={() => set({ q: "" })}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Tag size={20} />}
                  title="No tags yet"
                  description="Add tags in the Details tab of any post and they will be listed here."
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

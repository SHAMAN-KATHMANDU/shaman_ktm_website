"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Tag } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { IconButton } from "@/components/ui/icon-button";
import { Drawer } from "@/components/ui/drawer";
import { Field, TextInput } from "@/components/ui/field";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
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

  const [edit, setEdit] = useState<{ row: Row; name: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const rename = async () => {
    if (!edit) return;
    const next = edit.name.trim();
    if (!next) return;
    if (next === edit.row.name) return setEdit(null);
    setSaving(true);
    const res = await fetch("/api/sysuser/blog/tags", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: edit.row.name, to: next }),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error("Could not rename the tag", await apiErrorMessage(res, "Try again."));
      return;
    }
    const j = (await res.json()) as { updated: number };
    toast.success(`Renamed to "${next}"`, `${j.updated} post${j.updated === 1 ? "" : "s"} updated.`);
    setEdit(null);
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
    setEdit(null);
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
        <IconButton
          icon={<Pencil size={14} />}
          label={`Edit tag ${r.name}`}
          onClick={() => setEdit({ row: r, name: r.name })}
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
      <Drawer
        open={!!edit}
        onOpenChange={(v) => (v ? undefined : setEdit(null))}
        title="Edit tag"
        width="md"
        footer={
          <>
            <Button variant="danger" className="mr-auto" onClick={() => edit && void remove(edit.row)}>
              Delete tag
            </Button>
            <Button variant="secondary" onClick={() => setEdit(null)}>
              Cancel
            </Button>
            <Button onClick={() => void rename()} loading={saving}>
              Rename
            </Button>
          </>
        }
      >
        {edit && (
          <Field label="Name" hint="Renaming to a tag that already exists merges the two.">
            <TextInput
              value={edit.name}
              onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") void rename();
              }}
            />
          </Field>
        )}
      </Drawer>
    </div>
  );
}

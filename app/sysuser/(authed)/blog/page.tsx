"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Newspaper, Plus, Star } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column, type SortState } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import { useToast } from "@/components/ui/toast";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { slugifyLite } from "@/components/ui/slug-input";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { BlogTabs } from "./blog-tabs";

interface PostRow {
  id: string;
  slug: string;
  title: string;
  status: string;
  isFeatured: boolean;
  tags: string[];
  categorySlug: string | null;
  updatedAt: string;
  category: { name: string } | null;
}
interface CategoryRow {
  slug: string;
  name: string;
}

// The editor's back link reads this, so "Blog" returns to the same filters.
const BLOG_LIST_QUERY_KEY = "sk-blog-list";

export default function BlogListPage() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const { state, set } = useListState({
    q: "",
    status: "all",
    category: "all",
    tag: "",
    sort: "updatedAt:desc",
    page: "1",
    size: "25",
  });
  const [rows, setRows] = useState<PostRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [pr, cr] = await Promise.all([
        fetch("/api/sysuser/blog/posts"),
        fetch("/api/sysuser/blog/categories"),
      ]);
      if (!pr.ok) throw new Error("posts");
      setRows(((await pr.json()) as { posts?: PostRow[] }).posts ?? []);
      setCategories(cr.ok ? (((await cr.json()) as { categories?: CategoryRow[] }).categories ?? []) : []);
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
      sessionStorage.setItem(BLOG_LIST_QUERY_KEY, qs);
    } catch {}
  }, [qs]);

  const [sortKey, sortDir] = state.sort.split(":");
  const sort: SortState = { key: sortKey, dir: sortDir === "asc" ? "asc" : "desc" };
  const pageSize = Number(state.size) || 25;

  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    const dir = sort.dir === "asc" ? 1 : -1;
    const val = (p: PostRow) => (sort.key === "title" ? p.title.toLowerCase() : p.updatedAt);
    return rows
      .filter(
        (p) =>
          (state.status === "all" || p.status === state.status) &&
          (state.category === "all" || p.categorySlug === state.category) &&
          (!state.tag || p.tags.includes(state.tag)) &&
          (!q || p.title.toLowerCase().includes(q) || p.slug.includes(q)),
      )
      .sort((a, b) => (val(a) < val(b) ? -dir : val(a) > val(b) ? dir : 0));
  }, [rows, state.q, state.status, state.category, state.tag, sort.key, sort.dir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const statusCount = (s: string) => rows.filter((r) => r.status === s).length;
  const filtersActive = !!state.q || state.status !== "all" || state.category !== "all" || !!state.tag;
  const clearFilters = () => set({ q: "", status: "all", category: "all", tag: "" });

  const create = async () => {
    const title = await askPrompt({
      title: "New blog post",
      label: "Title",
      placeholder: "e.g. Shaman Stories: Episode 02",
      confirmLabel: "Create",
      validate: (v) => (v ? null : "Title is required"),
    });
    if (!title) return;
    // The address comes from the title; a Nepali-only title or a clash gets a safe one.
    const taken = new Set(rows.map((r) => r.slug));
    const base = slugifyLite(title) || `post-${Date.now().toString(36)}`;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const res = await fetch("/api/sysuser/blog/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug,
        title,
        excerpt: "",
        bodyMarkdown: `# ${title}\n\nWrite your story here.`,
        authorName: "Shaman Kathmandu",
        tags: [],
        readingMinutes: 3,
        status: "draft",
        isFeatured: false,
      }),
    });
    if (!res.ok) {
      toast.error("Could not create the post", await apiErrorMessage(res, "Try again."));
      return;
    }
    const j = (await res.json()) as { post: { id: string } };
    router.push(`/sysuser/blog/${j.post.id}`);
  };

  const newButton = (
    <Button onClick={create} icon={<Plus size={12} />}>
      New post
    </Button>
  );

  const columns: Column<PostRow>[] = [
    {
      key: "title",
      header: "Post",
      mobile: "title",
      sortable: true,
      render: (p) => (
        <>
          <div className="text-metal-text">{p.title}</div>
          <div className="text-[10px] text-ink-soft">/stories/{p.slug}</div>
        </>
      ),
    },
    {
      key: "category",
      header: "Category",
      width: "180px",
      render: (p) => p.category?.name ?? <span className="text-ink-soft">None</span>,
    },
    {
      key: "status",
      header: "Status",
      width: "190px",
      mobile: "badge",
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={p.status === "published" ? "success" : "muted"}>{p.status}</Badge>
          {p.isFeatured && (
            <Badge tone="gold" icon={<Star size={10} />}>
              Featured
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "updatedAt",
      header: "Updated",
      width: "130px",
      sortable: true,
      render: (p) => <span className="text-xs text-ink-soft">{new Date(p.updatedAt).toLocaleDateString()}</span>,
    },
  ];

  return (
    <div>
      <PageHeader title="Blog" actions={newButton} />
      <BlogTabs />

      <ListToolbar
        search={
          <SearchInput
            value={state.q}
            onChange={(q) => set({ q })}
            placeholder="Search by title or address…"
            aria-label="Search posts"
          />
        }
        filters={
          <>
            <FilterField label="Status">
              <SegmentedControl
                aria-label="Status"
                value={state.status}
                onChange={(status) => set({ status })}
                options={[
                  { value: "all", label: "All", count: rows.length },
                  { value: "published", label: "Published", count: statusCount("published") },
                  { value: "draft", label: "Draft", count: statusCount("draft") },
                ]}
              />
            </FilterField>
            {categories.length > 0 && (
              <FilterField label="Category">
                <Select
                  value={state.category}
                  onChange={(category) => set({ category })}
                  options={[
                    { value: "all", label: "All categories" },
                    ...categories.map((c) => ({ value: c.slug, label: c.name })),
                  ]}
                  aria-label="Category"
                />
              </FilterField>
            )}
          </>
        }
        count={
          !loading && !failed ? (
            <>
              {filtered.length} post{filtered.length === 1 ? "" : "s"}
              {state.tag && <Badge tone="neutral">Tag: {state.tag}</Badge>}
            </>
          ) : undefined
        }
        onClear={filtersActive ? clearFilters : null}
      />

      {failed ? (
        <ErrorState title="Could not load blog posts" onRetry={load} />
      ) : (
        <div>
          <DataTable
            label="Blog posts"
            columns={columns}
            rows={paged}
            rowKey={(p) => p.id}
            rowHref={(p) => `/sysuser/blog/${p.id}`}
            loading={loading}
            sort={sort}
            onSortChange={(s) => set({ sort: `${s.key}:${s.dir}` })}
            empty={
              filtersActive ? (
                <EmptyState
                  icon={<Newspaper size={20} />}
                  title="No posts match"
                  description="Nothing fits this search and these filters."
                  action={
                    <Button variant="secondary" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Newspaper size={20} />}
                  title="No blog posts yet"
                  description="Tell a story. Posts appear on the website under Stories."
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
        </div>
      )}
    </div>
  );
}

"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquare, Plus, Star } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { StatusActions } from "@/components/ui/status-actions";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useLoad } from "@/components/sysuser/use-load";
import { lastUsed, rememberLastUsed } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { formatDate } from "@/lib/format";

interface Review {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  authorEmail: string | null;
  isApproved: boolean;
  approvedAt: string | null;
  approvedBy: string | null;
  createdAt: string;
  source: string;
  product: { id: string; name: string; slug: string } | null;
  service: { slug: string; name: string } | null;
}

const SOURCE_LABEL: Record<string, string> = {
  website: "Website form",
  whatsapp: "WhatsApp",
  google: "Google",
  in_person: "In person",
  email: "Email",
  other: "Other",
};
const STAFF_SOURCES = ["whatsapp", "google", "in_person", "email", "other"] as const;

const stars = (n: number) => `${n} of 5 stars`;

/** Staff testimonial: real feedback a customer gave elsewhere. Saved approved, with its source. */
function TestimonialDrawer({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const svc = useLoad<{ services: { slug: string; name: string }[] }>("/api/sysuser/services");
  const prd = useLoad<{ products: { id: string; name: string }[] }>("/api/sysuser/products?light=1");
  const targets = [
    ...(svc.data?.services ?? []).map((x) => ({ value: `s:${x.slug}`, label: `Service · ${x.name}` })),
    ...(prd.data?.products ?? []).map((x) => ({ value: `p:${x.id}`, label: `Product · ${x.name}` })),
  ];

  const remembered = lastUsed("review-source");
  const [target, setTarget] = useState("");
  const [source, setSource] = useState<(typeof STAFF_SOURCES)[number]>(
    (STAFF_SOURCES as readonly string[]).includes(remembered) ? (remembered as (typeof STAFF_SOURCES)[number]) : "whatsapp",
  );
  const [rating, setRating] = useState("5");
  const [authorName, setAuthorName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useUnsavedGuard(dirty);

  const t = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v);
    setDirty(true);
  };
  const errs = {
    target: target ? null : "Choose the product or service.",
    authorName: authorName.trim() ? null : "Enter the customer's name.",
    title: title.trim() ? null : "Enter a short title.",
    body: body.trim() ? null : "Copy what they said.",
  };

  const close = async () => {
    if (dirty) {
      const ok = await confirm({
        title: "Discard this testimonial?",
        description: "It has not been saved.",
        confirmLabel: "Discard",
        cancelLabel: "Keep editing",
        variant: "danger",
      });
      if (!ok) return;
    }
    onClose();
  };

  const save = async () => {
    setSubmitted(true);
    if (Object.values(errs).some(Boolean)) return;
    setSaving(true);
    setError(null);
    const [kind, ref] = [target.slice(0, 1), target.slice(2)];
    const res = await fetch("/api/sysuser/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(kind === "s" ? { serviceSlug: ref } : { productId: ref }),
        source,
        rating: Number(rating),
        title: title.trim(),
        body: body.trim(),
        authorName: authorName.trim(),
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      const j = await res?.json().catch(() => null);
      setError(j?.message ?? "The testimonial was not saved. Check your connection and try again.");
      return;
    }
    rememberLastUsed("review-source", source);
    setDirty(false);
    onSaved();
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && close()}
      title="Add a testimonial"
      description="For feedback a customer gave you elsewhere. It is published straight away, with its source recorded."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            Add testimonial
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <Banner tone="error" title="The testimonial was not saved">
            {error}
          </Banner>
        )}
        <Field label="Product or service" required error={submitted ? errs.target : null}>
          <Select value={target} onChange={t(setTarget)} options={targets} placeholder="Search products and services" searchable />
        </Field>
        <Field label="Source">
          <SegmentedControl
            aria-label="Source"
            value={source}
            onChange={t(setSource)}
            fullWidth
            options={STAFF_SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))}
          />
        </Field>
        <Field label="Rating">
          <SegmentedControl
            aria-label="Rating, 1 to 5 stars"
            value={rating}
            onChange={t(setRating)}
            fullWidth
            options={["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n }))}
          />
        </Field>
        <Field label="Customer name" required error={submitted ? errs.authorName : null}>
          <TextInput maxLength={80} value={authorName} onChange={(e) => t(setAuthorName)(e.target.value)} autoComplete="off" />
        </Field>
        <Field label="Title" required error={submitted ? errs.title : null}>
          <TextInput maxLength={120} value={title} onChange={(e) => t(setTitle)(e.target.value)} />
        </Field>
        <Field label="What they said" required error={submitted ? errs.body : null}>
          <Textarea rows={5} maxLength={2000} value={body} onChange={(e) => t(setBody)(e.target.value)} />
        </Field>
      </div>
    </Drawer>
  );
}

const DEFAULTS = { status: "pending", page: "1", size: "25", open: "" };

function ReviewsList() {
  const toast = useToast();
  const { state, set } = useListState(DEFAULTS);
  const page = Math.max(1, Number(state.page) || 1);
  const pageSize = Number(state.size) || 25;
  const tab = ["pending", "approved", "all"].includes(state.status) ? state.status : "pending";
  const [adding, setAdding] = useState(false);

  const { data, loading, failed, reload } = useLoad<{ reviews: Review[]; meta: { total: number } }>(
    `/api/sysuser/reviews?status=${tab}&page=${page}&pageSize=${pageSize}`,
  );
  const rows = useMemo(() => data?.reviews ?? [], [data]);
  const total = data?.meta.total ?? 0;
  useScrollRestore(!loading);

  // Which review the drawer shows. Kept from the click so it stays open while
  // the list reloads after an approval moves it out of this tab.
  const [shown, setShown] = useState<Review | null>(null);
  useEffect(() => {
    const hit = rows.find((r) => r.id === state.open);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (hit) setShown(hit);
    else if (!state.open) setShown(null);
  }, [state.open, rows]);
  const open = state.open ? shown : null;

  const setApproved = async (r: Review, approved: boolean) => {
    const send = (v: boolean) =>
      fetch(`/api/sysuser/reviews/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: v }),
      }).catch(() => null);
    const res = await send(approved);
    if (!res || !res.ok) {
      toast.error("Review not updated", "The update failed. Try again.");
      return;
    }
    const j = await res.json().catch(() => null);
    if (j?.review) setShown((s) => (s?.id === r.id ? { ...s, ...j.review } : s));
    reload();
    toast.toast({
      title: approved ? `Approved: "${r.title}"` : `Taken off the site: "${r.title}"`,
      variant: "success",
      action: {
        label: "Undo",
        onClick: () => {
          void send(!approved).then((u) => {
            if (!u?.ok) toast.error("Could not undo", "The update failed.");
            else reload();
          });
        },
      },
    });
  };

  const remove = async (r: Review) => {
    const ok = await confirm({
      title: `Delete the review "${r.title}" by ${r.authorName}?`,
      description: "It is removed from the site and cannot be recovered.",
      confirmLabel: "Delete review",
      variant: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/reviews/${r.id}`, { method: "DELETE" }).catch(() => null);
    if (!res || !res.ok) {
      toast.error("Review not deleted", "Only editors can delete reviews. Check your connection and try again.");
      return;
    }
    toast.success(`Deleted "${r.title}"`);
    set({ open: "" }, { resetPage: false });
    reload();
  };

  const target = (r: Review) =>
    r.product ? (
      <Link href={`/sysuser/products/${r.product.id}`} className="underline hover:text-metal-text">
        {r.product.name}
      </Link>
    ) : r.service ? (
      <Link href={`/sysuser/services/${r.service.slug}`} className="underline hover:text-metal-text">
        {r.service.name}
      </Link>
    ) : (
      <span className="text-ink-soft">None</span>
    );

  const columns: Column<Review>[] = [
    {
      key: "review",
      header: "Review",
      mobile: "title",
      render: (r) => (
        <div className="min-w-0">
          <div className="font-medium">{r.title}</div>
          <div className="line-clamp-2 text-xs font-normal text-ink-soft">{r.body}</div>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      width: "80px",
      mobile: "badge",
      render: (r) => (
        <Badge tone={r.rating >= 4 ? "success" : r.rating === 3 ? "neutral" : "danger"} icon={<Star size={11} aria-hidden />}>
          <span aria-label={stars(r.rating)}>{r.rating}</span>
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "100px",
      mobile: "badge",
      render: (r) => <Badge tone={r.isApproved ? "success" : "gold"}>{r.isApproved ? "Approved" : "Pending"}</Badge>,
    },
    { key: "on", header: "On", render: target },
    {
      key: "by",
      header: "By",
      render: (r) => (
        <span>
          {r.authorName}
          <span className="block text-xs text-ink-soft">{SOURCE_LABEL[r.source] ?? r.source}</span>
        </span>
      ),
    },
    { key: "date", header: "Received", width: "110px", render: (r) => formatDate(r.createdAt) },
    {
      key: "act",
      header: "",
      width: "120px",
      mobile: "hide",
      render: (r) =>
        r.isApproved ? (
          <Button size="sm" variant="secondary" onClick={() => setApproved(r, false)}>
            Unapprove
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setApproved(r, true)}>
            Approve
          </Button>
        ),
    },
  ];

  const rowHref = (r: Review) => {
    const p = new URLSearchParams();
    if (tab !== "pending") p.set("status", tab);
    if (page > 1) p.set("page", String(page));
    if (pageSize !== 25) p.set("size", String(pageSize));
    p.set("open", r.id);
    return `/sysuser/reviews?${p}`;
  };

  return (
    <div>
      <PageHeader
        title="Reviews"
        description="Only approved reviews show on product and service pages."
        actions={
          <Button icon={<Plus size={14} />} onClick={() => setAdding(true)}>
            Add testimonial
          </Button>
        }
      />

      <Tabs defaultValue="pending" value={tab} onValueChange={(v) => set({ status: v })}>
        <TabList>
          <Tab value="pending">Pending</Tab>
          <Tab value="approved">Approved</Tab>
          <Tab value="all">All</Tab>
        </TabList>
      </Tabs>

      <div className="mt-4">
        <ListToolbar count={failed ? undefined : `${total} ${total === 1 ? "review" : "reviews"}`} />
      </div>

      {failed ? (
        <ErrorState title="Could not load reviews" description="The list did not load. Check your connection and try again." onRetry={reload} />
      ) : (
        <div>
          <DataTable
            label="Reviews"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            rowHref={rowHref}
            loading={loading}
            empty={
              <EmptyState
                icon={<MessageSquare size={20} />}
                title={tab === "pending" ? "No reviews waiting" : tab === "approved" ? "No approved reviews yet" : "No reviews yet"}
                description={
                  tab === "pending"
                    ? "New reviews from product and service pages land here for approval."
                    : "Reviews from product and service pages, and testimonials you add, appear here."
                }
                action={
                  <Button variant="secondary" icon={<Plus size={14} />} onClick={() => setAdding(true)}>
                    Add a testimonial
                  </Button>
                }
              />
            }
          />
          {total > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              onPageSizeChange={(s) => set({ size: String(s) })}
            />
          )}
        </div>
      )}

      <Drawer
        open={!!open}
        onOpenChange={(o) => !o && set({ open: "" }, { resetPage: false })}
        title={open?.title}
        description={open ? `${open.authorName} · ${SOURCE_LABEL[open.source] ?? open.source} · ${formatDate(open.createdAt)}` : undefined}
        footer={
          open && (
            <>
              <Button variant="danger" onClick={() => remove(open)}>
                Delete
              </Button>
              <StatusActions
                actions={[
                  open.isApproved
                    ? { to: "pending", label: "Unapprove" }
                    : { to: "approved", label: "Approve" },
                ]}
                onChange={(to) => setApproved(open, to === "approved")}
              />
            </>
          )
        }
      >
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={open.rating >= 4 ? "success" : open.rating === 3 ? "neutral" : "danger"} icon={<Star size={11} aria-hidden />}>
                <span aria-label={stars(open.rating)}>{open.rating} of 5</span>
              </Badge>
              <Badge tone={open.isApproved ? "success" : "gold"}>{open.isApproved ? "Approved" : "Pending"}</Badge>
            </div>
            <p className="whitespace-pre-wrap text-sm text-ink">{open.body}</p>
            <dl className="space-y-1 text-sm">
              <div className="flex gap-2">
                <dt className="w-16 shrink-0 text-ink-soft">On</dt>
                <dd>{target(open)}</dd>
              </div>
              {open.authorEmail && (
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-ink-soft">Email</dt>
                  <dd className="break-all">{open.authorEmail}</dd>
                </div>
              )}
              {open.isApproved && open.approvedBy && (
                <div className="flex gap-2">
                  <dt className="w-16 shrink-0 text-ink-soft">Approved</dt>
                  <dd>
                    by {open.approvedBy}
                    {open.approvedAt && `, ${formatDate(open.approvedAt)}`}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </Drawer>

      {adding && (
        <TestimonialDrawer
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            if (tab === "pending") set({ status: "approved" });
            else reload();
            toast.toast({
              title: "Testimonial added and published",
              variant: "success",
              action: { label: "Add another", onClick: () => setAdding(true) },
            });
          }}
        />
      )}
    </div>
  );
}

export default function ReviewsModerationPage() {
  return (
    <Suspense>
      <ReviewsList />
    </Suspense>
  );
}

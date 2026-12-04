"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronRight, Plus, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, Textarea } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { NumberInput } from "@/components/ui/number-input";
import { Pagination } from "@/components/ui/pagination";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useMe } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { PoolPicker } from "../stock/pool-picker";
import { InquiryPicker, type InquiryPick } from "./inquiry-picker";

interface InquiryRow {
  id: string;
  inquiryType: string;
  freeTextProduct: string | null;
  variation: { sku: string; label: string | null; product: { name: string } } | null;
}

interface FootfallRow {
  id: string;
  dateAd: string;
  dateBs: string;
  showroomKey: string;
  visitorsTotal: number;
  individuals: number | null;
  groups: number | null;
  source: string;
  convertedToSale: boolean;
  notes: string | null;
  showroom: { key: string; name: string };
  enteredByStaff: { id: string; name: string };
  inquiries: InquiryRow[];
}

interface Showroom {
  key: string;
  name: string;
  active?: boolean;
}

const SOURCES = [
  { value: "walk_in", label: "Walk-in" },
  { value: "ad", label: "From an ad" },
  { value: "referral", label: "Referral" },
  { value: "event", label: "Event" },
  { value: "passing", label: "Passing by" },
];
const FORM_SOURCES = SOURCES.map((s) => (s.value === "ad" ? { ...s, label: "Ad" } : s));
const sourceLabel = (v: string) => SOURCES.find((s) => s.value === v)?.label ?? v;

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

const DEFAULTS = { period: "all", showroomKey: "", source: "", page: "1", limit: "50" };

/** Start of the period in the browser's own time zone (Nepal for staff). "all" has no start. */
function periodStart(period: string): Date | null {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (period === "today") return d;
  if (period === "week") {
    d.setDate(d.getDate() - 6);
    return d;
  }
  if (period === "month") {
    d.setDate(1);
    return d;
  }
  return null;
}

interface DraftInquiry {
  variationId: string | null;
  label: string;
  inquiryType: "inquired" | "sold";
}

export default function FootfallPage() {
  return (
    <Suspense fallback={<SkeletonRows label="Loading walk-ins" />}>
      <FootfallScreen />
    </Suspense>
  );
}

function FootfallScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const toast = useToast();
  const me = useMe();
  const { state, set } = useListState(DEFAULTS);
  const page = Math.max(1, Number(state.page) || 1);
  const limit = Number(state.limit) || 50;

  const [rows, setRows] = useState<FootfallRow[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ visitorsTotal: 0, convertedEntries: 0, conversionRate: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [showroomsLoaded, setShowroomsLoaded] = useState(false);
  const [variations, setVariations] = useState<{ id: string; label: string }[]>([]);
  const [variationsFailed, setVariationsFailed] = useState(false);
  const [open, setOpen] = useState(false);
  // A viewer is read-only: the server would answer 403, so recording is not offered.
  const canRecord = me?.user?.role !== "viewer";

  const fetchId = useRef(0);
  const load = useCallback(async () => {
    const id = ++fetchId.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (state.showroomKey) qs.set("showroomKey", state.showroomKey);
      if (state.source) qs.set("source", state.source);
      const from = periodStart(state.period);
      if (from) qs.set("from", from.toISOString());
      const res = await fetch(`/api/sysuser/footfall?${qs}`);
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.message ?? "The server could not load walk-ins.");
      }
      const j = await res.json();
      if (id !== fetchId.current) return;
      setRows(j.entries ?? []);
      setTotal(j.total ?? 0);
      setStats({
        visitorsTotal: j.visitorsTotal ?? 0,
        convertedEntries: j.convertedEntries ?? 0,
        conversionRate: j.conversionRate ?? 0,
      });
    } catch (e) {
      if (id === fetchId.current) setError(e instanceof Error ? e.message : "Could not load walk-ins.");
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [state.showroomKey, state.source, state.period, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useScrollRestore(!loading && !error);

  useEffect(() => {
    fetch("/api/sysuser/showrooms")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setShowrooms((j?.showrooms ?? []).filter((s: Showroom) => s.active !== false)))
      .catch(() => setShowrooms([]))
      .finally(() => setShowroomsLoaded(true));
  }, []);

  const loadVariations = useCallback(() => {
    setVariationsFailed(false);
    fetch("/api/sysuser/products")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) =>
        setVariations(
          (j.products ?? []).flatMap(
            (p: { name: string; variations: { id: string; sku: string; label: string | null }[] }) =>
              p.variations.map((v) => ({
                id: v.id,
                label: `${p.name} — ${v.label ? `${v.label} · ` : ""}${v.sku}`,
              })),
          ),
        ),
      )
      .catch(() => setVariationsFailed(true));
  }, []);
  useEffect(() => {
    loadVariations();
  }, [loadVariations]);

  // ?new=1 opens the drawer once, then leaves the URL so Back does not reopen it.
  const wantNew = params.get("new") === "1";
  useEffect(() => {
    if (!wantNew || !me || !showroomsLoaded) return;
    const next = new URLSearchParams(params.toString());
    next.delete("new");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setOpen(canRecord);
  }, [wantNew, me, showroomsLoaded, canRecord, params, pathname, router]);

  const filtered = state.period !== "all" || !!state.showroomKey || !!state.source;
  const clearFilters = () => set({ period: "all", showroomKey: "", source: "" });

  const recordButton = (variant: "primary" | "secondary") =>
    canRecord ? (
      <Button variant={variant} icon={<Plus size={14} />} onClick={() => setOpen(true)}>
        Record walk-ins
      </Button>
    ) : undefined;

  const columns: Column<FootfallRow>[] = [
    {
      key: "date",
      header: "Date",
      mobile: "title",
      render: (r) => (
        <div className="whitespace-nowrap">
          <div>{r.dateBs}</div>
          <div className="text-xs font-normal text-ink-soft">{new Date(r.dateAd).toLocaleDateString()}</div>
        </div>
      ),
    },
    { key: "showroom", header: "Outlet", render: (r) => r.showroom.name },
    {
      key: "visitors",
      header: "Visitors",
      align: "right",
      mobile: "badge",
      render: (r) => (
        <div>
          <div className="font-medium tabular-nums">{r.visitorsTotal}</div>
          {(r.individuals != null || r.groups != null) && (
            <div className="text-xs text-ink-soft">
              {r.individuals != null ? `${r.individuals} indiv` : ""}
              {r.individuals != null && r.groups != null ? " · " : ""}
              {r.groups != null ? `${r.groups} grp` : ""}
            </div>
          )}
        </div>
      ),
    },
    { key: "source", header: "Source", render: (r) => sourceLabel(r.source) },
    {
      key: "inquiries",
      header: "Asked about",
      render: (r) =>
        r.inquiries.length === 0 ? (
          <span className="text-xs text-ink-soft">—</span>
        ) : (
          <ul className="space-y-0.5 text-xs">
            {r.inquiries.map((q) => (
              <li key={q.id}>
                {q.variation
                  ? `${q.variation.product.name} · ${q.variation.label ?? q.variation.sku}`
                  : q.freeTextProduct}
                <Badge tone={q.inquiryType === "sold" ? "success" : "muted"} className="ml-1">
                  {q.inquiryType === "sold" ? "Sold" : "Inquired"}
                </Badge>
              </li>
            ))}
          </ul>
        ),
    },
    {
      key: "converted",
      header: "Sold",
      mobile: "badge",
      render: (r) =>
        r.convertedToSale ? <Badge tone="success">Sold</Badge> : <span className="text-xs text-ink-soft">—</span>,
    },
    {
      key: "by",
      header: "Recorded by",
      render: (r) => <span className="text-xs text-ink-soft">{r.enteredByStaff.name}</span>,
    },
  ];

  const statCards = [
    { label: "Visitors", value: stats.visitorsTotal },
    { label: "Entries that sold", value: stats.convertedEntries },
    { label: "Conversion", value: `${stats.conversionRate}%`, hint: "Per entry, not per visitor" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Walk-ins" actions={recordButton("primary")} />

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {statCards.map((s) => (
          <Card key={s.label}>
            <div className="p-3 sm:p-4">
              <div className="text-[10px] uppercase tracking-wider text-ink-soft">{s.label}</div>
              <div className="font-display text-xl tabular-nums sm:text-2xl">{loading || error ? "—" : s.value}</div>
              {s.hint && <div className="hidden text-[11px] text-ink-soft sm:block">{s.hint}</div>}
            </div>
          </Card>
        ))}
      </div>

      <div>
        <ListToolbar
          filters={
            <>
              <FilterField label="Period" wide>
                <SegmentedControl
                  aria-label="Period"
                  value={state.period}
                  onChange={(period) => set({ period })}
                  options={PERIODS}
                />
              </FilterField>
              <FilterField label="Outlet" wide>
                <PoolPicker
                  label="Outlet"
                  value={state.showroomKey}
                  onChange={(showroomKey) => set({ showroomKey })}
                  pools={showrooms}
                  allLabel="All"
                />
              </FilterField>
              <FilterField label="Source">
                <Select
                  aria-label="Source"
                  value={state.source}
                  onChange={(source) => set({ source })}
                  options={[{ value: "", label: "Any source" }, ...SOURCES]}
                />
              </FilterField>
            </>
          }
          count={!loading && !error ? `${total} ${total === 1 ? "entry" : "entries"}` : undefined}
          onClear={filtered ? clearFilters : null}
        />

        {loading ? (
          <SkeletonRows label="Loading walk-ins" />
        ) : error ? (
          <ErrorState title="Could not load walk-ins" description={error} onRetry={load} />
        ) : rows.length === 0 ? (
          filtered ? (
            <EmptyState
              title="No walk-ins match"
              description="Try another period, outlet or source."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="No walk-ins recorded yet"
              description="Count who comes in, what they ask about and whether it sells."
              action={recordButton("secondary")}
            />
          )
        ) : (
          <>
            <DataTable label="Walk-ins" columns={columns} rows={rows} rowKey={(r) => r.id} />
            <Pagination
              page={page}
              pageSize={limit}
              total={total}
              onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              onPageSizeChange={(n) => set({ limit: String(n) })}
            />
          </>
        )}
      </div>

      {open && (
        <RecordDrawer
          showrooms={showrooms}
          variations={variations}
          variationsFailed={variationsFailed}
          onRetryVariations={loadVariations}
          defaultShowroom={me?.staff?.defaultShowroomKey || state.showroomKey}
          onClose={() => setOpen(false)}
          onSaved={(msg) => {
            setOpen(false);
            toast.toast({
              title: msg,
              variant: "success",
              action: { label: "Record another", onClick: () => setOpen(true) },
            });
            load();
          }}
        />
      )}
    </div>
  );
}

function RecordDrawer({
  showrooms,
  variations,
  variationsFailed,
  onRetryVariations,
  defaultShowroom,
  onClose,
  onSaved,
}: {
  showrooms: Showroom[];
  variations: { id: string; label: string }[];
  variationsFailed: boolean;
  onRetryVariations: () => void;
  defaultShowroom: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  // What the person picked, or null. The shown outlet is derived, so a staff default
  // or outlet list that arrives after the drawer opened still preselects.
  const [outletChoice, setOutletChoice] = useState<string | null>(null);
  const showroomKey =
    outletChoice !== null && showrooms.some((s) => s.key === outletChoice)
      ? outletChoice
      : (showrooms.find((s) => s.key === defaultShowroom)?.key ?? (showrooms.length === 1 ? showrooms[0].key : ""));
  const [source, setSource] = useState("walk_in");
  const [visitors, setVisitors] = useState<number | null>(1);
  const [individuals, setIndividuals] = useState<number | null>(null);
  const [groups, setGroups] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [more, setMore] = useState(false);
  const [inquiries, setInquiries] = useState<DraftInquiry[]>([]);
  const [outcome, setOutcome] = useState<"inquired" | "sold">("inquired");
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ outlet?: string; visitors?: string }>({});

  const dirty =
    visitors !== 1 || source !== "walk_in" || inquiries.length > 0 || !!draft.trim() || !!notes.trim() ||
    individuals !== null || groups !== null;
  useUnsavedGuard(dirty && !saving);

  const addPick = (pick: InquiryPick) =>
    setInquiries((list) => [...list, { variationId: pick.variationId, label: pick.label, inquiryType: outcome }]);

  const submit = async () => {
    const errs: { outlet?: string; visitors?: string } = {};
    if (!showroomKey) errs.outlet = "Pick the outlet.";
    if (visitors === null || !Number.isInteger(visitors) || visitors < 0) errs.visitors = "Enter the number of visitors.";
    setFieldErrors(errs);
    if (errs.outlet || errs.visitors || visitors === null) return;

    // A product typed but not yet added still counts: it must not be dropped silently.
    const all = [...inquiries];
    const pending = draft.trim();
    if (pending) {
      const match = variations.find((v) => v.label.toLowerCase() === pending.toLowerCase());
      all.push({ variationId: match?.id ?? null, label: match?.label ?? pending, inquiryType: outcome });
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/sysuser/footfall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showroomKey,
          visitorsTotal: visitors,
          individuals,
          groups,
          source,
          notes: notes.trim() || null,
          // A sold inquiry means this visit turned into a sale (the old form never sent this).
          ...(all.some((q) => q.inquiryType === "sold") ? { convertedToSale: true } : {}),
          inquiries: all.map((q) => ({
            variationId: q.variationId,
            freeTextProduct: q.variationId ? null : q.label,
            inquiryType: q.inquiryType,
          })),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.message ?? "Could not save the walk-ins.");
        return;
      }
      const outlet = showrooms.find((s) => s.key === showroomKey)?.name ?? showroomKey;
      onSaved(`Recorded ${visitors} ${visitors === 1 ? "walk-in" : "walk-ins"} at ${outlet}`);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onClose()}
      title="Record walk-ins"
      width="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} loading={saving} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      {/* Focus lands here, not in Visitors: a number field would raise the phone keypad over Save. */}
      <div data-autofocus tabIndex={-1} className="space-y-4 outline-none">
        {error && <Banner tone="error" title="Could not save the walk-ins">{error}</Banner>}
        <Field label="Outlet" required error={fieldErrors.outlet}>
          <PoolPicker
            label="Outlet"
            value={showroomKey}
            pools={showrooms}
            onChange={(k) => {
              setOutletChoice(k);
              setFieldErrors((e) => ({ ...e, outlet: undefined }));
            }}
          />
        </Field>
        <Field label="How they found us">
          <SegmentedControl aria-label="How they found us" value={source} onChange={setSource} options={FORM_SOURCES} />
        </Field>
        <Field label="Visitors" required error={fieldErrors.visitors}>
          <NumberInput value={visitors} onChange={setVisitors} min={0} />
        </Field>

        <div className="border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setMore((m) => !m)}
            aria-expanded={more}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink pointer-coarse:min-h-11"
          >
            {more ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
            More detail
          </button>
          {more && (
            <div className="mt-3 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Individuals" hint="Optional">
                  <NumberInput value={individuals} onChange={setIndividuals} min={0} />
                </Field>
                <Field label="Groups" hint="Optional">
                  <NumberInput value={groups} onChange={setGroups} min={0} />
                </Field>
              </div>
              <Field label="Notes">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
              </Field>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-line pt-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Asked about</div>
          {inquiries.length > 0 && (
            <ul className="divide-y divide-line border border-line">
              {inquiries.map((q, i) => (
                <li key={i} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                  <span className="min-w-0 flex-1 break-words">{q.label}</span>
                  <Badge tone={q.inquiryType === "sold" ? "success" : "muted"}>
                    {q.inquiryType === "sold" ? "Sold" : "Inquired"}
                  </Badge>
                  <IconButton
                    icon={<X size={14} />}
                    label={`Remove ${q.label}`}
                    onClick={() => setInquiries((list) => list.filter((_, j) => j !== i))}
                  />
                </li>
              ))}
            </ul>
          )}
          <SegmentedControl
            aria-label="Outcome of the next item"
            value={outcome}
            onChange={setOutcome}
            options={[
              { value: "inquired", label: "Inquired" },
              { value: "sold", label: "Sold" },
            ]}
          />
          {variationsFailed && (
            <Banner
              tone="error"
              title="Could not load the product list"
              action={
                <Button size="sm" variant="secondary" onClick={onRetryVariations}>
                  Try again
                </Button>
              }
            >
              Anything you type is saved as free text until it loads.
            </Banner>
          )}
          <InquiryPicker options={variations} value={draft} onValueChange={setDraft} onPick={addPick} />
        </div>
      </div>
    </Drawer>
  );
}

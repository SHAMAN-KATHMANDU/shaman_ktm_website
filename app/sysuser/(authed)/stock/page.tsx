"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRightLeft, ClipboardCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, Textarea } from "@/components/ui/field";
import { ListToolbar, FilterField } from "@/components/ui/list-toolbar";
import { NumberInput } from "@/components/ui/number-input";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useMe } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { ONLINE_POOL_KEY } from "@/lib/stock/constants";
import { ItemPicker } from "./item-picker";
import { PoolPicker, type Pool } from "./pool-picker";

interface VariationRef {
  sku: string;
  label: string | null;
  product: { name: string; slug: string };
}

interface MovementRow {
  id: string;
  showroomKey: string;
  delta: number;
  reason: string;
  refType: string | null;
  refId: string | null;
  note: string | null;
  createdAt: string;
  variation: VariationRef;
  staff: { id: string; name: string } | null;
}

interface LevelRow {
  id: string;
  showroomKey: string;
  qty: number;
  updatedAt: string;
  variation: VariationRef;
}

interface VariationOption {
  id: string;
  label: string;
}

const REASONS: { value: string; label: string }[] = [
  { value: "sale", label: "Sale" },
  { value: "order", label: "Online order" },
  { value: "transfer", label: "Transfer" },
  { value: "adjustment", label: "Count correction" },
  { value: "return", label: "Return" },
  { value: "correction", label: "Reversal" },
  { value: "initial_seed", label: "Opening stock" },
];
const reasonLabel = (r: string) => REASONS.find((x) => x.value === r)?.label ?? r;

const REASON_TONE: Record<string, "neutral" | "gold" | "success" | "danger" | "muted"> = {
  sale: "gold",
  order: "gold",
  transfer: "neutral",
  adjustment: "muted",
  return: "success",
  correction: "danger",
  initial_seed: "neutral",
};

const DEFAULTS = { view: "movements", showroomKey: "", reason: "", q: "", page: "1", limit: "50" };

const variationText = (v: { sku: string; label: string | null }, product: string) =>
  `${product} — ${v.label ? `${v.label} · ` : ""}${v.sku}`;

async function errorMessage(res: Response, fallback: string) {
  const j = await res.json().catch(() => null);
  return (j?.message as string | undefined) ?? fallback;
}

export default function StockPage() {
  return (
    <Suspense fallback={<SkeletonRows label="Loading stock" />}>
      <StockScreen />
    </Suspense>
  );
}

function StockScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const me = useMe();
  const { state, set } = useListState(DEFAULTS);
  const view = state.view === "levels" ? "levels" : "movements";
  const page = Math.max(1, Number(state.page) || 1);
  const limit = Number(state.limit) || 50;

  const [pools, setPools] = useState<Pool[]>([]);
  const [poolsFailed, setPoolsFailed] = useState(false);
  const [variations, setVariations] = useState<VariationOption[]>([]);
  const [variationsFailed, setVariationsFailed] = useState(false);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [levels, setLevels] = useState<LevelRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);

  const role = me?.user?.role;
  const canCount = role === "editor" || role === "owner";
  // A viewer is read-only: the server would answer 403, so the buttons are not offered.
  const canMove = role !== "viewer";
  const poolName = (key: string) => pools.find((p) => p.key === key)?.name ?? key;

  const fetchId = useRef(0);
  const load = useCallback(async () => {
    const id = ++fetchId.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (state.showroomKey) qs.set("showroomKey", state.showroomKey);
      if (state.q) qs.set("q", state.q);
      if (view === "movements" && state.reason) qs.set("reason", state.reason);
      const res = await fetch(`/api/sysuser/stock/${view}?${qs}`);
      if (!res.ok) throw new Error(await errorMessage(res, "The server could not load stock."));
      const j = await res.json();
      if (id !== fetchId.current) return;
      if (view === "movements") setMovements(j.movements ?? []);
      else setLevels(j.levels ?? []);
      setTotal(j.total ?? 0);
    } catch (e) {
      if (id === fetchId.current) setError(e instanceof Error ? e.message : "Could not load stock.");
    } finally {
      if (id === fetchId.current) setLoading(false);
    }
  }, [view, state.showroomKey, state.reason, state.q, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useScrollRestore(!loading && !error);

  const loadPools = useCallback(() => {
    setPoolsFailed(false);
    // Inventory operations include the non-public Online warehouse pool.
    fetch("/api/sysuser/stock/pools")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setPools(j?.pools ?? []))
      .catch(() => setPoolsFailed(true));
  }, []);
  useEffect(() => {
    loadPools();
  }, [loadPools]);

  const loadVariations = useCallback(() => {
    setVariationsFailed(false);
    fetch("/api/sysuser/products")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) =>
        setVariations(
          (j.products ?? []).flatMap(
            (p: { name: string; variations: { id: string; sku: string; label: string | null }[] }) =>
              p.variations.map((v) => ({ id: v.id, label: variationText(v, p.name) })),
          ),
        ),
      )
      .catch(() => setVariationsFailed(true));
  }, []);
  useEffect(() => {
    loadVariations();
  }, [loadVariations]);

  // ?move=1 and ?count=1 open the drawers, then leave the URL so Back does not reopen them.
  const wantMove = params.get("move") === "1";
  const wantCount = params.get("count") === "1";
  useEffect(() => {
    if ((!wantMove && !wantCount) || !me || pools.length === 0) return;
    const next = new URLSearchParams(params.toString());
    next.delete("move");
    next.delete("count");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    if (wantMove) setMoveOpen(canMove);
    else if (canCount) setCountOpen(true);
  }, [wantMove, wantCount, me, pools.length, canCount, canMove, params, pathname, router]);

  // Where a new move or count most likely happens: the page's pool, else the person's own outlet.
  const preferredPool = state.showroomKey || me?.staff?.defaultShowroomKey || "";

  const filtered = !!(state.showroomKey || (view === "movements" && state.reason) || state.q);
  const clearFilters = () => set({ showroomKey: "", reason: "", q: "" });

  const variationCell = (v: VariationRef) => (
    <div>
      <div className="font-medium">{v.product.name}</div>
      <div className="text-xs text-ink-soft">
        {v.label ? `${v.label} · ` : ""}
        {v.sku}
      </div>
    </div>
  );

  const movementColumns: Column<MovementRow>[] = [
    {
      key: "createdAt",
      header: "When",
      render: (r) => (
        <span className="text-xs text-ink-soft">{new Date(r.createdAt).toLocaleString()}</span>
      ),
    },
    { key: "variation", header: "Item", mobile: "title", render: (r) => variationCell(r.variation) },
    { key: "pool", header: "Where", render: (r) => poolName(r.showroomKey) },
    {
      key: "delta",
      header: "Change",
      align: "right",
      mobile: "badge",
      render: (r) => (
        <span className={`font-mono font-medium tabular-nums ${r.delta > 0 ? "text-accent-deep" : "text-rakta"}`}>
          {r.delta > 0 ? "+" : ""}
          {r.delta}
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      mobile: "badge",
      render: (r) => <Badge tone={REASON_TONE[r.reason] ?? "neutral"}>{reasonLabel(r.reason)}</Badge>,
    },
    {
      key: "ref",
      header: "Ref",
      mobile: "hide",
      render: (r) =>
        r.refType ? (
          <span className="text-xs text-ink-soft">
            {r.refType}
            {r.refId ? ` · ${r.refId.slice(0, 8)}…` : ""}
          </span>
        ) : (
          <span className="text-xs text-ink-soft">—</span>
        ),
    },
    {
      key: "staff",
      header: "By",
      render: (r) => r.staff?.name ?? <span className="text-xs text-ink-soft">system</span>,
    },
    {
      key: "note",
      header: "Note",
      render: (r) => <span className="text-xs text-ink-soft">{r.note || "—"}</span>,
    },
  ];

  const levelColumns: Column<LevelRow>[] = [
    { key: "variation", header: "Item", mobile: "title", render: (r) => variationCell(r.variation) },
    { key: "pool", header: "Where", render: (r) => poolName(r.showroomKey) },
    {
      key: "qty",
      header: "In stock",
      align: "right",
      mobile: "badge",
      render: (r) => <span className="font-mono font-medium tabular-nums">{r.qty}</span>,
    },
    {
      key: "updatedAt",
      header: "Updated",
      render: (r) => (
        <span className="text-xs text-ink-soft">{new Date(r.updatedAt).toLocaleString()}</span>
      ),
    },
  ];

  const rows = view === "movements" ? movements : levels;
  const noun = view === "movements" ? "movement" : "level";

  const moveButton = canMove ? (
    <Button variant="secondary" icon={<ArrowRightLeft size={14} />} onClick={() => setMoveOpen(true)}>
      Move stock
    </Button>
  ) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock"
        actions={
          <>
            {canCount && (
              <Button variant="secondary" icon={<ClipboardCheck size={14} />} onClick={() => setCountOpen(true)}>
                Correct a count
              </Button>
            )}
            {canMove && (
              <Button icon={<ArrowRightLeft size={14} />} onClick={() => setMoveOpen(true)}>
                Move stock
              </Button>
            )}
          </>
        }
      />

      <Tabs defaultValue="movements" value={view} onValueChange={(v) => set({ view: v })}>
        <TabList>
          <Tab value="movements">Movements</Tab>
          <Tab value="levels">Levels</Tab>
        </TabList>
      </Tabs>

      <div>
        <ListToolbar
          search={
            <SearchInput
              value={state.q}
              onChange={(q) => set({ q })}
              placeholder="Search product, variation or SKU"
            />
          }
          filters={
            <>
              <FilterField label="Where" wide>
                <PoolPicker
                  label="Where"
                  value={state.showroomKey}
                  onChange={(showroomKey) => set({ showroomKey })}
                  pools={pools}
                  allLabel="All"
                />
              </FilterField>
              {view === "movements" && (
                <FilterField label="Reason">
                  <Select
                    aria-label="Reason"
                    value={state.reason}
                    onChange={(reason) => set({ reason })}
                    options={[{ value: "", label: "All reasons" }, ...REASONS]}
                  />
                </FilterField>
              )}
            </>
          }
          count={!loading && !error ? `${total} ${noun}${total === 1 ? "" : "s"}` : undefined}
          onClear={filtered ? clearFilters : null}
        />

        {loading ? (
          <SkeletonRows label="Loading stock" />
        ) : error ? (
          <ErrorState title="Could not load stock" description={error} onRetry={load} />
        ) : rows.length === 0 ? (
          filtered ? (
            <EmptyState
              title={`No ${noun}s match`}
              description="Try another outlet, reason or search."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : view === "movements" ? (
            <EmptyState
              title="No stock movements yet"
              description="Every sale, transfer and count shows up here. Move goods from Online into an outlet to start."
              action={moveButton}
            />
          ) : (
            <EmptyState
              title="No stock levels yet"
              description="A level appears once an item has a movement in an outlet or Online."
              action={moveButton}
            />
          )
        ) : (
          <>
            {view === "movements" ? (
              <DataTable label="Stock movements" columns={movementColumns} rows={movements} rowKey={(r) => r.id} />
            ) : (
              <DataTable label="Stock levels" columns={levelColumns} rows={levels} rowKey={(r) => r.id} />
            )}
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

      {moveOpen && (
        <MoveDrawer
          pools={pools}
          poolsFailed={poolsFailed}
          onRetryPools={loadPools}
          variations={variations}
          variationsFailed={variationsFailed}
          onRetryVariations={loadVariations}
          preferredPool={preferredPool}
          onSaved={load}
          onClose={() => setMoveOpen(false)}
        />
      )}
      {countOpen && canCount && (
        <CountDrawer
          pools={pools}
          poolsFailed={poolsFailed}
          onRetryPools={loadPools}
          variations={variations}
          variationsFailed={variationsFailed}
          onRetryVariations={loadVariations}
          preferredPool={preferredPool}
          onSaved={load}
          onClose={() => setCountOpen(false)}
        />
      )}
    </div>
  );
}

interface DrawerProps {
  pools: Pool[];
  poolsFailed: boolean;
  onRetryPools: () => void;
  variations: VariationOption[];
  variationsFailed: boolean;
  onRetryVariations: () => void;
  preferredPool: string;
  onSaved: () => void;
  onClose: () => void;
}

function ItemField({
  value,
  onChange,
  onPicked,
  variations,
  failed,
  onRetry,
  error,
}: {
  value: string;
  onChange: (id: string) => void;
  onPicked: () => void;
  variations: VariationOption[];
  failed: boolean;
  onRetry: () => void;
  error?: string;
}) {
  return (
    <>
      {failed && (
        <Banner
          tone="error"
          title="Could not load the item list"
          action={
            <Button size="sm" variant="secondary" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      )}
      <Field label="Item" required error={error}>
        <ItemPicker options={variations} value={value} onChange={onChange} onPicked={onPicked} />
      </Field>
    </>
  );
}

function PoolsBanner({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  if (!failed) return null;
  return (
    <Banner
      tone="error"
      title="Could not load the outlets"
      action={
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}

// After an item is picked the next thing to type is the number, so move there.
const focusNumber = (root: HTMLElement | null) =>
  root?.querySelector<HTMLInputElement>('input[type="number"]')?.focus();

function MoveDrawer({
  pools,
  poolsFailed,
  onRetryPools,
  variations,
  variationsFailed,
  onRetryVariations,
  preferredPool,
  onSaved,
  onClose,
}: DrawerProps) {
  const toast = useToast();
  const bodyRef = useRef<HTMLDivElement>(null);
  const physical = pools.filter((p) => p.type === "showroom");
  const pickTo = (from: string, want: string) =>
    pools.find((p) => p.key === want && p.key !== from)?.key ??
    physical.find((p) => p.key !== from)?.key ??
    pools.find((p) => p.key !== from)?.key ??
    "";

  const [variationId, setVariationId] = useState("");
  // What the person picked, or null. The shown value is derived, so outlets and
  // the staff default that arrive after the drawer opened still preselect.
  const [fromChoice, setFromChoice] = useState<string | null>(null);
  const [toChoice, setToChoice] = useState<string | null>(null);
  const [qty, setQty] = useState<number | null>(1);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ item?: string; qty?: string; pool?: string }>({});

  const from =
    fromChoice !== null && pools.some((p) => p.key === fromChoice)
      ? fromChoice
      : pools.some((p) => p.key === ONLINE_POOL_KEY)
        ? ONLINE_POOL_KEY
        : (pools[0]?.key ?? "");
  const to =
    toChoice !== null && toChoice !== from && pools.some((p) => p.key === toChoice)
      ? toChoice
      : pickTo(from, preferredPool);

  useUnsavedGuard((!!variationId || !!note.trim() || qty !== 1) && !saving);

  const name = (k: string) => pools.find((p) => p.key === k)?.name ?? k;

  const submit = async () => {
    const errs: { item?: string; qty?: string; pool?: string } = {};
    if (!variationId) errs.item = "Pick the item to move.";
    if (qty === null || !Number.isInteger(qty) || qty < 1) errs.qty = "Enter 1 or more.";
    if (!from || !to) errs.pool = "Pick where it moves from and to.";
    setFieldErrors(errs);
    if (errs.item || errs.qty || errs.pool || qty === null) return;
    setSaving(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch("/api/sysuser/stock/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variationId,
          fromShowroomKey: from,
          toShowroomKey: to,
          qty,
          note: note.trim() || null,
        }),
      });
      if (!res.ok) {
        setError(await errorMessage(res, "The move failed."));
        return;
      }
      const item = variations.find((v) => v.id === variationId)?.label ?? "item";
      const msg = `Moved ${qty} × ${item} from ${name(from)} to ${name(to)}.`;
      setDone(msg);
      toast.success("Stock moved", msg);
      setVariationId("");
      setQty(1);
      setNote("");
      onSaved();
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
      title="Move stock"
      description="Moves goods between outlets and Online; total stock stays the same."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
          <Button onClick={submit} loading={saving} disabled={saving}>
            {saving ? "Moving…" : "Move stock"}
          </Button>
        </>
      }
    >
      <div ref={bodyRef} className="space-y-4">
        {done && <Banner tone="success" title={done}>Pick the next item to move another, or press Done.</Banner>}
        {error && <Banner tone="error" title="Could not move the stock">{error}</Banner>}
        <PoolsBanner failed={poolsFailed} onRetry={onRetryPools} />
        <ItemField
          value={variationId}
          onChange={(v) => {
            setVariationId(v);
            setDone(null);
            setFieldErrors((e) => ({ ...e, item: undefined }));
          }}
          onPicked={() => focusNumber(bodyRef.current)}
          variations={variations}
          failed={variationsFailed}
          onRetry={onRetryVariations}
          error={fieldErrors.item}
        />
        <Field label="From" error={fieldErrors.pool}>
          <PoolPicker label="From" value={from} pools={pools} onChange={setFromChoice} />
        </Field>
        <Field label="To">
          <PoolPicker label="To" value={to} pools={pools.filter((p) => p.key !== from)} onChange={setToChoice} />
        </Field>
        <Field label="Quantity" required error={fieldErrors.qty}>
          <NumberInput value={qty} onChange={setQty} min={1} />
        </Field>
        <Field label="Note">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Moved to Thamel display stock."
          />
        </Field>
      </div>
    </Drawer>
  );
}

function CountDrawer({
  pools,
  poolsFailed,
  onRetryPools,
  variations,
  variationsFailed,
  onRetryVariations,
  preferredPool,
  onSaved,
  onClose,
}: DrawerProps) {
  const toast = useToast();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [variationId, setVariationId] = useState("");
  const [poolChoice, setPoolChoice] = useState<string | null>(null);
  const [counted, setCounted] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ item?: string; pool?: string; count?: string }>({});

  const pool =
    poolChoice !== null && pools.some((p) => p.key === poolChoice)
      ? poolChoice
      : (pools.find((p) => p.key === preferredPool)?.key ?? "");

  useUnsavedGuard((!!variationId || counted !== null || !!note.trim()) && !saving);

  const name = (k: string) => pools.find((p) => p.key === k)?.name ?? k;

  const submit = async () => {
    const errs: { item?: string; pool?: string; count?: string } = {};
    if (!variationId) errs.item = "Pick the item you counted.";
    if (!pool) errs.pool = "Pick where you counted.";
    if (counted === null || !Number.isInteger(counted) || counted < 0) errs.count = "Enter the number counted (0 or more).";
    setFieldErrors(errs);
    if (errs.item || errs.pool || errs.count || counted === null) return;
    setSaving(true);
    setError(null);
    setInfo(null);
    setDone(null);
    try {
      const res = await fetch("/api/sysuser/stock/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variationId, showroomKey: pool, countedQty: counted, note: note.trim() || null }),
      });
      if (!res.ok) {
        const msg = await errorMessage(res, "The count could not be saved.");
        // A count equal to the recorded balance needs no correction: news, not a failure.
        if (res.status === 409 && msg.startsWith("Count matches")) setInfo(msg);
        else setError(msg);
        return;
      }
      const j = await res.json().catch(() => null);
      const delta: number | undefined = j?.movement?.delta;
      const item = variations.find((v) => v.id === variationId)?.label ?? "item";
      const change = delta === undefined ? "" : ` (${delta > 0 ? "+" : ""}${delta})`;
      const msg = `${item}: ${counted} at ${name(pool)}${change}.`;
      setDone(msg);
      toast.success("Count saved", msg);
      setVariationId("");
      setCounted(null);
      setNote("");
      onSaved();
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
      title="Correct a count"
      description="Enter the total you counted on the shelf, not units to add."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
          <Button onClick={submit} loading={saving} disabled={saving}>
            {saving ? "Saving…" : "Save count"}
          </Button>
        </>
      }
    >
      <div ref={bodyRef} className="space-y-4">
        {done && <Banner tone="success" title={`Count saved: ${done}`}>Pick the next item to count another, or press Done.</Banner>}
        {info && <Banner tone="info" title="Already correct">{info}</Banner>}
        {error && <Banner tone="error" title="Could not save the count">{error}</Banner>}
        <PoolsBanner failed={poolsFailed} onRetry={onRetryPools} />
        <ItemField
          value={variationId}
          onChange={(v) => {
            setVariationId(v);
            setDone(null);
            setInfo(null);
            setFieldErrors((e) => ({ ...e, item: undefined }));
          }}
          onPicked={() => focusNumber(bodyRef.current)}
          variations={variations}
          failed={variationsFailed}
          onRetry={onRetryVariations}
          error={fieldErrors.item}
        />
        <Field label="Counted at" required error={fieldErrors.pool}>
          <PoolPicker label="Counted at" value={pool} pools={pools} onChange={setPoolChoice} />
        </Field>
        <Field label="Counted quantity" required error={fieldErrors.count}>
          <NumberInput
            value={counted}
            onChange={(n) => {
              setCounted(n);
              setFieldErrors((e) => ({ ...e, count: undefined }));
            }}
            min={0}
          />
        </Field>
        <Field label="Note">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Shelf count found 2 fewer."
          />
        </Field>
      </div>
    </Drawer>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowRightLeft, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { RowSwitch } from "@/components/sysuser/row-switch";
import { LinkDestinationPicker } from "@/components/sysuser/link-destination-picker";
import { useRecordDrawer } from "@/components/sysuser/use-record-drawer";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/api-error";

interface Row {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  enabled: boolean;
  note: string | null;
}

interface Form {
  fromPath: string;
  toPath: string;
  statusCode: string;
  enabled: boolean;
  note: string;
}

const STATUS_OPTIONS = [
  { value: "308", label: "308 Permanent" },
  { value: "301", label: "301 Permanent" },
  { value: "307", label: "307 Temporary" },
  { value: "302", label: "302 Temporary" },
];

const toForm = (r: Row): Form => ({
  fromPath: r.fromPath,
  toPath: r.toPath,
  statusCode: String(r.statusCode),
  enabled: r.enabled,
  note: r.note ?? "",
});

const toPayload = (f: Form) => ({
  fromPath: f.fromPath.trim(),
  toPath: f.toPath.trim(),
  statusCode: Number(f.statusCode),
  enabled: f.enabled,
  note: f.note.trim() || null,
});

export default function RedirectsPage() {
  return (
    <Suspense>
      <Redirects />
    </Suspense>
  );
}

function Redirects() {
  const toast = useToast();
  const { state, set, clear, isFiltered } = useListState({ q: "", page: "1", limit: "25" });
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/redirects");
      if (!res.ok) throw new Error(String(res.status));
      setRows(((await res.json()) as { redirects?: Row[] }).redirects ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);

  const d = useRecordDrawer<Row, Form>({
    rows,
    idOf: (r) => r.id,
    toForm,
    blank: () => ({ fromPath: "", toPath: "", statusCode: "308", enabled: true, note: "" }),
  });
  useUnsavedGuard(d.dirty);
  const form = d.form;
  const patch = (p: Partial<Form>) => form && d.setForm({ ...form, ...p });

  const q = state.q.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      q
        ? rows.filter((r) => [r.fromPath, r.toPath, r.note ?? ""].some((v) => v.toLowerCase().includes(q)))
        : rows,
    [rows, q],
  );
  const pageSize = [10, 25, 50, 100].includes(Number(state.limit)) ? Number(state.limit) : 25;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, Number(state.page) || 1), totalPages);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  // On/off on the row applies at once; failure puts the switch back.
  const setEnabled = async (r: Row, enabled: boolean) => {
    setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, enabled } : x)));
    const res = await fetch(`/api/sysuser/redirects/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload({ ...toForm(r), enabled })),
    });
    if (!res.ok) {
      setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, enabled: r.enabled } : x)));
      toast.error(`Could not update ${r.fromPath}`, (await readApiError(res, "Try again.")).message);
      return;
    }
    toast.success(enabled ? `${r.fromPath} is on` : `${r.fromPath} is off`);
  };

  const save = async () => {
    if (!form) return;
    setError(null);
    const errs: Record<string, string> = {};
    if (!form.fromPath.trim().startsWith("/") || form.fromPath.trim().length < 2) errs.fromPath = "Must start with /";
    if (!form.toPath.trim()) errs.toPath = "Pick where it should go";
    setFieldErrors(errs);
    if (Object.keys(errs).length) {
      setError("Fix the highlighted fields and save again.");
      return;
    }
    setSaving(true);
    const res = await fetch(d.record ? `/api/sysuser/redirects/${d.record.id}` : "/api/sysuser/redirects", {
      method: d.record ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(form)),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await readApiError(res, "Could not save the redirect");
      if (res.status === 409) {
        setFieldErrors({ fromPath: "A redirect from this address already exists." });
        setError("Fix the highlighted field and save again.");
      } else {
        setFieldErrors(err.fields);
        setError(err.message);
      }
      return;
    }
    const wasNew = d.isNew;
    d.closeNow();
    await load();
    if (wasNew) {
      toast.toast({
        title: `Redirect added: ${form.fromPath.trim()}`,
        variant: "success",
        action: { label: "Add another", onClick: d.openNew },
      });
    } else toast.success("Saved");
  };

  const remove = async () => {
    const r = d.record;
    if (!r) return;
    const ok = await confirm({
      title: `Delete redirect ${r.fromPath} → ${r.toPath}?`,
      description: "Visitors using the old address will get a not-found page.",
      variant: "danger",
      confirmLabel: "Delete redirect",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/redirects/${r.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Delete failed", (await readApiError(res, "Try again.")).message);
      return;
    }
    d.closeNow();
    toast.success("Redirect deleted");
    void load();
  };

  const columns: Column<Row>[] = [
    {
      key: "from",
      header: "From",
      mobile: "title",
      render: (r) => <span className="break-all font-mono text-xs">{r.fromPath}</span>,
    },
    {
      key: "to",
      header: "To",
      render: (r) => (
        <span className="inline-flex items-start gap-1 break-all font-mono text-xs text-metal-text">
          <ArrowRight size={12} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden />
          {r.toPath}
        </span>
      ),
    },
    { key: "code", header: "Type", mobile: "badge", render: (r) => <Badge tone="muted">{r.statusCode}</Badge> },
    {
      key: "enabled",
      header: "Active",
      mobile: "badge",
      render: (r) => (
        <RowSwitch checked={r.enabled} text={r.enabled ? "On" : "Off"} onChange={(v) => void setEnabled(r, v)} />
      ),
    },
  ];

  const empty = isFiltered ? (
    <EmptyState
      title="No redirects match"
      description="Nothing matches that search."
      action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
    />
  ) : (
    <EmptyState
      icon={<ArrowRightLeft size={20} />}
      title="No redirects yet"
      description="Add one when you rename a product or page, so the old address still works."
      action={
        <Button icon={<Plus size={14} />} onClick={d.openNew}>
          New redirect
        </Button>
      }
    />
  );

  return (
    <div>
      <PageHeader
        title="Redirects"
        description="Send visitors from an old address to a new one, for example after a rename."
        actions={
          rows.length > 0 && (
            <Button icon={<Plus size={14} />} onClick={d.openNew}>
              New redirect
            </Button>
          )
        }
      />

      {failed ? (
        <ErrorState title="Could not load redirects" onRetry={() => void load()} />
      ) : (
        <>
          <ListToolbar
            search={
              <SearchInput
                value={state.q}
                onChange={(v) => set({ q: v })}
                placeholder="Search from, to or note"
              />
            }
            count={!loading && rows.length > 0 ? `${filtered.length} of ${rows.length} redirects` : undefined}
            onClear={isFiltered ? clear : null}
          />
          <DataTable
            label="Redirects"
            columns={columns}
            rows={paged}
            rowKey={(r) => r.id}
            rowHref={d.editHref}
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

      <Drawer
        open={d.open}
        dirty={d.dirty}
        onOpenChange={(v) => {
          if (!v) d.closeNow();
        }}
        title={d.isNew ? "New redirect" : "Edit redirect"}
        footer={(close) => (
          <>
            {d.record && (
              <Button variant="danger" className="mr-auto" onClick={() => void remove()}>
                Delete
              </Button>
            )}
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void save()}>
              Save
            </Button>
          </>
        )}
      >
        {form && (
          <div className="space-y-4">
            {error && <Banner tone="error" title={error} />}
            <Field label="From" required error={fieldErrors.fromPath} hint="The old address, starting with / (e.g. /old-singing-bowl).">
              <TextInput
                value={form.fromPath}
                onChange={(e) => patch({ fromPath: e.target.value })}
                placeholder="/old-singing-bowl"
                autoCapitalize="off"
                autoCorrect="off"
              />
            </Field>
            <Field label="To" required error={fieldErrors.toPath} hint="Pick a page or product, or type any address.">
              <div>
                <LinkDestinationPicker
                  value={{ label: "", href: form.toPath }}
                  onChange={(l) => patch({ toPath: l.href })}
                  triggerLabel="Pick…"
                  hideLabel
                />
              </div>
            </Field>
            <Field
              label="Type"
              hint="Permanent: the old address is gone for good. Temporary: it may come back."
            >
              <SegmentedControl
                aria-label="Redirect type"
                value={form.statusCode}
                onChange={(v) => patch({ statusCode: v })}
                options={STATUS_OPTIONS}
                fullWidth
              />
            </Field>
            <Field label="Note" hint="Only you see this.">
              <TextInput value={form.note} onChange={(e) => patch({ note: e.target.value })} />
            </Field>
            <Checkbox
              checked={form.enabled}
              onChange={(v) => patch({ enabled: v })}
              label="Active"
              description="Untick to keep the redirect but stop using it."
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}

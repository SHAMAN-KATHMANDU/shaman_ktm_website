"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { Field, Textarea } from "@/components/ui/field";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { SearchInput } from "@/components/ui/search-input";
import { StatusActions, type StatusAction } from "@/components/ui/status-actions";
import { Tabs, TabList, Tab } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useLoad } from "@/components/sysuser/use-load";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { confirm } from "@/components/ui/confirm";
import { formatDate } from "@/lib/format";

type Status = "new" | "contacted" | "activated" | "rejected";

interface MemberLead {
  id: string;
  name: string;
  whatsapp: string;
  email: string | null;
  source: string;
  status: Status;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  crmLeadId: string | null;
}

const TABS: { value: Status | "all"; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "activated", label: "Activated" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const STATUS_TONE: Record<Status, "success" | "muted" | "gold" | "danger"> = {
  new: "gold",
  contacted: "muted",
  activated: "success",
  rejected: "danger",
};

// Valid next states: new -> contacted -> activated | rejected. A mistake can be
// walked back one step (activated -> contacted, rejected -> new).
function nextActions(lead: MemberLead): StatusAction<Status>[] {
  const reject: StatusAction<Status> = {
    to: "rejected",
    label: "Reject",
    danger: true,
    confirmTitle: `Reject ${lead.name}'s sign-up?`,
    confirmDescription: "They stay in the Rejected list and can be reopened.",
  };
  switch (lead.status) {
    case "new":
      return [
        { to: "contacted", label: "Mark contacted" },
        { to: "activated", label: "Activate" },
        reject,
      ];
    case "contacted":
      return [{ to: "activated", label: "Activate" }, reject];
    case "activated":
      return [{ to: "contacted", label: "Back to contacted" }];
    default:
      return [{ to: "new", label: "Reopen" }];
  }
}

const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, "")}`;

function MemberLeadsList() {
  const router = useRouter();
  const toast = useToast();
  const { state, set } = useListState({ status: "new", q: "", open: "" });
  const filtered = state.q !== "" || state.status !== "new";
  const clear = () => set({ q: "", status: "new" });
  const tab = (TABS.some((t) => t.value === state.status) ? state.status : "new") as Status | "all";

  const { data, loading, failed, reload } = useLoad<{ leads: MemberLead[] }>("/api/sysuser/member-leads");
  const all = useMemo(() => data?.leads ?? [], [data]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length, new: 0, contacted: 0, activated: 0, rejected: 0 };
    for (const l of all) c[l.status] = (c[l.status] ?? 0) + 1;
    return c;
  }, [all]);

  const rows = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    return all.filter(
      (l) =>
        (tab === "all" || l.status === tab) &&
        (!q || [l.name, l.whatsapp, l.email ?? ""].some((v) => v.toLowerCase().includes(q))),
    );
  }, [all, tab, state.q]);

  useScrollRestore(!loading);
  const onSearch = useCallback((q: string) => set({ q }), [set]);

  // The open record is in the URL (?open=<id>), so a row is a real link and
  // Back/reload keep the drawer.
  const openId = state.open || null;
  const setOpenId = (id: string | null) => set({ open: id ?? "" }, { resetPage: false });
  const [override, setOverride] = useState<Record<string, MemberLead>>({});
  const open = openId ? (override[openId] ?? all.find((l) => l.id === openId) ?? null) : null;

  const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  useEffect(() => {
    setNoteDraft(open?.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId]);
  const noteDirty = !!open && noteDraft !== (open.note ?? "");
  useUnsavedGuard(noteDirty);
  const closeDrawer = async () => {
    if (noteDirty) {
      const ok = await confirm({ title: "Discard this note?", description: "You typed a note and did not save it.", confirmLabel: "Discard", cancelLabel: "Keep editing", variant: "danger" });
      if (!ok) return;
    }
    setOpenId(null);
  };
  // "Add to Leads" unmounts its button; hand focus to the link that replaces it so Escape still works.
  const leadsLink = useRef<HTMLAnchorElement>(null);
  const focusLeadsLink = useRef(false);
  useEffect(() => {
    if (focusLeadsLink.current && open?.crmLeadId) {
      focusLeadsLink.current = false;
      leadsLink.current?.focus();
    }
  }, [open?.crmLeadId]);

  const patch = async (lead: MemberLead, body: { status: Status; note?: string | null }) => {
    const res = await fetch(`/api/sysuser/member-leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const j = await res.json().catch(() => null);
    const updated: MemberLead | null = j?.lead ? { ...lead, ...j.lead, crmLeadId: lead.crmLeadId } : null;
    if (updated) setOverride((o) => ({ ...o, [lead.id]: updated }));
    reload();
    return updated;
  };

  const changeStatus = async (lead: MemberLead, to: Status) => {
    const from = lead.status;
    const dirtyNote = open?.id === lead.id && noteDraft !== (lead.note ?? "");
    const updated = await patch(lead, { status: to, ...(dirtyNote ? { note: noteDraft } : {}) });
    if (!updated) {
      toast.error("Status not changed", "The update failed. Try again.");
      return;
    }
    toast.toast({
      title: `${lead.name} is now ${to}`,
      variant: "success",
      action: {
        label: "Undo",
        onClick: () => {
          void patch(updated, { status: from }).then((u) => {
            if (!u) toast.error("Could not undo", "The update failed.");
          });
        },
      },
    });
  };

  const saveNote = async () => {
    if (!open) return;
    setSavingNote(true);
    const updated = await patch(open, { status: open.status, note: noteDraft });
    setSavingNote(false);
    if (updated) toast.success("Note saved");
    else toast.error("Note not saved", "The update failed. Try again.");
  };

  // One-way copy into the CRM. A repeat is rejected server-side (409 carries
  // the existing lead id), so a second tap just opens it.
  const promote = async (lead: MemberLead) => {
    const res = await fetch(`/api/sysuser/member-leads/${lead.id}/promote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const j = await res.json().catch(() => null);
    const crmId: string | undefined = res.ok ? j?.lead?.id : res.status === 409 ? j?.availableOptions?.[0] : undefined;
    if (!crmId) {
      toast.error("Could not add to Leads", j?.message ?? "Try again.");
      return;
    }
    focusLeadsLink.current = true;
    setOverride((o) => ({ ...o, [lead.id]: { ...(o[lead.id] ?? lead), crmLeadId: crmId } }));
    reload();
    toast.toast({
      title: res.ok ? `${lead.name} added to Leads` : `${lead.name} is already in Leads`,
      variant: res.ok ? "success" : "info",
      action: { label: "Open lead", onClick: () => router.push(`/sysuser/crm/${crmId}`) },
    });
  };

  const exportCsv = () => {
    const header = "name,whatsapp,email,status,source,note,createdAt";
    const lines = rows.map((r) =>
      [r.name, r.whatsapp, r.email ?? "", r.status, r.source, r.note ?? "", r.createdAt]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `member-signups-${tab}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: Column<MemberLead>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (r) => (
        <span className="font-medium">{r.name}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "130px",
      mobile: "badge",
      render: (r) => (
        <span className="inline-flex flex-wrap gap-1">
          <Badge tone={STATUS_TONE[r.status] ?? "muted"}>{cap(r.status)}</Badge>
          {r.crmLeadId && <Badge tone="muted">In Leads</Badge>}
        </span>
      ),
    },
    {
      key: "whatsapp",
      header: "WhatsApp",
      render: (r) => (
        <a className="underline hover:text-metal-text" href={waLink(r.whatsapp)} target="_blank" rel="noreferrer">
          {r.whatsapp}
        </a>
      ),
    },
    {
      key: "email",
      header: "Email",
      render: (r) => (r.email ? <span className="break-all">{r.email}</span> : <span className="text-ink-soft">—</span>),
    },
    { key: "createdAt", header: "Received", width: "120px", render: (r) => formatDate(r.createdAt) },
    {
      key: "next",
      header: "",
      width: "150px",
      mobile: "hide",
      render: (r) => {
        const first = nextActions(r).find((a) => !a.danger && (r.status === "new" || r.status === "contacted"));
        return first ? (
          <Button size="sm" variant="secondary" onClick={() => changeStatus(r, first.to)}>
            {first.label}
          </Button>
        ) : null;
      },
    },
  ];

  const tabLabel = TABS.find((t) => t.value === tab)?.label.toLowerCase();

  return (
    <div>
      <PageHeader
        title="Member sign-ups"
        description="Join requests from the homepage. Work them new, contacted, then activated."
        actions={
          <Button variant="secondary" icon={<Download size={14} />} onClick={exportCsv} disabled={rows.length === 0}>
            Export CSV
          </Button>
        }
      />

      <Tabs defaultValue="new" value={tab} onValueChange={(v) => set({ status: v })}>
        <TabList>
          {TABS.map((t) => (
            <Tab key={t.value} value={t.value} badge={<span className="text-xs tabular-nums text-ink-soft">{counts[t.value] ?? 0}</span>}>
              {t.label}
            </Tab>
          ))}
        </TabList>
      </Tabs>

      <div className="mt-4">
        <ListToolbar
          search={<SearchInput value={state.q} onChange={onSearch} placeholder="Search by name, WhatsApp or email" />}
          count={failed ? undefined : `${rows.length} ${rows.length === 1 ? "sign-up" : "sign-ups"}`}
          onClear={filtered ? clear : null}
        />
      </div>

      {failed ? (
        <ErrorState
          title="Could not load member sign-ups"
          description="The list did not load. Check your connection and try again."
          onRetry={reload}
        />
      ) : (
        <DataTable
          label="Member sign-ups"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          rowHref={(r) => {
            const next = new URLSearchParams();
            if (state.status !== "new") next.set("status", state.status);
            if (state.q) next.set("q", state.q);
            next.set("open", r.id);
            return `/sysuser/member-leads?${next}`;
          }}
          loading={loading}
          empty={
            state.q ? (
              <EmptyState
                icon={<UserPlus size={20} />}
                title={`No sign-ups match "${state.q}"`}
                action={<Button variant="secondary" onClick={() => set({ q: "" })}>Clear search</Button>}
              />
            ) : tab === "all" || counts.all === 0 ? (
              <EmptyState
                icon={<UserPlus size={20} />}
                title="No member sign-ups yet"
                description="People who join the Member Circle on the homepage appear here."
              />
            ) : (
              <EmptyState
                icon={<UserPlus size={20} />}
                title={`No ${tabLabel} sign-ups`}
                description="Everything in this list has moved on, or nobody has signed up yet."
                action={counts.all > 0 ? <Button variant="secondary" onClick={() => set({ status: "all" })}>Show all</Button> : undefined}
              />
            )
          }
        />
      )}

      <Drawer
        open={!!open}
        onOpenChange={(o) => !o && closeDrawer()}
        title={open?.name}
        description={open ? `Received ${formatDate(open.createdAt)} · via ${open.source}` : undefined}
        footer={
          open && (
            <StatusActions
              actions={nextActions(open)}
              onChange={(to) => changeStatus(open, to)}
            />
          )
        }
      >
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={STATUS_TONE[open.status] ?? "muted"}>{cap(open.status)}</Badge>
              {open.crmLeadId && <Badge tone="muted">In Leads</Badge>}
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-ink-soft">WhatsApp</dt>
                <dd>
                  <a className="underline hover:text-metal-text" href={waLink(open.whatsapp)} target="_blank" rel="noreferrer">
                    {open.whatsapp}
                  </a>
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-ink-soft">Email</dt>
                <dd className="break-all">{open.email ?? "—"}</dd>
              </div>
            </dl>
            <Field label="Note" hint="Visible to staff only.">
              <Textarea rows={3} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="What was said, what to do next" />
            </Field>
            <Button
              variant="secondary"
              size="sm"
              loading={savingNote}
              disabled={noteDraft === (open.note ?? "")}
              onClick={saveNote}
            >
              Save note
            </Button>
            <div className="border-t border-line pt-4">
              {open.crmLeadId ? (
                <Link ref={leadsLink} href={`/sysuser/crm/${open.crmLeadId}`} className="text-sm text-metal-text underline">
                  Open this person in Leads
                </Link>
              ) : (
                <Button variant="secondary" onClick={() => promote(open)}>
                  Add to Leads
                </Button>
              )}
              <p className="mt-1.5 text-xs text-ink-soft">Copies the person into the Leads pipeline once. This list keeps its own status.</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default function MemberLeadsPage() {
  return (
    <Suspense>
      <MemberLeadsList />
    </Suspense>
  );
}

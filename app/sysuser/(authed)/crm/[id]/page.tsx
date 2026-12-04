"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Building2, MessageSquarePlus, Pencil } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { DateInput } from "@/components/ui/date-input";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StatusActions, type StatusAction } from "@/components/ui/status-actions";
import { prompt } from "@/components/ui/prompt";
import { useToast } from "@/components/ui/toast";
import { lastUsed, rememberLastUsed } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import {
  LIST_RETURN_KEY,
  STATUS_LABEL,
  STATUS_TONE,
  TERMINAL,
  dateToIso,
  fmtDateTime,
  fmtDay,
  interestLabel,
  nepalDate,
  type LeadStatusValue,
} from "../shared";

interface HistoryRow {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  createdAt: string;
  changedByStaff: { id: string; name: string };
}

interface FollowupRow {
  id: string;
  channel: string;
  gotResponse: boolean;
  notes: string | null;
  followupAt: string;
  staff: { id: string; name: string };
}

interface LeadDetail {
  id: string;
  name: string;
  phone: string;
  phoneAlt: string | null;
  email: string | null;
  interest: string;
  status: string;
  askedLocation: boolean;
  willVisit: boolean;
  visitDate: string | null;
  followUpDate: string | null;
  notes: string | null;
  evidenceUrl: string | null;
  linkedSaleId: string | null;
  linkedB2bAccountId: string | null;
  createdAt: string;
  source: { id: string; label: string };
  assignedStaff: { id: string; name: string } | null;
  createdByStaff: { id: string; name: string };
  showroom: { key: string; name: string } | null;
  statusHistory: HistoryRow[];
  followups: FollowupRow[];
}

interface Option {
  value: string;
  label: string;
}

const CHANNELS: Option[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "call", label: "Phone call" },
  { value: "sms", label: "SMS" },
  { value: "messenger", label: "Messenger" },
  { value: "instagram", label: "Instagram DM" },
  { value: "in_person", label: "In person" },
];

// The likeliest next status first: StatusActions makes the first safe one primary.
const NEXT_ORDER: Record<string, LeadStatusValue[]> = {
  new: ["hot", "warm", "cold", "purchase", "dnc"],
  hot: ["purchase", "warm", "cold", "new", "dnc"],
  warm: ["hot", "purchase", "cold", "new", "dnc"],
  cold: ["hot", "warm", "purchase", "new", "dnc"],
  // Terminal leads can only be reopened into a working status.
  purchase: ["hot", "warm", "cold", "new"],
  dnc: ["new", "warm", "hot", "cold"],
};

const jsonHeaders = { "Content-Type": "application/json" };

export default function CrmLeadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"missing" | "failed" | null>(null);
  const [backHref, setBackHref] = useState("/sysuser/crm");

  const [staff, setStaff] = useState<Option[]>([]);
  const [showrooms, setShowrooms] = useState<Option[]>([]);
  const [note, setNote] = useState("");
  const [followupOpen, setFollowupOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [converting, setConverting] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/sysuser/crm/${params.id}`);
        if (res.status === 404) {
          setLead(null);
          setLoadError("missing");
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const j = await res.json();
        setLead(j.lead);
      } catch {
        // Keep what is on screen after a failed silent refresh.
        if (!silent) setLead(null);
        setLoadError("failed");
      } finally {
        setLoading(false);
      }
    },
    [params.id],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    try {
      const qs = sessionStorage.getItem(LIST_RETURN_KEY);
      if (qs) setBackHref(`/sysuser/crm?${qs}`);
    } catch {}
    const get = (url: string) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    get("/api/sysuser/staff?active=1").then((j) =>
      setStaff((j?.staff ?? []).map((s: { id: string; name: string }) => ({ value: s.id, label: s.name }))),
    );
    get("/api/sysuser/showrooms").then((j) =>
      setShowrooms((j?.showrooms ?? []).map((s: { key: string; name: string }) => ({ value: s.key, label: s.name }))),
    );
  }, []);

  useUnsavedGuard(note.trim() !== "");

  const back = { href: backHref, label: "Leads" };

  const changeStatus = async (to: LeadStatusValue) => {
    if (!lead) return;
    try {
      const res = await fetch(`/api/sysuser/crm/${lead.id}/status`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({
          toStatus: to,
          note: note.trim() || null,
          // Moving out of purchase/dnc is a deliberate reopen, recorded as such.
          reopen: TERMINAL.includes(lead.status),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        toast.error(j?.message ?? "Status change failed. Try again.");
        return;
      }
      toast.success(`${lead.name} is now ${STATUS_LABEL[to].toLowerCase()}`);
      setNote("");
      await load(true);
    } catch {
      toast.error("Could not reach the server. Try again.");
    }
  };

  const convert = async () => {
    if (!lead) return;
    const companyName = await prompt({
      title: `Convert ${lead.name} to a trade account?`,
      description: "Creates a trade account from this lead's contact details. Finish the rest in Wholesale.",
      label: "Company name",
      initial: lead.name,
      confirmLabel: "Convert",
      validate: (v) => (v.trim() ? null : "Enter a company name"),
    });
    if (!companyName) return;
    setConverting(true);
    try {
      const res = await fetch("/api/sysuser/b2b/convert-lead", {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          crmLeadId: lead.id,
          account: {
            companyName: companyName.trim(),
            contactPerson: lead.name,
            phone: lead.phone,
            email: lead.email,
            accountType: "other",
            showroomKey: lead.showroom?.key ?? null,
            ownerStaffId: lead.assignedStaff?.id ?? null,
          },
        }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        toast.error(j?.message ?? "Could not convert this lead.");
        return;
      }
      toast.toast({
        title: "Trade account created",
        description: companyName.trim(),
        variant: "success",
        action: { label: "Open account", onClick: () => router.push(`/sysuser/b2b/${j.account.id}`) },
      });
      await load(true);
    } catch {
      toast.error("Could not reach the server. Try again.");
    } finally {
      setConverting(false);
    }
  };

  if (loading) {
    return (
      <div>
        <PageHeader title="Lead" back={back} />
        <SkeletonRows label="Loading lead" />
      </div>
    );
  }
  if (!lead) {
    return (
      <div>
        <PageHeader title="Lead" back={back} />
        {loadError === "missing" ? (
          <EmptyState
            title="This lead no longer exists"
            description="It may have been removed. Go back to the list to find it."
            action={
              <Link href={back.href} className="text-sm text-metal-text underline">
                Back to Leads
              </Link>
            }
          />
        ) : (
          <ErrorState title="Could not load this lead" onRetry={() => load()} />
        )}
      </div>
    );
  }

  const isTerminal = TERMINAL.includes(lead.status);
  const actions: StatusAction<LeadStatusValue>[] = (NEXT_ORDER[lead.status] ?? [])
    .filter((s) => s !== lead.status)
    .map((s) =>
      s === "dnc"
        ? {
            to: s,
            label: "Do not contact",
            danger: true,
            confirmTitle: `Mark ${lead.name} as do not contact?`,
            confirmDescription: "They will drop out of follow-ups. You can reopen the lead later.",
          }
        : {
            to: s,
            label: isTerminal
              ? `Reopen as ${STATUS_LABEL[s].toLowerCase()}`
              : s === "purchase"
                ? "Mark purchased"
                : `Mark ${STATUS_LABEL[s].toLowerCase()}`,
          },
    );

  const canConvert = lead.interest === "wholesale_b2b" && !lead.linkedB2bAccountId;

  const detail = (label: string, value: React.ReactNode) => (
    <div>
      <dt className="text-[10px] uppercase tracking-wider text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-sm">{value}</dd>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        back={back}
        title={lead.name}
        meta={
          <>
            <Badge tone={STATUS_TONE[lead.status] ?? "neutral"}>
              {STATUS_LABEL[lead.status] ?? lead.status}
            </Badge>
            <span>{interestLabel(lead.interest)}</span>
            <span>· {lead.source.label}</span>
          </>
        }
        description={`${lead.phone}${lead.email ? ` · ${lead.email}` : ""}`}
        actions={
          <>
            <Button variant="secondary" icon={<MessageSquarePlus size={14} />} onClick={() => setFollowupOpen(true)}>
              Log follow-up
            </Button>
            <Button variant="secondary" icon={<Pencil size={14} />} onClick={() => setEditOpen(true)}>
              Edit follow-up and owner
            </Button>
            {canConvert && (
              <Button variant="secondary" icon={<Building2 size={14} />} loading={converting} onClick={convert}>
                Convert to trade account
              </Button>
            )}
          </>
        }
      />

      {loadError === "failed" && (
        <Banner
          tone="warning"
          title="Could not refresh this lead"
          action={
            <Button size="sm" variant="secondary" onClick={() => load(true)}>
              Retry
            </Button>
          }
        />
      )}

      <Card title={isTerminal ? "Reopen this lead" : "Move this lead on"}>
        <div className="space-y-4">
          <Field label="Note" hint="Optional. Shows in the history with the change.">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </Field>
          <StatusActions actions={actions} onChange={changeStatus} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Details" className="lg:col-span-2">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {detail("Outlet", lead.showroom?.name ?? "—")}
            {detail("Assigned to", lead.assignedStaff?.name ?? "Unassigned")}
            {detail("Recorded by", lead.createdByStaff.name)}
            {detail("Follow-up due", fmtDay(lead.followUpDate))}
            {detail("Visit date", fmtDay(lead.visitDate))}
            {detail("Recorded", fmtDateTime(lead.createdAt))}
            {lead.phoneAlt && detail("Alt phone", lead.phoneAlt)}
            {detail("Asked for location", lead.askedLocation ? "Yes" : "No")}
            {detail("Says they'll visit", lead.willVisit ? "Yes" : "No")}
            {lead.linkedSaleId &&
              detail(
                "Linked sale",
                <Link href={`/sysuser/sales/${lead.linkedSaleId}`} className="text-metal-text underline">
                  Open sale
                </Link>,
              )}
            {lead.linkedB2bAccountId &&
              detail(
                "Trade account",
                <Link href={`/sysuser/b2b/${lead.linkedB2bAccountId}`} className="text-metal-text underline">
                  Open account
                </Link>,
              )}
          </dl>
          {lead.notes && (
            <div className="mt-4 border-t border-line pt-4">
              <div className="text-[10px] uppercase tracking-wider text-ink-soft">Notes</div>
              <p className="mt-0.5 whitespace-pre-wrap text-sm">{lead.notes}</p>
            </div>
          )}
          {lead.evidenceUrl && (
            <div className="mt-4 border-t border-line pt-4">
              <div className="text-[10px] uppercase tracking-wider text-ink-soft">Evidence</div>
              <a href={lead.evidenceUrl} target="_blank" rel="noreferrer" className="text-sm underline">
                View screenshot
              </a>
            </div>
          )}
        </Card>

        <Card title="Status history">
          <ol className="-m-5 divide-y divide-line">
            {lead.statusHistory.map((h) => (
              <li key={h.id} className="p-4 text-sm">
                <div className="flex items-center gap-2">
                  {h.fromStatus ? (
                    <>
                      <span className="text-ink-soft">{STATUS_LABEL[h.fromStatus] ?? h.fromStatus}</span>
                      <span className="text-ink-soft">→</span>
                    </>
                  ) : (
                    <span className="text-ink-soft">Created as</span>
                  )}
                  <Badge tone={STATUS_TONE[h.toStatus] ?? "neutral"}>
                    {STATUS_LABEL[h.toStatus] ?? h.toStatus}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-ink-soft">
                  {fmtDateTime(h.createdAt)} · {h.changedByStaff.name}
                </div>
                {h.note && <p className="mt-1 text-xs text-ink-soft">{h.note}</p>}
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {lead.followups.length === 0 ? (
        <EmptyState
          title="No follow-ups logged yet"
          description="Log each time you reach out, and whether they answered."
          action={
            <Button variant="secondary" icon={<MessageSquarePlus size={14} />} onClick={() => setFollowupOpen(true)}>
              Log follow-up
            </Button>
          }
        />
      ) : (
        <Card title={`Follow-ups (${lead.followups.length})`}>
          <ul className="-m-5 divide-y divide-line">
            {lead.followups.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
                <Badge tone="neutral">{CHANNELS.find((c) => c.value === f.channel)?.label ?? f.channel}</Badge>
                <Badge tone={f.gotResponse ? "success" : "muted"}>{f.gotResponse ? "Replied" : "No reply"}</Badge>
                <span className="text-xs text-ink-soft">
                  {fmtDateTime(f.followupAt)} · {f.staff.name}
                </span>
                {f.notes && <span className="w-full text-xs text-ink-soft">{f.notes}</span>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {followupOpen && (
        <FollowupDrawer
          lead={lead}
          onClose={() => setFollowupOpen(false)}
          onSaved={() => {
            setFollowupOpen(false);
            load(true);
          }}
        />
      )}
      {editOpen && (
        <EditDrawer
          lead={lead}
          staff={staff}
          showrooms={showrooms}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            load(true);
          }}
        />
      )}
    </div>
  );
}

function FollowupDrawer({
  lead,
  onClose,
  onSaved,
}: {
  lead: LeadDetail;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const remembered = lastUsed("followupChannel");
  const [channel, setChannel] = useState(
    CHANNELS.some((c) => c.value === remembered) ? remembered : "whatsapp",
  );
  const [replied, setReplied] = useState<"yes" | "no">("no");
  const [notes, setNotes] = useState("");
  const [nextDue, setNextDue] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useUnsavedGuard(notes.trim() !== "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sysuser/crm/${lead.id}/followups`, {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({
          channel,
          gotResponse: replied === "yes",
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.message ?? "Could not log the follow-up. Try again.");
        return;
      }
      rememberLastUsed("followupChannel", channel);
      let dateFailed = false;
      if (nextDue) {
        // Second existing endpoint: the next follow-up date.
        const r2 = await fetch(`/api/sysuser/crm/${lead.id}`, {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ followUpDate: dateToIso(nextDue) }),
        });
        dateFailed = !r2.ok;
      }
      if (dateFailed) toast.error("Follow-up logged, but the next follow-up date was not saved.");
      else toast.success("Follow-up logged");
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
      title="Log follow-up"
      description={lead.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="followup-form" loading={saving}>
            {saving ? "Saving…" : "Log follow-up"}
          </Button>
        </>
      }
    >
      <form id="followup-form" onSubmit={submit} className="space-y-4">
        {error && (
          <Banner tone="error" title="Follow-up not saved">
            {error}
          </Banner>
        )}
        <Field label="Channel" required>
          <Select value={channel} onChange={setChannel} options={CHANNELS} />
        </Field>
        <Field label="Did they reply?">
          <SegmentedControl
            aria-label="Did they reply?"
            value={replied}
            onChange={setReplied}
            options={[
              { value: "yes", label: "Replied" },
              { value: "no", label: "No reply" },
            ]}
          />
        </Field>
        <Field label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </Field>
        <Field label="Next follow-up" hint="Optional. The lead shows on the Dashboard when it is due.">
          <DateInput value={nextDue} onChange={setNextDue} showToday />
        </Field>
      </form>
    </Drawer>
  );
}

function EditDrawer({
  lead,
  staff,
  showrooms,
  onClose,
  onSaved,
}: {
  lead: LeadDetail;
  staff: Option[];
  showrooms: Option[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [followUp, setFollowUp] = useState<string | null>(nepalDate(lead.followUpDate));
  const [visit, setVisit] = useState<string | null>(nepalDate(lead.visitDate));
  const [assigned, setAssigned] = useState(lead.assignedStaff?.id ?? "");
  const [outlet, setOutlet] = useState(lead.showroom?.key ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const outletOptions: Option[] = [{ value: "", label: "No outlet" }, ...showrooms];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sysuser/crm/${lead.id}`, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({
          // Only changed dates are sent, so saving outlet or owner never rewrites a stored date.
          ...(followUp !== nepalDate(lead.followUpDate) ? { followUpDate: dateToIso(followUp) } : {}),
          ...(visit !== nepalDate(lead.visitDate) ? { visitDate: dateToIso(visit) } : {}),
          assignedStaffId: assigned || null,
          showroomKey: outlet || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(j?.message ?? "Could not save. Try again.");
        return;
      }
      toast.success("Lead updated");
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
      title="Edit follow-up and owner"
      description={lead.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-lead-form" loading={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <form id="edit-lead-form" onSubmit={submit} className="space-y-4">
        {error && (
          <Banner tone="error" title="Not saved">
            {error}
          </Banner>
        )}
        <Field label="Follow-up due">
          <DateInput value={followUp} onChange={setFollowUp} showToday />
        </Field>
        <Field label="Visit date">
          <DateInput value={visit} onChange={setVisit} />
        </Field>
        <Field label="Assigned to">
          <Select
            value={assigned}
            onChange={setAssigned}
            options={[{ value: "", label: "Unassigned" }, ...staff]}
          />
        </Field>
        <Field label="Outlet">
          {outletOptions.length <= 5 ? (
            <SegmentedControl aria-label="Outlet" value={outlet} onChange={setOutlet} options={outletOptions} />
          ) : (
            <Select value={outlet} onChange={setOutlet} options={outletOptions} />
          )}
        </Field>
      </form>
    </Drawer>
  );
}

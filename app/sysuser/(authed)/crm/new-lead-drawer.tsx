"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DateInput } from "@/components/ui/date-input";
import { Drawer } from "@/components/ui/drawer";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { lastUsed, rememberLastUsed, useMe } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { INTERESTS, PHONE_PATTERN, STATUSES, STATUS_LABEL, dateToIso } from "./shared";

export interface Option {
  value: string;
  label: string;
}

interface Form {
  name: string;
  phone: string;
  // undefined = the person has not chosen yet, so the default applies.
  sourceId?: string;
  interest: string;
  showroomKey?: string;
  assignedStaffId?: string;
  phoneAlt: string;
  email: string;
  askedLocation: boolean;
  willVisit: boolean;
  visitDate: string | null;
  followUpDate: string | null;
  status: string;
  notes: string;
}

const EMPTY: Form = {
  name: "",
  phone: "",
  interest: "retail",
  phoneAlt: "",
  email: "",
  askedLocation: false,
  willVisit: false,
  visitDate: null,
  followUpDate: null,
  status: "new",
  notes: "",
};

// Mounted only while open, so every opening starts from clean defaults.
export function NewLeadDrawer({
  open,
  onClose,
  onSaved,
  sources,
  staff,
  showrooms,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  sources: Option[];
  staff: Option[];
  showrooms: Option[];
}) {
  if (!open) return null;
  return (
    <DrawerBody
      onClose={onClose}
      onSaved={onSaved}
      sources={sources}
      staff={staff}
      showrooms={showrooms}
    />
  );
}

function DrawerBody({
  onClose,
  onSaved,
  sources,
  staff,
  showrooms,
}: Omit<Parameters<typeof NewLeadDrawer>[0], "open">) {
  const router = useRouter();
  const toast = useToast();
  const me = useMe();
  const [form, setForm] = useState<Form>(EMPTY);
  const [more, setMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; source?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ id: string; name: string } | null>(null);

  const remembered = lastUsed("leadSource");
  const sourceId =
    form.sourceId ?? (sources.some((s) => s.value === remembered) ? remembered : "");
  const showroomKey = form.showroomKey ?? me?.staff?.defaultShowroomKey ?? "";
  const assignedStaffId = form.assignedStaffId ?? me?.staff?.id ?? "";
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  useUnsavedGuard(!saved && (form.name.trim() !== "" || form.phone.trim() !== ""));

  const outletOptions: Option[] = [{ value: "", label: "No outlet" }, ...showrooms];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "Enter the lead's name";
    if (!form.phone.trim()) next.phone = "Enter a phone number";
    else if (!PHONE_PATTERN.test(form.phone.trim()))
      next.phone = "Use digits, spaces, + ( ) or -, 7 to 20 characters";
    if (!sourceId) next.source = "Pick how they reached us";
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await fetch("/api/sysuser/crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          phoneAlt: form.phoneAlt.trim() || null,
          email: form.email.trim() || null,
          sourceId,
          interest: form.interest,
          status: form.status,
          askedLocation: form.askedLocation,
          willVisit: form.willVisit,
          visitDate: dateToIso(form.visitDate),
          followUpDate: dateToIso(form.followUpDate),
          showroomKey: showroomKey || null,
          assignedStaffId: assignedStaffId || null,
          notes: form.notes.trim() || null,
        }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setFormError(j?.message ?? "Could not save the lead. Try again.");
        return;
      }
      rememberLastUsed("leadSource", sourceId);
      const lead = { id: j.lead.id as string, name: form.name.trim() };
      setSaved(lead);
      onSaved();
      toast.toast({
        title: "Lead recorded",
        description: lead.name,
        variant: "success",
        action: { label: "Open lead", onClick: () => router.push(`/sysuser/crm/${lead.id}`) },
      });
    } catch {
      setFormError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const addAnother = () => {
    setSaved(null);
    setForm(EMPTY);
    setMore(false);
    setErrors({});
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onClose()}
      title={saved ? "Lead recorded" : "New lead"}
      footer={
        saved ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Done
            </Button>
            <Button variant="secondary" onClick={() => router.push(`/sysuser/crm/${saved.id}`)}>
              Open lead
            </Button>
            <Button onClick={addAnother}>Add another</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="new-lead-form" loading={saving}>
              {saving ? "Saving…" : "Save lead"}
            </Button>
          </>
        )
      }
    >
      {saved ? (
        <Banner tone="success" title={`${saved.name} is saved`}>
          Add the next enquiry, or open this lead to log a follow-up.
        </Banner>
      ) : (
        <form id="new-lead-form" onSubmit={submit} className="space-y-4" noValidate>
          {formError && <Banner tone="error" title="Lead not saved">{formError}</Banner>}
          <Field label="Name" required error={errors.name}>
            <TextInput
              value={form.name}
              onChange={(e) => patch({ name: e.target.value })}
              autoComplete="off"
              autoFocus
            />
          </Field>
          <Field label="Phone" required error={errors.phone}>
            <TextInput
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => patch({ phone: e.target.value })}
              placeholder="+977 98…"
            />
          </Field>
          <Field label="Source" required error={errors.source} hint="How they reached us">
            <Select
              value={sourceId}
              onChange={(v) => {
                patch({ sourceId: v });
                setErrors((e) => ({ ...e, source: undefined }));
              }}
              options={sources}
              placeholder="Select source…"
            />
          </Field>
          <Field label="Interest" hint="What they want to buy">
            <SegmentedControl
              aria-label="Interest"
              value={form.interest}
              onChange={(v) => patch({ interest: v })}
              options={INTERESTS}
            />
          </Field>
          <Field label="Outlet">
            {outletOptions.length <= 5 ? (
              <SegmentedControl
                aria-label="Outlet"
                value={showroomKey}
                onChange={(v) => patch({ showroomKey: v })}
                options={outletOptions}
              />
            ) : (
              <Select value={showroomKey} onChange={(v) => patch({ showroomKey: v })} options={outletOptions} />
            )}
          </Field>
          <Field label="Assigned to">
            <Select
              value={assignedStaffId}
              onChange={(v) => patch({ assignedStaffId: v })}
              options={[{ value: "", label: "Unassigned" }, ...staff]}
            />
          </Field>

          <div className="border-t border-line pt-3">
            <button
              type="button"
              aria-expanded={more}
              aria-controls="new-lead-more"
              onClick={() => setMore((m) => !m)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-metal-text hover:underline pointer-coarse:min-h-11"
            >
              More details
              <ChevronDown size={14} className={more ? "rotate-180" : ""} aria-hidden />
            </button>
            {more && (
              <div id="new-lead-more" className="mt-3 space-y-4">
                <Field label="Alt phone">
                  <TextInput
                    type="tel"
                    inputMode="tel"
                    value={form.phoneAlt}
                    onChange={(e) => patch({ phoneAlt: e.target.value })}
                  />
                </Field>
                <Field label="Email">
                  <TextInput
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => patch({ email: e.target.value })}
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Checkbox
                    checked={form.askedLocation}
                    onChange={(v) => patch({ askedLocation: v })}
                    label="Asked for location"
                  />
                  <Checkbox
                    checked={form.willVisit}
                    onChange={(v) => patch({ willVisit: v })}
                    label="Says they'll visit"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Visit date">
                    <DateInput value={form.visitDate} onChange={(v) => patch({ visitDate: v })} />
                  </Field>
                  <Field label="Follow-up date">
                    <DateInput value={form.followUpDate} onChange={(v) => patch({ followUpDate: v })} />
                  </Field>
                </div>
                <Field label="Starting status">
                  <Select
                    value={form.status}
                    onChange={(v) => patch({ status: v })}
                    options={STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
                  />
                </Field>
                <Field label="Notes">
                  <Textarea
                    value={form.notes}
                    onChange={(e) => patch({ notes: e.target.value })}
                    rows={3}
                  />
                </Field>
              </div>
            )}
          </div>
        </form>
      )}
    </Drawer>
  );
}

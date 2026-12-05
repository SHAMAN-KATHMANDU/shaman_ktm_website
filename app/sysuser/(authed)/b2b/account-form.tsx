"use client";

// The trade-account form, shared by the New account page and the Edit drawer.

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Section } from "@/components/ui/section";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { useLoad } from "@/components/sysuser/use-load";
import { useMe } from "@/components/sysuser/use-me";
import { apiErrorMessage } from "@/components/sysuser/api-error";

export const ACCOUNT_TYPES = [
  { value: "hotel", label: "Hotel" },
  { value: "spa", label: "Spa" },
  { value: "interior", label: "Interior" },
  { value: "retailer", label: "Retailer" },
  { value: "exporter", label: "Exporter" },
  { value: "other", label: "Other" },
];

export const ACCOUNT_STATUSES = ["prospect", "active", "dormant", "lost"] as const;

export interface AccountValues {
  id: string;
  companyName: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  panNo: string | null;
  accountType: string;
  status: string;
  tier: number | null;
  ownerStaff: { id: string; name: string } | null;
  notes: string | null;
}

interface Tier {
  tier: number;
  label: string;
  discountPct: number;
  commissionPct: number;
}

// Same rule as the API (lib/validation/schemas.ts tradePhone), so the field
// error shows before the request.
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function useAccountForm(account?: AccountValues | null) {
  const me = useMe();
  const [f, setF] = useState({
    companyName: account?.companyName ?? "",
    contactPerson: account?.contactPerson ?? "",
    phone: account?.phone ?? "",
    email: account?.email ?? "",
    address: account?.address ?? "",
    panNo: account?.panNo ?? "",
    accountType: account?.accountType ?? "hotel",
    tier: account?.tier != null ? String(account.tier) : "",
    status: account?.status ?? "prospect",
    ownerStaffId: account?.ownerStaff?.id ?? "",
    notes: account?.notes ?? "",
  });
  const [ownerTouched, setOwnerTouched] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setDirty(true);
    if (k === "ownerStaffId") setOwnerTouched(true);
  };

  // New accounts are owned by the person creating them unless they pick someone else.
  const ownerId = account || ownerTouched ? f.ownerStaffId : (me?.staff?.id ?? "");

  const errors = {
    companyName: f.companyName.trim() ? null : "Enter the company name.",
    phone: !f.phone.trim() || PHONE_RE.test(f.phone.trim()) ? null : "Use digits, spaces, + ( ) or -, 7 to 20 characters.",
    email: !f.email.trim() || EMAIL_RE.test(f.email.trim()) ? null : "Enter a valid email address.",
  };

  /** Creates or updates. Returns the account id, or null with `error` / field errors shown. */
  const save = async (): Promise<string | null> => {
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return null;
    setSaving(true);
    setError(null);
    const res = await fetch(account ? `/api/sysuser/b2b/accounts/${account.id}` : "/api/sysuser/b2b/accounts", {
      method: account ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        companyName: f.companyName.trim(),
        contactPerson: f.contactPerson.trim() || null,
        phone: f.phone.trim() || null,
        email: f.email.trim() || null,
        address: f.address.trim() || null,
        panNo: f.panNo.trim() || null,
        accountType: f.accountType,
        tier: f.tier ? Number(f.tier) : null,
        status: f.status,
        ownerStaffId: ownerId || null,
        notes: f.notes.trim() || null,
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      setError(await apiErrorMessage(res, "The account was not saved. Check your connection and try again."));
      return null;
    }
    const j = await res.json().catch(() => null);
    setDirty(false);
    return j?.account?.id ?? account?.id ?? "";
  };

  return { f, set, ownerId, errors, dirty, saving, submitted, error, save };
}

export type AccountForm = ReturnType<typeof useAccountForm>;

export function AccountFields({ form, autoFocus }: { form: AccountForm; autoFocus?: boolean }) {
  const { f, set, ownerId, errors, submitted } = form;
  const staff = useLoad<{ staff: { id: string; name: string }[] }>("/api/sysuser/staff?active=1").data?.staff ?? [];
  const tiers = useLoad<{ tiers: Tier[] }>("/api/sysuser/b2b/tiers").data?.tiers ?? [];
  const tierOptions = [
    { value: "", label: "Not agreed", description: "No default discount" },
    ...tiers.map((t) => ({
      value: String(t.tier),
      label: t.label,
      description: `${t.discountPct}% off, ${t.commissionPct}% commission`,
    })),
  ];

  return (
    <div className="space-y-6">
      {form.error && (
        <Banner tone="error" title="The account was not saved">
          {form.error}
        </Banner>
      )}

      <Section title="Company">
        <Field label="Company name" required error={submitted ? errors.companyName : null}>
          <TextInput value={f.companyName} onChange={(e) => set("companyName", e.target.value)} autoFocus={autoFocus} />
        </Field>
        <Field label="Type">
          <Select value={f.accountType} onChange={(v) => set("accountType", v)} options={ACCOUNT_TYPES} />
        </Field>
      </Section>

      <Section title="Contact">
        <Field label="Contact person">
          <TextInput value={f.contactPerson} onChange={(e) => set("contactPerson", e.target.value)} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" error={submitted || f.phone ? errors.phone : null}>
            <TextInput type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Email" error={submitted || f.email ? errors.email : null}>
            <TextInput type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
        </div>
        <Field label="Address">
          <TextInput value={f.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" />
        </Field>
        <Field label="PAN number" hint="Used on invoices.">
          <TextInput inputMode="numeric" value={f.panNo} onChange={(e) => set("panNo", e.target.value)} />
        </Field>
      </Section>

      <Section title="Terms">
        <Field label="Status">
          <SegmentedControl
            aria-label="Status"
            value={f.status as (typeof ACCOUNT_STATUSES)[number]}
            onChange={(v) => set("status", v)}
            options={ACCOUNT_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
          />
        </Field>
        <Field label="Tier" hint="Sets the default discount on quotes. Can stay unset until agreed.">
          <RadioGroup variant="card" cols={4} value={f.tier} onChange={(v) => set("tier", v)} options={tierOptions} />
        </Field>
        <Field label="Owner">
          <Select
            value={ownerId}
            onChange={(v) => set("ownerStaffId", v)}
            options={[{ value: "", label: "Unassigned" }, ...staff.map((s) => ({ value: s.id, label: s.name }))]}
            searchable
          />
        </Field>
      </Section>

      <Field label="Notes">
        <Textarea rows={3} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
    </div>
  );
}

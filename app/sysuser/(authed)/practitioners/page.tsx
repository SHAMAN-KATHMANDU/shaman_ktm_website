"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { Plus, UserRound, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Field } from "@/components/ui/field";
import { FieldGrid, Section } from "@/components/ui/section";
import { NumberInput } from "@/components/ui/number-input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useScrollRestore } from "@/components/ui/use-list-state";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { useRecordDrawer } from "@/components/sysuser/use-record-drawer";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/web-form-errors";

// Practitioners: who leads each service (e.g. a sound healer). Each one shows
// on the page of every service linked below.

interface Row {
  id: string;
  name: string;
  nameNe: string | null;
  role: string | null;
  roleNe: string | null;
  bio: string;
  bioNe: string | null;
  training: string | null;
  trainingNe: string | null;
  photoUrl: string | null;
  published: boolean;
  position: number;
  services: { slug: string; name: string }[];
}

interface Form {
  name: string;
  nameNe: string | null;
  role: string;
  roleNe: string | null;
  bio: string;
  bioNe: string | null;
  training: string;
  trainingNe: string | null;
  photoUrl: string;
  published: boolean;
  position: number | null;
  serviceSlugs: string[];
}

const toForm = (r: Row): Form => ({
  name: r.name,
  nameNe: r.nameNe,
  role: r.role ?? "",
  roleNe: r.roleNe,
  bio: r.bio,
  bioNe: r.bioNe,
  training: r.training ?? "",
  trainingNe: r.trainingNe,
  photoUrl: r.photoUrl ?? "",
  published: r.published,
  position: r.position,
  serviceSlugs: r.services.map((s) => s.slug),
});

// Every save sends the whole practitioner: the route replaces all fields and
// the service links, so a partial body would clear them.
const toPayload = (f: Form) => ({ ...f, position: f.position ?? 0 });

export default function PractitionersPage() {
  return (
    <Suspense>
      <Practitioners />
    </Suspense>
  );
}

function Practitioners() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [services, setServices] = useState<{ slug: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/practitioners");
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { practitioners?: Row[] };
      setRows(j.practitioners ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    void fetch("/api/sysuser/services")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setServices(j?.services ?? []))
      .catch(() => {});
  }, [load]);

  useScrollRestore(!loading);

  const d = useRecordDrawer<Row, Form>({
    rows,
    idOf: (r) => r.id,
    toForm,
    blank: () => ({
      name: "",
      nameNe: null,
      role: "",
      roleNe: null,
      bio: "",
      bioNe: null,
      training: "",
      trainingNe: null,
      photoUrl: "",
      published: true,
      position: (rows.at(-1)?.position ?? 0) + 10,
      serviceSlugs: [],
    }),
  });
  useUnsavedGuard(d.dirty);
  const form = d.form;

  const patch = (p: Partial<Form>) => form && d.setForm({ ...form, ...p });

  // Published on the row applies at once; failure puts the switch back.
  const setPublished = async (r: Row, published: boolean) => {
    setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, published } : x)));
    const res = await fetch(`/api/sysuser/practitioners/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload({ ...toForm(r), published })),
    });
    if (!res.ok) {
      setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, published: r.published } : x)));
      toast.error(`Could not update ${r.name}`, (await readApiError(res, "Try again.")).message);
      return;
    }
    toast.success(published ? `${r.name} is on the website` : `${r.name} is hidden`);
  };

  const save = async () => {
    if (!form) return;
    setError(null);
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.bio.trim()) errs.bio = "Bio is required";
    setFieldErrors(errs);
    if (Object.keys(errs).length) {
      setError("Fill in the highlighted fields and save again.");
      return;
    }
    setSaving(true);
    const res = await fetch(d.record ? `/api/sysuser/practitioners/${d.record.id}` : "/api/sysuser/practitioners", {
      method: d.record ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(form)),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await readApiError(res);
      setFieldErrors(err.fields);
      setError(err.message);
      return;
    }
    const wasNew = d.isNew;
    d.closeNow();
    setFieldErrors({});
    await load();
    if (wasNew) {
      toast.toast({
        title: `Added ${form.name.trim()}`,
        variant: "success",
        action: { label: "Add another", onClick: d.openNew },
      });
    } else toast.success("Saved");
  };

  const remove = async () => {
    const r = d.record;
    if (!r) return;
    const ok = await confirm({
      title: `Delete practitioner "${r.name}"?`,
      description: "To hide them without losing the profile, turn off Published instead.",
      variant: "danger",
      confirmLabel: "Delete practitioner",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/practitioners/${r.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Delete failed", (await readApiError(res, "Try again.")).message);
      return;
    }
    d.closeNow();
    toast.success(`Deleted ${r.name}`);
    void load();
  };

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.photoUrl} alt="" className="h-10 w-10 shrink-0 object-cover" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-surface text-ink-soft">
              <UserRound size={16} />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink">{r.name}</span>
            {r.role && <span className="block truncate text-xs font-normal text-ink-soft">{r.role}</span>}
          </span>
        </div>
      ),
    },
    {
      key: "services",
      header: "Leads",
      render: (r) => (r.services.length ? r.services.map((s) => s.name).join(", ") : "No service yet"),
    },
    {
      key: "ne",
      header: "Nepali",
      mobile: "hide",
      render: (r) => (r.nameNe ? <Badge tone="success">Done</Badge> : <Badge tone="muted">Missing</Badge>),
    },
    {
      key: "published",
      header: "On website",
      mobile: "badge",
      render: (r) => (
        <Switch
          size="sm"
          checked={r.published}
          label={r.published ? "Published" : "Hidden"}
          onChange={(v) => void setPublished(r, v)}
        />
      ),
    },
  ];

  const unlinked = services.filter((s) => !form?.serviceSlugs.includes(s.slug));

  return (
    <div>
      <PageHeader
        title="Practitioners"
        description="Who leads each service. A practitioner shows on the page of every service they are linked to."
        actions={
          rows.length > 0 && (
            <Button icon={<Plus size={14} />} onClick={d.openNew}>
              New practitioner
            </Button>
          )
        }
      />

      {failed ? (
        <ErrorState title="Could not load practitioners" onRetry={() => void load()} />
      ) : (
        <DataTable
          label="Practitioners"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          rowHref={d.editHref}
          loading={loading}
          empty={
            <EmptyState
              icon={<UserRound size={20} />}
              title="No practitioners yet"
              description="Add the people who lead your sessions: a photo, a short bio and their training."
              action={
                <Button onClick={d.openNew} icon={<Plus size={14} />}>
                  New practitioner
                </Button>
              }
            />
          }
        />
      )}

      <Drawer
        open={d.open}
        onOpenChange={(v) => {
          if (!v) void d.close();
        }}
        width="xl"
        title={d.isNew ? "New practitioner" : "Edit practitioner"}
        footer={
          <>
            {d.record && (
              <Button variant="danger" className="mr-auto" onClick={() => void remove()}>
                Delete
              </Button>
            )}
            <Button variant="secondary" onClick={() => void d.close()}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void save()}>
              Save
            </Button>
          </>
        }
      >
        {form && (
          <div className="space-y-6">
            {error && <Banner tone="error" title={error} />}
            <Section title="Profile">
              <div className="space-y-4">
                <div>
                  <BilingualField
                    label="Name"
                    required
                    enValue={form.name}
                    neValue={form.nameNe}
                    onEnChange={(v) => patch({ name: v })}
                    onNeChange={(v) => patch({ nameNe: v })}
                  />
                  {fieldErrors.name && <p className="mt-1 text-xs text-rakta" role="alert">{fieldErrors.name}</p>}
                </div>
                <BilingualField
                  label="Role"
                  enValue={form.role}
                  neValue={form.roleNe}
                  onEnChange={(v) => patch({ role: v })}
                  onNeChange={(v) => patch({ roleNe: v })}
                  placeholder="Sound healer"
                />
                <div>
                  <BilingualField
                    label="Bio"
                    required
                    multiline
                    enValue={form.bio}
                    neValue={form.bioNe}
                    onEnChange={(v) => patch({ bio: v })}
                    onNeChange={(v) => patch({ bioNe: v })}
                    hint="Markdown. A few sentences in their own words works best."
                  />
                  {fieldErrors.bio && <p className="mt-1 text-xs text-rakta" role="alert">{fieldErrors.bio}</p>}
                </div>
                <BilingualField
                  label="Training and certifications"
                  multiline
                  enValue={form.training}
                  neValue={form.trainingNe}
                  onEnChange={(v) => patch({ training: v })}
                  onNeChange={(v) => patch({ trainingNe: v })}
                  hint="Markdown list, e.g. - Sound healing training, Kathmandu, 2019. Only what they can show."
                />
                <Field label="Photo" error={fieldErrors.photoUrl}>
                  <div className="flex flex-wrap items-center gap-3">
                    {form.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.photoUrl} alt="" className="h-20 w-16 object-cover" />
                    )}
                    <ImageUploader
                      onUploaded={(url) => patch({ photoUrl: url })}
                      label={form.photoUrl ? "Replace photo" : "Upload photo"}
                    />
                    {form.photoUrl && (
                      <Button size="sm" variant="secondary" onClick={() => patch({ photoUrl: "" })}>
                        Remove
                      </Button>
                    )}
                  </div>
                </Field>
              </div>
            </Section>

            <Section title="Services">
              <Field label="Leads these services">
                <div className="space-y-2">
                  {form.serviceSlugs.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {form.serviceSlugs.map((slug) => (
                        <li
                          key={slug}
                          className="inline-flex items-center gap-1 border border-line bg-surface pl-2 text-xs text-ink"
                        >
                          {services.find((s) => s.slug === slug)?.name ?? slug}
                          <IconButton
                            label={`Remove ${services.find((s) => s.slug === slug)?.name ?? slug}`}
                            icon={<X size={12} />}
                            onClick={() => patch({ serviceSlugs: form.serviceSlugs.filter((s) => s !== slug) })}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  {unlinked.length > 0 ? (
                    <Select
                      value=""
                      aria-label="Add a service"
                      placeholder="Add a service"
                      onChange={(slug) => patch({ serviceSlugs: [...form.serviceSlugs, slug] })}
                      options={unlinked.map((s) => ({ value: s.slug, label: s.name }))}
                    />
                  ) : (
                    services.length === 0 && <p className="text-sm text-ink-soft">No services yet.</p>
                  )}
                </div>
              </Field>
            </Section>

            <Section title="Order and visibility">
              <FieldGrid cols={2}>
                <Field label="Position" hint="Lower comes first">
                  <NumberInput value={form.position} min={0} onChange={(v) => patch({ position: v })} />
                </Field>
                <div className="pt-6">
                  <Checkbox
                    checked={form.published}
                    onChange={(v) => patch({ published: v })}
                    label="Published"
                    description="Shown on the website when ticked."
                  />
                </div>
              </FieldGrid>
            </Section>
          </div>
        )}
      </Drawer>
    </div>
  );
}

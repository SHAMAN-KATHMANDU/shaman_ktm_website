"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { Field } from "@/components/ui/field";
import { FieldGrid, Section } from "@/components/ui/section";
import { NumberInput } from "@/components/ui/number-input";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Banner } from "@/components/ui/banner";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/web-form-errors";

// One practitioner on its own page (bilingual profile, photo, services, order):
// too long for a drawer. /sysuser/practitioners/new creates, /<id> edits.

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


const blank = (nextPosition: number): Form => ({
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
  position: nextPosition,
  serviceSlugs: [],
});

export default function PractitionerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [snap, setSnap] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "failed">("loading");
  const [services, setServices] = useState<{ slug: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/sysuser/practitioners");
      if (!res.ok) throw new Error(String(res.status));
      const list = ((await res.json()) as { practitioners?: Row[] }).practitioners ?? [];
      let next: Form;
      if (isNew) next = blank((list.at(-1)?.position ?? 0) + 10);
      else {
        const row = list.find((r) => r.id === id);
        if (!row) {
          setStatus("missing");
          return;
        }
        next = toForm(row);
      }
      setForm(next);
      setSnap(JSON.stringify(next));
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }, [id, isNew]);

  useEffect(() => {
    void load();
    void fetch("/api/sysuser/services")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setServices(j?.services ?? []))
      .catch(() => {});
  }, [load]);

  const dirty = !!form && JSON.stringify(form) !== snap;
  useUnsavedGuard(dirty);

  const back = { href: "/sysuser/practitioners", label: "Practitioners" };

  if (status === "loading") {
    return (
      <div>
        <PageHeader title="Practitioner" back={back} />
        <SkeletonRows rows={6} label="Loading practitioner" />
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div>
        <PageHeader title="Practitioner" back={back} />
        <ErrorState title="Could not load this practitioner" onRetry={() => void load()} />
      </div>
    );
  }
  if (status === "missing" || !form) {
    return (
      <div>
        <PageHeader title="Practitioner" back={back} />
        <ErrorState
          title="This practitioner does not exist"
          description="They may have been deleted."
          action={<Button variant="secondary" onClick={() => router.push(back.href)}>Back to practitioners</Button>}
        />
      </div>
    );
  }

  const patch = (p: Partial<Form>) => setForm({ ...form, ...p });

  const save = async () => {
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
    const res = await fetch(isNew ? "/api/sysuser/practitioners" : `/api/sysuser/practitioners/${id}`, {
      method: isNew ? "POST" : "PUT",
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
    setSnap(JSON.stringify(form)); // clean, so the unsaved-changes guard lets us leave
    if (isNew) {
      toast.toast({
        title: `Added ${form.name.trim()}`,
        variant: "success",
        action: { label: "Add another", onClick: () => router.push("/sysuser/practitioners/new") },
      });
      router.push(back.href);
    } else toast.success("Saved");
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete practitioner "${form.name}"?`,
      description: "To hide them without losing the profile, turn off Published instead.",
      variant: "danger",
      confirmLabel: "Delete practitioner",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/practitioners/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Delete failed", (await readApiError(res, "Try again.")).message);
      return;
    }
    setSnap(JSON.stringify(form));
    toast.success(`Deleted ${form.name}`);
    router.push(back.href);
  };

  const unlinked = services.filter((s) => !form.serviceSlugs.includes(s.slug));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={isNew ? "New practitioner" : form.name || "Practitioner"}
        back={back}
        actions={
          !isNew && <Menu items={[{ label: "Delete practitioner", danger: true, onSelect: () => void remove() }]} />
        }
      />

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

      <div className="mt-6">
        <StickySaveBar
          visible={dirty}
          saving={saving}
          onSave={() => void save()}
          onDiscard={() => {
            setForm(JSON.parse(snap) as Form);
            setError(null);
            setFieldErrors({});
          }}
        />
      </div>
    </div>
  );
}

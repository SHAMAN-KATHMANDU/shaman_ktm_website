"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, MapPin, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { IconButton } from "@/components/ui/icon-button";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { SlugInput } from "@/components/ui/slug-input";
import { Banner } from "@/components/ui/banner";
import { Drawer } from "@/components/ui/drawer";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useScrollRestore } from "@/components/ui/use-list-state";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { useRecordDrawer } from "@/components/sysuser/use-record-drawer";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/api-error";
import { ImageField } from "@/components/sysuser/image-uploader";

interface Row {
  key: string;
  name: string;
  nameNe: string | null;
  address: string;
  addressNe: string | null;
  whatsapp: string;
  mapEmbedUrl: string | null;
  hours?: string | null;
  hoursNe?: string | null;
  openingHours?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string | null;
  directions?: string | null;
  directionsNe?: string | null;
  imageUrl?: string | null;
  position: number;
  /** false = closed: not listed on the website. */
  active?: boolean;
}

interface Form {
  key: string;
  name: string;
  nameNe: string | null;
  address: string;
  addressNe: string | null;
  whatsapp: string;
  mapEmbedUrl: string;
  hours: string;
  hoursNe: string | null;
  openingHours: string;
  latitude: string;
  longitude: string;
  mapUrl: string;
  directions: string;
  directionsNe: string | null;
  imageUrl: string;
  position: number;
  active: boolean;
}

const num = (v: string) => (v.trim() === "" ? null : Number(v));

// Every save sends the whole showroom: the route replaces all fields, the
// Nepali name and address included.
const payload = (f: Form) => ({
  key: f.key.trim(),
  name: f.name.trim(),
  nameNe: f.nameNe || null,
  address: f.address.trim(),
  addressNe: f.addressNe || null,
  whatsapp: f.whatsapp.trim(),
  mapEmbedUrl: f.mapEmbedUrl.trim() || null,
  hours: f.hours.trim() || null,
  hoursNe: f.hoursNe || null,
  openingHours: f.openingHours.trim() || null,
  latitude: num(f.latitude),
  longitude: num(f.longitude),
  mapUrl: f.mapUrl.trim() || null,
  directions: f.directions.trim() || null,
  directionsNe: f.directionsNe || null,
  imageUrl: f.imageUrl || null,
  position: f.position,
  active: f.active,
});

const toForm = (r: Row): Form => ({
  key: r.key,
  name: r.name,
  nameNe: r.nameNe ?? null,
  address: r.address,
  addressNe: r.addressNe ?? null,
  whatsapp: r.whatsapp,
  mapEmbedUrl: r.mapEmbedUrl ?? "",
  hours: r.hours ?? "",
  hoursNe: r.hoursNe ?? null,
  openingHours: r.openingHours ?? "",
  latitude: r.latitude == null ? "" : String(r.latitude),
  longitude: r.longitude == null ? "" : String(r.longitude),
  mapUrl: r.mapUrl ?? "",
  directions: r.directions ?? "",
  directionsNe: r.directionsNe ?? null,
  imageUrl: r.imageUrl ?? "",
  position: r.position,
  active: r.active !== false,
});

export default function ShowroomsPage() {
  return (
    <Suspense>
      <Showrooms />
    </Suspense>
  );
}

function Showrooms() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/showrooms");
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { showrooms?: Row[] };
      setRows(j.showrooms ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
    [rows],
  );

  const d = useRecordDrawer<Row, Form>({
    rows,
    idOf: (r) => r.key,
    toForm,
    blank: () => ({
      key: "",
      name: "",
      nameNe: null,
      address: "",
      addressNe: null,
      whatsapp: "",
      mapEmbedUrl: "",
      hours: "",
      hoursNe: null,
      openingHours: "",
      latitude: "",
      longitude: "",
      mapUrl: "",
      directions: "",
      directionsNe: null,
      imageUrl: "",
      position: sorted.length ? Math.max(...sorted.map((r) => r.position)) + 1 : 0,
      active: true,
    }),
  });
  useUnsavedGuard(d.dirty);
  const form = d.form;
  const patch = (p: Partial<Form>) => form && d.setForm({ ...form, ...p });

  const put = async (r: Row, position: number) => {
    const res = await fetch(`/api/sysuser/showrooms/${r.key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload({ ...toForm(r), position })),
    });
    return res.ok;
  };

  // Moves save the stored rows, never a form with unsaved typing in it.
  const move = async (key: string, dir: -1 | 1) => {
    const i = sorted.findIndex((r) => r.key === key);
    const j = i + dir;
    if (busy || i < 0 || j < 0 || j >= sorted.length) return;
    const a = sorted[i]!;
    const b = sorted[j]!;
    let changed: Row[];
    if (a.position !== b.position) {
      changed = [
        { ...a, position: b.position },
        { ...b, position: a.position },
      ];
    } else {
      // Equal positions: swapping would change nothing, so number the list.
      const order = [...sorted];
      [order[i], order[j]] = [b, a];
      changed = order
        .map((r, idx) => ({ ...r, position: idx }))
        .filter((r) => sorted.find((o) => o.key === r.key)!.position !== r.position);
    }
    setRows((cur) => cur.map((r) => changed.find((c) => c.key === r.key) ?? r));
    setBusy(true);
    const ok = (await Promise.all(changed.map((r) => put(r, r.position)))).every(Boolean);
    setBusy(false);
    if (ok) toast.success("Order saved");
    else {
      toast.error("Could not save the new order");
      void load();
    }
  };

  const save = async () => {
    if (!form) return;
    setError(null);
    const errs: Record<string, string> = {};
    if (!form.key.trim()) errs.key = "Key is required";
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.address.trim()) errs.address = "Address is required";
    if (!form.whatsapp.trim()) errs.whatsapp = "WhatsApp number is required";
    setFieldErrors(errs);
    if (Object.keys(errs).length) {
      setError("Fill in the highlighted fields and save again.");
      return;
    }
    // Closing takes it off the website: ask first, naming the showroom.
    if (d.record && d.record.active !== false && !form.active) {
      const ok = await confirm({
        title: `Close showroom "${form.name.trim()}"?`,
        description: "It is taken off the website. Its stock, sales and staff history stay, and you can open it again.",
        confirmLabel: "Close showroom",
      });
      if (!ok) return;
    }
    setSaving(true);
    const res = await fetch(d.record ? `/api/sysuser/showrooms/${d.record.key}` : "/api/sysuser/showrooms", {
      method: d.record ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload(form)),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await readApiError(
        res,
        d.record ? "Could not save the showroom" : "Could not add the showroom. Is the key already used?",
      );
      setFieldErrors(err.fields);
      setError(err.message);
      return;
    }
    const wasNew = d.isNew;
    d.closeNow();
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
      title: `Delete showroom "${r.name}"?`,
      description: "It disappears from the website. This cannot be undone.",
      variant: "danger",
      confirmLabel: "Delete showroom",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/showrooms/${r.key}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(
        "Delete failed",
        (await readApiError(res, "A showroom that has stock, sales or staff linked to it cannot be deleted.")).message,
      );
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
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink">{r.name}</span>
            {r.active === false && <Badge tone="muted">Closed</Badge>}
          </div>
          <div className="text-xs font-normal text-ink-soft">{r.key}</div>
        </div>
      ),
    },
    { key: "address", header: "Address", render: (r) => r.address },
    { key: "whatsapp", header: "WhatsApp", render: (r) => r.whatsapp },
    {
      key: "order",
      header: "Order",
      width: "7rem",
      render: (r) => {
        const i = sorted.findIndex((x) => x.key === r.key);
        return (
          <div className="flex items-center">
            <IconButton
              label={`Move ${r.name} up`}
              icon={<ArrowUp size={14} />}
              disabled={busy || i <= 0}
              onClick={() => void move(r.key, -1)}
            />
            <IconButton
              label={`Move ${r.name} down`}
              icon={<ArrowDown size={14} />}
              disabled={busy || i >= sorted.length - 1}
              onClick={() => void move(r.key, 1)}
            />
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Showrooms"
        description="Shown on the website: name, address, WhatsApp and map."
        actions={
          rows.length > 0 && (
            <Button icon={<Plus size={14} />} onClick={d.openNew}>
              New showroom
            </Button>
          )
        }
      />

      {failed ? (
        <ErrorState title="Could not load showrooms" onRetry={() => void load()} />
      ) : (
        <DataTable
          label="Showrooms"
          columns={columns}
          rows={sorted}
          rowKey={(r) => r.key}
          rowHref={d.editHref}
          loading={loading}
          empty={
            <EmptyState
              icon={<MapPin size={20} />}
              title="No showrooms yet"
              description="Add a showroom so customers can find it on the website."
              action={
                <Button icon={<Plus size={14} />} onClick={d.openNew}>
                  New showroom
                </Button>
              }
            />
          }
        />
      )}

      <Drawer
        open={d.open}
        dirty={d.dirty}
        onOpenChange={(v) => {
          if (!v) d.closeNow();
        }}
        title={d.isNew ? "New showroom" : "Edit showroom"}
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
            <Field
              label="Key"
              required
              error={fieldErrors.key}
              hint={d.isNew ? "Short id used in stock, sales and staff (e.g. thamel). Cannot be changed later." : "Cannot be changed."}
            >
              {d.isNew ? (
                <SlugInput value={form.key} onChange={(v) => patch({ key: v })} source={form.name} placeholder="thamel" />
              ) : (
                <TextInput value={form.key} readOnly />
              )}
            </Field>
            <div>
              <BilingualField
                label="Address"
                required
                multiline
                enValue={form.address}
                neValue={form.addressNe}
                onEnChange={(v) => patch({ address: v })}
                onNeChange={(v) => patch({ addressNe: v })}
              />
              {fieldErrors.address && <p className="mt-1 text-xs text-rakta" role="alert">{fieldErrors.address}</p>}
            </div>
            <Field
              label="WhatsApp number"
              required
              error={fieldErrors.whatsapp}
              hint="Country code first, digits only, no + (e.g. 9779812345678)."
            >
              <TextInput
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.whatsapp}
                onChange={(e) => patch({ whatsapp: e.target.value })}
              />
            </Field>
            <Checkbox
              checked={form.active}
              onChange={(v) => patch({ active: v })}
              label="Open (shown on the website)"
              description="Untick when this showroom has closed. It stays here with its history."
            />
            <Field label="Google Maps embed link" error={fieldErrors.mapEmbedUrl} hint="Google Maps, Share, Embed a map: paste the link.">
              <Textarea rows={3} value={form.mapEmbedUrl} onChange={(e) => patch({ mapEmbedUrl: e.target.value })} />
            </Field>
            <BilingualField
              label="Opening hours (as visitors read them)"
              enValue={form.hours}
              neValue={form.hoursNe}
              onEnChange={(v) => patch({ hours: v })}
              onNeChange={(v) => patch({ hoursNe: v })}
            />
            <Field
              label="Opening hours for Google"
              error={fieldErrors.openingHours}
              hint='The same hours in this form: "Mo-Su 10:00-19:00", or "Mo-Fr 10:00-19:00, Sa 11:00-17:00".'
            >
              <TextInput value={form.openingHours} onChange={(e) => patch({ openingHours: e.target.value })} placeholder="Mo-Su 10:00-19:00" />
            </Field>
            <Field label="Google Maps place link" error={fieldErrors.mapUrl} hint="Google Maps, Share, Copy link. Used for the Directions button.">
              <TextInput type="url" value={form.mapUrl} onChange={(e) => patch({ mapUrl: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude" error={fieldErrors.latitude} hint="In Google Maps, right-click the pin.">
                <TextInput inputMode="decimal" value={form.latitude} onChange={(e) => patch({ latitude: e.target.value })} placeholder="27.7151" />
              </Field>
              <Field label="Longitude" error={fieldErrors.longitude}>
                <TextInput inputMode="decimal" value={form.longitude} onChange={(e) => patch({ longitude: e.target.value })} placeholder="85.3123" />
              </Field>
            </div>
            <BilingualField
              label="How to find it (from a landmark)"
              multiline
              enValue={form.directions}
              neValue={form.directionsNe}
              onEnChange={(v) => patch({ directions: v })}
              onNeChange={(v) => patch({ directionsNe: v })}
            />
            <ImageField label="Showroom photo" aspect="aspect-[4/3]" value={form.imageUrl} onChange={(v) => patch({ imageUrl: v })} />
          </div>
        )}
      </Drawer>
    </div>
  );
}

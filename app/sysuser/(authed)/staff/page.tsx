"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Checkbox } from "@/components/ui/checkbox";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput } from "@/components/ui/field";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { useMe } from "@/components/sysuser/use-me";
import { readApiError, confirmDiscard } from "@/components/sysuser/people-api";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";

interface StaffRow {
  id: string;
  name: string;
  phone: string | null;
  telegramUserId: string | null;
  defaultShowroomKey: string | null;
  active: boolean;
  defaultShowroom: { key: string; name: string } | null;
  adminUser: { id: string; email: string; role: string } | null;
}

interface ShowroomOption {
  key: string;
  name: string;
}

interface LoginOption {
  id: string;
  email: string;
  role: string;
  staff: { id: string } | null;
}

const NOT_LINKED = "__none";

function StaffPage() {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const me = useMe();
  const role = me?.user?.role;
  const canEdit = role === "owner" || role === "editor";
  const isOwner = role === "owner";

  const { state, set, clear, isFiltered } = useListState({ status: "all" });
  const [rows, setRows] = useState<StaffRow[]>([]);
  const [showrooms, setShowrooms] = useState<ShowroomOption[]>([]);
  const [logins, setLogins] = useState<LoginOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/sysuser/staff");
      if (!res.ok) throw new Error((await readApiError(res, "")).message || `Request failed (${res.status})`);
      const j = await res.json();
      if (id === reqId.current) setRows(j.staff ?? []);
    } catch (e) {
      if (id === reqId.current) setLoadError(e instanceof Error && e.message ? e.message : "Check your connection and try again.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    fetch("/api/sysuser/showrooms")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setShowrooms(j?.showrooms ?? []))
      .catch(() => setShowrooms([]));
  }, [reload]);

  // Only owners may list logins; the Web login field is theirs alone.
  const loadLogins = useCallback(() => {
    if (!isOwner) return;
    fetch("/api/sysuser/users")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setLogins(j?.users ?? []))
      .catch(() => setLogins([]));
  }, [isOwner]);
  useEffect(() => {
    loadLogins();
  }, [loadLogins]);

  useScrollRestore(!loading);

  const editId = params.get("edit");
  const creating = params.get("new") === "1";
  const editing = editId ? rows.find((r) => r.id === editId) ?? null : null;
  const drawerOpen = canEdit && (creating || !!editing);
  // Keep the list filter in the URL while the drawer opens and closes.
  const urlWith = (key: "new" | "edit" | null, value = "1") => {
    const q = new URLSearchParams(params.toString());
    q.delete("new");
    q.delete("edit");
    if (key) q.set(key, value);
    const qs = q.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const close = () => router.replace(urlWith(null), { scroll: false });
  const openNew = () => router.push(urlWith("new"), { scroll: false });

  const shown = rows.filter((r) =>
    state.status === "active" ? r.active : state.status === "inactive" ? !r.active : true,
  );

  const columns: Column<StaffRow>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (r) => (
        <div>
          <div className="font-medium">{r.name}</div>
          {r.phone && <div className="text-xs text-ink-soft">{r.phone}</div>}
        </div>
      ),
    },
    {
      key: "showroom",
      header: "Outlet",
      render: (r) => r.defaultShowroom?.name ?? <Badge tone="muted">Floater</Badge>,
    },
    {
      key: "telegram",
      header: "Telegram",
      render: (r) =>
        r.telegramUserId ? (
          <code className="text-xs">{r.telegramUserId}</code>
        ) : (
          <span className="text-xs text-ink-soft">not registered</span>
        ),
    },
    {
      key: "login",
      header: "Web login",
      render: (r) =>
        r.adminUser ? (
          <span className="text-xs">
            {r.adminUser.email}
            <Badge tone="neutral" className="ml-2">
              {r.adminUser.role}
            </Badge>
          </span>
        ) : (
          <span className="text-xs text-ink-soft">not linked</span>
        ),
    },
    {
      key: "active",
      header: "Status",
      mobile: "badge",
      render: (r) => (r.active ? <Badge tone="success">Active</Badge> : <Badge tone="muted">Inactive</Badge>),
    },
  ];

  const newButton = canEdit ? (
    <Button icon={<Plus size={14} />} onClick={openNew}>
      New staff
    </Button>
  ) : null;

  const body = () => {
    if (loadError) return <ErrorState title="Could not load staff" description={loadError} onRetry={reload} />;
    if (loading) return <SkeletonRows label="Loading staff" />;
    if (rows.length === 0)
      return (
        <EmptyState
          title="No staff yet"
          description="Add each person who will record sales, leads or stock."
          action={canEdit ? <Button variant="secondary" icon={<Plus size={14} />} onClick={openNew}>New staff</Button> : undefined}
        />
      );
    if (shown.length === 0)
      return (
        <EmptyState
          title="No staff match this filter"
          action={<Button variant="secondary" onClick={clear}>Clear filters</Button>}
        />
      );
    return (
      <DataTable
        label="Staff"
        columns={columns}
        rows={shown}
        rowKey={(r) => r.id}
        rowHref={canEdit ? (r) => urlWith("edit", r.id) : undefined}
      />
    );
  };

  return (
    <div>
      <PageHeader title="Staff" actions={newButton} />
      <ListToolbar
        filters={
          <SegmentedControl
            aria-label="Show"
            value={state.status}
            onChange={(v) => set({ status: v })}
            options={[
              { value: "all", label: "All", count: rows.length },
              { value: "active", label: "Active", count: rows.filter((r) => r.active).length },
              { value: "inactive", label: "Inactive", count: rows.filter((r) => !r.active).length },
            ]}
          />
        }
        count={!loading && !loadError ? `${shown.length} ${shown.length === 1 ? "person" : "people"}` : undefined}
        onClear={isFiltered ? clear : null}
      />
      {body()}

      {drawerOpen && (
        <StaffDrawer
          key={editing?.id ?? "new"}
          editing={editing}
          showrooms={showrooms}
          logins={logins}
          isOwner={isOwner}
          onClose={close}
          onSaved={(created) => {
            close();
            reload();
            loadLogins();
            if (created)
              toast.toast({
                title: "Staff created",
                variant: "success",
                action: { label: "Add another", onClick: openNew },
              });
            else toast.success("Staff updated");
          }}
        />
      )}
    </div>
  );
}

function StaffDrawer({
  editing,
  showrooms,
  logins,
  isOwner,
  onClose,
  onSaved,
}: {
  editing: StaffRow | null;
  showrooms: ShowroomOption[];
  logins: LoginOption[];
  isOwner: boolean;
  onClose: () => void;
  onSaved: (created: boolean) => void;
}) {
  const [form, setForm] = useState({
    name: editing?.name ?? "",
    phone: editing?.phone ?? "",
    telegramUserId: editing?.telegramUserId ?? "",
    defaultShowroomKey: editing?.defaultShowroomKey ?? "",
    adminUserId: editing?.adminUser?.id ?? NOT_LINKED,
    active: editing?.active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const initial = useRef(JSON.stringify(form));
  const dirty = JSON.stringify(form) !== initial.current;
  useUnsavedGuard(dirty);
  const requestClose = async () => {
    if (await confirmDiscard(dirty)) onClose();
  };

  // A login can belong to one staff record only, so hide the ones already taken.
  const loginOptions = [
    { value: NOT_LINKED, label: "Not linked" },
    ...logins
      .filter((u) => !u.staff || u.staff.id === editing?.id)
      .map((u) => ({ value: u.id, label: `${u.email} (${u.role})` })),
  ];
  const outletOptions = [
    { value: "", label: "Floater (no outlet)" },
    ...showrooms.map((s) => ({ value: s.key, label: s.name })),
  ];

  const save = async () => {
    if (!form.name.trim()) {
      setFields({ name: "Enter a name" });
      return;
    }
    setSaving(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch(editing ? `/api/sysuser/staff/${editing.id}` : "/api/sysuser/staff", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          telegramUserId: form.telegramUserId.trim() || null,
          defaultShowroomKey: form.defaultShowroomKey || null,
          active: form.active,
          // Only owners see the field, so only owners send it.
          ...(isOwner ? { adminUserId: form.adminUserId === NOT_LINKED ? null : form.adminUserId } : {}),
        }),
      });
      if (!res.ok) {
        const err = await readApiError(res, "Save failed");
        setError(err.message);
        setFields(err.fields);
        return;
      }
      onSaved(!editing);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && requestClose()}
      title={editing ? `Edit ${editing.name}` : "New staff"}
      footer={
        <>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && !Object.keys(fields).some((k) => ["name", "phone", "telegramUserId", "adminUserId"].includes(k)) && <Banner tone="error" title={error} />}
        <Field label="Name" required error={fields.name}>
          <TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sanu" autoComplete="off" />
        </Field>
        <Field label="Phone" error={fields.phone}>
          <TextInput
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+977 98…"
          />
        </Field>
        <Field label="Outlet" hint="Floaters are asked which outlet each time they record something.">
          {outletOptions.length <= 5 ? (
            <SegmentedControl
              aria-label="Outlet"
              value={form.defaultShowroomKey}
              onChange={(v) => setForm({ ...form, defaultShowroomKey: v })}
              options={outletOptions}
            />
          ) : (
            <Select
              value={form.defaultShowroomKey}
              onChange={(v) => setForm({ ...form, defaultShowroomKey: v })}
              options={outletOptions}
            />
          )}
        </Field>
        <Field
          label="Telegram user ID"
          hint="Numeric ID from the bot, not the @username. Leave blank until registered."
          error={fields.telegramUserId}
        >
          <TextInput
            inputMode="numeric"
            value={form.telegramUserId}
            onChange={(e) => setForm({ ...form, telegramUserId: e.target.value })}
            placeholder="123456789"
            autoComplete="off"
          />
        </Field>
        {isOwner && (
          <Field
            label="Web login"
            hint="Links this person to an admin login so their sales and leads are recorded under their name."
            error={fields.adminUserId}
          >
            <Select
              value={form.adminUserId}
              onChange={(v) => setForm({ ...form, adminUserId: v })}
              options={loginOptions}
            />
          </Field>
        )}
        <Checkbox
          checked={form.active}
          onChange={(v) => setForm({ ...form, active: v })}
          label="Active"
          description="Inactive staff keep their history but can't be picked for new records."
        />
      </div>
    </Drawer>
  );
}

export default function Page() {
  return (
    <Suspense>
      <StaffPage />
    </Suspense>
  );
}

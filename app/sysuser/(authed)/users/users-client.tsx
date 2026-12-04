"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, TextInput } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { useScrollRestore } from "@/components/ui/use-list-state";
import { useMe } from "@/components/sysuser/use-me";
import { readApiError, confirmDiscard } from "@/components/sysuser/people-api";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { PasswordRules, passwordValid } from "@/components/sysuser/password-rules";
import { ROLE_RANK, type AdminRole } from "@/lib/auth/roles";

type Role = AdminRole;

interface User {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  lastLoginAt: string | null;
  createdAt: string;
  staff: {
    id: string;
    name: string;
    telegramUserId: string | null;
    defaultShowroomKey: string | null;
    active: boolean;
  } | null;
}

interface Showroom {
  key: string;
  name: string;
}

const ROLES: { value: Role; label: string; says: string }[] = [
  { value: "owner", label: "Owner", says: "Full access, including logins, activity log and AI connections." },
  { value: "editor", label: "Editor", says: "Edits the website and catalog, and records sales, leads and stock." },
  { value: "staff", label: "Staff", says: "Records sales, leads, stock and walk-ins. Cannot edit the website." },
  { value: "viewer", label: "Viewer", says: "Read-only." },
];
const roleOptions = ROLES.map((r) => ({ value: r.value, label: r.label }));
const roleSays = (r: Role) => ROLES.find((x) => x.value === r)?.says ?? "";

function UsersPage() {
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const me = useMe();

  const [rows, setRows] = useState<User[]>([]);
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/sysuser/users");
      if (!res.ok) throw new Error((await readApiError(res, "")).message || `Request failed (${res.status})`);
      const j = await res.json();
      if (id === reqId.current) setRows(j.users ?? []);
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

  useScrollRestore(!loading);

  const outletName = (key: string | null | undefined) =>
    key ? showrooms.find((s) => s.key === key)?.name ?? key : null;

  const editId = params.get("edit");
  const editing = editId ? rows.find((r) => r.id === editId) ?? null : null;
  const creating = params.get("new") === "1";
  const close = () => router.replace(pathname, { scroll: false });
  const openNew = () => router.push(`${pathname}?new=1`, { scroll: false });

  const columns: Column<User>[] = [
    {
      key: "who",
      header: "Login",
      mobile: "title",
      render: (u) => (
        <div>
          <div className="font-medium">{u.name || u.email}</div>
          {u.name && <div className="text-xs text-ink-soft">{u.email}</div>}
          {u.staff && !u.staff.telegramUserId && (
            // On purpose: without an id the bots can't identify them.
            <div className="text-xs text-metal-text">No Telegram id yet</div>
          )}
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      mobile: "badge",
      render: (u) => (
        <Badge tone={u.role === "owner" ? "gold" : u.role === "editor" ? "success" : "muted"}>
          {ROLES.find((r) => r.value === u.role)?.label ?? u.role}
        </Badge>
      ),
    },
    {
      key: "outlet",
      header: "Outlet",
      render: (u) =>
        u.staff ? (
          (outletName(u.staff.defaultShowroomKey) ?? "Floater")
        ) : (
          <span className="text-xs text-ink-soft">no staff record</span>
        ),
    },
    {
      key: "last",
      header: "Last login",
      render: (u) =>
        u.lastLoginAt ? (
          <span className="text-xs">{new Date(u.lastLoginAt).toLocaleString()}</span>
        ) : (
          <span className="text-xs text-ink-soft">never</span>
        ),
    },
  ];

  const newButton = (variant: "primary" | "secondary" = "primary") => (
    <Button variant={variant} icon={<Plus size={14} />} onClick={openNew}>
      New login
    </Button>
  );

  const body = () => {
    if (loadError) return <ErrorState title="Could not load logins" description={loadError} onRetry={reload} />;
    if (loading) return <SkeletonRows label="Loading logins" />;
    if (rows.length === 0)
      return (
        <EmptyState
          icon={<Users size={20} />}
          title="No logins yet"
          description="Create a login to give someone access."
          action={newButton("secondary")}
        />
      );
    return <DataTable label="Team logins" columns={columns} rows={rows} rowKey={(u) => u.id} rowHref={(u) => `${pathname}?edit=${u.id}`} />;
  };

  return (
    <div>
      <PageHeader title="Team logins" actions={newButton()} />
      {body()}

      {/* Not while the first load runs: a portal during hydration is a mismatch (React #418). */}
      {creating && !loading && (
        <NewLoginDrawer
          showrooms={showrooms}
          onClose={close}
          onCreated={() => {
            close();
            reload();
            toast.toast({
              title: "Login created",
              description: "Give them the password; no email is sent.",
              variant: "success",
              action: { label: "Add another", onClick: openNew },
            });
          }}
        />
      )}
      {editing && !creating && (
        <EditLoginDrawer
          key={editing.id}
          user={editing}
          isSelf={!!me?.user?.email && me.user.email === editing.email}
          outlet={outletName(editing.staff?.defaultShowroomKey)}
          onClose={close}
          onChanged={(msg) => {
            toast.success(msg);
            reload();
          }}
          onDeleted={() => {
            close();
            toast.success("Login deleted");
            reload();
          }}
        />
      )}
    </div>
  );
}

function OutletPicker({
  value,
  onChange,
  showrooms,
}: {
  value: string;
  onChange: (v: string) => void;
  showrooms: Showroom[];
}) {
  const options = [{ value: "", label: "Floater (no outlet)" }, ...showrooms.map((s) => ({ value: s.key, label: s.name }))];
  return options.length <= 5 ? (
    <SegmentedControl aria-label="Outlet" value={value} onChange={onChange} options={options} />
  ) : (
    <Select value={value} onChange={onChange} options={options} />
  );
}

function NewLoginDrawer({
  showrooms,
  onClose,
  onCreated,
}: {
  showrooms: Showroom[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [f, setF] = useState({
    email: "",
    name: "",
    role: "editor" as Role,
    password: "",
    telegramUserId: "",
    defaultShowroomKey: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const initial = useRef(JSON.stringify(f));
  const dirty = JSON.stringify(f) !== initial.current;
  useUnsavedGuard(dirty);
  const requestClose = async () => {
    if (await confirmDiscard(dirty)) onClose();
  };

  // Mirrors the server's rule, so the hint matches what will happen.
  const staffWillBeCreated = f.role === "staff" || !!f.telegramUserId.trim();

  const create = async () => {
    const missing: Record<string, string> = {};
    if (!f.email.trim()) missing.email = "Enter an email";
    if (!passwordValid(f.password)) missing.password = "The password does not meet the rules below";
    if (Object.keys(missing).length) return setFields(missing);
    setSaving(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/sysuser/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: f.email.trim(),
          name: f.name.trim() || undefined,
          role: f.role,
          password: f.password,
          telegramUserId: f.telegramUserId.trim() || undefined,
          defaultShowroomKey: f.defaultShowroomKey || undefined,
        }),
      });
      if (!res.ok) {
        const err = await readApiError(res, "Could not create the login");
        setError(err.message);
        setFields(err.fields);
        return;
      }
      onCreated();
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
      title="New login"
      description="They sign in with this email and password. No email is sent."
      footer={
        <>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={create} disabled={saving}>
            {saving ? "Creating…" : "Create login"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && !Object.keys(fields).some((k) => ["email", "name", "password", "telegramUserId"].includes(k)) && <Banner tone="error" title={error} />}
        <Field label="Email" required error={fields.email}>
          <TextInput
            type="email"
            inputMode="email"
            autoComplete="off"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
          />
        </Field>
        <Field label="Name" error={fields.name}>
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" />
        </Field>
        <Field label="Role" required hint={roleSays(f.role)}>
          <SegmentedControl aria-label="Role" value={f.role} onChange={(v) => setF({ ...f, role: v })} options={roleOptions} />
        </Field>
        <Field label="Initial password" required error={fields.password}>
          <TextInput
            type="password"
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
          />
        </Field>
        <PasswordRules value={f.password} />

        <div className="space-y-4 border-t border-line pt-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Staff record</div>
          <p className="text-xs text-ink-soft">
            {staffWillBeCreated
              ? "A staff record is created and linked, so their sales, leads and stock entries carry their name."
              : "Add a Telegram id, or pick the Staff role, to also create a linked staff record."}
          </p>
          <Field label="Telegram user ID" hint="Numeric id, not the @username. Can be added later under Staff." error={fields.telegramUserId}>
            <TextInput
              inputMode="numeric"
              autoComplete="off"
              value={f.telegramUserId}
              onChange={(e) => setF({ ...f, telegramUserId: e.target.value })}
              placeholder="123456789"
            />
          </Field>
          <Field label="Outlet">
            <OutletPicker value={f.defaultShowroomKey} onChange={(v) => setF({ ...f, defaultShowroomKey: v })} showrooms={showrooms} />
          </Field>
        </div>
      </div>
    </Drawer>
  );
}

function EditLoginDrawer({
  user,
  isSelf,
  outlet,
  onClose,
  onChanged,
  onDeleted,
}: {
  user: User;
  isSelf: boolean;
  outlet: string | null;
  onClose: () => void;
  onChanged: (message: string) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"edit" | "password">("edit");
  const [name, setName] = useState(user.name ?? "");
  const [role, setRole] = useState<Role>(user.role);
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const nameChanged = name.trim() !== (user.name ?? "");
  const roleChanged = role !== user.role;
  const who = user.name || user.email;
  const dirty = nameChanged || roleChanged || password !== "";
  useUnsavedGuard(dirty);
  const requestClose = async () => {
    if (await confirmDiscard(dirty)) onClose();
  };

  const patch = async (body: Record<string, unknown>, fallback: string) => {
    setSaving(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch(`/api/sysuser/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await readApiError(res, fallback);
        setError(err.message);
        setFields(err.fields);
        return false;
      }
      return true;
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (roleChanged) {
      const demotion = ROLE_RANK[role] < ROLE_RANK[user.role];
      const ok = await confirm({
        title: `Change ${who} to ${role}?`,
        description: [
          isSelf ? "Your own session stays signed in." : `${who} will be signed out and must sign in again.`,
          demotion ? (isSelf ? "Your AI connections are revoked." : "Their AI connections are revoked.") : "",
        ]
          .filter(Boolean)
          .join(" "),
        confirmLabel: `Change to ${role}`,
        variant: demotion ? "danger" : "default",
      });
      if (!ok) return;
    }
    const body: Record<string, unknown> = {};
    if (roleChanged) body.role = role;
    if (nameChanged) body.name = name.trim() || null;
    if (await patch(body, "Could not save")) {
      onChanged(roleChanged ? `${who} is now ${role}` : "Login updated");
      onClose();
    }
  };

  const setPw = async () => {
    if (!passwordValid(password)) {
      setFields({ password: "The password does not meet the rules below" });
      return;
    }
    if (await patch({ password }, "Password change failed")) {
      onChanged("Password updated");
      onClose();
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete login ${user.email}?`,
      description: "Their access ends now and their AI connections are revoked. Their staff record, if any, stays.",
      confirmLabel: "Delete login",
      variant: "danger",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/sysuser/users/${user.id}`, { method: "DELETE" });
      if (!res.ok) {
        setError((await readApiError(res, "Delete failed")).message);
        return;
      }
      onDeleted();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
  };

  const errorBanner = error && !Object.keys(fields).some((k) => ["name", "password"].includes(k)) && <Banner tone="error" title={error} />;

  if (mode === "password")
    return (
      <Drawer
        open
        onOpenChange={(o) => !o && requestClose()}
        title={`Reset password for ${who}`}
        description={isSelf ? "Use My account to change your own." : `${who} is signed out everywhere and signs in with this password.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMode("edit")}>
              Back
            </Button>
            <Button variant="primary" onClick={setPw} disabled={saving}>
              {saving ? "Saving…" : "Set password"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {errorBanner}
          <Field label="New password" required error={fields.password}>
            <TextInput type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <PasswordRules value={password} />
        </div>
      </Drawer>
    );

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && requestClose()}
      title={who}
      description={user.name ? user.email : undefined}
      footer={
        <>
          <Button variant="danger" onClick={remove} disabled={saving || isSelf} className="mr-auto">
            Delete login
          </Button>
          <Button variant="secondary" onClick={requestClose}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={() => setMode("password")}>
            Reset password
          </Button>
          <Button variant="primary" onClick={save} disabled={saving || (!roleChanged && !nameChanged)}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errorBanner}
        <Field label="Name" error={fields.name}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </Field>
        <Field
          label="Role"
          hint={roleChanged && !isSelf ? `${roleSays(role)} Saving signs them out.` : roleSays(role)}
        >
          <SegmentedControl aria-label="Role" value={role} onChange={setRole} options={roleOptions} />
        </Field>
        <dl className="space-y-1 border-t border-line pt-4 text-xs text-ink-soft">
          <div>
            Last login: {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "never"}
          </div>
          {user.staff && (
            <div>
              Staff record: {user.staff.name} · {outlet ?? "Floater"}
              {user.staff.telegramUserId ? <> · Telegram <code>{user.staff.telegramUserId}</code></> : " · no Telegram id yet"}
            </div>
          )}
        </dl>
      </div>
    </Drawer>
  );
}

export default function UsersClient() {
  return (
    <Suspense>
      <UsersPage />
    </Suspense>
  );
}

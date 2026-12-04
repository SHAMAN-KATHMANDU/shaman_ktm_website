"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useMe } from "@/components/sysuser/use-me";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/people-api";
import { PasswordRules, passwordValid } from "@/components/sysuser/password-rules";

export default function AccountPage() {
  const toast = useToast();
  const me = useMe();
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirmPw, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  useUnsavedGuard(!!(currentPassword || newPassword || confirmPw));

  const mismatch = confirmPw.length > 0 && newPassword !== confirmPw;
  const canSubmit = !!currentPassword && passwordValid(newPassword) && newPassword === confirmPw;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    setFields({});
    setDone(false);
    try {
      const res = await fetch("/api/sysuser/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const err = await readApiError(res, "Could not change the password");
        if (res.status === 401) setFields({ currentPassword: err.message });
        else {
          setError(err.message);
          setFields(err.fields);
        }
        return;
      }
      setCurrent("");
      setNew("");
      setConfirm("");
      setDone(true);
      toast.success("Password updated");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My account"
        meta={me?.user?.email ? <span>{me.user.email}{me.user.role ? ` · ${me.user.role}` : ""}</span> : undefined}
      />

      <form onSubmit={submit} className="max-w-md space-y-4" noValidate>
        <h2 className="font-display text-lg text-ink">Change password</h2>
        {done && <Banner tone="success" title="Password updated">Your other devices are signed out.</Banner>}
        {error && Object.keys(fields).length === 0 && <Banner tone="error" title={error} />}
        <Field label="Current password" required error={fields.currentPassword}>
          <TextInput
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
          />
        </Field>
        <Field label="New password" required error={fields.newPassword}>
          <TextInput
            type="password"
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <PasswordRules value={newPassword} />
        <Field label="Confirm new password" required error={mismatch ? "Passwords don't match" : undefined}>
          <TextInput
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </Field>
        <Button type="submit" variant="primary" disabled={saving || !canSubmit}>
          {saving ? "Saving…" : "Update password"}
        </Button>
      </form>
    </div>
  );
}

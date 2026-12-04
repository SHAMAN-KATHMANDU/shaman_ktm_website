"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/auth/safe-next";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/sysuser/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(j?.message ?? "Check your email and password and try again.");
        return;
      }
      router.push(safeNext(params.get("from"), "/sysuser"));
      router.refresh();
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-bone px-4 text-ink">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 border border-line bg-bone p-6 shadow-card"
      >
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
            Shaman CMS
          </div>
          <h1 className="font-display text-2xl text-ink">Sign in</h1>
        </div>
        {error && <Banner tone="error" title="Could not sign in">{error}</Banner>}
        <Field label="Email" required>
          <TextInput
            type="email"
            inputMode="email"
            required
            autoFocus
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password" required>
          <TextInput
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          loading={busy}
          className="w-full pointer-coarse:h-11"
        >
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        {/* The only entry point into /sysuser/reset: without this link the
            reset flow is unreachable. */}
        <Link
          href="/sysuser/reset"
          className="flex items-center justify-center py-2 pointer-coarse:min-h-11 text-center text-xs text-ink-soft underline underline-offset-2 hover:text-ink"
        >
          Forgot your password?
        </Link>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bone" />}>
      <LoginInner />
    </Suspense>
  );
}

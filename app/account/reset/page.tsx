"use client";

import { useState } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput } from "@/components/ui/field";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";

function ResetForm() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);

  const userId = searchParams.get("uid");
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [expired, setExpired] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const next: typeof errors = {};
    if (!password) next.password = t.forms.required;
    else if (password.length < 8) next.password = t.forms.passwordShort;
    if (confirmPassword !== password) next.confirm = t.forms.passwordMismatch;
    setErrors(next);
    if (next.password || next.confirm) {
      document.getElementById(next.password ? "reset-password" : "reset-confirm")?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/reset", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          token,
          newPassword: password,
        }),
      });
      if (res.ok) {
        setSuccess(true);
      } else if (res.status === 400) {
        // The server refuses an expired or used link: send the visitor to ask for a new one.
        setExpired(true);
      } else {
        setFormError(t.account.reset.failed);
      }
    } catch {
      setFormError(t.common.networkError);
    }
    setLoading(false);
  };

  if (success) {
    return (
      <section className="px-6 py-20 mx-auto max-w-[420px]">
        <h1 className="font-display text-4xl text-ink mb-6 text-center">
          {t.account.reset.success}
        </h1>
        <p className="text-center text-ink-soft mb-8">
          {t.account.reset.successMessage}
        </p>
        <Button href={localizeHref("/account/login", locale)} variant="primary" size="lg" className="w-full">
          {t.account.reset.backToLogin}
        </Button>
      </section>
    );
  }

  // A link opened without its user id or token cannot work: say so up front
  // and offer the way forward, instead of letting the visitor type a password first.
  if (!userId || !token || expired) {
    return (
      <section className="px-6 py-20 mx-auto max-w-[420px] text-center">
        <h1 className="font-display text-h1 text-ink mb-4">{t.account.reset.linkBroken}</h1>
        <p className="text-ink-soft mb-8">{t.account.reset.linkBrokenBody}</p>
        <Button href={localizeHref("/account/forgot", locale)} variant="primary" size="lg" className="w-full">
          {t.account.reset.askAgain}
        </Button>
      </section>
    );
  }

  return (
    <section className="px-6 py-20 mx-auto max-w-[420px]">
      <h1 className="font-display text-4xl text-ink mb-2 text-center">
        {t.account.reset.title}
      </h1>
      <p className="text-center text-ink-soft mb-10 text-sm">
        {t.account.reset.subtitle}
      </p>
      {formError && (
        <div className="mb-6">
          <Banner tone="error" title={formError} />
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field label={t.account.reset.password} required eyebrow error={errors.password} hint={t.forms.passwordShort}>
          <TextInput
            variant="storefront"
            id="reset-password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-required="true"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
            }}
            disabled={loading}
          />
        </Field>
        <Field label={t.account.reset.confirmPassword} required eyebrow error={errors.confirm}>
          <TextInput
            variant="storefront"
            id="reset-confirm"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-required="true"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }));
            }}
            disabled={loading}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          {loading ? t.common.loading : t.account.reset.submit}
        </Button>
      </form>
    </section>
  );
}

export default function ResetPage() {
  return (
    <ResetForm />
  );
}

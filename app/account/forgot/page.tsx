"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput } from "@/components/ui/field";
import { isEmail } from "@/lib/form-checks";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";
import { LocaleLink } from "@/components/site/locale-link";

function ForgotForm() {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !isEmail(email)) {
      setError(!email.trim() ? t.forms.required : t.forms.emailInvalid);
      document.getElementById("forgot-email")?.focus();
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/request-reset", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(true);
        // In dev mode, show the reset URL if available
        if (data.devResetUrl) {
          setDevUrl(data.devResetUrl);
        }
      } else {
        setFormError(t.account.forgot.failed);
      }
    } catch {
      setFormError(t.common.networkError);
    }
    setLoading(false);
  };

  if (sent) {
    return (
      <section className="px-6 py-20 mx-auto max-w-[420px]">
        <h1 className="font-display text-4xl text-ink mb-6 text-center">
          {t.account.forgot.sent}
        </h1>
        <p className="text-center text-ink-soft mb-8">
          {t.account.forgot.checkEmail}
        </p>
        {devUrl && (
          <div className="mb-8 p-4 bg-surface border border-accent">
            <p className="text-xs text-ink-soft mb-2">Dev: Reset link</p>
            <a
              href={devUrl}
              className="text-accent hover:underline break-all text-sm"
            >
              {devUrl}
            </a>
          </div>
        )}
        <Button href={localizeHref("/account/login", locale)} variant="primary" size="lg" className="w-full">
          {t.account.forgot.backToLogin}
        </Button>
      </section>
    );
  }

  return (
    <section className="px-6 py-20 mx-auto max-w-[420px]">
      <h1 className="font-display text-4xl text-ink mb-2 text-center">
        {t.account.forgot.title}
      </h1>
      <p className="text-center text-ink-soft mb-10 text-sm">
        {t.account.forgot.subtitle}
      </p>
      {formError && (
        <div className="mb-6">
          <Banner tone="error" title={formError} />
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Field label={t.account.forgot.email} required eyebrow error={error}>
          <TextInput
            variant="storefront"
            id="forgot-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-required="true"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError(null);
            }}
            disabled={loading}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          {loading ? t.common.loading : t.account.forgot.submit}
        </Button>
      </form>
      <p className="text-center text-sm mt-8 text-ink-soft">
        <LocaleLink href="/account/login" className="inline-flex min-h-11 items-center text-accent hover:underline">
          {t.account.forgot.backToLogin}
        </LocaleLink>
      </p>
    </section>
  );
}

export default function ForgotPage() {
  return (
    <ForgotForm />
  );
}

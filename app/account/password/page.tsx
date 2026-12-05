"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { AccountNav } from "@/components/site/layout/account-nav";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";

// Change password for a signed-in customer. The endpoint and its body
// ({ currentPassword, newPassword }) already existed; this is its screen.
function PasswordInner() {
  const router = useRouter();
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  const { user, hydrated } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (hydrated && !user) {
      router.replace(localizeHref("/account/login?next=/account/password", locale));
    }
  }, [hydrated, user, router, locale]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const bad: typeof errors = {};
    if (!current) bad.current = t.forms.required;
    if (!next) bad.next = t.forms.required;
    else if (next.length < 8) bad.next = t.forms.passwordShort;
    if (confirm !== next) bad.confirm = t.forms.passwordMismatch;
    setErrors(bad);
    const first = bad.current ? "pw-current" : bad.next ? "pw-new" : bad.confirm ? "pw-confirm" : null;
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/customer/auth/change-password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      if (res.ok) {
        setDone(true);
      } else if (res.status === 401) {
        router.replace(localizeHref("/account/login?next=/account/password", locale));
      } else {
        const data = await res.json().catch(() => null);
        if (res.status === 400 && data?.message === "Current password is incorrect") {
          setErrors({ current: t.account.password.wrongCurrent });
          document.getElementById("pw-current")?.focus();
        } else {
          setFormError(t.account.password.failed);
        }
      }
    } catch {
      setFormError(t.common.networkError);
    }
    setLoading(false);
  };

  if (!hydrated || !user) {
    return (
      <section
        role="status"
        aria-busy="true"
        aria-label={t.common.loading}
        className="px-6 md:px-10 mx-auto max-w-[1100px] py-12"
      >
        <Skeleton className="mb-10 h-10 w-72" />
        <Skeleton className="h-64 w-full max-w-[460px]" />
      </section>
    );
  }

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-12">
      <p className="label-eyebrow mb-2">{t.account.dashboard.title}</p>
      <h1 className="font-display text-h1 text-ink mb-8">{t.account.password.title}</h1>
      <AccountNav />
      <div className="max-w-[460px]">
        {done ? (
          <div className="space-y-6">
            <Banner tone="success" title={t.account.password.success}>
              {t.account.password.successBody}
            </Banner>
            <Button href={localizeHref("/account/dashboard", locale)} variant="primary" size="lg" className="w-full">
              {t.account.password.backToAccount}
            </Button>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-ink-soft">{t.account.password.subtitle}</p>
            {formError && (
              <div className="mb-6">
                <Banner tone="error" title={formError} />
              </div>
            )}
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <Field label={t.account.dashboard.currentPassword} required eyebrow error={errors.current}>
                <TextInput
                  variant="storefront"
                  id="pw-current"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  aria-required="true"
                  value={current}
                  onChange={(e) => {
                    setCurrent(e.target.value);
                    if (errors.current) setErrors((p) => ({ ...p, current: undefined }));
                  }}
                  disabled={loading}
                />
              </Field>
              <Field
                label={t.account.dashboard.newPassword}
                required
                eyebrow
                error={errors.next}
                hint={t.forms.passwordShort}
              >
                <TextInput
                  variant="storefront"
                  id="pw-new"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  aria-required="true"
                  value={next}
                  onChange={(e) => {
                    setNext(e.target.value);
                    if (errors.next) setErrors((p) => ({ ...p, next: undefined }));
                  }}
                  disabled={loading}
                />
              </Field>
              <Field label={t.account.dashboard.confirmPassword} required eyebrow error={errors.confirm}>
                <TextInput
                  variant="storefront"
                  id="pw-confirm"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  aria-required="true"
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }));
                  }}
                  disabled={loading}
                />
              </Field>
              <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
                {loading ? t.common.loading : t.account.dashboard.update}
              </Button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}

export default function PasswordPage() {
  return <PasswordInner />;
}

"use client";

import { safeNext } from "@/lib/auth/safe-next";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput } from "@/components/ui/field";
import { isEmail } from "@/lib/form-checks";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { usePathname } from "next/navigation";
import { LocaleLink } from "@/components/site/locale-link";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const auth = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Only allow same-site redirects (safeNext). The proxy builds `next`
  // from the original pathname, so it already carries any /ne prefix; the
  // fallback has to add it itself.
  const nextPath = searchParams.get("next");
  const validatedNext = safeNext(
    nextPath,
    localizeHref("/account/dashboard", locale),
  );

  // Already signed in (e.g. followed a stale login link) — skip the form.
  useEffect(() => {
    if (auth.hydrated && auth.user) router.replace(validatedNext);
  }, [auth.hydrated, auth.user, router, validatedNext]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!email.trim()) next.email = t.forms.required;
    else if (!isEmail(email)) next.email = t.forms.emailInvalid;
    if (!password) next.password = t.forms.required;
    setErrors(next);
    setFormError(null);
    if (next.email || next.password) {
      document.getElementById(next.email ? "login-email" : "login-password")?.focus();
      return;
    }
    setLoading(true);
    const result = await auth.login(email.trim(), password);
    setLoading(false);
    if (result.ok) {
      toast.show(t.account.login.success, { variant: "success" });
      router.push(validatedNext);
    } else {
      // The server's own text is English; say it in the visitor's language.
      setFormError(
        result.status === 400 || result.status === 401
          ? t.account.login.wrongCredentials
          : result.status === 429
            ? t.account.login.tooMany
            : t.account.login.failed,
      );
    }
  };

  return (
    <section className="px-6 py-20 mx-auto max-w-[420px]">
      <h1 className="font-display text-4xl text-ink mb-2 text-center">
        {t.account.login.title}
      </h1>
      <p className="text-center text-ink-soft mb-10 text-sm">
        {t.account.login.subtitle}
      </p>
      {formError && (
        <div className="mb-6">
          <Banner tone="error" title={formError} />
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-5" aria-label={t.account.login.title}>
        <Field label={t.account.login.email} required eyebrow error={errors.email}>
          <TextInput
            variant="storefront"
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-required="true"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
            }}
            disabled={loading}
          />
        </Field>
        <Field label={t.account.login.password} required eyebrow error={errors.password}>
          <TextInput
            variant="storefront"
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            aria-required="true"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
            }}
            disabled={loading}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          {loading ? t.common.loading : t.account.login.submit}
        </Button>
      </form>
      <p className="text-center text-sm mt-4 text-ink-soft">
        <LocaleLink href="/account/forgot" className="inline-flex min-h-11 items-center text-accent hover:underline">
          {t.account.login.forgotPassword}
        </LocaleLink>
      </p>
      <p className="text-center text-sm mt-6 text-ink-soft">
        {t.account.login.noAccount}{" "}
        <LocaleLink
          href={
            nextPath
              ? `/account/register?next=${encodeURIComponent(nextPath)}`
              : "/account/register"
          }
          className="inline-flex min-h-11 items-center text-accent hover:underline"
        >
          {t.account.login.register}
        </LocaleLink>
      </p>
    </section>
  );
}

export default function LoginPage() {
  return (
    <LoginForm />
  );
}

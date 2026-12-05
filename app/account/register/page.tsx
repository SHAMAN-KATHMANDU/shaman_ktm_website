"use client";

import { safeNext } from "@/lib/auth/safe-next";
import { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/site/shared/button";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput } from "@/components/ui/field";
import { isEmail } from "@/lib/form-checks";
import { useAuth } from "@/context/auth-context";
import { useToast } from "@/context/toast-context";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { LocaleLink } from "@/components/site/locale-link";

function RegisterForm() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);

  // Same same-site-only validation as the login page; `next` arrives with any
  // /ne prefix already applied (it's the original pathname from the proxy).
  const nextPath = searchParams.get("next");
  const validatedNext = safeNext(
    nextPath,
    localizeHref("/account/dashboard", locale),
  );

  const auth = useAuth();
  const toast = useToast();

  // Already signed in (e.g. followed a stale register link) — skip the form.
  useEffect(() => {
    if (auth.hydrated && auth.user) router.replace(validatedNext);
  }, [auth.hydrated, auth.user, router, validatedNext]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<"name" | "email" | "password" | "confirm", string | undefined>>({
    name: undefined, email: undefined, password: undefined, confirm: undefined,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const clear = (k: keyof typeof errors) => errors[k] && setErrors((p) => ({ ...p, [k]: undefined }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = { name: undefined, email: undefined, password: undefined, confirm: undefined };
    if (!name.trim()) next.name = t.forms.required;
    if (!email.trim()) next.email = t.forms.required;
    else if (!isEmail(email)) next.email = t.forms.emailInvalid;
    if (!password) next.password = t.forms.required;
    else if (password.length < 8) next.password = t.forms.passwordShort;
    if (confirmPassword !== password) next.confirm = t.forms.passwordMismatch;
    setErrors(next);
    setFormError(null);
    const firstBad = (["name", "email", "password", "confirm"] as const).find((k) => next[k]);
    if (firstBad) {
      document.getElementById({ name: "reg-name", email: "reg-email", password: "reg-password", confirm: "reg-confirm-password" }[firstBad])?.focus();
      return;
    }
    setLoading(true);
    const result = await auth.register({
      name: name.trim(),
      email: email.trim(),
      password,
      phone: phone.trim() || undefined,
    });
    setLoading(false);
    if (result.ok) {
      toast.show(t.account.register.success, { variant: "success" });
      router.push(validatedNext);
    } else if (result.status === 409) {
      setErrors((p) => ({ ...p, email: t.account.register.emailTaken }));
      document.getElementById("reg-email")?.focus();
    } else {
      setFormError(t.account.register.failed);
    }
  };

  return (
    <section className="px-6 py-20 mx-auto max-w-[420px]">
      <h1 className="font-display text-4xl text-ink mb-2 text-center">
        {t.account.register.title}
      </h1>
      <p className="text-center text-ink-soft mb-10 text-sm">
        {t.account.register.subtitle}
      </p>
      {formError && (
        <div className="mb-6">
          <Banner tone="error" title={formError} />
        </div>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-5" aria-label={t.account.register.title}>
        <Field label={t.account.register.name} required eyebrow error={errors.name}>
          <TextInput
            variant="storefront"
            id="reg-name"
            name="name"
            autoComplete="name"
            aria-required="true"
            value={name}
            onChange={(e) => { setName(e.target.value); clear("name"); }}
            disabled={loading}
          />
        </Field>
        <Field label={t.account.register.email} required eyebrow error={errors.email}>
          <TextInput
            variant="storefront"
            id="reg-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            aria-required="true"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clear("email"); }}
            disabled={loading}
          />
        </Field>
        <Field label={t.account.register.phone} eyebrow>
          <TextInput
            variant="storefront"
            id="reg-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={loading}
          />
        </Field>
        <Field
          label={t.account.register.password}
          required
          eyebrow
          error={errors.password}
          hint={t.forms.passwordShort}
        >
          <TextInput
            variant="storefront"
            id="reg-password"
            name="password"
            type="password"
            autoComplete="new-password"
            aria-required="true"
            value={password}
            onChange={(e) => { setPassword(e.target.value); clear("password"); }}
            disabled={loading}
          />
        </Field>
        <Field label={t.account.register.confirmPassword} required eyebrow error={errors.confirm}>
          <TextInput
            variant="storefront"
            id="reg-confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            aria-required="true"
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); clear("confirm"); }}
            disabled={loading}
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          {loading ? t.common.loading : t.account.register.submit}
        </Button>
      </form>
      <p className="text-center text-sm mt-8 text-ink-soft">
        {t.account.register.haveAccount}{" "}
        <LocaleLink
          href={
            nextPath
              ? `/account/login?next=${encodeURIComponent(nextPath)}`
              : "/account/login"
          }
          className="inline-flex min-h-11 items-center text-accent hover:underline"
        >
          {t.account.register.login}
        </LocaleLink>
      </p>
    </section>
  );
}

export default function RegisterPage() {
  return (
    <RegisterForm />
  );
}

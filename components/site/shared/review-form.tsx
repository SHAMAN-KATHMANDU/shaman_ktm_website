"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { Button } from "@/components/site/shared/button";
import { isEmail } from "@/lib/form-checks";

/** Storefront review form for one product (productId) or one service (serviceSlug). */
export function ReviewForm(
  target: { productId: string } | { serviceSlug: string },
) {
  const { locale } = splitLocale(usePathname());
  const dict = getDictionary(locale);
  const t = dict.reviews;
  const [errors, setErrors] = useState<Record<"rating" | "title" | "body" | "name" | "email", string | undefined>>({
    rating: undefined, title: undefined, body: undefined, name: undefined, email: undefined,
  });
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorEmail, setAuthorEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad: typeof errors = { rating: undefined, title: undefined, body: undefined, name: undefined, email: undefined };
    if (rating < 1) bad.rating = t.pickRating;
    if (!title.trim()) bad.title = dict.forms.required;
    if (!body.trim()) bad.body = dict.forms.required;
    if (!authorName.trim()) bad.name = dict.forms.required;
    if (authorEmail.trim() && !isEmail(authorEmail)) bad.email = dict.forms.emailInvalid;
    setErrors(bad);
    const first = (["rating", "title", "body", "name", "email"] as const).find((k) => bad[k]);
    if (first) {
      setError(null);
      document.getElementById(`rv-${first}`)?.focus();
      return;
    }
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/public/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...target,
          rating,
          title,
          body,
          authorName,
          authorEmail: authorEmail.trim() || undefined,
          website,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        setError(res.status === 429 && j?.message ? j.message : t.error);
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      setError(t.error);
      setState("idle");
    }
  };

  if (state === "done") {
    return (
      <div role="status" className="border border-accent bg-accent-tint p-8 text-center">
        <p className="font-display text-2xl text-accent mb-2">
          {t.thanksHeading}
        </p>
        <p className="text-sm text-ink-soft">{t.thanks}</p>
      </div>
    );
  }

  const clear = (k: keyof typeof errors) => errors[k] && setErrors((p) => ({ ...p, [k]: undefined }));

  return (
    <form onSubmit={submit} noValidate className="border border-accent bg-accent-tint p-6 md:p-8 space-y-5">
      <div>
        <h3 className="font-display text-2xl text-ink mb-2">{t.formHeading}</h3>
        <p className="text-sm text-ink-soft">{t.formIntro}</p>
      </div>

      <fieldset aria-describedby={errors.rating ? "rv-rating-error" : undefined}>
        <legend className="label-eyebrow mb-2">
          {t.rating}
          <span className="ml-1 text-rakta">*</span>
        </legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                id={n === 1 ? "rv-rating" : undefined}
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => {
                  setRating(n);
                  clear("rating");
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-11 w-11 items-center justify-center text-3xl leading-none peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent ${
                  n <= rating ? "text-accent" : "text-line"
                }`}
              >
                ★
              </span>
              <span className="sr-only">{t.stars.replace("{n}", String(n))}</span>
            </label>
          ))}
        </div>
        {errors.rating && (
          <p id="rv-rating-error" role="alert" className="mt-1.5 text-xs text-rakta">
            {errors.rating}
          </p>
        )}
      </fieldset>

      <Field label={t.title} required eyebrow error={errors.title}>
        <TextInput
          variant="storefront"
          id="rv-title"
          name="title"
          maxLength={120}
          aria-required="true"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            clear("title");
          }}
        />
      </Field>
      <Field label={t.body} required eyebrow error={errors.body}>
        <Textarea
          variant="storefront"
          id="rv-body"
          name="body"
          maxLength={2000}
          rows={4}
          aria-required="true"
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            clear("body");
          }}
        />
      </Field>
      <div className="grid gap-x-4 gap-y-5 md:grid-cols-2">
        <Field label={t.name} required eyebrow error={errors.name}>
          <TextInput
            variant="storefront"
            id="rv-name"
            name="name"
            maxLength={80}
            autoComplete="name"
            aria-required="true"
            value={authorName}
            onChange={(e) => {
              setAuthorName(e.target.value);
              clear("name");
            }}
          />
        </Field>
        <Field label={t.email} eyebrow error={errors.email}>
          <TextInput
            variant="storefront"
            id="rv-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={authorEmail}
            onChange={(e) => {
              setAuthorEmail(e.target.value);
              clear("email");
            }}
          />
        </Field>
      </div>
      {/* Honeypot — hidden from real users, filled by bots. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      {error && <Banner tone="error" title={error} />}

      <Button type="submit" variant="primary" size="lg" disabled={state === "sending"}>
        {state === "sending" ? t.sending : t.submit}
      </Button>
    </form>
  );
}

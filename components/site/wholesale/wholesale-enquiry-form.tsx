"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import type { Messages } from "@/lib/i18n/types";
import { Banner } from "@/components/ui/banner";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { NumberInput } from "@/components/ui/number-input";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { isEmail } from "@/lib/form-checks";
import { LEAD_PHONE_PATTERN } from "@/lib/crm/constants";
import { storeAttributionIfNew, getStoredAttribution, formatAttributionForSubmission } from "@/lib/attribution";
import { trackGenerateLead } from "@/lib/analytics";
import { track as pixelTrack } from "@/lib/pixel";

interface Props {
  t: Messages["wholesale"];
  /** Prefilled when the visitor arrived from a product card. */
  initialProduct?: string;
}

// The only route to a wholesale price — the catalogue shows MOQ and nothing
// else — so this is the front of the B2B pipeline rather than a contact form.
// Carries a honeypot field ("website") that must stay empty.
export function WholesaleEnquiryForm({ t, initialProduct }: Props) {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [productInterest, setProductInterest] = useState(initialProduct ?? "");
  const [quantityNeeded, setQuantityNeeded] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<"company" | "contact" | "whatsapp" | "email", string | undefined>>({
    company: undefined, contact: undefined, whatsapp: undefined, email: undefined,
  });
  const f = getDictionary(splitLocale(usePathname()).locale);
  const clear = (k: keyof typeof errors) => errors[k] && setErrors((p) => ({ ...p, [k]: undefined }));
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "submitting" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  // Capture attribution on mount
  useEffect(() => {
    storeAttributionIfNew();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "submitting") return;
    const bad: typeof errors = { company: undefined, contact: undefined, whatsapp: undefined, email: undefined };
    if (!companyName.trim()) bad.company = f.forms.required;
    if (!contactName.trim()) bad.contact = f.forms.required;
    if (!whatsapp.trim()) bad.whatsapp = f.forms.required;
    else if (!LEAD_PHONE_PATTERN.test(whatsapp.trim())) bad.whatsapp = f.forms.phoneInvalidTrade; // same rule as the API
    if (email.trim() && !isEmail(email)) bad.email = f.forms.emailInvalid;
    setErrors(bad);
    const firstBad = (["company", "contact", "whatsapp", "email"] as const).find((k) => bad[k]);
    if (firstBad) {
      setError(null);
      document.getElementById(`ws-${firstBad}`)?.focus();
      return;
    }
    setState("submitting");
    setError(null);
    const qty = quantityNeeded ?? NaN;
    try {
      const attribution = getStoredAttribution();
      const attributionStr = formatAttributionForSubmission(attribution);

      const res = await fetch("/api/public/v1/wholesale-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactName,
          whatsapp,
          email: email || null,
          productInterest: productInterest || null,
          // Blank stays blank rather than becoming 0 — an unanswered question
          // and "none needed" are different answers.
          quantityNeeded: Number.isInteger(qty) && qty > 0 ? qty : null,
          note: note || null,
          attribution: attributionStr || undefined,
          website,
        }),
      });
      if (!res.ok) throw new Error("failed");

      // Fire GA4 and Pixel events on success
      trackGenerateLead("form", { form: "wholesale" });
      pixelTrack("Lead");

      setState("done");
    } catch {
      setState("idle");
      setError(t.formError);
    }
  };

  if (state === "done") {
    return (
      <div className="border border-accent bg-accent-tint p-8 md:p-10 text-center">
        <p className="font-display text-2xl text-accent mb-3">
          {t.successHeading}
        </p>
        <p className="text-sm text-ink-soft leading-relaxed">
          {t.successMessage}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="border border-accent bg-accent-tint p-6 md:p-10"
    >
      <h3 className="font-display text-2xl text-ink mb-2">
        {t.formHeading}
      </h3>
      <p className="text-sm text-ink-soft mb-6">
        {t.formDescription}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
        <Field label={t.companyLabel} required eyebrow error={errors.company}>
          <TextInput
            variant="storefront"
            id="ws-company"
            name="company"
            maxLength={120}
            autoComplete="organization"
            aria-required="true"
            value={companyName}
            onChange={(e) => { setCompanyName(e.target.value); clear("company"); }}
          />
        </Field>
        <Field label={t.contactLabel} required eyebrow error={errors.contact}>
          <TextInput
            variant="storefront"
            id="ws-contact"
            name="name"
            maxLength={120}
            autoComplete="name"
            aria-required="true"
            value={contactName}
            onChange={(e) => { setContactName(e.target.value); clear("contact"); }}
          />
        </Field>
        <Field label={t.whatsappLabel} required eyebrow error={errors.whatsapp}>
          <TextInput
            variant="storefront"
            id="ws-whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+977 98X-XXX-XXXX"
            aria-required="true"
            value={whatsapp}
            onChange={(e) => { setWhatsapp(e.target.value); clear("whatsapp"); }}
          />
        </Field>
        <Field label={`${t.emailLabel} (${t.optional})`} eyebrow error={errors.email}>
          <TextInput
            variant="storefront"
            id="ws-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clear("email"); }}
          />
        </Field>
        <Field label={`${t.productLabel} (${t.optional})`} eyebrow>
          <TextInput
            variant="storefront"
            id="ws-product"
            name="product"
            maxLength={256}
            value={productInterest}
            onChange={(e) => setProductInterest(e.target.value)}
          />
        </Field>
        <Field label={`${t.quantityLabel} (${t.optional})`} eyebrow>
          <NumberInput
            variant="storefront"
            id="ws-quantity"
            min={1}
            max={100000}
            value={quantityNeeded}
            onChange={setQuantityNeeded}
            decreaseLabel={f.common.decreaseLabel}
            increaseLabel={f.common.increaseLabel}
          />
        </Field>
      </div>

      <div className="mt-5">
        <Field label={`${t.noteLabel} (${t.optional})`} eyebrow>
          <Textarea
            variant="storefront"
            id="ws-note"
            name="note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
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

      {error && (
        <div className="mt-5">
          <Banner tone="error" title={error} />
        </div>
      )}

      <button
        type="submit"
        disabled={state === "submitting"}
        className="mt-6 w-full min-h-14 label-nav text-[11px] bg-accent text-bone hover:bg-ink transition-colors px-6 py-4 disabled:opacity-50 cursor-pointer"
      >
        {state === "submitting" ? f.common.loading : t.submit}
      </button>
      <p className="mt-4 text-[11px] text-ink-soft text-center">
        {t.finePrint}
      </p>
    </form>
  );
}

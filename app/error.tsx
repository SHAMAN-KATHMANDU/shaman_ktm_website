"use client";

// Catches uncaught errors thrown by route segments under (any non-/sysuser
// segment that doesn't define its own error boundary). Per Next 16 contract
// this must be a client component.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";
import { Button } from "@/components/site/shared/button";
import { getDictionary } from "@/lib/i18n/getDictionary";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error("[route error]", error);
  }, [error]);

  // The root boundary also catches admin crashes, which keep their own theme.
  const storefront = !(pathname ?? "").startsWith("/sysuser") && !(pathname ?? "").startsWith("/upload");

  return (
    <section {...(storefront ? { "data-storefront": "" } : {})} className="hero-bg min-h-[80vh] flex items-center justify-center px-6">
      <div className="text-center max-w-xl">
        <p className="label-eyebrow mb-4">{t.errors.title}</p>
        <h1 className="display-heading font-display text-4xl md:text-5xl text-ink leading-tight">
          {t.errors.subtitle}
        </h1>
        <p className="text-ink-soft mt-6 mb-10">
          {t.errors.body}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={reset} variant="primary">
            {t.errors.retry}
          </Button>
          <Button href={localizeHref("/", locale)} variant="outline">
            {t.errors.backHome}
          </Button>
        </div>
        {error.digest && (
          <p className="mt-8 text-xs text-ink-soft opacity-50">
            Reference: {error.digest}
          </p>
        )}
      </div>
    </section>
  );
}

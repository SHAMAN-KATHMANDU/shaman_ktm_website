import Link from "next/link";
import type { Service } from "@/lib/api/types";
import { ELEMENT_BY_SLUG } from "@/data/mock/elements";
import {
  pickLocalized,
  localizeHref,
  DEFAULT_LOCALE,
  type Locale,
} from "@/lib/i18n/locale";
import { PriceDual } from "@/components/site/shared/price-dual";

export function ServiceCard({
  service,
  ctaLabel,
  locale = DEFAULT_LOCALE,
}: {
  service: Service;
  ctaLabel?: string;
  locale?: Locale;
}) {
  const meta = ELEMENT_BY_SLUG[service.element];
  return (
    <Link
      href={localizeHref(`/energy/${service.slug}`, locale)}
      data-element={service.element}
      className="group relative flex bg-surface border border-line hover:border-mute transition-colors overflow-hidden"
    >
      <div
        className="w-1 self-stretch transition-all group-hover:w-2"
        style={{ background: "var(--el)" }}
        aria-hidden
      />
      <div className="flex-1 p-6">
        <p
          className="label-eyebrow mb-2"
          style={{ color: "var(--el-text)" }}
        >
          {pickLocalized(meta, "name", locale)} · {service.duration}
        </p>
        <h3 className="font-display text-2xl text-ink mb-3 leading-tight">
          {service.name}
        </h3>
        <p className="text-sm text-ink-soft mb-4 line-clamp-2">
          {service.summary}
        </p>
        {service.pricePerSession && service.pricePerSession > 0 && (
          <p className="font-display text-lg text-ink tabular-nums mb-4">
            <PriceDual npr={service.pricePerSession} usdClassName="font-sans text-small" />
          </p>
        )}
        <span className="text-accent text-sm">
          {ctaLabel ?? "Enquire on WhatsApp"}
        </span>
      </div>
    </Link>
  );
}

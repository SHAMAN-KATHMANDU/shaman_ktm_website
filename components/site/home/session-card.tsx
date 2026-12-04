import Link from "next/link";
import { PriceDual } from "@/components/site/shared/price-dual";
import { localizeHref, type Locale } from "@/lib/i18n/locale";
import type { Service } from "@/lib/api/types";

// A sound healing session on the dark band: name, duration, price (NPR + USD).
// Colours come from the band tokens DarkBand sets.
export function SessionCard({ service, locale }: { service: Service; locale: Locale }) {
  return (
    <Link
      href={localizeHref(`/energy/${service.slug}`, locale)}
      className="block h-full border border-band-mute/30 bg-surface p-4 transition md:p-5-colors hover:border-band-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-ink"
    >
      <h3 className="font-display text-h3 text-ink">{service.name}</h3>
      <p className="text-small text-mute">{service.duration}</p>
      {service.pricePerSession > 0 && (
        <p className="mt-2 text-body text-ink">
          <PriceDual npr={service.pricePerSession} usdClassName="text-small" />
        </p>
      )}
    </Link>
  );
}

import { LocaleLink } from "@/components/site/locale-link";
import type { Showroom } from "@/lib/api/types";

// One active showroom from the CMS: name, address and a WhatsApp link.
export function ShowroomCard({ showroom, whatsappLabel }: { showroom: Showroom; whatsappLabel: string }) {
  const digits = showroom.whatsapp.replace(/\D/g, "");
  return (
    <div className="flex h-full flex-col border border-line bg-surface p-4 md:p-5">
      <h3 className="font-display text-h3 text-ink">
        <LocaleLink href={`/showrooms/${showroom.key}`} className="hover:text-accent hover:underline underline-offset-4">
          {showroom.name}
        </LocaleLink>
      </h3>
      <p className="mt-2 text-small text-ink-soft">{showroom.address}</p>
      {digits.length >= 8 && (
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex min-h-11 items-center pt-1 text-small text-accent underline underline-offset-4"
        >
          {whatsappLabel}
        </a>
      )}
    </div>
  );
}

import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { WA_LINK } from "@/lib/contact";
import { WaIcon } from "@/components/site/icons";

export async function WhatsAppFloat({ label }: { label?: string }) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const defaultLabel = label ?? t.whatsapp.enquire;
  const defaultMessage = t.whatsapp.defaultMessage;
  const href = `${WA_LINK}?text=${encodeURIComponent(defaultMessage)}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      // Quiet: a small plaster tile with a hairline, pine icon, no shadow, no
      // motion. Hover and focus only darken the hairline.
      className="fixed bottom-4 right-4 z-40 flex h-11 w-11 items-center justify-center border border-line bg-surface text-accent transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      title={defaultLabel}
      aria-label={defaultLabel}
    >
      <WaIcon size={22} />
    </a>
  );
}

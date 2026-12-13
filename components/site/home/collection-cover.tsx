import Image from "next/image";
import Link from "next/link";
import { localizeHref, type Locale } from "@/lib/i18n/locale";

// One collection in the strip: its cover with the title and piece count beneath.
export function CollectionCover({
  slug,
  title,
  count,
  imageUrl,
  locale,
}: {
  slug: string;
  title: string;
  count: string;
  imageUrl: string;
  locale: Locale;
}) {
  return (
    <Link href={localizeHref(`/collections/${slug}`, locale)} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        <Image
          src={imageUrl}
          alt={title}
          fill
          sizes="(max-width: 768px) 62vw, 260px"
          loading="lazy"
          className="object-cover object-center motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-lux motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      <h3 className="mt-3 font-display text-body leading-snug text-ink">{title}</h3>
      <p className="text-small text-mute">{count}</p>
    </Link>
  );
}

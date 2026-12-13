import Image from "next/image";
import Link from "next/link";
import { localizeHref, type Locale } from "@/lib/i18n/locale";

// One material story (D-46): a photograph, a heading and a few plain sentences.
// The whole panel links to the shop filtered by that material family.
export function MaterialPanel({
  family,
  heading,
  text,
  imageUrl,
  linkLabel,
  linked,
  locale,
}: {
  family: string;
  heading: string;
  text: string;
  imageUrl: string | null;
  linkLabel: string;
  /** False until the shop has pieces for this family: the panel is then plain text, not a link to an empty page. */
  linked: boolean;
  locale: Locale;
}) {
  const body = (
    <>
      <div className="relative aspect-[16/10] overflow-hidden bg-ground">
        {imageUrl && (
          <Image
            src={imageUrl}
            alt={heading}
            fill
            sizes="(max-width: 768px) 75vw, (max-width: 1280px) 25vw, 300px"
            loading="lazy"
            className="object-cover object-center motion-safe:transition-transform motion-safe:duration-[600ms] motion-safe:ease-lux motion-safe:group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className="p-4">
        <h3 className="font-display text-h3 text-ink">{heading}</h3>
        <p className="mt-2 text-small text-ink-soft">{text}</p>
        {linked && (
          <span className="mt-3 inline-block text-small text-accent underline underline-offset-4">{linkLabel}</span>
        )}
      </div>
    </>
  );
  return linked ? (
    <Link href={localizeHref(`/products?material=${family}`, locale)} className="group block h-full bg-surface">
      {body}
    </Link>
  ) : (
    <div className="block h-full bg-surface">{body}</div>
  );
}

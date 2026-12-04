import Image from "next/image";
import type { ReactNode } from "react";
import { env } from "@/lib/env";

/** next/image only serves our own bucket (next.config images.remotePatterns). */
function canShow(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    return new URL(url).hostname === new URL(env.S3_PUBLIC_BASE).hostname;
  } catch {
    return false;
  }
}

interface Props {
  eyebrow?: string;
  title: string;
  subtitle?: string | null;
  /** Cover photo (collection heroImageUrl). Left out when the host is not ours or it is empty. */
  coverUrl?: string | null;
  /** Count line under the text, already localised. */
  meta?: ReactNode;
}

/** Title, one line and a cover for a collection page (WP-08). Square corners, tokens only. */
export function ListingHeader({ eyebrow, title, subtitle, coverUrl, meta }: Props) {
  const cover = canShow(coverUrl) ? coverUrl : null;
  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1400px]">
      <div
        className={`grid gap-8 md:items-center ${cover ? "md:grid-cols-[1fr_1.1fr] md:gap-14" : ""}`}
      >
        <div className={cover ? "order-2 md:order-1" : ""}>
          {eyebrow && <p className="label-eyebrow mb-3 text-accent">{eyebrow}</p>}
          <h1 className="font-display text-h1 text-ink">{title}</h1>
          {subtitle && <p className="mt-4 max-w-xl text-body text-ink-soft">{subtitle}</p>}
          {meta && <p className="mt-6 label-nav text-[10px] text-mute">{meta}</p>}
        </div>
        {cover && (
          <div className="relative order-1 aspect-[4/3] overflow-hidden bg-surface md:order-2 md:aspect-[16/10]">
            <Image
              src={cover}
              alt=""
              fill
              priority
              sizes="(max-width: 768px) 100vw, 640px"
              className="object-cover object-center"
            />
          </div>
        )}
      </div>
    </section>
  );
}

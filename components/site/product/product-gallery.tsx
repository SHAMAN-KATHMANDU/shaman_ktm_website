"use client";

// D-60: a tall gallery. On desktop every photo is stacked and the page scrolls
// past them; on a phone they are one swipe strip with a counter. Clicking a
// photo opens the full-screen viewer.

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { ProductImageRef } from "@/lib/api/types";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { ImageViewer } from "./image-viewer";

interface Props {
  /**
   * Photos to show, in order. `alt` is per-image and may be null: product
   * gallery photos have never carried alt text, and neither does a legacy
   * variation photo recovered from `attributes`. Null falls back to `alt`.
   */
  images: ProductImageRef[];
  /** Fallback alt text (the product name) for images with none of their own. */
  alt: string;
  className?: string;
}

export function ProductGallery({ images, alt, className = "" }: Props) {
  const t = getDictionary(splitLocale(usePathname()).locale).product;
  const [viewer, setViewer] = useState<number | null>(null);
  const [current, setCurrent] = useState(0);
  const strip = useRef<HTMLUListElement>(null);
  const count = images.length;

  // A variant with photos of its own swaps the list: start again from the first
  // (the scroll event then resets the counter).
  useEffect(() => {
    strip.current?.scrollTo({ left: 0 });
  }, [images]);

  return (
    <div role="region" aria-label={t.photosLabel.replace("{name}", alt)} className={`relative ${className}`}>
      <ul
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          setCurrent(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:block md:snap-none md:overflow-visible md:space-y-4 [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <li key={img.url} className="w-full shrink-0 snap-center md:shrink">
            <button
              type="button"
              onClick={() => setViewer(i)}
              aria-label={t.viewLarger.replace("{n}", String(i + 1))}
              className="relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Image
                src={img.url}
                alt={img.alt ?? (i === 0 ? alt : `${alt} (${i + 1}/${count})`)}
                fill
                sizes="(max-width: 768px) 100vw, 55vw"
                priority={i === 0}
                fetchPriority={i === 0 ? "high" : undefined}
                className="object-cover"
              />
            </button>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <p className="mt-2 text-center label-nav text-[11px] text-mute md:hidden" aria-hidden="true">
          {current + 1} / {count}
        </p>
      )}
      <ImageViewer
        images={images}
        alt={alt}
        index={viewer}
        onIndexChange={setViewer}
        onClose={() => setViewer(null)}
      />
    </div>
  );
}

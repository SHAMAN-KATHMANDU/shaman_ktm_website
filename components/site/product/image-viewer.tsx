"use client";

// Full-screen photo viewer for the product page (WP-05, D-60). A native modal
// <dialog>: the browser gives it Escape, a focus trap, an inert page behind it
// and focus back on the photo that opened it. On top: arrow keys, swipe, and a
// body scroll lock.

import Image from "next/image";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CloseIcon, ChevronRightIcon } from "@/components/site/icons";
import type { ProductImageRef } from "@/lib/api/types";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";

interface Props {
  images: ProductImageRef[];
  alt: string;
  /** Index of the open photo, or null when closed. */
  index: number | null;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}

const SWIPE_PX = 50;
const BTN =
  "absolute z-10 flex h-11 w-11 items-center justify-center border border-line bg-ground text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function ImageViewer({ images, alt, index, onIndexChange, onClose }: Props) {
  const t = getDictionary(splitLocale(usePathname()).locale).product;
  const ref = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const open = index !== null;
  const count = images.length;
  // The list can change under an open viewer; never point past its end.
  const i = open ? Math.min(index, count - 1) : 0;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const go = (delta: number) => onIndexChange((i + delta + count) % count);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || count < 2) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };

  const photo = open ? images[i] : null;
  return (
    <dialog
      ref={ref}
      aria-label={alt}
      // Escape fires "close" on a native dialog; keep the parent's state in step.
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-dvw max-w-none border-0 bg-ground p-0 text-ink backdrop:bg-ink/80"
    >
      {photo && (
        <div
          className="relative h-full w-full touch-pan-y"
          onTouchStart={(e) =>
            (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })
          }
          onTouchEnd={onTouchEnd}
          // The empty ground around the photo closes it.
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <Image
            key={photo.url}
            src={photo.url}
            alt={photo.alt ?? alt}
            fill
            sizes="100vw"
            className="pointer-events-none select-none object-contain p-4 md:p-12"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.viewerClose}
            className={`${BTN} right-4 top-4`}
          >
            <CloseIcon size={18} />
          </button>
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t.viewerPrev}
                className={`${BTN} left-4 top-1/2 -translate-y-1/2`}
              >
                <ChevronRightIcon size={18} className="rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t.viewerNext}
                className={`${BTN} right-4 top-1/2 -translate-y-1/2`}
              >
                <ChevronRightIcon size={18} />
              </button>
              <p
                aria-live="polite"
                className="absolute inset-x-0 bottom-4 text-center label-nav text-[11px] text-ink-soft"
              >
                {t.viewerCount.replace("{n}", String(i + 1)).replace("{total}", String(count))}
              </p>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}

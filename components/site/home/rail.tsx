"use client";

import { Children, useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

interface Props {
  /** Section heading (h2) and the region's accessible name. Omit for a bare rail (the heading is elsewhere). */
  title?: string;
  /** A link beside the arrows, e.g. "View all". */
  action?: ReactNode;
  prevLabel: string;
  nextLabel: string;
  /** "band" for rails on a dark band: arrows and focus ring use band-ink. */
  tone?: "light" | "band";
  /** Classes for each <li>, which set the card width. */
  itemClassName: string;
  /** Extra classes for the track, e.g. a grid from md up. */
  trackClassName?: string;
  /** Accessible name when there is no title. */
  label?: string;
  /** Hide the arrows from this breakpoint (a rail that becomes a grid). */
  arrowsHideFrom?: "md" | "lg";
  children: ReactNode;
}

/**
 * Horizontal rail on native scroll-snap. Arrow buttons scroll one page; ArrowLeft
 * and ArrowRight scroll it from anywhere inside the rail (a focused card or
 * button). No reveal animation, nothing starts hidden (D-31).
 */
export function Rail({
  title,
  action,
  prevLabel,
  nextLabel,
  tone = "light",
  itemClassName,
  trackClassName = "",
  label,
  arrowsHideFrom,
  children,
}: Props) {
  const id = useId();
  const track = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const t = track.current;
    if (!t) return;
    setCanPrev(t.scrollLeft > 4);
    setCanNext(t.scrollLeft < t.scrollWidth - t.clientWidth - 4);
  }, []);

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    update();
    t.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(t);
    return () => {
      t.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const page = (dir: 1 | -1) =>
    track.current?.scrollBy({
      left: dir * track.current.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    // Let a focused form control keep its own arrow keys.
    if ((e.target as HTMLElement).closest("input,select,textarea")) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      page(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      page(-1);
    }
  };

  const band = tone === "band";
  const btn = `inline-flex h-11 w-11 items-center justify-center border text-body leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:opacity-35 aria-disabled:cursor-default ${
    band
      ? "border-band-mute/50 text-band-ink hover:border-band-ink focus-visible:outline-band-ink"
      : "border-line text-ink hover:border-ink focus-visible:outline-accent"
  }`;
  const hide = arrowsHideFrom === "lg" ? "lg:hidden" : arrowsHideFrom === "md" ? "md:hidden" : "";
  const overflowing = canPrev || canNext;

  return (
    <div
      role="region"
      aria-labelledby={title ? id : undefined}
      aria-label={title ? undefined : label}
      onKeyDown={onKeyDown}
    >
      {title && (
        <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
          <h2 id={id} className="font-display text-h3 text-ink md:text-h2">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-3">
            {action}
            <div className={`flex gap-2 ${hide} ${overflowing ? "" : "hidden"}`}>
              <button type="button" className={btn} onClick={() => canPrev && page(-1)} aria-disabled={!canPrev} aria-label={`${prevLabel}: ${title}`}>
                <span aria-hidden>←</span>
              </button>
              <button type="button" className={btn} onClick={() => canNext && page(1)} aria-disabled={!canNext} aria-label={`${nextLabel}: ${title}`}>
                <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <ul
        ref={track}
        className={`-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 pt-1 scroll-px-1 md:gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${trackClassName}`}
      >
        {Children.map(children, (c) => (
          <li className={`shrink-0 snap-start ${itemClassName}`}>{c}</li>
        ))}
      </ul>
    </div>
  );
}

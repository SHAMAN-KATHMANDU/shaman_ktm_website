import type { CSSProperties, ReactNode } from "react";

// A full-width band on --band (D-11). Cards inside keep their light-page class
// names (text-ink, bg-surface, text-mute): the tokens they read are re-pointed
// here to the band set, so ProductCard needs no dark variant. Tailwind reads
// --color-* for ink, ink-soft, surface and line but --mute for text-mute, so
// both families are set.
const BAND_TOKENS = {
  "--color-ink": "var(--band-ink)",
  "--color-ink-soft": "var(--band-mute)",
  "--color-surface": "var(--band-tile)",
  "--color-line": "var(--band-tile)",
  "--color-accent-deep": "var(--band-mute)",
  "--mute": "var(--band-mute)",
  // the global focus ring reads this token: band-ink, not pine, on the slate
  "--color-metal-deep": "var(--band-ink)",
} as CSSProperties;

export function DarkBand({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`bg-band text-band-ink ${className}`} style={BAND_TOKENS}>
      <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-10 md:py-10">{children}</div>
    </section>
  );
}

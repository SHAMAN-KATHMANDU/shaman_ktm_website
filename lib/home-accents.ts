// Curated editorial accent palette for the homepage sections (Stone Temple
// Trinity v3.0). Editors pick one per section in /sysuser/homepage; the
// section applies it as the CSS variable `--accent` (band backgrounds, rules,
// badges) and, for text sitting on bone/cream, via ACCENT_TEXT.
//
// Every ACCENT_COLOR is a text-bearing fill: bone text passes AA on gold,
// green, clay and ink; ink text passes on cream. Pure decorative gold
// (#A98E52) never appears here — text-bearing gold is metal-deep.

export const HOME_ACCENTS = ["gold", "green", "clay", "cream", "ink"] as const;
export type HomeAccent = (typeof HOME_ACCENTS)[number];

export const DEFAULT_ACCENT: HomeAccent = "gold";

/** Solid accent fill (band backgrounds, big numbers on bands). */
export const ACCENT_COLOR: Record<HomeAccent, string> = {
  gold: "#7e6939", // metal-deep — AA 5.0 with bone text
  green: "#4d6759", // accent-deep jade
  clay: "#9c4136", // rakta
  cream: "#f4f2e9",
  ink: "#24302b",
};

/** Readable text colour to sit ON a solid accent-coloured background. */
export const ACCENT_ON: Record<HomeAccent, string> = {
  gold: "#faf9f3",
  green: "#faf9f3",
  clay: "#faf9f3",
  cream: "#24302b",
  ink: "#faf9f3",
};

/** AA text shade of the accent for use ON bone/cream grounds
 *  (eyebrows, stat numbers, rules). Cream has no legible text reading
 *  on a light ground, so it falls back to soft ink. */
export const ACCENT_TEXT: Record<HomeAccent, string> = {
  gold: "#7a6638", // metal-text
  green: "#4d6759",
  clay: "#9c4136",
  cream: "#575e59", // ink-soft
  ink: "#24302b",
};

export const ACCENT_LABEL: Record<HomeAccent, string> = {
  gold: "Gold",
  green: "Green",
  clay: "Clay",
  cream: "Cream",
  ink: "Ink",
};

/** What the storefront actually paints (D-12: gold is for the seal only).
 *  Token references, so they follow the active theme. The enum values and the
 *  ACCENT_* hex records above stay as they are because the admin's homepage
 *  editor still draws its swatches from them (the admin reworks that itself);
 *  the stored `gold` and `green` choices both render deep pine. */
const STOREFRONT: Record<HomeAccent, { fill: string; on: string; text: string }> = {
  gold: { fill: "var(--color-accent)", on: "var(--color-bone)", text: "var(--color-accent)" },
  green: { fill: "var(--color-accent)", on: "var(--color-bone)", text: "var(--color-accent)" },
  clay: { fill: "var(--color-rakta)", on: "var(--color-bone)", text: "var(--color-rakta)" },
  cream: { fill: "var(--color-cream)", on: "var(--color-ink)", text: "var(--color-ink-soft)" },
  ink: { fill: "var(--color-ink)", on: "var(--color-bone)", text: "var(--color-ink)" },
};

function storefront(a: HomeAccent | undefined | null) {
  return STOREFRONT[a ?? DEFAULT_ACCENT] ?? STOREFRONT[DEFAULT_ACCENT];
}

export function accentColor(a: HomeAccent | undefined | null): string {
  return storefront(a).fill;
}

export function accentOn(a: HomeAccent | undefined | null): string {
  return storefront(a).on;
}

export function accentText(a: HomeAccent | undefined | null): string {
  return storefront(a).text;
}

/** Which homepage sections carry a configurable accent. */
export const ACCENT_SECTIONS = [
  "offers",
  "campaign",
  "clearance",
  "trust",
  "who",
  "memberCircle",
] as const;
export type AccentSection = (typeof ACCENT_SECTIONS)[number];

export type SectionAccents = Partial<Record<AccentSection, HomeAccent>>;

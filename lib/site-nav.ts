// WP-02: the ONE config behind the header, the phone menu and the footer.
// Pure data (no DB, no React) so server and client components share it.
// Labels are dictionary keys (lib/i18n/messages), never literals, so every
// string has an English and a Nepali form. To rename or reorder the main
// navigation (D-83) edit PRIMARY_NAV here and the labels in en.json / ne.json.

import { MATERIAL_FAMILIES, type MaterialFamily } from "@/lib/catalogue/filters";
import type { Messages } from "@/lib/i18n/types";

type StringKeys<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];
export type NavLabelKey = StringKeys<Messages["nav"]>;
export type FooterLabelKey = StringKeys<Messages["footer"]>;

export interface PrimaryNavItem {
  key: "shop" | "sessions" | "stories" | "showrooms";
  href: string;
  /** Opens the Shop panel (collections, categories, materials). */
  panel?: boolean;
  /** Paths (locale stripped) that mark this item as the current section. */
  sections: string[];
}

// D-83: Shop · Sessions · Stories · Showrooms. D-104: Showrooms opens the
// existing Contact page, which lists the showrooms.
export const PRIMARY_NAV: readonly PrimaryNavItem[] = [
  {
    key: "shop",
    href: "/products",
    panel: true,
    sections: ["/products", "/categories", "/collections", "/bundles"],
  },
  { key: "sessions", href: "/energy", sections: ["/energy"] },
  { key: "stories", href: "/stories", sections: ["/stories"] },
  { key: "showrooms", href: "/contact", sections: ["/contact", "/showrooms"] },
] as const;

// D-106: the material families, seven plus "other" (defined once in lib/catalogue/filters).
// The slug is the link contract: the Shop panel links to /products?material=<slug>.
export { MATERIAL_FAMILIES, type MaterialFamily };

export const materialHref = (family: MaterialFamily) =>
  `/products?material=${family}`;

export interface FooterLink {
  /** Key in the dictionary's `nav` (nav: true) or `footer` group. */
  label: NavLabelKey | FooterLabelKey;
  from: "nav" | "footer";
  href: string;
  /** Only shown while the matching flag is true. */
  needs?: "bundles" | "wholesale";
}

export const FOOTER_EXPLORE: readonly FooterLink[] = [
  { label: "shop", from: "nav", href: "/products" },
  { label: "sessions", from: "nav", href: "/energy" },
  { label: "stories", from: "nav", href: "/stories" },
  { label: "bundles", from: "footer", href: "/bundles", needs: "bundles" },
  { label: "wholesale", from: "footer", href: "/wholesale", needs: "wholesale" },
];

export const FOOTER_SUPPORT: readonly FooterLink[] = [
  { label: "about", from: "footer", href: "/pages/about" },
  { label: "faq", from: "footer", href: "/pages/faq" },
  { label: "contact", from: "footer", href: "/contact" },
  { label: "exchange", from: "footer", href: "/pages/exchange" },
];

export const FOOTER_LEGAL: readonly FooterLink[] = [
  { label: "privacy", from: "footer", href: "/pages/privacy" },
  { label: "terms", from: "footer", href: "/pages/terms" },
];

/** Catalogue data the chrome needs, loaded once by SiteShell (all cached). */
export interface ChromeData {
  collections: { slug: string; title: string }[];
  categories: { slug: string; name: string }[];
  /** False while there is no bundle: the Bundles link stays hidden. */
  hasBundles: boolean;
  /** Published pieces per material family; the menus list a family from 5 pieces (D-118). */
  materialCounts: Record<string, number>;
}

export const EMPTY_CHROME: ChromeData = {
  collections: [],
  categories: [],
  hasBundles: false,
  materialCounts: {},
};

/** True when `path` (locale already stripped) is inside the item's section. */
export function isSection(path: string, sections: readonly string[]): boolean {
  return sections.some((s) => path === s || path.startsWith(`${s}/`));
}

/** Footer links that pass their flag. */
export function visibleFooterLinks(
  links: readonly FooterLink[],
  flags: { bundles: boolean; wholesale: boolean },
): FooterLink[] {
  return links.filter((l) => !l.needs || flags[l.needs]);
}

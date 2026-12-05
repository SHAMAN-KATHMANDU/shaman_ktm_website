// The Shop panel's links: collections first, then categories, then "By
// material" (D-106). One component for the desktop panel and the phone sheet.
// Everything is a real <a>. (The desktop panel only renders them once it is
// open, so the Shop button itself needs script; /products is also in the footer.)

import Link from "next/link";
import { localizeHref, type Locale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { listedFamilies } from "@/lib/catalogue/filters";
import { materialHref, type ChromeData } from "@/lib/site-nav";
import { FOCUS_RING } from "./nav-disclosure";

interface Props {
  chrome: ChromeData;
  locale: Locale;
  onNavigate?: () => void;
  /** "panel" = three columns under the header; "sheet" = one stacked column. */
  layout: "panel" | "sheet";
}

const LINK = `flex min-h-11 items-center text-small text-ink hover:text-accent ${FOCUS_RING}`;
const HEADING = "mb-2 label-nav text-mute";

export function ShopLinks({ chrome, locale, onNavigate, layout }: Props) {
  const t = getDictionary(locale).nav;
  const item = (href: string, label: string) => (
    <li key={href}>
      <Link
        href={localizeHref(href, locale)}
        onClick={onNavigate}
        className={LINK}
      >
        {label}
      </Link>
    </li>
  );
  const group = (heading: string, children: React.ReactNode, cols?: boolean) => (
    <section aria-label={heading}>
      <h2 className={HEADING}>{heading}</h2>
      <ul className={cols ? "sm:columns-2 sm:gap-8" : undefined}>{children}</ul>
    </section>
  );

  // D-118: a family is listed from 5 published pieces; its /products?material= page works regardless.
  const families = listedFamilies(chrome.materialCounts);

  return (
    <div
      className={
        layout === "panel"
          ? "grid gap-x-12 gap-y-6 md:grid-cols-[1fr_1.7fr_1fr]"
          : "grid gap-6"
      }
    >
      <div className="space-y-6">
        <ul>{item("/products", t.shopAll)}</ul>
        {chrome.collections.length > 0 &&
          group(
            t.collections,
            chrome.collections.map((c) => item(`/collections/${c.slug}`, c.title)),
          )}
      </div>
      {chrome.categories.length > 0 &&
        group(
          t.categories,
          chrome.categories.map((c) => item(`/categories/${c.slug}`, c.name)),
          layout === "panel",
        )}
      {families.length > 0 &&
        group(
          t.byMaterial,
          families.map((m) => item(materialHref(m), t.materials[m])),
        )}
    </div>
  );
}

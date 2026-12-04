"use client";

// Full-screen menu sheet for phones (and any width below md). Same items as
// the header: Shop (expands to collections, categories, materials), Sessions,
// Stories, Showrooms, then account, wishlist and language. A real dialog:
// focus moves in, Tab stays inside, Escape closes, focus returns to the
// button that opened it.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { AccountLinks } from "./account-entry";
import { ShopLinks } from "./shop-links";
import { FOCUS_RING } from "./nav-disclosure";
import { CloseIcon } from "@/components/site/icons";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import type { NavConfig } from "@/lib/site-content";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { PRIMARY_NAV, isSection, type ChromeData } from "@/lib/site-nav";

interface Props {
  open: boolean;
  onClose: () => void;
  nav: NavConfig;
  chrome: ChromeData;
}

const ROW = `flex min-h-12 w-full items-center justify-between font-display text-h3 hover:text-accent ${FOCUS_RING}`;
const SMALL_ROW = `flex min-h-11 w-full items-center text-body text-ink hover:text-accent ${FOCUS_RING}`;

export function MobileMenu({ open, onClose, nav, chrome }: Props) {
  const pathname = usePathname();
  const { locale, path } = splitLocale(pathname);
  const t = getDictionary(locale);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [shopOpen, setShopOpen] = useState(false);
  // The effect below must not re-run (and re-grab focus) when the parent
  // re-renders with a new onClose function, so it reads the latest one here.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onCloseRef.current();
      if (e.key !== "Tab") return;
      const items = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? [],
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  // The sheet is for phones: widening past md (768px) closes it so it never
  // covers the desktop header and the scroll lock is released.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => mq.matches && onCloseRef.current();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open]);

  if (!open) return null;
  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-ground"
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.menu}
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
        <Logo href={localizeHref(nav.logoHref, locale)} label={t.nav.home} />
        <button
          type="button"
          data-autofocus
          aria-label={t.nav.close}
          className={`inline-flex h-11 w-11 items-center justify-center text-ink ${FOCUS_RING}`}
          onClick={onClose}
        >
          <CloseIcon size={24} />
        </button>
      </div>
      <nav className="flex-1 px-6 py-4" aria-label={t.nav.primary}>
        <ul>
          {PRIMARY_NAV.map((item) => {
            const active = isSection(path, item.sections);
            if (item.panel) {
              return (
                <li key={item.key} className="border-b border-line">
                  <button
                    type="button"
                    aria-expanded={shopOpen}
                    aria-controls="mobile-shop"
                    onClick={() => setShopOpen((o) => !o)}
                    className={ROW}
                  >
                    <span className={active ? "text-accent" : "text-ink"}>
                      {t.nav[item.key]}
                    </span>
                    <span aria-hidden className="text-mute">
                      {shopOpen ? "−" : "+"}
                    </span>
                  </button>
                  <div id="mobile-shop" hidden={!shopOpen} className="pb-4">
                    {shopOpen && (
                      <ShopLinks
                        chrome={chrome}
                        locale={locale}
                        onNavigate={onClose}
                        layout="sheet"
                      />
                    )}
                  </div>
                </li>
              );
            }
            return (
              <li key={item.key} className="border-b border-line">
                <Link
                  href={localizeHref(item.href, locale)}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`${ROW} ${active ? "text-accent" : "text-ink"}`}
                >
                  {t.nav[item.key]}
                </Link>
              </li>
            );
          })}
        </ul>
        <ul className="mt-4">
          <AccountLinks nav={nav} onNavigate={onClose} rowClassName={SMALL_ROW} />
          {nav.headerWishlistHref && (
            <li>
              <Link
                href={localizeHref(nav.headerWishlistHref, locale)}
                onClick={onClose}
                className={SMALL_ROW}
              >
                {t.nav.wishlist}
              </Link>
            </li>
          )}
        </ul>
        <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
          <span className="label-nav text-mute">{t.nav.language}</span>
          <LanguageSwitcher className="inline-flex min-h-11 min-w-11 items-center justify-center text-small text-ink underline underline-offset-4" />
        </div>
      </nav>
    </div>
  );
}

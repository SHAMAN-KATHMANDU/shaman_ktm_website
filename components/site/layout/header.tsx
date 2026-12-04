"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./logo";
import {
  HeartIcon,
  MenuIcon,
  SearchIcon,
  BagIcon,
} from "@/components/site/icons";
import { MobileMenu } from "./mobile-menu";
import { AccountMenu } from "./account-entry";
import { FOCUS_RING, NavDisclosure } from "./nav-disclosure";
import { ShopLinks } from "./shop-links";
import type { NavConfig } from "@/lib/site-content";
import { splitLocale, localizeHref } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { useCart } from "@/context/cart-context";
import { LocaleLink } from "@/components/site/locale-link";
import { PRIMARY_NAV, isSection, type ChromeData } from "@/lib/site-nav";

const ICON_BTN = `inline-flex h-11 w-11 items-center justify-center text-mute hover:text-ink transition-colors ${FOCUS_RING}`;
const NAV_ITEM = `relative inline-flex min-h-11 min-w-11 items-center justify-center label-nav transition-colors ${FOCUS_RING} after:absolute after:inset-x-0 after:bottom-2 after:h-px after:bg-accent after:transition-transform after:duration-500 after:ease-lux`;

export function Header({
  nav,
  chrome,
}: {
  nav: NavConfig;
  chrome: ChromeData;
}) {
  const pathname = usePathname();
  const { locale, path } = splitLocale(pathname);
  const t = getDictionary(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, hydrated } = useCart();

  // Any navigation closes the phone sheet.
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMenuOpen(false);
  }

  const itemClass = (active: boolean) =>
    `${NAV_ITEM} ${
      active
        ? "text-accent after:scale-x-100"
        : "text-mute hover:text-ink after:scale-x-0 hover:after:scale-x-100"
    }`;

  return (
    <>
      <header
        // Sticky, not fixed: it stays in flow under the announcement bar.
        className="sticky top-0 z-50 h-16 border-b border-line bg-ground"
      >
        <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between px-4 md:px-10">
          <Logo href={localizeHref(nav.logoHref, locale)} label={t.nav.home} />

          <nav
            className="hidden flex-1 items-center justify-center gap-6 px-4 md:flex lg:gap-10"
            aria-label={t.nav.primary}
          >
            {PRIMARY_NAV.map((item) => {
              const active = isSection(path, item.sections);
              if (item.panel) {
                return (
                  <NavDisclosure
                    key={item.key}
                    trigger={t.nav[item.key]}
                    triggerClassName={itemClass(active)}
                    panelClassName="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-surface shadow-card"
                  >
                    {(close) => (
                      <div className="mx-auto max-w-[1400px] px-10 py-8">
                        <ShopLinks
                          chrome={chrome}
                          locale={locale}
                          onNavigate={close}
                          layout="panel"
                        />
                      </div>
                    )}
                  </NavDisclosure>
                );
              }
              return (
                <Link
                  key={item.key}
                  href={localizeHref(item.href, locale)}
                  aria-current={active ? "page" : undefined}
                  className={itemClass(active)}
                >
                  {t.nav[item.key]}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center">
            {nav.headerSearchHref && (
              <Link
                href={localizeHref(nav.headerSearchHref, locale)}
                aria-label={t.nav.search}
                className={ICON_BTN}
              >
                <SearchIcon size={20} />
              </Link>
            )}
            <div className="hidden items-center md:flex">
              <AccountMenu nav={nav} />
              {nav.headerWishlistHref && (
                <Link
                  href={localizeHref(nav.headerWishlistHref, locale)}
                  aria-label={t.nav.wishlist}
                  className={ICON_BTN}
                >
                  <HeartIcon size={20} />
                </Link>
              )}
            </div>
            <LocaleLink
              href="/cart"
              aria-label={
                hydrated && count > 0
                  ? `${t.nav.cart} (${count})`
                  : t.nav.cart
              }
              className={`${ICON_BTN} relative`}
            >
              <BagIcon size={20} />
              {hydrated && count > 0 && (
                <span
                  aria-hidden
                  className="absolute right-0.5 top-1 flex h-4 min-w-4 items-center justify-center bg-accent px-1 text-[10px] font-semibold tabular-nums text-surface"
                >
                  {count}
                </span>
              )}
            </LocaleLink>
            <LanguageSwitcher className="hidden min-h-11 min-w-11 items-center justify-center px-2 label-nav text-mute hover:text-ink md:inline-flex" />
            <button
              type="button"
              className={`${ICON_BTN} md:hidden`}
              aria-label={t.nav.openMenu}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon size={24} />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        nav={nav}
        chrome={chrome}
      />
    </>
  );
}

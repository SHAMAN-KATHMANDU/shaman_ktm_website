"use client";

// Auth-aware account entry (WP-02): ONE icon opens a small menu. Signed out
// it holds Login and Create account; signed in it holds the account links
// and Sign out. The CMS nav config can still override the login label
// (headerLoginLabel), and setting that label or the href to "" hides the
// whole entry, as the old static link allowed. The same links render inside
// the phone sheet through AccountLinks.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import type { NavConfig } from "@/lib/site-content";
import { splitLocale, localizeHref, pickLocalized } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { UserIcon } from "@/components/site/icons";
import { FOCUS_RING, NavDisclosure } from "./nav-disclosure";

const ROW = `flex min-h-11 w-full items-center text-left text-small text-ink hover:text-accent ${FOCUS_RING}`;

export function AccountLinks({
  nav,
  onNavigate,
  rowClassName = ROW,
}: {
  nav: NavConfig;
  onNavigate?: () => void;
  rowClassName?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const { user, hydrated, logout } = useAuth();

  // CMS contract: clearing the label or href hides the entry, here and in the menu.
  if (nav.headerLoginLabel === "" || nav.headerLoginHref === "") return null;

  if (hydrated && user) {
    const firstName = user.name.trim().split(/\s+/)[0] || t.nav.account;
    return (
      <>
        <li className="px-0 py-2 label-nav text-mute truncate">
          {firstName}
        </li>
        <li>
          <Link
            href={localizeHref("/account/dashboard", locale)}
            onClick={onNavigate}
            className={rowClassName}
          >
            {t.nav.myAccount}
          </Link>
        </li>
        <li>
          <button
            type="button"
            className={rowClassName}
            onClick={async () => {
              onNavigate?.();
              await logout();
              router.replace(localizeHref("/", locale));
            }}
          >
            {t.nav.signOut}
          </button>
        </li>
      </>
    );
  }

  const loginLabel =
    pickLocalized(nav, "headerLoginLabel", locale) || t.nav.login;
  const loginHref = nav.headerLoginHref || "/account/login";
  return (
    <>
      <li>
        <Link
          href={localizeHref(loginHref, locale)}
          onClick={onNavigate}
          className={rowClassName}
        >
          {loginLabel}
        </Link>
      </li>
      <li>
        <Link
          href={localizeHref("/account/register", locale)}
          onClick={onNavigate}
          className={rowClassName}
        >
          {t.nav.createAccount}
        </Link>
      </li>
    </>
  );
}

export function AccountMenu({ nav }: { nav: NavConfig }) {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  if (nav.headerLoginLabel === "" || nav.headerLoginHref === "") return null;

  return (
    <NavDisclosure
      label={t.nav.account}
      trigger={<UserIcon size={20} />}
      triggerClassName="inline-flex h-11 w-11 items-center justify-center text-mute hover:text-ink"
      rootClassName="relative"
      panelClassName="absolute right-0 top-full z-50 mt-1 w-56 border border-line bg-surface px-4 py-2 shadow-card"
    >
      {(close) => (
        <ul>
          <AccountLinks nav={nav} onNavigate={close} />
        </ul>
      )}
    </NavDisclosure>
  );
}

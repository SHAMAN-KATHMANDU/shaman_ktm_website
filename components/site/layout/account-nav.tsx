"use client";

// The three views of a signed-in account: orders, wishlist, password. They are
// views of one area, so they are tabs (rulebook section 2), and they tell the
// visitor where they are. Order detail has no tabs: it has a way back to Orders.

import { usePathname } from "next/navigation";
import { TabLinks } from "@/components/ui/tabs";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";

export function AccountNav() {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale).account.nav;
  return (
    <TabLinks
      label={t.label}
      tabs={[
        { href: localizeHref("/account/dashboard", locale), label: t.orders },
        { href: localizeHref("/account/wishlist", locale), label: t.wishlist },
        { href: localizeHref("/account/password", locale), label: t.password },
      ]}
    />
  );
}

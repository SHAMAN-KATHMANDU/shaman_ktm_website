import type { ReactNode } from "react";
import { Header } from "./header";
import { Footer } from "./footer";
import { WhatsAppFloat } from "./whatsapp-float";
import { AnnouncementBar } from "./announcement-bar";
import { getNavConfig, getHomeCopy } from "@/lib/site-content";
import { getSiteModules } from "@/lib/site-modules";
import {
  listBundles,
  listCategories,
  listCollections,
  listShowrooms,
} from "@/lib/api";
import { getMaterialCounts } from "@/lib/api/server/material-counts";
import type { ChromeData } from "@/lib/site-nav";
import { prisma } from "@/lib/db";
import type { Showroom } from "@/lib/api/types";
import { getLocale } from "@/lib/i18n/server";
import { pickLocalized } from "@/lib/i18n/locale";

async function loadAnnouncement() {
  try {
    return await prisma.announcement.findUnique({ where: { id: 1 } });
  } catch {
    return null;
  }
}

export async function SiteShell({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const [
    nav,
    homeCopy,
    modules,
    showrooms,
    announcement,
    collections,
    categories,
    bundles,
    materialCounts,
  ] = await Promise.all([
    getNavConfig(),
    getHomeCopy(),
    getSiteModules(),
    listShowrooms(locale).catch((): Showroom[] => []),
    loadAnnouncement(),
    // The Shop panel and the Bundles footer link read the catalogue. All three
    // loaders are cached (tag-revalidated); a failure leaves that part empty.
    listCollections(locale).catch(() => []),
    listCategories(locale).catch(() => []),
    listBundles(locale).catch(() => []),
    getMaterialCounts().catch((): Record<string, number> => ({})),
  ]);
  const chrome: ChromeData = {
    collections: collections.map((c) => ({ slug: c.slug, title: c.title })),
    categories: categories
      .filter((c) => c.productCount > 0)
      .map((c) => ({ slug: c.slug, name: c.name })),
    hasBundles: bundles.length > 0,
    materialCounts,
  };
  const announcementMessage =
    (locale === "ne" ? announcement?.messageNe : null) ??
    announcement?.message ??
    "";

  // Always mount the AnnouncementBar — it re-fetches /api/public/v1/announcement
  // on the client so an editor's save shows up on the very next page load,
  // even if the row was empty at SSR time. The component itself returns null
  // if there's nothing to show.
  return (
    <div data-storefront className="min-h-screen flex flex-col bg-bone">
      <AnnouncementBar
        announcement={{
          enabled: announcement?.enabled ?? false,
          message: announcementMessage,
          href: announcement?.href ?? null,
          // Fallback = deep pine with ground-coloured text (tokens, so the
          // bar follows the theme). Colours saved in the row still win.
          bgColor: announcement?.bgColor ?? "var(--color-accent)",
          fgColor: announcement?.fgColor ?? "var(--color-bone)",
          dismissable: announcement?.dismissable ?? true,
        }}
      />
      <Header nav={nav} chrome={chrome} />
      <main className="flex-1">{children}</main>
      <Footer
        nav={nav}
        showrooms={showrooms}
        homeCopy={homeCopy}
        locale={locale}
        wholesaleEnabled={modules.wholesale}
        hasBundles={chrome.hasBundles}
      />
      {modules.whatsappFloat && (
        <WhatsAppFloat label={pickLocalized(nav, "ctaWhatsappFloatLabel", locale)} />
      )}
    </div>
  );
}

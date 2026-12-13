import Link from "next/link";
import { Logo } from "./logo";
import {
  FacebookIcon,
  InstagramIcon,
  TikTokIcon,
  WaIcon,
  YouTubeIcon,
} from "@/components/site/icons";
import { EMAIL, SOCIAL, WA_LINK } from "@/lib/contact";
import {
  pickLocalized,
  localizeHref,
  localizeDigits,
  type Locale,
} from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import type { NavConfig, SocialLink, HomeCopy } from "@/lib/site-content";
import {
  FOOTER_EXPLORE,
  FOOTER_LEGAL,
  FOOTER_SUPPORT,
  visibleFooterLinks,
} from "@/lib/site-nav";
import type { Showroom } from "@/lib/api/types";

const SOCIAL_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  facebook: FacebookIcon,
  youtube: YouTubeIcon,
  whatsapp: WaIcon,
};

function resolveSocialHref(s: SocialLink): string {
  if (s.href) return s.href;
  // Fall back to the legacy SOCIAL/WA_LINK helpers so the footer keeps
  // working even before the editor fills in the new fields.
  switch (s.key) {
    case "instagram":
      return SOCIAL.instagram;
    case "tiktok":
      return SOCIAL.tiktok;
    case "facebook":
      return SOCIAL.facebook;
    case "youtube":
      return SOCIAL.youtube;
    case "whatsapp":
      return WA_LINK;
    default:
      return "#";
  }
}

// Quiet links on the dark band: band-mute text (6.3:1), band-ink on hover,
// a 2px band-ink focus ring, and a 44px target on phones.
const LINK =
  "flex w-fit min-h-11 min-w-11 items-center md:min-w-0 text-small text-band-mute hover:text-band-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-ink md:min-h-9";
const HEADING = "mb-3 label-nav text-band-mute";

export function Footer({
  nav,
  showrooms,
  homeCopy,
  locale,
  wholesaleEnabled = false,
  hasBundles = false,
}: {
  nav: NavConfig;
  /** Active showrooms from the CMS (inactive ones never reach the footer). */
  showrooms: Showroom[];
  homeCopy: HomeCopy;
  locale: Locale;
  /** The wholesale module flag: the link and the page turn on together. */
  wholesaleEnabled?: boolean;
  /** False while no bundle exists: the Bundles link stays hidden. */
  hasBundles?: boolean;
}) {
  const t = getDictionary(locale);
  const flags = { bundles: hasBundles, wholesale: wholesaleEnabled };
  const linkList = (links: typeof FOOTER_EXPLORE) =>
    visibleFooterLinks(links, flags).map((l) => (
      <li key={l.href}>
        <Link href={localizeHref(l.href, locale)} className={LINK}>
          {(l.from === "nav" ? t.nav : t.footer)[l.label as never] as string}
        </Link>
      </li>
    ));

  return (
    <footer className="bg-band text-band-mute">
      <div className="mx-auto max-w-[1400px] px-4 py-14 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.6fr_1fr_1fr_1.6fr]">
          <div>
            <Logo
              size="lg"
              href={localizeHref(nav.logoHref, locale)}
              label={t.nav.home}
              ringClassName="focus-visible:outline-band-ink"
            />
            {pickLocalized(homeCopy, "footerTagline", locale) && (
              <p className="mt-4 max-w-sm text-small">
                {pickLocalized(homeCopy, "footerTagline", locale)}
              </p>
            )}
            <ul
              className="mt-4 -ml-3 flex flex-wrap items-center"
              aria-label={t.footer.social}
            >
              {nav.footerSocials.map((s) => {
                const Icon = SOCIAL_ICONS[s.key];
                if (!Icon) return null;
                return (
                  <li key={s.key}>
                    <a
                      href={resolveSocialHref(s)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="inline-flex h-11 w-11 items-center justify-center text-band-mute hover:text-band-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-ink"
                    >
                      <Icon size={18} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <nav aria-label={t.footer.explore}>
            <h2 className={HEADING}>{t.footer.explore}</h2>
            <ul>{linkList(FOOTER_EXPLORE)}</ul>
          </nav>

          <nav aria-label={t.footer.support}>
            <h2 className={HEADING}>{t.footer.support}</h2>
            <ul>{linkList(FOOTER_SUPPORT)}</ul>
          </nav>

          <div>
            {showrooms.length > 0 && (
              <h2 className={HEADING}>{t.footer.showrooms}</h2>
            )}
            {/* Rendered from the CMS, active showrooms only: never a fixed count. */}
            <ul className="space-y-4">
              {showrooms.map((s) => (
                <li key={s.key} className="text-small">
                  <Link
                    href={localizeHref(`/showrooms/${s.key}`, locale)}
                    className="block text-band-ink hover:underline underline-offset-4"
                  >
                    {s.name}
                  </Link>
                  <span>{s.address}</span>
                  {s.whatsapp && (
                    <a
                      href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.footer.whatsappShowroom.replace("{name}", s.name)}
                      className={`${LINK} gap-2`}
                    >
                      <WaIcon size={16} />
                      {t.footer.whatsapp}
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <a href={`mailto:${EMAIL}`} className={`${LINK} mt-2`}>
              {EMAIL}
            </a>
          </div>
        </div>

        <div className="mt-12 border-t border-band-tile pt-6 text-small">
          {pickLocalized(nav, "footerQuote", locale) && (
            <p className="mb-4 font-display text-body text-band-ink">
              &ldquo;{pickLocalized(nav, "footerQuote", locale)}&rdquo;
            </p>
          )}
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
            <span>
              © {localizeDigits(new Date().getFullYear(), locale)}{" "}
              {pickLocalized(homeCopy, "footerCopyright", locale) || "Shaman Kathmandu"}
            </span>
            <nav aria-label={t.footer.legal}>
              <ul className="flex flex-wrap gap-x-5">{linkList(FOOTER_LEGAL)}</ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}

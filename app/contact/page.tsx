import type { Metadata } from "next";
import { listShowrooms, getSite } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { isRenderableMapEmbed } from "@/lib/maps";
import { pickLocalized } from "@/lib/i18n/locale";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Button } from "@/components/site/shared/button";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { getBrandingExtras, getHomeCopy } from "@/lib/site-content";
import { showroomJsonLd } from "@/lib/structured-data";
import { LocaleLink } from "@/components/site/locale-link";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const { getDictionary } = await import("@/lib/i18n/getDictionary");
  return pageMetadata(getDictionary(locale).seo.contact, "/contact", locale);
}

function buildWaLink(rawNumber: string, message: string): string {
  const digits = rawNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export default async function ContactPage() {
  const locale = await getLocale();
  const [showrooms, site, homeCopy, branding, t] = await Promise.all([
    listShowrooms(locale).catch(() => []),
    getSite().catch(() => null),
    getHomeCopy(),
    getBrandingExtras(),
    (await import("@/lib/i18n/getDictionary")).getDictionary(locale),
  ]);

  const localBusinessJsonLd = showrooms.map((s) =>
    showroomJsonLd(s, branding.ogImageUrl || branding.logoUrl),
  );
  const breadcrumbJsonLd = buildBreadcrumbList([
    { name: t.breadcrumbs.home, url: `${siteUrl}/` },
    { name: t.breadcrumbs.contact, url: `${siteUrl}/contact` },
  ]);

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd data={breadcrumbJsonLd} />
        {localBusinessJsonLd.length > 0 && <JsonLd data={localBusinessJsonLd} />}
        <section className="px-6 md:px-10 pt-10 pb-2 mx-auto max-w-[1100px]">
          <Breadcrumbs
            items={[{ href: "/", label: t.breadcrumbs.home }, { label: t.breadcrumbs.contact }]}
          />
        </section>
        <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-16">
      <header className="mb-12 text-center">
        <p className="label-eyebrow mb-3">{t.breadcrumbs.contact}</p>
        <h1 className="font-display text-h1 text-ink mb-4">
          {pickLocalized(homeCopy, "contactHeading", locale)}
        </h1>
        {pickLocalized(homeCopy, "contactResponseNote", locale) && (
          <p className="text-ink-soft max-w-2xl mx-auto">
            {pickLocalized(homeCopy, "contactResponseNote", locale)}
          </p>
        )}
      </header>

      {site?.contact && (
        <div className="grid sm:grid-cols-3 gap-6 mb-12 text-center">
          {site.contact.email && (
            <a
              href={`mailto:${site.contact.email}`}
              className="border border-line bg-surface p-5 hover:border-mute transition-colors"
            >
              <p className="label-eyebrow mb-2">{t.contact.email}</p>
              <p className="text-accent text-sm">
                {site.contact.email}
              </p>
            </a>
          )}
          {site.contact.phone && (
            <a
              href={`tel:${site.contact.phone.replace(/\s+/g, "")}`}
              className="border border-line bg-surface p-5 hover:border-mute transition-colors"
            >
              <p className="label-eyebrow mb-2">{t.contact.phone}</p>
              <p className="text-accent text-sm">
                {site.contact.phone}
              </p>
            </a>
          )}
          {site.contact.address && (
            <div className="border border-line bg-surface p-5">
              <p className="label-eyebrow mb-2">{t.contact.address}</p>
              <p className="text-accent text-sm">
                {site.contact.address}
              </p>
            </div>
          )}
        </div>
      )}

      {showrooms.length === 0 ? (
        <p className="text-center text-ink-soft py-12">
          {t.contact.showroomUpdating}
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {showrooms.map((s) => (
            <article
              key={s.key}
              className="border border-line bg-surface overflow-hidden"
            >
              {isRenderableMapEmbed(s.mapEmbedUrl) && (
                <iframe
                  src={s.mapEmbedUrl!}
                  className="w-full h-56 border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title={t.contact.mapTitle.replace("{name}", s.name)}
                />
              )}
              <div className="p-6">
                <h2 className="font-display text-2xl text-ink mb-2">
                  <LocaleLink href={`/showrooms/${s.key}`} className="hover:text-accent underline-offset-4 hover:underline">
                    {s.name}
                  </LocaleLink>
                </h2>
                <p className="text-sm text-ink-soft mb-2">
                  {s.address}
                </p>
                {s.hours && <p className="text-sm text-ink-soft mb-2 whitespace-pre-line">{s.hours}</p>}
                <LocaleLink
                  href={`/showrooms/${s.key}`}
                  className="mb-4 inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4"
                >
                  {t.contact.viewShowroom.replace("{name}", s.name)}
                </LocaleLink>
                <Button
                  href={buildWaLink(
                    s.whatsapp,
                    t.contact.visitMessage.replace("{name}", s.name),
                  )}
                  external
                  variant="jade"
                  className="w-full"
                >
                  {t.contact.whatsappShowroom}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
        </section>
      </SiteShell>
    </SiteProviders>
  );
}

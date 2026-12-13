import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { listShowrooms } from "@/lib/api";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { isRenderableMapEmbed } from "@/lib/maps";
import { SiteShell } from "@/components/site/layout/site-shell";
import { SiteProviders } from "@/context/providers";
import { Button } from "@/components/site/shared/button";
import { Breadcrumbs } from "@/components/site/shared/breadcrumbs";
import { LocaleLink } from "@/components/site/locale-link";
import { JsonLd, buildBreadcrumbList } from "@/components/site/shared/json-ld";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { showroomJsonLd } from "@/lib/structured-data";

// One page per open showroom (SEO audit 2026-12): "handicraft shop Thamel" needs a page to rank.
interface Props {
  params: Promise<{ key: string }>;
}

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");

async function load(key: string) {
  const locale = await getLocale();
  const showrooms = await listShowrooms(locale).catch(() => []);
  return { locale, showrooms, showroom: showrooms.find((s) => s.key === key) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const { locale, showroom } = await load(key);
  if (!showroom) return {};
  const t = getDictionary(locale).contact;
  const v = { name: showroom.name, address: showroom.address };
  return pageMetadata(
    { title: fill(t.seoTitle, v), description: fill(t.seoDescription, v) },
    `/showrooms/${key}`,
    locale,
    { image: showroom.imageUrl },
  );
}

export default async function ShowroomPage({ params }: Props) {
  const { key } = await params;
  const { locale, showrooms, showroom: s } = await load(key);
  if (!s) notFound();
  const t = getDictionary(locale);
  const title = fill(t.contact.showroomTitle, { name: s.name });
  const wa = `https://wa.me/${s.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    t.contact.visitMessage.replace("{name}", s.name),
  )}`;
  const others = showrooms.filter((o) => o.key !== s.key);

  return (
    <SiteProviders>
      <SiteShell>
        <JsonLd
          data={[
            showroomJsonLd(s),
            buildBreadcrumbList([
              { name: t.breadcrumbs.home, url: `${siteUrl}/` },
              { name: t.breadcrumbs.contact, url: `${siteUrl}/contact` },
              { name: title, url: `${siteUrl}/showrooms/${s.key}` },
            ]),
          ]}
        />
        <section className="px-6 md:px-10 pt-10 pb-2 mx-auto max-w-[1100px]">
          <Breadcrumbs
            items={[
              { href: "/", label: t.breadcrumbs.home },
              { href: "/contact", label: t.breadcrumbs.contact },
              { label: title },
            ]}
          />
        </section>
        <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-10 md:py-14">
          <div className={`grid gap-10 ${s.imageUrl ? "md:grid-cols-2 md:items-start" : ""}`}>
            <div>
              <h1 className="font-display text-h1 text-ink">{title}</h1>
              <p className="mt-4 max-w-xl text-body text-ink-soft">{fill(t.contact.showroomLead, { name: s.name })}</p>
              <dl className="mt-8 space-y-5 border-t border-line pt-6">
                <div>
                  <dt className="label-eyebrow mb-1">{t.contact.address}</dt>
                  <dd className="text-body text-ink">{s.address}</dd>
                </div>
                {s.hours && (
                  <div>
                    <dt className="label-eyebrow mb-1">{t.contact.hours}</dt>
                    <dd className="text-body text-ink whitespace-pre-line">{s.hours}</dd>
                  </div>
                )}
                {s.directions && (
                  <div>
                    <dt className="label-eyebrow mb-1">{t.contact.directions}</dt>
                    <dd className="text-body text-ink-soft whitespace-pre-line">{s.directions}</dd>
                  </div>
                )}
              </dl>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button href={wa} external variant="jade">
                  {t.contact.whatsappShowroom}
                </Button>
                {s.mapUrl && (
                  <Button href={s.mapUrl} external variant="outline">
                    {t.contact.getDirections}
                  </Button>
                )}
              </div>
            </div>
            {s.imageUrl && (
              <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                <Image
                  src={s.imageUrl}
                  alt={title}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 550px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
          {isRenderableMapEmbed(s.mapEmbedUrl) && (
            <iframe
              src={s.mapEmbedUrl}
              className="mt-12 h-80 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={t.contact.mapTitle.replace("{name}", s.name)}
            />
          )}
        </section>
        {others.length > 0 && (
          <section className="px-6 md:px-10 mx-auto max-w-[1100px] pb-16">
            <h2 className="font-display text-h3 text-ink mb-4">{t.contact.otherShowrooms}</h2>
            <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {others.map((o) => (
                <li key={o.key}>
                  <LocaleLink
                    href={`/showrooms/${o.key}`}
                    className="block h-full border border-line bg-surface p-5 transition-colors hover:border-mute"
                  >
                    <span className="font-display text-h3 text-ink">{o.name}</span>
                    <span className="mt-1 block text-small text-ink-soft">{o.address}</span>
                  </LocaleLink>
                </li>
              ))}
            </ul>
          </section>
        )}
      </SiteShell>
    </SiteProviders>
  );
}

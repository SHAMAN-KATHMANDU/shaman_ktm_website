import Link from "next/link";
import { ProductCard } from "@/components/site/cards/product-card";
import { Button } from "@/components/site/shared/button";
import { ProductWall } from "./product-wall";
import { Rail } from "./rail";
import { DarkBand } from "./dark-band";
import { MagazineBlock } from "./magazine-block";
import { CollectionCover } from "./collection-cover";
import { MaterialPanel } from "./material-panel";
import { SessionCard } from "./session-card";
import { ShowroomCard } from "./showroom-card";
import { StoryCard } from "./story-card";
import { CampaignStrip } from "./campaign-strip";
import { MemberCircle } from "./member-circle";
import { getHomeData } from "@/lib/api/server/home";
import { getCampaignRail, getClearanceSection } from "@/lib/api/server/homepage";
import { getSiteModules } from "@/lib/site-modules";
import { getHomeCopy } from "@/lib/site-content";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { localizeHref, localizeDigits, type Locale } from "@/lib/i18n/locale";
import { blockText } from "@/lib/home-v2";
import type { ProductSummary } from "@/lib/api/types";

interface Props {
  locale: Locale;
}

// Section order is spec 3.5, then Member Circle (13, behind its own flag). The
// old sections (hero, tagline, brand strip, categories, offers, element cards,
// trust band, who we are, FAQ) are no longer drawn; their components stay here. Existing module
// flags still switch the sections they match:
//   wall: homeHero · signature: homeFeaturedProducts · collections strip:
//   homeCategories · new arrivals: homeNewReleases · sessions: homeServicesPreview
//   · showrooms: homeWhoWeAre · stories: homeFeaturedStory · campaign and
//   clearance rails: homeCampaignRail / homeClearance (plus their config)
//   · Member Circle: homeMemberCircle.
// Magazine blocks, material stories and the gifts rail have no flag.
export async function HomePage({ locale }: Props) {
  const t = getDictionary(locale).homeSections;
  const tf = getDictionary(locale).footer;
  const tn = getDictionary(locale).nav;
  const [data, modules, campaign, clearance] = await Promise.all([
    getHomeData(locale),
    getSiteModules(),
    getCampaignRail(locale),
    getClearanceSection(locale),
  ]);
  // Member Circle keeps its module flag (off unless the owner turns it on); when on,
  // its join form is the site's only member sign-up, so it closes the page.
  const homeCopy = modules.homeMemberCircle ? await getHomeCopy() : null;
  const showPrice = modules.showPrices;
  const rail = { prevLabel: t.railPrev, nextLabel: t.railNext };
  const cardRail = "w-[42vw] max-w-[200px] md:w-[180px] md:max-w-none";
  const cards = (list: ProductSummary[], sizes = "(max-width: 768px) 42vw, 180px") =>
    list.map((p) => <ProductCard key={p.id} product={p} showPrice={showPrice} sizes={sizes} />);
  const viewAll = (href: string) => (
    <Link
      href={localizeHref(href, locale)}
      className="inline-flex min-h-11 items-center text-small text-accent underline underline-offset-4"
    >
      {t.viewAll}
    </Link>
  );
  const sec = "mx-auto max-w-[1400px] px-4 py-8 md:px-10 md:py-10";

  const viewAllStories = () => {
    return (
      <Link
        href={localizeHref("/stories", locale)}
        className="inline-flex min-h-11 items-center text-small text-accent underline underline-offset-4"
      >
        {t.allStories}
      </Link>
    );
  }

  const magazineProps = (m: Awaited<ReturnType<typeof getHomeData>>["magazines"][number], i: number) => {
    const d = t[m.key];
    return {
      heading: blockText(m.heading, null, locale, d.heading),
      text: blockText(m.text, null, locale, d.text),
      imageUrl: m.imageUrl,
      href: m.collectionSlug ? `/collections/${m.collectionSlug}` : "/products",
      linkLabel: m.collectionSlug ? t.viewCollection : t.viewAll,
      products: m.products,
      flip: i === 1,
      showPrice,
      locale,
      ...rail,
    };
  }

  return (
    <>
      {/* Visible H1 and the two main actions (SEO audit 2026-12): says what the shop is before the wall. */}
      {/* Desktop: words left, actions right on the same baseline, so the band stays short and the wall sits higher. */}
      <section className="mx-auto max-w-[1400px] px-4 pt-8 pb-6 md:px-10 md:pt-12 md:pb-8 xl:flex xl:items-end xl:justify-between xl:gap-12">
        <div>
          <h1 className="max-w-3xl font-display text-h2 text-ink md:text-h1">{t.introTitle}</h1>
          <p className="mt-3 max-w-2xl text-body text-ink-soft">{t.introLine}</p>
        </div>
        <div className="mt-5 flex shrink-0 flex-wrap gap-3 xl:mt-0">
          <Button href={localizeHref("/products", locale)}>{t.introShop}</Button>
          <Button href={localizeHref("/energy", locale)} variant="outline">{t.introBook}</Button>
        </div>
      </section>

      {/* 1. Product wall */}
      {modules.homeHero && data.wall.length > 0 && (
        <ProductWall products={data.wall} label={t.wallLabel} showPrice={showPrice} />
      )}

      {/* 2. Signature pieces, dark band */}
      {modules.homeFeaturedProducts && data.signature.length > 0 && (
        <DarkBand>
          <Rail
            title={t.signature}
            {...rail}
            tone="band"
            itemClassName={cardRail}
          >
            {cards(data.signature)}
          </Rail>
        </DarkBand>
      )}

      {/* 3. Magazine A */}
      {data.magazines
        .filter((m) => m.key === "magazineA")
        .map((m) => (
          <MagazineBlock key={m.key} {...magazineProps(m, 0)} />
        ))}

      {/* 4. Collections strip */}
      {modules.homeCategories && data.collections.length > 0 && (
        <section className={sec}>
          <Rail title={t.collections} {...rail} itemClassName="w-[62vw] max-w-[260px] md:w-[240px] md:max-w-none">
            {data.collections.map((c) => (
              <CollectionCover
                key={c.slug}
                slug={c.slug}
                title={c.title}
                count={t.collectionPieces.replace("{n}", localizeDigits(c.productCount, locale))}
                imageUrl={c.heroImageUrl as string}
                locale={locale}
              />
            ))}
          </Rail>
        </section>
      )}

      {/* 5. Magazine B */}
      {data.magazines
        .filter((m) => m.key === "magazineB")
        .map((m) => (
          <MagazineBlock key={m.key} {...magazineProps(m, 1)} />
        ))}

      {/* 6. Material stories */}
      {data.materials.length > 0 && (
        <section className={sec} aria-labelledby="home-materials">
          <h2 id="home-materials" className="mb-5 font-display text-h3 text-ink md:mb-6 md:text-h2">
            {t.byMaterial}
          </h2>
          <Rail
            label={t.byMaterial}
            {...rail}
            itemClassName="w-[74vw] max-w-[320px] md:w-auto md:max-w-none"
            trackClassName="md:grid md:grid-cols-2 lg:grid-cols-4 md:overflow-visible"
          >
            {data.materials.map((m) => {
              const d = m.defaultKey ? t[m.defaultKey as "materialWood"] : null;
              return (
                <MaterialPanel
                  key={m.family}
                  family={m.family}
                  heading={m.heading || d?.heading || tn.materials[m.family as keyof typeof tn.materials] || m.family}
                  text={m.text || d?.text || ""}
                  imageUrl={m.imageUrl}
                  linkLabel={t.materialLink}
                  linked={m.linked}
                  locale={locale}
                />
              );
            })}
          </Rail>
        </section>
      )}

      {/* 7. New arrivals */}
      {modules.homeNewReleases && data.newArrivals.length > 0 && (
        <section className={sec}>
          <Rail
            title={t.newArrivals}
            {...rail}
            itemClassName={cardRail}
            action={viewAll("/products?sort=newest")}
          >
            {cards(data.newArrivals)}
          </Rail>
        </section>
      )}

      {/* 8. Sessions, dark band */}
      {modules.homeServicesPreview && data.services.length > 0 && (
        <DarkBand>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 md:mb-6">
            <div>
              <h2 className="font-display text-h3 text-ink md:text-h2">{t.sessions}</h2>
              <p className="mt-2 max-w-prose text-body text-ink-soft">{t.sessionsLine}</p>
            </div>
            <Link
              href={localizeHref("/energy", locale)}
              className="inline-flex min-h-11 items-center text-small text-band-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-ink"
            >
              {t.sessionsLink}
            </Link>
          </div>
          <ul className="grid gap-3 md:grid-cols-3 md:gap-5">
            {data.services.map((s) => (
              <li key={s.slug}>
                <SessionCard service={s} locale={locale} />
              </li>
            ))}
          </ul>
        </DarkBand>
      )}

      {/* 9. Magazine C */}
      {data.magazines
        .filter((m) => m.key === "magazineC")
        .map((m) => (
          <MagazineBlock key={m.key} {...magazineProps(m, 2)} />
        ))}

      {/* 10. Gifts rail */}
      {data.gifts && (
        <section className={sec}>
          <Rail
            title={data.gifts.title || t.gifts}
            {...rail}
            itemClassName={cardRail}
            action={viewAll(`/collections/${data.gifts.slug}`)}
          >
            {cards(data.gifts.products)}
          </Rail>
        </section>
      )}

      {/* An active campaign or clearance, as its own quiet rail */}
      {modules.homeCampaignRail && campaign && (
        <CampaignStrip
          heading={campaign.badgeLabel}
          collectionSlug={campaign.collectionSlug}
          products={campaign.products.slice(0, 12)}
          viewAll={t.viewAll}
          {...rail}
          showPrice={showPrice}
          locale={locale}
        />
      )}
      {modules.homeClearance && clearance && (
        <CampaignStrip
          heading={clearance.badgeLabel}
          collectionSlug={clearance.collectionSlug}
          products={clearance.products.slice(0, 12)}
          viewAll={t.viewAll}
          {...rail}
          showPrice={showPrice}
          locale={locale}
        />
      )}

      {/* 11. Showrooms */}
      {modules.homeWhoWeAre && data.showrooms.length > 0 && (
        <section className={sec} aria-labelledby="home-showrooms">
          <h2 id="home-showrooms" className="mb-5 font-display text-h3 text-ink md:mb-6 md:text-h2">
            {t.showrooms}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {data.showrooms.map((s) => (
              <li key={s.key}>
                <ShowroomCard showroom={s} whatsappLabel={tf.whatsappShowroom.replace("{name}", s.name)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 12. Stories */}
      {modules.homeFeaturedStory && data.stories.length > 0 && (
        <section className={`${sec} pb-10 md:pb-14`} aria-labelledby="home-stories">
          <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
            <h2 id="home-stories" className="font-display text-h3 text-ink md:text-h2">
              {t.stories}
            </h2>
            {viewAllStories()}
          </div>
          <ul className="grid gap-5 md:grid-cols-2 md:gap-8">
            {data.stories.map((p) => (
              <li key={p.id}>
                <StoryCard post={p} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 13. Member Circle (module flag homeMemberCircle) */}
      {modules.homeMemberCircle && homeCopy && <MemberCircle homeCopy={homeCopy} locale={locale} />}
    </>
  );
}

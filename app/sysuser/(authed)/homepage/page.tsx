"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { IconButton } from "@/components/ui/icon-button";
import { Field, TextInput } from "@/components/ui/field";
import { FieldGrid } from "@/components/ui/section";
import { Checkbox } from "@/components/ui/checkbox";
import { NumberInput } from "@/components/ui/number-input";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { HomepageV2Editor } from "@/components/sysuser/rebuild/homepage-v2-editor";
import { ProductPicker } from "@/components/sysuser/product-picker";
import { ImageField } from "@/components/sysuser/image-field";
import { CurationPicker } from "@/components/sysuser/curation-picker";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { LinkDestinationPicker } from "@/components/sysuser/link-destination-picker";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { moveBy } from "@/components/sysuser/reorder-row";
import { normalizeVideoEmbedUrl } from "@/lib/markdown";
import {
  HOME_ACCENTS,
  ACCENT_COLOR,
  ACCENT_LABEL,
  type HomeAccent,
} from "@/lib/home-accents";
import { apiErrorMessage } from "@/components/sysuser/api-error";

const ACCENT_OPTIONS = HOME_ACCENTS.map((a) => ({
  value: a,
  label: ACCENT_LABEL[a],
  icon: (
    <span
      className="inline-block h-3.5 w-3.5 border border-line"
      style={{ backgroundColor: ACCENT_COLOR[a] }}
      aria-hidden
    />
  ),
}));

const OFFER_TYPE_OPTIONS = [
  { value: "collection" as const, label: "Collection" },
  { value: "text" as const, label: "Text only" },
];

type AccentSection = "offers" | "campaign" | "clearance" | "trust" | "who" | "memberCircle";

const ACCENT_SECTIONS: { key: AccentSection; label: string; fallback: HomeAccent }[] = [
  { key: "offers", label: "Offers grid", fallback: "gold" },
  { key: "campaign", label: "Campaign rail", fallback: "green" },
  { key: "clearance", label: "Clearance", fallback: "clay" },
  { key: "trust", label: "Trust band (the whole band)", fallback: "gold" },
  { key: "who", label: "Who we are", fallback: "gold" },
  { key: "memberCircle", label: "Member Circle", fallback: "gold" },
];

interface OfferCard {
  type: "collection" | "text";
  collectionSlug: string;
  chipLabel: string;
  chipLabelNe: string;
  heading: string;
  headingNe: string;
  blurb: string;
  blurbNe: string;
  ctaLabel: string;
  ctaLabelNe: string;
  ctaHref: string;
  imageUrl: string;
}

interface HeroTile {
  productId: string;
  collectionSlug: string;
  imageUrl: string;
  label: string;
  labelNe: string;
}

const HERO_TILE_COUNT = 4;
const EMPTY_TILE: HeroTile = { productId: "", collectionSlug: "", imageUrl: "", label: "", labelNe: "" };

interface CampaignRail {
  collectionSlug: string;
  badgeLabel: string;
  badgeLabelNe: string;
  memberDiscountPercent: number;
}

interface ClearanceConfig {
  collectionSlug: string;
  percentLabel: string;
  badgeLabel: string;
  badgeLabelNe: string;
}

interface HomepageState {
  heroImage: string;
  heroVideoEmbedUrl: string;
  heroTiles: HeroTile[];
  newReleasesProductIds: string[];
  featuredPostIds: string[];
  elementSpotlightProductIds: Record<string, string[]>;
  servicesPreviewSlugs: string[];
  offersCards: OfferCard[];
  campaignEnabled: boolean;
  campaignRail: CampaignRail;
  clearanceEnabled: boolean;
  clearance: ClearanceConfig;
  sectionAccents: Record<AccentSection, HomeAccent>;
}

interface PostRow {
  id: string;
  title: string;
  slug: string;
}
interface ServiceRow {
  slug: string;
  name: string;
}
interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  heroImageUrl: string | null;
}

const EMPTY_OFFER: OfferCard = {
  type: "collection",
  collectionSlug: "",
  chipLabel: "",
  chipLabelNe: "",
  heading: "",
  headingNe: "",
  blurb: "",
  blurbNe: "",
  ctaLabel: "",
  ctaLabelNe: "",
  ctaHref: "",
  imageUrl: "",
};

const ELEMENTS = ["metal", "earth", "wood", "plant", "water", "air"] as const;

type TabKey = "blocks" | "hero" | "offers" | "picks" | "colours";
const TAB_KEYS: TabKey[] = ["blocks", "hero", "offers", "picks", "colours"];

// Short line under each curated list: is the site using your picks or the automatic fallback?
function CurationStatus({ count, fallback, curated }: { count: number; fallback: string; curated: string }) {
  return count > 0 ? (
    <div className="border border-metal/40 bg-metal-tint px-3 py-2 text-xs text-metal-text">
      {count} picked. {curated}
    </div>
  ) : (
    <div data-panel className="border border-line bg-surface px-3 py-2 text-xs text-ink-soft">
      Nothing picked. {fallback}
    </div>
  );
}

function fromApi(data: Record<string, any>): HomepageState { // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    heroImage: data.heroImage ?? "",
    heroVideoEmbedUrl: data.heroVideoEmbedUrl ?? "",
    heroTiles: Array.from({ length: HERO_TILE_COUNT }, (_, i) => {
      const t = data.heroTiles?.[i] ?? {};
      return {
        productId: t.productId ?? "",
        collectionSlug: t.collectionSlug ?? "",
        imageUrl: t.imageUrl ?? "",
        label: t.label ?? "",
        labelNe: t.labelNe ?? "",
      };
    }),
    newReleasesProductIds: data.newReleasesProductIds ?? [],
    featuredPostIds: data.featuredPostIds ?? [],
    elementSpotlightProductIds: data.elementSpotlightProductIds ?? {},
    servicesPreviewSlugs: data.servicesPreviewSlugs ?? [],
    offersCards: (data.offersCards ?? []).map((o: Partial<OfferCard>) => ({
      ...EMPTY_OFFER,
      ...o,
      collectionSlug: o.collectionSlug ?? "",
      chipLabel: o.chipLabel ?? "",
      chipLabelNe: o.chipLabelNe ?? "",
      headingNe: o.headingNe ?? "",
      blurbNe: o.blurbNe ?? "",
      ctaLabelNe: o.ctaLabelNe ?? "",
      imageUrl: o.imageUrl ?? "",
    })),
    campaignEnabled: !!data.campaignRail,
    campaignRail: {
      collectionSlug: data.campaignRail?.collectionSlug ?? "",
      badgeLabel: data.campaignRail?.badgeLabel ?? "",
      badgeLabelNe: data.campaignRail?.badgeLabelNe ?? "",
      memberDiscountPercent: data.campaignRail?.memberDiscountPercent ?? 0,
    },
    clearanceEnabled: !!data.clearance,
    clearance: {
      collectionSlug: data.clearance?.collectionSlug ?? "",
      percentLabel: data.clearance?.percentLabel ?? "",
      badgeLabel: data.clearance?.badgeLabel ?? "",
      badgeLabelNe: data.clearance?.badgeLabelNe ?? "",
    },
    sectionAccents: ACCENT_SECTIONS.reduce(
      (acc, s) => {
        acc[s.key] = data.sectionAccents?.[s.key] ?? s.fallback;
        return acc;
      },
      {} as Record<AccentSection, HomeAccent>,
    ),
  };
}

// Field errors found before sending, keyed by field; `tab` is where the first one lives.
function validate(s: HomepageState): { errors: Record<string, string>; tab: TabKey | null } {
  const errors: Record<string, string> = {};
  let tab: TabKey | null = null;
  const fail = (key: string, msg: string, t: TabKey) => {
    errors[key] = msg;
    tab ??= t;
  };
  if (s.heroVideoEmbedUrl.trim() && normalizeVideoEmbedUrl(s.heroVideoEmbedUrl.trim()) === null) {
    fail("heroVideo", "Only YouTube and Vimeo links work here.", "hero");
  }
  s.offersCards.forEach((c, i) => {
    if (c.type === "collection" && !c.collectionSlug) fail(`offer.${i}.collection`, "Pick a collection.", "offers");
    if (!c.heading.trim()) fail(`offer.${i}.heading`, "Heading is required.", "offers");
    if (!c.blurb.trim()) fail(`offer.${i}.blurb`, "Blurb is required.", "offers");
    if (!c.ctaLabel.trim()) fail(`offer.${i}.ctaLabel`, "Button label is required.", "offers");
    if (!c.ctaHref.trim()) fail(`offer.${i}.ctaHref`, "Pick where the button goes.", "offers");
  });
  if (s.campaignEnabled) {
    if (!s.campaignRail.collectionSlug) fail("campaign.collection", "Pick a collection, or untick the campaign rail.", "offers");
    if (!s.campaignRail.badgeLabel.trim()) fail("campaign.badge", "Badge label is required.", "offers");
  }
  if (s.clearanceEnabled) {
    if (!s.clearance.collectionSlug) fail("clearance.collection", "Pick a collection, or untick clearance.", "offers");
    if (!s.clearance.percentLabel.trim()) fail("clearance.percent", "Percent label is required.", "offers");
    if (!s.clearance.badgeLabel.trim()) fail("clearance.badge", "Badge label is required.", "offers");
  }
  return { errors, tab };
}

function HomepageEditor() {
  const toast = useToast();
  const { state: ls, set: setUrl } = useListState({ tab: "blocks" });
  const tab: TabKey = (TAB_KEYS as string[]).includes(ls.tab) ? (ls.tab as TabKey) : "blocks";

  const [state, setState] = useState<HomepageState | null>(null);
  const [snap, setSnap] = useState("");
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [collections, setCollections] = useState<CollectionRow[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const load = useCallback(() => {
    setLoadError(false);
    Promise.all(
      ["homepage", "blog/posts", "services", "collections"].map(async (p) => {
        const r = await fetch(`/api/sysuser/${p}`);
        if (!r.ok) throw new Error(p);
        return r.json();
      }),
    )
      .then(([h, p, s, c]) => {
        const next = fromApi(h.homepage ?? {});
        setState(next);
        setSnap(JSON.stringify(next));
        setPosts(p.posts ?? []);
        setServices(s.services ?? []);
        setCollections(c.collections ?? []);
      })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useScrollRestore(!!state);

  const dirty = state ? JSON.stringify(state) !== snap : false;
  useUnsavedGuard(dirty);

  const header = (
    <PageHeader
      title="Homepage"
      description="What the front page of the website shows."
      actions={
        <Button variant="secondary" icon={<ExternalLink size={14} />} onClick={() => window.open("/", "_blank", "noopener")}>
          View live site
        </Button>
      }
    />
  );

  if (loadError)
    return (
      <div className="mx-auto max-w-4xl">
        {header}
        <ErrorState
          title="Could not load the homepage settings"
          description="Nothing was changed. Check your connection and try again."
          onRetry={load}
        />
      </div>
    );
  if (!state)
    return (
      <div className="mx-auto max-w-4xl">
        {header}
        <SkeletonRows rows={6} label="Loading homepage" />
      </div>
    );

  const patch = (p: Partial<HomepageState>) => setState({ ...state, ...p });

  const save = async () => {
    const v = validate(state);
    setErrors(v.errors);
    if (v.tab) {
      setBanner("Some fields need attention before this can be saved. They are marked below.");
      if (v.tab !== tab) setUrl({ tab: v.tab });
      // Wait for the other tab to render, then bring the first field error into view.
      window.setTimeout(() => {
        const first = Array.from(document.querySelectorAll<HTMLElement>('[role="alert"]')).find(
          (el) => !el.closest("[data-form-banner]"),
        );
        first?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 250);
      return;
    }
    setBanner(null);
    setSaving(true);
    const res = await fetch("/api/sysuser/homepage", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        heroImage: state.heroImage || null,
        heroVideoEmbedUrl: state.heroVideoEmbedUrl.trim() || null,
        // Empty slots are dropped; a tile needs a product or a collection to link to.
        heroTiles: state.heroTiles
          .filter((t) => t.productId || t.collectionSlug)
          .map((t) => ({
            productId: t.productId || null,
            collectionSlug: t.collectionSlug || null,
            imageUrl: t.imageUrl || null,
            label: t.label || null,
            labelNe: t.labelNe || null,
          })),
        newReleasesProductIds: state.newReleasesProductIds,
        featuredPostIds: state.featuredPostIds,
        elementSpotlightProductIds: state.elementSpotlightProductIds,
        servicesPreviewSlugs: state.servicesPreviewSlugs,
        offersCards: state.offersCards.map((o) => ({
          ...o,
          collectionSlug: o.type === "collection" ? o.collectionSlug || null : null,
          chipLabel: o.chipLabel || null,
          chipLabelNe: o.chipLabelNe || null,
          headingNe: o.headingNe || null,
          blurbNe: o.blurbNe || null,
          ctaLabelNe: o.ctaLabelNe || null,
          imageUrl: o.imageUrl || null,
        })),
        campaignRail: state.campaignEnabled
          ? { ...state.campaignRail, badgeLabelNe: state.campaignRail.badgeLabelNe || null }
          : null,
        clearance: state.clearanceEnabled
          ? { ...state.clearance, badgeLabelNe: state.clearance.badgeLabelNe || null }
          : null,
        sectionAccents: state.sectionAccents,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setBanner(`Could not save: ${await apiErrorMessage(res, `server answered ${res.status}`)}. Your changes are still here; try again.`);
      return;
    }
    setSnap(JSON.stringify(state));
    setSavedAt(new Date());
    toast.success("Homepage saved", "The website shows it within a minute.");
  };

  const discard = () => {
    setState(JSON.parse(snap) as HomepageState);
    setErrors({});
    setBanner(null);
  };

  const postCurationItems = posts.map((p) => ({ id: p.id, label: p.title, hint: p.slug }));
  const serviceCurationItems = services.map((s) => ({ id: s.slug, label: s.name, hint: s.slug }));
  const collectionOptions = collections.map((c) => ({ value: c.slug, label: `${c.title} (${c.slug})` }));
  const collectionHeroImage = (slug: string) => collections.find((c) => c.slug === slug)?.heroImageUrl ?? "";

  const updateTile = (i: number, p: Partial<HeroTile>) =>
    patch({ heroTiles: state.heroTiles.map((t, j) => (j === i ? { ...t, ...p } : t)) });
  const updateOffer = (i: number, p: Partial<OfferCard>) =>
    patch({ offersCards: state.offersCards.map((c, j) => (j === i ? { ...c, ...p } : c)) });

  const clearTile = (i: number) => {
    const cleared = state.heroTiles[i];
    updateTile(i, EMPTY_TILE);
    toast.toast({
      title: `Cleared tile ${i + 1}`,
      action: {
        label: "Undo",
        onClick: () =>
          setState((cur) => (cur ? { ...cur, heroTiles: cur.heroTiles.map((t, j) => (j === i ? cleared : t)) } : cur)),
      },
    });
  };

  const removeOffer = (i: number) => {
    const removed = state.offersCards[i];
    patch({ offersCards: state.offersCards.filter((_, j) => j !== i) });
    toast.toast({
      title: `Removed offer card ${i + 1}`,
      description: removed.heading || undefined,
      action: {
        label: "Undo",
        onClick: () =>
          setState((cur) => {
            if (!cur) return cur;
            const next = [...cur.offersCards];
            next.splice(Math.min(i, next.length), 0, removed);
            return { ...cur, offersCards: next };
          }),
      },
    });
  };

  return (
    <div className="mx-auto max-w-4xl">
      {header}
      {banner && (
        <div className="mb-4" data-form-banner>
          <Banner tone="error" title={banner} />
        </div>
      )}

      <Tabs defaultValue="blocks" value={tab} onValueChange={(v) => setUrl({ tab: v })}>
        <TabList>
          <Tab value="blocks">Page blocks</Tab>
          <Tab value="hero">Hero</Tab>
          <Tab value="offers">Offers &amp; sales</Tab>
          <Tab value="picks">Picks</Tab>
          <Tab value="colours">Colours</Tab>
        </TabList>

        {/* WP-04: the new homepage blocks (wall, signature, magazine, materials, stories), with their own load and Save. */}
        <TabPanel value="blocks">
          <HomepageV2Editor />
        </TabPanel>

        <TabPanel value="hero">
          <Card title="Hero" description="The big block at the top. A video replaces the art wall.">
            <div className="space-y-4">
              <Field label="Hero image" hint="Used only when no art-wall tile resolves to a picture.">
                <ImageField value={state.heroImage} onChange={(v) => patch({ heroImage: v })} previewClass="h-24 w-auto" />
              </Field>
              <Field
                label="Hero video (YouTube or Vimeo)"
                hint="Plays inline if set and replaces the hero image and art wall."
                error={errors.heroVideo}
              >
                <TextInput
                  type="url"
                  inputMode="url"
                  value={state.heroVideoEmbedUrl}
                  onChange={(e) => patch({ heroVideoEmbedUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=…"
                />
              </Field>
            </div>
          </Card>

          <Card
            title="Hero art wall"
            description="Four framed pieces beside the hero. Each links to its product, or to the collection when no product is picked."
          >
            <div className="space-y-4">
              <CurationStatus
                count={state.heroTiles.filter((t) => t.productId || t.collectionSlug).length}
                curated="Empty slots are skipped."
                fallback="The four newest products fill the wall."
              />
              <div className="grid gap-4 md:grid-cols-2">
                {state.heroTiles.map((tile, i) => {
                  const preview = tile.imageUrl || collectionHeroImage(tile.collectionSlug);
                  return (
                    <div key={i} data-panel className="space-y-3 border border-line p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-soft">Tile {i + 1}</span>
                        <div className="flex items-center">
                          <IconButton
                            icon={<ArrowUp size={14} />}
                            label={`Move tile ${i + 1} up`}
                            disabled={i === 0}
                            onClick={() => patch({ heroTiles: moveBy(state.heroTiles, i, -1) })}
                          />
                          <IconButton
                            icon={<ArrowDown size={14} />}
                            label={`Move tile ${i + 1} down`}
                            disabled={i === HERO_TILE_COUNT - 1}
                            onClick={() => patch({ heroTiles: moveBy(state.heroTiles, i, 1) })}
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={!tile.productId && !tile.collectionSlug && !tile.imageUrl && !tile.label && !tile.labelNe}
                            onClick={() => clearTile(i)}
                          >
                            Clear
                          </Button>
                        </div>
                      </div>

                      {/* Not a <Field>: its <label> would forward stray clicks to the picker's buttons. */}
                      <div>
                        <div className="mb-1 text-xs font-medium text-ink-soft">Product</div>
                        <ProductPicker
                          max={1}
                          selectedIds={tile.productId ? [tile.productId] : []}
                          onChange={(ids) => updateTile(i, { productId: ids[0] ?? "" })}
                          emptyText="No product: the tile links to the collection."
                        />
                      </div>

                      <Field label="Collection" hint="Supplies the picture, and the link when no product is picked.">
                        <Select
                          value={tile.collectionSlug}
                          onChange={(v) => updateTile(i, { collectionSlug: v })}
                          options={[{ value: "", label: "None" }, ...collectionOptions]}
                          placeholder="Pick a collection"
                        />
                      </Field>

                      <Field label="Picture" hint="Empty: the collection's picture, else the product photo.">
                        <ImageField
                          value={tile.imageUrl}
                          onChange={(v) => updateTile(i, { imageUrl: v })}
                          previewClass="aspect-[3/4] h-28 w-auto"
                        />
                      </Field>
                      {!tile.imageUrl && preview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview} alt="" className="aspect-[3/4] h-28 w-auto border border-line object-cover" />
                      )}
                      {!tile.imageUrl && !preview && tile.productId && (
                        <p className="text-xs text-ink-soft">Uses the product photo.</p>
                      )}

                      <BilingualField
                        label="Caption (optional)"
                        enValue={tile.label}
                        neValue={tile.labelNe}
                        onEnChange={(v) => updateTile(i, { label: v.slice(0, 80) })}
                        onNeChange={(v) => updateTile(i, { labelNe: (v ?? "").slice(0, 80) })}
                        placeholder="Product or collection name"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </TabPanel>

        <TabPanel value="offers">
          <Card
            title="Offers grid"
            description="Cards in the offers band. Collection cards link a collection; text cards are plain promo copy. The section heading is in Brand & SEO, Home copy."
          >
            {state.offersCards.length === 0 ? (
              <EmptyState
                title="No offer cards yet"
                description="The offers band is hidden until it has at least one card."
                action={
                  <Button variant="secondary" icon={<Plus size={14} />} onClick={() => patch({ offersCards: [{ ...EMPTY_OFFER }] })}>
                    Add the first card
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {state.offersCards.map((card, i) => (
                  <div key={i} data-panel className="space-y-3 border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-soft">Card {i + 1}</span>
                      <div className="flex items-center">
                        <IconButton
                          icon={<ArrowUp size={14} />}
                          label={`Move card ${i + 1} up`}
                          disabled={i === 0}
                          onClick={() => patch({ offersCards: moveBy(state.offersCards, i, -1) })}
                        />
                        <IconButton
                          icon={<ArrowDown size={14} />}
                          label={`Move card ${i + 1} down`}
                          disabled={i === state.offersCards.length - 1}
                          onClick={() => patch({ offersCards: moveBy(state.offersCards, i, 1) })}
                        />
                        <Button size="sm" variant="danger" onClick={() => removeOffer(i)}>
                          Remove
                        </Button>
                      </div>
                    </div>
                    <FieldGrid cols={2}>
                      <Field label="Type">
                        <SegmentedControl
                          aria-label="Offer card type"
                          value={card.type}
                          options={OFFER_TYPE_OPTIONS}
                          onChange={(v) => updateOffer(i, { type: v })}
                        />
                      </Field>
                      {card.type === "collection" && (
                        <Field label="Collection" required error={errors[`offer.${i}.collection`]}>
                          <Select
                            value={card.collectionSlug}
                            options={collectionOptions}
                            placeholder="Pick a collection"
                            onChange={(v) => updateOffer(i, { collectionSlug: v })}
                          />
                        </Field>
                      )}
                    </FieldGrid>
                    <BilingualField
                      label="Chip label"
                      hint='e.g. "All access · Shrawan only" or "Members only"'
                      enValue={card.chipLabel}
                      neValue={card.chipLabelNe}
                      onEnChange={(v) => updateOffer(i, { chipLabel: v })}
                      onNeChange={(v) => updateOffer(i, { chipLabelNe: v ?? "" })}
                    />
                    <BilingualField
                      label="Heading"
                      required
                      enValue={card.heading}
                      neValue={card.headingNe}
                      onEnChange={(v) => updateOffer(i, { heading: v })}
                      onNeChange={(v) => updateOffer(i, { headingNe: v ?? "" })}
                    />
                    {errors[`offer.${i}.heading`] && <p role="alert" className="text-xs text-rakta">{errors[`offer.${i}.heading`]}</p>}
                    <BilingualField
                      label="Blurb"
                      required
                      multiline
                      enValue={card.blurb}
                      neValue={card.blurbNe}
                      onEnChange={(v) => updateOffer(i, { blurb: v })}
                      onNeChange={(v) => updateOffer(i, { blurbNe: v ?? "" })}
                    />
                    {errors[`offer.${i}.blurb`] && <p role="alert" className="text-xs text-rakta">{errors[`offer.${i}.blurb`]}</p>}
                    <BilingualField
                      label="Button label"
                      required
                      enValue={card.ctaLabel}
                      neValue={card.ctaLabelNe}
                      onEnChange={(v) => updateOffer(i, { ctaLabel: v })}
                      onNeChange={(v) => updateOffer(i, { ctaLabelNe: v ?? "" })}
                    />
                    {errors[`offer.${i}.ctaLabel`] && <p role="alert" className="text-xs text-rakta">{errors[`offer.${i}.ctaLabel`]}</p>}
                    <FieldGrid cols={2}>
                      <Field label="Button goes to" required error={errors[`offer.${i}.ctaHref`]}>
                        <LinkDestinationPicker
                          value={{ label: "", href: card.ctaHref }}
                          hideLabel
                          hideExternal
                          onChange={(next) => updateOffer(i, { ctaHref: next.href })}
                        />
                      </Field>
                      <Field label="Image override" hint="Empty: the collection's picture.">
                        <ImageField value={card.imageUrl} onChange={(v) => updateOffer(i, { imageUrl: v })} />
                      </Field>
                    </FieldGrid>
                  </div>
                ))}
                <Button
                  variant="secondary"
                  icon={<Plus size={14} />}
                  onClick={() => patch({ offersCards: [...state.offersCards, { ...EMPTY_OFFER }] })}
                >
                  Add offer card
                </Button>
              </div>
            )}
          </Card>

          <Card
            title="Campaign rail"
            description="A seasonal product rail, e.g. Shrawan jewelry. Products come from the collection; the member price is worked out from the percentage."
          >
            <div className="space-y-4">
              <Checkbox
                checked={state.campaignEnabled}
                onChange={(v) => patch({ campaignEnabled: v })}
                label="Show the campaign rail"
                description="Unticked, the section is removed from the homepage when you save."
              />
              {state.campaignEnabled && (
                <div className="space-y-4">
                  <FieldGrid cols={2}>
                    <Field label="Collection" required error={errors["campaign.collection"]}>
                      <Select
                        value={state.campaignRail.collectionSlug}
                        options={collectionOptions}
                        placeholder="Pick a collection"
                        onChange={(v) => patch({ campaignRail: { ...state.campaignRail, collectionSlug: v } })}
                      />
                    </Field>
                    <Field
                      label="Member discount %"
                      hint="Extra % off the offer price, shown as the member price. 0 hides the member line."
                    >
                      <NumberInput
                        min={0}
                        max={90}
                        value={state.campaignRail.memberDiscountPercent}
                        onChange={(v) =>
                          patch({ campaignRail: { ...state.campaignRail, memberDiscountPercent: Math.round(v ?? 0) } })
                        }
                      />
                    </Field>
                  </FieldGrid>
                  <BilingualField
                    label="Badge label"
                    required
                    hint='e.g. "−10% Shrawan"'
                    enValue={state.campaignRail.badgeLabel}
                    neValue={state.campaignRail.badgeLabelNe}
                    onEnChange={(v) => patch({ campaignRail: { ...state.campaignRail, badgeLabel: v } })}
                    onNeChange={(v) => patch({ campaignRail: { ...state.campaignRail, badgeLabelNe: v ?? "" } })}
                  />
                  {errors["campaign.badge"] && <p role="alert" className="text-xs text-rakta">{errors["campaign.badge"]}</p>}
                </div>
              )}
            </div>
          </Card>

          <Card
            title="Clearance"
            description="The final-sale section. Products come from the collection; the banner wording is in Brand & SEO, Home copy."
          >
            <div className="space-y-4">
              <Checkbox
                checked={state.clearanceEnabled}
                onChange={(v) => patch({ clearanceEnabled: v })}
                label="Show clearance"
                description="Unticked, the section is removed from the homepage when you save."
              />
              {state.clearanceEnabled && (
                <div className="space-y-4">
                  <FieldGrid cols={2}>
                    <Field label="Collection" required error={errors["clearance.collection"]}>
                      <Select
                        value={state.clearance.collectionSlug}
                        options={collectionOptions}
                        placeholder="Pick a collection"
                        onChange={(v) => patch({ clearance: { ...state.clearance, collectionSlug: v } })}
                      />
                    </Field>
                    <Field label="Percent label" required hint='The big banner number, e.g. "40%"' error={errors["clearance.percent"]}>
                      <TextInput
                        value={state.clearance.percentLabel}
                        onChange={(e) => patch({ clearance: { ...state.clearance, percentLabel: e.target.value } })}
                      />
                    </Field>
                  </FieldGrid>
                  <BilingualField
                    label="Badge label"
                    required
                    hint='e.g. "Final sale −40%"'
                    enValue={state.clearance.badgeLabel}
                    neValue={state.clearance.badgeLabelNe}
                    onEnChange={(v) => patch({ clearance: { ...state.clearance, badgeLabel: v } })}
                    onNeChange={(v) => patch({ clearance: { ...state.clearance, badgeLabelNe: v ?? "" } })}
                  />
                  {errors["clearance.badge"] && <p role="alert" className="text-xs text-rakta">{errors["clearance.badge"]}</p>}
                </div>
              )}
            </div>
          </Card>
        </TabPanel>

        <TabPanel value="picks">
          <Card title="New releases" description="The products in the home grid. Order them with the arrows.">
            <div className="space-y-3">
              <CurationStatus
                count={state.newReleasesProductIds.length}
                fallback="The 8 newest published products are shown."
                curated="Your picks are shown on the live home page."
              />
              <ProductPicker
                selectedIds={state.newReleasesProductIds}
                onChange={(ids) => patch({ newReleasesProductIds: ids })}
              />
            </div>
          </Card>

          <Card title="Featured stories" description="The blog posts shown on the home page.">
            <div className="space-y-3">
              <CurationStatus
                count={state.featuredPostIds.length}
                fallback="The 4 newest published posts are shown."
                curated="Your picks are shown on the live home page."
              />
              {posts.length === 0 ? (
                <EmptyState
                  title="No blog posts yet"
                  description="Write a story first, then pick it here."
                  action={
                    <Link href="/sysuser/blog" className="text-sm text-metal-text underline underline-offset-2">
                      Go to Blog
                    </Link>
                  }
                />
              ) : (
                <CurationPicker
                  items={postCurationItems}
                  selectedIds={state.featuredPostIds}
                  onChange={(ids) => patch({ featuredPostIds: ids })}
                  searchPlaceholder="Search posts by title or slug"
                />
              )}
            </div>
          </Card>

          <Card title="Services preview" description="The energy services shown on the home page.">
            <div className="space-y-3">
              <CurationStatus
                count={state.servicesPreviewSlugs.length}
                fallback="The first 3 services by position are shown."
                curated="Your picks are shown on the live home page."
              />
              {services.length === 0 ? (
                <EmptyState
                  title="No services yet"
                  description="Add a service first, then pick it here."
                  action={
                    <Link href="/sysuser/services" className="text-sm text-metal-text underline underline-offset-2">
                      Go to Services
                    </Link>
                  }
                />
              ) : (
                <CurationPicker
                  items={serviceCurationItems}
                  selectedIds={state.servicesPreviewSlugs}
                  onChange={(ids) => patch({ servicesPreviewSlugs: ids })}
                  searchPlaceholder="Search services by name or slug"
                />
              )}
            </div>
          </Card>

          <Accordion defaultOpenKey={null}>
            <AccordionItem
              itemKey="unused"
              title="Not used on the website yet"
              subtitle="Element spotlights: saved, but no page on the website shows them."
            >
              <div className="space-y-3">
                <p className="text-xs text-ink-soft">
                  The old element pages were folded into Products, so these picks are kept for a future spotlight strip.
                </p>
                <Accordion defaultOpenKey={null}>
                  {ELEMENTS.map((el) => (
                    <AccordionItem
                      key={el}
                      itemKey={el}
                      title={<span className="capitalize">{el}</span>}
                      subtitle={`${state.elementSpotlightProductIds[el]?.length ?? 0} picked`}
                    >
                      <ProductPicker
                        defaultElement={el}
                        selectedIds={state.elementSpotlightProductIds[el] ?? []}
                        onChange={(ids) =>
                          patch({ elementSpotlightProductIds: { ...state.elementSpotlightProductIds, [el]: ids } })
                        }
                      />
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </AccordionItem>
          </Accordion>
        </TabPanel>

        <TabPanel value="colours">
          <Card
            title="Section colours"
            description="One accent per section: its eyebrow, badge and highlight. For the Trust band it is the whole band."
          >
            <div className="grid gap-5 md:grid-cols-2">
              {ACCENT_SECTIONS.map((sec) => (
                <Field key={sec.key} label={sec.label}>
                  <SegmentedControl
                    aria-label={`${sec.label} colour`}
                    value={state.sectionAccents[sec.key]}
                    options={ACCENT_OPTIONS}
                    onChange={(v) => patch({ sectionAccents: { ...state.sectionAccents, [sec.key]: v } })}
                  />
                </Field>
              ))}
            </div>
          </Card>
        </TabPanel>
      </Tabs>

      {/* Sticks above the phone bottom bar (3.5rem), which would otherwise cover it. */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 md:bottom-0">
        <StickySaveBar visible={dirty} saving={saving} onSave={save} onDiscard={discard} lastSavedAt={savedAt} />
      </div>
    </div>
  );
}

export default function HomepageCurationPage() {
  return (
    <Suspense fallback={<SkeletonRows rows={6} label="Loading homepage" />}>
      <HomepageEditor />
    </Suspense>
  );
}

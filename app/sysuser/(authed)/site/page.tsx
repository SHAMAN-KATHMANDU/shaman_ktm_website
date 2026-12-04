"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { FieldGrid } from "@/components/ui/section";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { IconButton } from "@/components/ui/icon-button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { ColorPicker } from "@/components/ui/color-picker";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";
import { ImageField } from "@/components/sysuser/image-field";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { moveBy } from "@/components/sysuser/reorder-row";
import {
  NavEditor,
  DEFAULT_NAV,
  type NavConfig,
} from "@/components/sysuser/nav-editor";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import type { SiteConfig } from "@/lib/api/types";

interface BrandStripCard {
  title: string;
  body: string;
}

interface HeroStat {
  value: string;
  label: string;
}

interface HomeCopy {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroEyebrowNe: string;
  heroTitleNe: string;
  heroSubtitleNe: string;
  heroCtaLabel: string;
  heroCtaLabelNe: string;
  heroCtaHref: string;
  heroStats: HeroStat[];
  heroChipTopLeft: string;
  heroChipTopLeftNe: string;
  heroChipBottomRight: string;
  heroChipBottomRightNe: string;
  heroCardTitle: string;
  heroCardTitleNe: string;
  heroCardBody: string;
  heroCardBodyNe: string;
  brandStripLines: string[];
  brandStripCards: BrandStripCard[];
  taglineQuote: string;
  taglineQuoteNe: string;
  taglineSubline: string;
  taglineSublineNe: string;
  offersEyebrow: string;
  offersEyebrowNe: string;
  offersHeading: string;
  offersHeadingNe: string;
  campaignEyebrow: string;
  campaignEyebrowNe: string;
  campaignHeading: string;
  campaignHeadingNe: string;
  campaignBlurb: string;
  campaignBlurbNe: string;
  campaignNote: string;
  campaignNoteNe: string;
  campaignMemberPricePrefix: string;
  campaignMemberPricePrefixNe: string;
  campaignCtaLabel: string;
  campaignCtaLabelNe: string;
  clearanceEyebrow: string;
  clearanceEyebrowNe: string;
  clearanceHeading: string;
  clearanceHeadingNe: string;
  clearanceBlurb: string;
  clearanceBlurbNe: string;
  clearanceNote: string;
  clearanceNoteNe: string;
  clearancePercentPrefix: string;
  clearancePercentPrefixNe: string;
  trustItems: BrandStripCard[];
  whoEyebrow: string;
  whoEyebrowNe: string;
  whoHeading: string;
  whoHeadingNe: string;
  whoParagraphs: string[];
  whoPassportQuote: string;
  whoPassportQuoteNe: string;
  whoCtaLabel: string;
  whoCtaLabelNe: string;
  whoWhatsappNote: string;
  whoWhatsappNoteNe: string;
  memberCircleEyebrow: string;
  memberCircleEyebrowNe: string;
  memberCircleHeading: string;
  memberCircleHeadingNe: string;
  memberCircleLede: string;
  memberCircleLedeNe: string;
  memberCircleBenefits: string[];
  memberCircleFormHeading: string;
  memberCircleFormHeadingNe: string;
  memberCircleFormDescription: string;
  memberCircleFormDescriptionNe: string;
  memberCircleNameLabel: string;
  memberCircleNameLabelNe: string;
  memberCircleWhatsappLabel: string;
  memberCircleWhatsappLabelNe: string;
  memberCircleButtonLabel: string;
  memberCircleButtonLabelNe: string;
  memberCircleFinePrint: string;
  memberCircleFinePrintNe: string;
  memberCircleSuccessHeading: string;
  memberCircleSuccessHeadingNe: string;
  memberCircleSuccessMessage: string;
  memberCircleSuccessMessageNe: string;
  bundlesPageEyebrow: string;
  bundlesPageEyebrowNe: string;
  bundlesPageHeading: string;
  bundlesPageHeadingNe: string;
  bundlesPageSubheading: string;
  bundlesPageSubheadingNe: string;
  elementsHeading: string;
  elementsHeadingNe: string;
  elementsSubheading: string;
  elementsSubheadingNe: string;
  categoriesEyebrow: string;
  categoriesEyebrowNe: string;
  categoriesHeading: string;
  categoriesHeadingNe: string;
  categoriesSubheading: string;
  categoriesSubheadingNe: string;
  newReleasesEyebrow: string;
  newReleasesEyebrowNe: string;
  newReleasesHeading: string;
  newReleasesHeadingNe: string;
  newReleasesSubheading: string;
  newReleasesSubheadingNe: string;
  featuredStoryEyebrow: string;
  featuredStoryEyebrowNe: string;
  featuredStoryHeading: string;
  featuredStoryHeadingNe: string;
  featuredStorySubheading: string;
  featuredStorySubheadingNe: string;
  servicesEyebrow: string;
  servicesEyebrowNe: string;
  servicesHeading: string;
  servicesHeadingNe: string;
  servicesSubheading: string;
  servicesSubheadingNe: string;
  footerTagline: string;
  footerTaglineNe: string;
  footerCopyright: string;
  footerCopyrightNe: string;
  newsletterHeading: string;
  newsletterHeadingNe: string;
  newsletterDescription: string;
  newsletterDescriptionNe: string;
  naturePageEyebrow: string;
  naturePageEyebrowNe: string;
  naturePageHeading: string;
  naturePageHeadingNe: string;
  naturePageSubheading: string;
  naturePageSubheadingNe: string;
  energyPageEyebrow: string;
  energyPageEyebrowNe: string;
  energyPageHeading: string;
  energyPageHeadingNe: string;
  energyPageSubheading: string;
  energyPageSubheadingNe: string;
  energyPageEmptyState: string;
  energyPageEmptyStateNe: string;
  storiesPageEyebrow: string;
  storiesPageEyebrowNe: string;
  storiesPageHeading: string;
  storiesPageHeadingNe: string;
  storiesPageSubheading: string;
  storiesPageSubheadingNe: string;
  storiesPageNepaliCouplet: string;
  contactHeading: string;
  contactHeadingNe: string;
  contactSubheading: string;
  contactSubheadingNe: string;
  contactResponseNote: string;
  contactResponseNoteNe: string;
}

interface ExtendedSite extends SiteConfig {
  branding: SiteConfig["branding"] & { faviconUrl?: string };
  homeCopy?: Partial<HomeCopy>;
  nav?: Partial<NavConfig>;
}

const DEFAULT_HOME_COPY: HomeCopy = {
  heroEyebrow: "Curated in Kathmandu",
  heroTitle: "Curated in Kathmandu. From the world. For the world.",
  heroSubtitle:
    "Hand-curated objects and services around six elements — Metal, Earth, Wood, Plant, Water, Air.",
  heroEyebrowNe: "",
  heroTitleNe: "",
  heroSubtitleNe: "",
  heroCtaLabel: "Explore Natural Products",
  heroCtaLabelNe: "",
  heroCtaHref: "/products",
  heroStats: [
    { value: "200+", label: "curated pieces" },
    { value: "6", label: "elements of nature" },
    { value: "4", label: "showrooms in the valley" },
  ],
  heroChipTopLeft: "Metal · Sound Healing",
  heroChipTopLeftNe: "",
  heroChipBottomRight: "Tuned by ear",
  heroChipBottomRightNe: "",
  heroCardTitle: "Energy in Natural Art",
  heroCardTitleNe: "",
  heroCardBody:
    "Nature is the first artist — metal, wood, earth, and water, shaped by patient hands into objects that still carry their energy. Every piece we curate holds that living current.",
  heroCardBodyNe: "",
  taglineQuote: "Curated in Kathmandu. From the world. For the world.",
  taglineQuoteNe: "",
  taglineSubline: "Nature does not carry a passport · Neither do we",
  taglineSublineNe: "",
  offersEyebrow: "This season",
  offersEyebrowNe: "",
  offersHeading: "The offers",
  offersHeadingNe: "",
  campaignEyebrow: "Shrawan · Jul 17 – Aug 17",
  campaignEyebrowNe: "",
  campaignHeading: "The month of green & silver",
  campaignHeadingNe: "",
  campaignBlurb:
    "Shrawan is when the valley turns green and wrists turn to bangles. For the whole month, every piece of jewelry carries the seasonal offer — and Member Circle wrists carry double.",
  campaignBlurbNe: "",
  campaignNote:
    "Offer shown as struck-through price → offer price. Member price unlocked with your member name or number.",
  campaignNoteNe: "",
  campaignMemberPricePrefix: "Members",
  campaignMemberPricePrefixNe: "",
  campaignCtaLabel: "Shop the full collection",
  campaignCtaLabelNe: "",
  clearanceEyebrow: "Final sale · While they last",
  clearanceEyebrowNe: "",
  clearanceHeading: "The clearance edit",
  clearanceHeadingNe: "",
  clearanceBlurb:
    "Last pieces from earlier collections — display sets, single pieces, retired lines. Final sale, exchange only per policy.",
  clearanceBlurbNe: "",
  clearanceNote:
    "The clearance list is refreshed as pieces sell out — when they're gone, they're gone.",
  clearanceNoteNe: "",
  clearancePercentPrefix: "Up to",
  clearancePercentPrefixNe: "",
  trustItems: [
    {
      title: "Sourced short",
      body: "We source where we can, we make where we can't — and we keep the chain between maker and your hands as short as possible.",
    },
    {
      title: "Priced honest",
      body: "No tourist pricing, no inflated \"handicraft\" markups. One honest price, in rupees, member discounts on top.",
    },
    {
      title: "Answered same-day",
      body: "Every product page has a WhatsApp line to a real person in a real showroom. Most enquiries answered the same day.",
    },
  ],
  whoEyebrow: "Who we are",
  whoEyebrowNe: "",
  whoHeading: "A small showroom group with a long reach",
  whoHeadingNe: "",
  whoParagraphs: [
    "Shaman Kathmandu is a small showroom group in Kathmandu and Lalitpur. We curate objects and services around six elements of nature — metal, earth, wood, plant, water, air — sourced from Nepal, India, Indonesia, and wherever the element leads us.",
    "We are not a souvenir shop. We are curators: every bowl is struck, every statue turned over, every strand of beads worn before it earns a place on the shelf.",
  ],
  whoPassportQuote: "\"Nature does not carry a passport. Neither do we.\"",
  whoPassportQuoteNe: "",
  whoCtaLabel: "Read our full story",
  whoCtaLabelNe: "",
  whoWhatsappNote:
    "WhatsApp the showroom closest to you before you head over. Most enquiries are answered the same day.",
  whoWhatsappNoteNe: "",
  memberCircleEyebrow: "Shaman Member Circle",
  memberCircleEyebrowNe: "",
  memberCircleHeading: "Unlock the inner circle",
  memberCircleHeadingNe: "",
  memberCircleLede:
    "Free to join for anyone who has shopped with us for NPR 1,500 or more. Members carry a physical card — and every offer on this page gets better with it.",
  memberCircleLedeNe: "",
  memberCircleBenefits: [
    "Member-only discounts — up to 2× every public offer",
    "First access to new & limited collections",
    "Weekly member offers, announced Fridays",
    "Invitations to events, previews & live sessions",
    "Seasonal gifts and surprises",
    "Priority support on WhatsApp & in showrooms",
  ],
  memberCircleFormHeading: "Join the Circle",
  memberCircleFormHeadingNe: "",
  memberCircleFormDescription:
    "Leave your name and WhatsApp number — we'll send the registration form and activate you within 24 hours.",
  memberCircleFormDescriptionNe: "",
  memberCircleNameLabel: "Your name",
  memberCircleNameLabelNe: "",
  memberCircleWhatsappLabel: "WhatsApp number",
  memberCircleWhatsappLabelNe: "",
  memberCircleButtonLabel: "Request my member card",
  memberCircleButtonLabelNe: "",
  memberCircleFinePrint:
    "Free · No spam — member offers and early previews only · Opt out anytime",
  memberCircleFinePrintNe: "",
  memberCircleSuccessHeading: "नमस्ते 🙏",
  memberCircleSuccessHeadingNe: "",
  memberCircleSuccessMessage:
    "Thank you — we've noted your details. Watch WhatsApp for your registration form; your card follows in 7–10 working days.",
  memberCircleSuccessMessageNe: "",
  bundlesPageEyebrow: "Bundles",
  bundlesPageEyebrowNe: "",
  bundlesPageHeading: "Three or more, at the same time",
  bundlesPageHeadingNe: "",
  bundlesPageSubheading:
    "Curated sets across the elements — each one priced below the sum of its parts.",
  bundlesPageSubheadingNe: "",
  brandStripLines: ["Curated in Kathmandu", "From the world", "For the world"],
  brandStripCards: [
    {
      title: "Our Lens, Not Our Limit",
      body: "We curate beyond Nepal — sourcing the right object from the right place, regardless of border.",
    },
    {
      title: "Sourced Globally. Served Globally.",
      body: "Four showrooms in Kathmandu. WhatsApp delivery anywhere a parcel can travel.",
    },
    {
      title: "Rooted in Respect",
      body: "Short chains, fair prices, and the patience that good objects deserve.",
    },
  ],
  elementsHeading: "The six elements",
  elementsHeadingNe: "",
  elementsSubheading: "Everything in nature carries energy.",
  elementsSubheadingNe: "",
  categoriesEyebrow: "Browse Categories",
  categoriesEyebrowNe: "",
  categoriesHeading: "Shop by category",
  categoriesHeadingNe: "",
  categoriesSubheading: "",
  categoriesSubheadingNe: "",
  newReleasesEyebrow: "New Releases",
  newReleasesEyebrowNe: "",
  newReleasesHeading: "Newly arrived this season",
  newReleasesHeadingNe: "",
  newReleasesSubheading: "",
  newReleasesSubheadingNe: "",
  featuredStoryEyebrow: "Shaman Stories",
  featuredStoryEyebrowNe: "",
  featuredStoryHeading: "The latest stories",
  featuredStoryHeadingNe: "",
  featuredStorySubheading:
    "A journey by Shaman Kathmandu into the elements, the unseen forces, and the wisdom of nature.",
  featuredStorySubheadingNe: "",
  servicesEyebrow: "Energy Services",
  servicesEyebrowNe: "",
  servicesHeading: "Sit, breathe, be sound",
  servicesHeadingNe: "",
  servicesSubheading:
    "Sound healing, breath work, and slow guided practice — at our showrooms or above the city in the pine.",
  servicesSubheadingNe: "",
  footerTagline:
    "Curated in Kathmandu. From the world. For the world. Four showrooms across the valley.",
  footerTaglineNe: "",
  footerCopyright: "Shaman Kathmandu",
  footerCopyrightNe: "",
  newsletterHeading: "Stay in touch",
  newsletterHeadingNe: "",
  newsletterDescription:
    "Notes from the showroom, new arrivals, occasional letters.",
  newsletterDescriptionNe: "",
  naturePageEyebrow: "Nature",
  naturePageEyebrowNe: "",
  naturePageHeading: "Six elements, one curation",
  naturePageHeadingNe: "",
  naturePageSubheading:
    "Wood, water, metal, earth, plant, and air — every object on this page is shaped by one of these.",
  naturePageSubheadingNe: "",
  energyPageEyebrow: "Energy",
  energyPageEyebrowNe: "",
  energyPageHeading: "Sit, breathe, be sound",
  energyPageHeadingNe: "",
  energyPageSubheading:
    "Sound healing, breath work, and slow guided practice — at our showrooms or above the city in the pine.",
  energyPageSubheadingNe: "",
  energyPageEmptyState:
    "No energy services scheduled at the moment. Please check back soon.",
  energyPageEmptyStateNe: "",
  storiesPageEyebrow: "Shaman Stories",
  storiesPageEyebrowNe: "",
  storiesPageHeading: "A return to the elements",
  storiesPageHeadingNe: "",
  storiesPageSubheading:
    "A journey by Shaman Kathmandu into the elements, the unseen forces, and the wisdom of nature.",
  storiesPageSubheadingNe: "",
  storiesPageNepaliCouplet: "शक्ति बाहिर होइन।\nयही सृष्टिभित्र छ।",
  contactHeading: "Visit a showroom, or WhatsApp us.",
  contactHeadingNe: "",
  contactSubheading: "We answer most messages the same day.",
  contactSubheadingNe: "",
  contactResponseNote:
    "Most enquiries are answered the same day. For pieces that ship internationally we will quote you on a parcel-by-parcel basis.",
  contactResponseNoteNe: "",
};

type StrKey = { [K in keyof HomeCopy]: HomeCopy[K] extends string ? K : never }[keyof HomeCopy];
type BiSpec = [key: StrKey, label: string, opts?: { multiline?: boolean; hint?: string }];

interface CopySection {
  key: string;
  title: string;
  description: string;
  fields: BiSpec[];
}

// Home copy grouped the way the page reads, top to bottom. Hero stats, the
// brand strip, trust items and the two "one per line" lists are drawn by hand
// below because they are lists, not pairs.
const COPY_SECTIONS: CopySection[] = [
  {
    key: "hero",
    title: "Hero",
    description: "The block at the top of the home page.",
    fields: [
      ["heroEyebrow", "Eyebrow"],
      ["heroTitle", "Title"],
      ["heroSubtitle", "Subtitle", { multiline: true }],
      ["heroCardTitle", "Card caption title"],
    ],
  },
  { key: "brandstrip", title: "Brand strip", description: "Three-column band under the hero.", fields: [] },
  {
    key: "tagline",
    title: "Tagline strip",
    description: "Full-width quote band under the hero.",
    fields: [
      ["taglineQuote", "Quote", { multiline: true }],
      ["taglineSubline", "Subline"],
    ],
  },
  {
    key: "offers",
    title: "Offers and campaign",
    description: "Copy for the offers grid and the seasonal campaign rail. Which collections they show is set in Homepage.",
    fields: [
      ["offersEyebrow", "Offers eyebrow"],
      ["offersHeading", "Offers heading"],
      ["campaignEyebrow", "Campaign eyebrow", { hint: "e.g. the date range of the seasonal offer" }],
      ["campaignHeading", "Campaign heading"],
      ["campaignBlurb", "Campaign blurb", { multiline: true }],
      ["campaignNote", "Campaign note", { multiline: true }],
      [
        "campaignMemberPricePrefix",
        "Member price prefix",
        { hint: 'Renders before the computed member price, e.g. "Members" → "Members NPR 1,480"' },
      ],
      ["campaignCtaLabel", "Campaign button label"],
    ],
  },
  {
    key: "clearance",
    title: "Clearance",
    description: "Wording of the final-sale section.",
    fields: [
      ["clearanceEyebrow", "Eyebrow"],
      ["clearanceHeading", "Heading"],
      ["clearanceBlurb", "Blurb", { multiline: true }],
      ["clearanceNote", "Footer note", { multiline: true }],
      ["clearancePercentPrefix", "Percent prefix", { hint: 'Small word above the banner number, e.g. "Up to"' }],
    ],
  },
  { key: "trust", title: "Trust band", description: "Three short value statements.", fields: [] },
  {
    key: "who",
    title: "Who we are",
    description: "Story block beside the showroom list.",
    fields: [
      ["whoEyebrow", "Eyebrow"],
      ["whoHeading", "Heading"],
      ["whoPassportQuote", "Passport quote"],
      ["whoCtaLabel", "Button label"],
      ["whoWhatsappNote", "WhatsApp note", { multiline: true }],
    ],
  },
  {
    key: "member",
    title: "Member Circle",
    description: "Benefits band and join form.",
    fields: [
      ["memberCircleEyebrow", "Eyebrow"],
      ["memberCircleHeading", "Heading"],
      ["memberCircleLede", "Lede", { multiline: true }],
      ["memberCircleFormHeading", "Form heading"],
      ["memberCircleFormDescription", "Form description", { multiline: true }],
      ["memberCircleNameLabel", "Name field label"],
      ["memberCircleWhatsappLabel", "WhatsApp field label"],
      ["memberCircleButtonLabel", "Submit button label"],
      ["memberCircleFinePrint", "Fine print"],
      ["memberCircleSuccessHeading", "Success heading", { hint: 'Shown after the form submits, e.g. "नमस्ते 🙏"' }],
      ["memberCircleSuccessMessage", "Success message", { multiline: true }],
    ],
  },
  {
    key: "headings",
    title: "Home section headings",
    description: "Eyebrow, heading and subheading of each home section.",
    fields: [
      ["elementsHeading", "Elements heading"],
      ["elementsSubheading", "Elements subheading"],
      ["categoriesEyebrow", "Categories eyebrow"],
      ["categoriesHeading", "Categories heading"],
      ["categoriesSubheading", "Categories subheading"],
      ["newReleasesEyebrow", "New releases eyebrow"],
      ["newReleasesHeading", "New releases heading"],
      ["newReleasesSubheading", "New releases subheading"],
      ["featuredStoryEyebrow", "Featured story eyebrow"],
      ["featuredStoryHeading", "Featured story heading"],
      ["featuredStorySubheading", "Featured story subheading", { multiline: true }],
      ["servicesEyebrow", "Services eyebrow"],
      ["servicesHeading", "Services heading"],
      ["servicesSubheading", "Services subheading", { multiline: true }],
    ],
  },
  {
    key: "pages",
    title: "Other pages",
    description: "Headings and intros for Nature, Energy, Stories, Bundles and Contact.",
    fields: [
      ["naturePageEyebrow", "Nature page eyebrow"],
      ["energyPageEyebrow", "Energy page eyebrow"],
      ["energyPageHeading", "Energy page heading"],
      ["energyPageSubheading", "Energy page subheading", { multiline: true }],
      ["energyPageEmptyState", "Energy empty state", { hint: "Shown when no services exist." }],
      ["storiesPageEyebrow", "Stories page eyebrow"],
      ["storiesPageHeading", "Stories page heading"],
      ["storiesPageSubheading", "Stories page subheading", { multiline: true }],
      ["bundlesPageEyebrow", "Bundles page eyebrow"],
      ["bundlesPageHeading", "Bundles page heading"],
      ["bundlesPageSubheading", "Bundles page subheading", { multiline: true }],
      ["contactHeading", "Contact page heading"],
      ["contactResponseNote", "Contact response note", { multiline: true }],
    ],
  },
  {
    key: "footer",
    title: "Footer",
    description: "Tagline and copyright line.",
    fields: [
      ["footerTagline", "Footer tagline", { multiline: true }],
      ["footerCopyright", "Footer copyright line"],
    ],
  },
];

// Saved, but no page on the website reads them (checked against the storefront code).
const UNUSED_COPY: BiSpec[] = [
  ["heroCtaLabel", "Hero button label"],
  ["heroChipTopLeft", "Floating chip (top-left)"],
  ["heroChipBottomRight", "Floating chip (bottom-right)"],
  ["heroCardBody", "Card caption text", { multiline: true }],
  ["naturePageHeading", "Nature page heading"],
  ["naturePageSubheading", "Nature page subheading", { multiline: true }],
  ["contactSubheading", "Contact page subheading"],
  ["newsletterHeading", "Newsletter heading"],
  ["newsletterDescription", "Newsletter description"],
];

const UNUSED_HINT = "Saved, but the website does not show this yet.";

const TAB_KEYS = ["brand", "copy", "navigation", "contact", "seo"] as const;
type TabKey = (typeof TAB_KEYS)[number];

const neKey = (k: StrKey) => `${k}Ne` as StrKey;
const missingNe = (copy: HomeCopy, specs: BiSpec[]) =>
  specs.filter(([k]) => copy[k].trim() && !copy[neKey(k)]?.trim()).length;

function Missing({ n }: { n: number }) {
  return n > 0 ? <span className="text-rakta-deep"> · {n} missing Nepali</span> : null;
}

// One paragraph or benefit per line. Keeps what you type (a trailing Enter must
// survive) and only the saved list drops blank lines.
function LinesField({ value, onChange, rows, id }: { value: string[]; onChange: (next: string[]) => void; rows: number; id?: string }) {
  const parse = (t: string) => t.split("\n").filter((l) => l.trim() !== "");
  const [text, setText] = useState(value.join("\n"));
  useEffect(() => {
    // Follow outside changes (Discard) but never fight the person typing.
    if (parse(text).join("\n") !== value.join("\n")) setText(value.join("\n"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <Textarea
      id={id}
      rows={rows}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parse(e.target.value));
      }}
    />
  );
}

// Reorderable list with Remove + Undo, shared by cards, trust items and hero stats.
function ItemList<T>({
  noun,
  items,
  onChange,
  blank,
  nameOf,
  children,
}: {
  noun: string;
  items: T[];
  onChange: (next: T[]) => void;
  blank: T;
  nameOf: (item: T) => string;
  children: (item: T, edit: (p: Partial<T>) => void, i: number) => ReactNode;
}) {
  const toast = useToast();
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  });
  const remove = (i: number) => {
    const removed = items[i];
    onChange(items.filter((_, j) => j !== i));
    toast.toast({
      title: `Removed ${noun} ${i + 1}`,
      description: nameOf(removed) || undefined,
      action: {
        label: "Undo",
        // Put it back where it was, onto whatever the list is by then.
        onClick: () => {
          const next = [...latest.current];
          next.splice(Math.min(i, next.length), 0, removed);
          onChange(next);
        },
      },
    });
  };
  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <EmptyState title={`No ${noun}s yet`} description="This band is hidden on the website until it has at least one." />
      )}
      {items.map((it, i) => (
        <div key={i} className="space-y-2 border border-line p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-soft">
              {noun} {i + 1}
            </span>
            <div className="flex items-center">
              <IconButton
                icon={<ArrowUp size={14} />}
                label={`Move ${noun} ${i + 1} up`}
                disabled={i === 0}
                onClick={() => onChange(moveBy(items, i, -1))}
              />
              <IconButton
                icon={<ArrowDown size={14} />}
                label={`Move ${noun} ${i + 1} down`}
                disabled={i === items.length - 1}
                onClick={() => onChange(moveBy(items, i, 1))}
              />
              <IconButton icon={<Trash2 size={14} />} label={`Remove ${noun} ${i + 1}`} tone="danger" onClick={() => remove(i)} />
            </div>
          </div>
          {children(it, (p) => onChange(items.map((c, j) => (j === i ? { ...c, ...p } : c))), i)}
        </div>
      ))}
      <Button variant="secondary" size="sm" icon={<Plus size={12} />} onClick={() => onChange([...items, { ...blank }])}>
        Add {noun}
      </Button>
    </div>
  );
}

function TitleBodyList({
  noun,
  items,
  onChange,
}: {
  noun: string;
  items: BrandStripCard[];
  onChange: (next: BrandStripCard[]) => void;
}) {
  return (
    <ItemList noun={noun} items={items} onChange={onChange} blank={{ title: "", body: "" }} nameOf={(c) => c.title}>
      {(it, edit) => (
        <>
          <Field label="Title">
            <TextInput value={it.title} onChange={(e) => edit({ title: e.target.value })} />
          </Field>
          <Field label="Body">
            <Textarea rows={2} value={it.body} onChange={(e) => edit({ body: e.target.value })} />
          </Field>
        </>
      )}
    </ItemList>
  );
}

function BiFields({
  specs,
  copy,
  setCopy,
  unused,
}: {
  specs: BiSpec[];
  copy: HomeCopy;
  setCopy: <K extends keyof HomeCopy>(key: K, value: HomeCopy[K]) => void;
  unused?: boolean;
}) {
  return (
    <FieldGrid cols={2}>
      {specs.map(([k, label, opts]) => (
        <BilingualField
          key={k}
          label={label}
          multiline={opts?.multiline}
          hint={unused ? UNUSED_HINT : opts?.hint}
          enValue={copy[k]}
          neValue={copy[neKey(k)]}
          onEnChange={(v) => setCopy(k, v)}
          onNeChange={(v) => setCopy(neKey(k), v ?? "")}
        />
      ))}
    </FieldGrid>
  );
}

function CopyTab({
  copy,
  setCopy,
  open,
  setOpen,
}: {
  copy: HomeCopy;
  setCopy: <K extends keyof HomeCopy>(key: K, value: HomeCopy[K]) => void;
  open: string | null;
  setOpen: (k: string | null) => void;
}) {
  const body = (key: string, fields: BiSpec[]) => (
    <div className="space-y-4">
      {fields.length > 0 && <BiFields specs={fields} copy={copy} setCopy={setCopy} />}
      {key === "hero" && (
        <div className="space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Hero stats</div>
          <ItemList
            noun="stat"
            items={copy.heroStats}
            onChange={(v) => setCopy("heroStats", v)}
            blank={{ value: "", label: "" }}
            nameOf={(st) => [st.value, st.label].filter(Boolean).join(" ")}
          >
            {(stat, edit) => (
              <FieldGrid cols={2}>
                <Field label="Value">
                  <TextInput value={stat.value} onChange={(e) => edit({ value: e.target.value })} />
                </Field>
                <Field label="Label">
                  <TextInput value={stat.label} onChange={(e) => edit({ label: e.target.value })} />
                </Field>
              </FieldGrid>
            )}
          </ItemList>
        </div>
      )}
      {key === "brandstrip" && (
        <TitleBodyList noun="card" items={copy.brandStripCards} onChange={(v) => setCopy("brandStripCards", v)} />
      )}
      {key === "trust" && <TitleBodyList noun="item" items={copy.trustItems} onChange={(v) => setCopy("trustItems", v)} />}
      {key === "who" && (
        <Field label="Paragraphs" hint="One paragraph per line.">
          <LinesField rows={5} value={copy.whoParagraphs} onChange={(v) => setCopy("whoParagraphs", v)} />
        </Field>
      )}
      {key === "member" && (
        <Field label="Benefits" hint="One benefit per line.">
          <LinesField rows={6} value={copy.memberCircleBenefits} onChange={(v) => setCopy("memberCircleBenefits", v)} />
        </Field>
      )}
      {key === "pages" && (
        <Field label="Stories Nepali couplet" hint="Use line breaks for multi-line.">
          <Textarea
            rows={2}
            value={copy.storiesPageNepaliCouplet}
            onChange={(e) => setCopy("storiesPageNepaliCouplet", e.target.value)}
          />
        </Field>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <Accordion value={open} onValueChange={setOpen}>
        {COPY_SECTIONS.map((sec) => (
          <AccordionItem
            key={sec.key}
            itemKey={sec.key}
            title={sec.title}
            subtitle={
              <>
                {sec.description}
                <Missing n={missingNe(copy, sec.fields)} />
              </>
            }
          >
            {open === sec.key ? body(sec.key, sec.fields) : null}
          </AccordionItem>
        ))}
      </Accordion>

      <Accordion value={open} onValueChange={setOpen}>
        <AccordionItem
          itemKey="unused"
          title="Not used on the website yet"
          subtitle="Saved, but no page on the website shows these. Editing them changes nothing today."
        >
          {open === "unused" ? (
            <div className="space-y-4">
              <BiFields specs={UNUSED_COPY} copy={copy} setCopy={setCopy} unused />
              <Field label="Hero button link" hint={UNUSED_HINT}>
                <TextInput value={copy.heroCtaHref} onChange={(e) => setCopy("heroCtaHref", e.target.value)} />
              </Field>
            </div>
          ) : null}
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function SiteEditor() {
  const toast = useToast();
  const { state: ls, set: setUrl } = useListState({ tab: "brand", s: "hero" });
  const tab: TabKey = (TAB_KEYS as readonly string[]).includes(ls.tab) ? (ls.tab as TabKey) : "brand";
  const openSection = ls.s === "none" ? null : ls.s;

  const [site, setSite] = useState<ExtendedSite | null>(null);
  const [snap, setSnap] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [noRecord, setNoRecord] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const load = useCallback(() => {
    setLoadError(false);
    setNoRecord(false);
    fetch("/api/sysuser/site")
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((j) => {
        const next = j.site as ExtendedSite | null;
        if (!next) {
          setNoRecord(true);
          return;
        }
        if (!next.branding.faviconUrl) next.branding.faviconUrl = "";
        if (!next.homeCopy) next.homeCopy = {};
        if (!next.nav) next.nav = {};
        setSite(next);
        setSnap(JSON.stringify(next));
      })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useScrollRestore(!!site);

  const dirty = site ? JSON.stringify(site) !== snap : false;
  useUnsavedGuard(dirty);

  const header = (
    <PageHeader
      title="Brand & SEO"
      description="Brand, contact, navigation and every editable string on the website."
      actions={
        <Button variant="secondary" icon={<ExternalLink size={14} />} onClick={() => window.open("/", "_blank", "noopener")}>
          View live site
        </Button>
      }
    />
  );

  if (noRecord)
    return (
      <div>
        {header}
        <ErrorState
          title="No site settings are saved yet"
          description="This database has no site record, so there is nothing to edit. Trying again will not help; ask the developer to create it."
        />
      </div>
    );
  if (loadError)
    return (
      <div>
        {header}
        <ErrorState title="Could not load the site settings" description="Nothing was changed. Check your connection and try again." onRetry={load} />
      </div>
    );
  if (!site)
    return (
      <div>
        {header}
        <SkeletonRows rows={6} label="Loading site settings" />
      </div>
    );

  const copy: HomeCopy = { ...DEFAULT_HOME_COPY, ...(site.homeCopy ?? {}) };
  const setCopy = <K extends keyof HomeCopy>(key: K, value: HomeCopy[K]) =>
    setSite((cur) => (cur ? { ...cur, homeCopy: { ...(cur.homeCopy ?? {}), [key]: value } } : cur));

  const save = async () => {
    setSaving(true);
    setBanner(null);
    const res = await fetch("/api/sysuser/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(site),
    });
    setSaving(false);
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { message?: string } | null;
      setBanner(`Could not save: ${j?.message ?? `server answered ${res.status}`}. Your changes are still here; try again.`);
      return;
    }
    setSnap(JSON.stringify(site));
    setSavedAt(new Date());
    toast.success("Brand & SEO saved", "The website shows it within a minute.");
  };

  const discard = () => {
    setSite(JSON.parse(snap) as ExtendedSite);
    setBanner(null);
  };

  const setSocial = (key: string, value: string) =>
    setSite({ ...site, contact: { ...site.contact, socials: { ...site.contact.socials, [key]: value } } });

  const toggleLocale = (code: string, on: boolean) =>
    setSite({
      ...site,
      locales: on ? (site.locales.includes(code) ? site.locales : [...site.locales, code]) : site.locales.filter((l) => l !== code),
    });

  return (
    <div>
      {header}
      {banner && (
        <div className="mb-4">
          <Banner tone="error" title={banner} />
        </div>
      )}

      <Tabs defaultValue="brand" value={tab} onValueChange={(v) => setUrl({ tab: v })}>
        <TabList>
          <Tab value="brand">Brand</Tab>
          <Tab value="copy">Home copy</Tab>
          <Tab value="navigation">Navigation</Tab>
          <Tab value="contact">Contact</Tab>
          <Tab value="seo">SEO</Tab>
        </TabList>

        <TabPanel value="brand">
          <Card title="Identity">
            <Field label="Tagline" hint="Used in the short site summary that search and AI tools read (llms.txt).">
              <TextInput value={site.tagline} onChange={(e) => setSite({ ...site, tagline: e.target.value })} />
            </Field>
          </Card>

          <Card title="Logo & favicon">
            <FieldGrid cols={2}>
              <Field
                label="Logo"
                hint="Used in search-engine data only. The header and footer logo is a fixed image and does not change when you set this."
              >
                <ImageField
                  value={site.branding.logoUrl}
                  onChange={(v) => setSite({ ...site, branding: { ...site.branding, logoUrl: v } })}
                  previewClass="h-10 w-auto"
                />
              </Field>
              <Field label="Favicon" hint="The browser tab icon. PNG or ICO.">
                <ImageField
                  value={site.branding.faviconUrl ?? ""}
                  onChange={(v) => setSite({ ...site, branding: { ...site.branding, faviconUrl: v } })}
                  previewClass="h-8 w-8"
                />
              </Field>
            </FieldGrid>
          </Card>

          <Accordion defaultOpenKey={null}>
            <AccordionItem
              itemKey="unused"
              title="Not used on the website yet"
              subtitle="Site name, brand colours, language and currency: saved, but nothing on the website reads them."
            >
              <div className="space-y-6">
                <Field label="Site name" hint={UNUSED_HINT}>
                  <TextInput value={site.name} onChange={(e) => setSite({ ...site, name: e.target.value })} />
                </Field>
                <div>
                  <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-ink-soft">Brand colours</div>
                  <FieldGrid cols={3}>
                    {(["primary", "secondary", "accent"] as const).map((k) => (
                      <Field key={k} label={k} hint={UNUSED_HINT}>
                        <ColorPicker
                          value={site.branding.colors[k]}
                          onChange={(v) =>
                            setSite({
                              ...site,
                              branding: { ...site.branding, colors: { ...site.branding.colors, [k]: v } },
                            })
                          }
                        />
                      </Field>
                    ))}
                  </FieldGrid>
                </div>
                <FieldGrid cols={3}>
                  <Field label="Currency" hint={UNUSED_HINT}>
                    <TextInput value={site.currency} onChange={(e) => setSite({ ...site, currency: e.target.value })} />
                  </Field>
                  <Field label="Default language" hint={UNUSED_HINT}>
                    <SegmentedControl
                      aria-label="Default language"
                      value={site.defaultLocale}
                      options={[
                        { value: "en", label: "English" },
                        { value: "ne", label: "Nepali" },
                      ]}
                      onChange={(v) => setSite({ ...site, defaultLocale: v })}
                    />
                  </Field>
                  <Field label="Languages offered" hint={UNUSED_HINT}>
                    <div className="space-y-2">
                      <Checkbox checked={site.locales.includes("en")} onChange={(v) => toggleLocale("en", v)} label="English" />
                      <Checkbox checked={site.locales.includes("ne")} onChange={(v) => toggleLocale("ne", v)} label="Nepali" />
                    </div>
                  </Field>
                </FieldGrid>
              </div>
            </AccordionItem>
          </Accordion>
        </TabPanel>

        <TabPanel value="copy">
          <CopyTab copy={copy} setCopy={setCopy} open={openSection} setOpen={(k) => setUrl({ s: k ?? "none" })} />
        </TabPanel>

        <TabPanel value="navigation">
          <NavEditor
            nav={{ ...DEFAULT_NAV, ...(site.nav ?? {}) } as NavConfig}
            onChange={(next) => setSite({ ...site, nav: next })}
          />
        </TabPanel>

        <TabPanel value="contact">
          <Card title="Contact details" description="Shown on the Contact page.">
            <div className="space-y-4">
              <FieldGrid cols={2}>
                <Field label="Email">
                  <TextInput
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={site.contact.email}
                    onChange={(e) => setSite({ ...site, contact: { ...site.contact, email: e.target.value } })}
                  />
                </Field>
                <Field label="Phone">
                  <TextInput
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={site.contact.phone}
                    onChange={(e) => setSite({ ...site, contact: { ...site.contact, phone: e.target.value } })}
                  />
                </Field>
              </FieldGrid>
              <Field label="Address">
                <Textarea
                  rows={2}
                  value={site.contact.address}
                  onChange={(e) => setSite({ ...site, contact: { ...site.contact, address: e.target.value } })}
                />
              </Field>
            </div>
          </Card>
          <Card
            title="Social profiles"
            description="Used in search-engine data. The footer icons are set under Navigation."
          >
            <FieldGrid cols={2}>
              {Object.entries(site.contact.socials).map(([k, v]) => (
                <Field key={k} label={k}>
                  <TextInput
                    type={k === "whatsapp" ? "tel" : "text"}
                    inputMode={k === "whatsapp" ? "tel" : "url"}
                    value={v}
                    placeholder={k === "whatsapp" ? "+977…" : "https://… or @handle"}
                    onChange={(e) => setSocial(k, e.target.value)}
                  />
                </Field>
              ))}
            </FieldGrid>
          </Card>
        </TabPanel>

        <TabPanel value="seo">
          <Card title="Sharing image" description="The picture shown when a page of the site is shared or found in search.">
            <Field label="OG image">
              <ImageField
                value={site.seo.ogImage}
                onChange={(v) => setSite({ ...site, seo: { ...site.seo, ogImage: v } })}
                previewClass="h-24 w-auto"
              />
            </Field>
          </Card>
          <Accordion defaultOpenKey={null}>
            <AccordionItem
              itemKey="unused"
              title="Not used on the website yet"
              subtitle="Default title and description: saved, but each page sets its own."
            >
              <div className="space-y-4">
                <Field label="Default title" hint={UNUSED_HINT}>
                  <TextInput value={site.seo.title} onChange={(e) => setSite({ ...site, seo: { ...site.seo, title: e.target.value } })} />
                </Field>
                <Field label="Default description" hint={UNUSED_HINT}>
                  <Textarea
                    rows={2}
                    value={site.seo.description}
                    onChange={(e) => setSite({ ...site, seo: { ...site.seo, description: e.target.value } })}
                  />
                </Field>
              </div>
            </AccordionItem>
          </Accordion>
        </TabPanel>
      </Tabs>

      {/* Sticks above the phone bottom bar (3.5rem), which would otherwise cover it. */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 lg:bottom-0">
        <StickySaveBar visible={dirty} saving={saving} onSave={save} onDiscard={discard} lastSavedAt={savedAt} />
      </div>
    </div>
  );
}

export default function SiteConfigPage() {
  return (
    <Suspense fallback={<SkeletonRows rows={6} label="Loading site settings" />}>
      <SiteEditor />
    </Suspense>
  );
}

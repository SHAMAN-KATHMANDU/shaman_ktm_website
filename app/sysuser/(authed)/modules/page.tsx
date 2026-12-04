"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { confirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { readApiError } from "@/components/sysuser/web-form-errors";

interface Modules {
  homeHero: boolean;
  homeBrandStrip: boolean;
  homeTagline: boolean;
  homeElementsGrid: boolean;
  homeCategories: boolean;
  homeOffers: boolean;
  homeCampaignRail: boolean;
  homeNewReleases: boolean;
  homeClearance: boolean;
  homeFeaturedStory: boolean;
  homeServicesPreview: boolean;
  homeTrustBand: boolean;
  homeWhoWeAre: boolean;
  homeFaq: boolean;
  homeMemberCircle: boolean;
  blogIndex: boolean;
  bundlesIndex: boolean;
  collectionsIndex: boolean;
  servicesIndex: boolean;
  showroomsList: boolean;
  whatsappFloat: boolean;
  search: boolean;
  reviews: boolean;
  cart: boolean;
  announcementBar: boolean;
  comingSoonOverlay: boolean;
}

interface Group {
  title: string;
  description: string;
  modules: { key: keyof Modules; label: string; helper: string }[];
}

const GROUPS: Group[] = [
  {
    title: "Emergency switch",
    description: "Use only when the website must come down at once.",
    modules: [
      { key: "comingSoonOverlay", label: "Coming-soon overlay", helper: "Replaces the whole public site with the under-construction page." },
    ],
  },
  {
    title: "Home page sections",
    description: "Toggle individual blocks of the public home page.",
    modules: [
      { key: "homeHero", label: "Hero", helper: "Main hero block at the top." },
      { key: "homeBrandStrip", label: "Brand strip", helper: "Curated-in-Kathmandu strip below the hero." },
      { key: "homeTagline", label: "Tagline strip", helper: "Full-width quote band under the hero." },
      { key: "homeElementsGrid", label: "Elements grid", helper: "Six-element clickable tiles." },
      { key: "homeCategories", label: "Browse categories", helper: "Category carousel with latest product previews." },
      { key: "homeOffers", label: "Offers grid", helper: "Seasonal offer cards (collection + text). Set cards in Homepage." },
      { key: "homeCampaignRail", label: "Campaign rail", helper: "Seasonal product rail with member pricing (e.g. Shrawan). Set collection in Homepage." },
      { key: "homeNewReleases", label: "New releases", helper: "Curated product lineup." },
      { key: "homeClearance", label: "Clearance", helper: "Final-sale section. Set collection in Homepage." },
      { key: "homeFeaturedStory", label: "Featured story", helper: "Featured blog post slot." },
      { key: "homeServicesPreview", label: "Services preview", helper: "Healing services tiles." },
      { key: "homeTrustBand", label: "Trust band", helper: "Three value statements (sourced short / priced honest / same-day)." },
      { key: "homeWhoWeAre", label: "Who we are", helper: "Story block beside the showroom list." },
      { key: "homeFaq", label: "FAQ", helper: "First questions from the FAQ page (edit them under Pages → faq), linking to the full list." },
      { key: "homeMemberCircle", label: "Member Circle", helper: "Benefits band + join form. Turning this on makes the Member Circle live and public." },
    ],
  },
  {
    title: "Public listing pages",
    description: "Hide entire listing pages from the site.",
    modules: [
      { key: "blogIndex", label: "Blog index", helper: "/stories listing page." },
      { key: "bundlesIndex", label: "Bundles index", helper: "/bundles listing page." },
      { key: "collectionsIndex", label: "Collections index", helper: "/collections listing." },
      { key: "servicesIndex", label: "Services index", helper: "Healing-services listing." },
      { key: "showroomsList", label: "Showrooms list", helper: "Footer + dedicated showrooms list." },
    ],
  },
  {
    title: "Site-wide features",
    description: "Toggle global UX features.",
    modules: [
      { key: "whatsappFloat", label: "WhatsApp float", helper: "Floating WhatsApp button." },
      { key: "search", label: "Search", helper: "Header search + /search page." },
      { key: "reviews", label: "Product reviews", helper: "Show review block on product pages." },
      { key: "cart", label: "Cart", helper: "Header cart icon + cart UI." },
    ],
  },
];

// Turning these on changes what the public sees, so they ask first.
const ASK_BEFORE_ON: Partial<Record<keyof Modules, { title: string; description: string }>> = {
  comingSoonOverlay: {
    title: "Put the website behind the coming-soon page?",
    description: "Visitors will see the under-construction page instead of the site until you turn this off.",
  },
  homeMemberCircle: {
    title: "Make the Member Circle live?",
    description: "The Member Circle band and its join form become public on the home page.",
  },
};

export default function ModulesPage() {
  const toast = useToast();
  const [modules, setModules] = useState<Modules | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState<Set<string>>(new Set());
  // Saves run one after another: the server merges into one stored object, so
  // two at once could overwrite each other.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/modules");
      if (!res.ok) throw new Error(String(res.status));
      setModules(((await res.json()) as { modules: Modules }).modules);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flip = async (m: { key: keyof Modules; label: string }, value: boolean) => {
    const ask = value ? ASK_BEFORE_ON[m.key] : undefined;
    if (ask && !(await confirm({ ...ask, confirmLabel: "Turn on" }))) return;
    setModules((cur) => cur && { ...cur, [m.key]: value });
    setPending((p) => new Set(p).add(m.key));
    queue.current = queue.current.then(async () => {
      const res = await fetch("/api/sysuser/modules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [m.key]: value }),
      });
      setPending((p) => {
        const n = new Set(p);
        n.delete(m.key);
        return n;
      });
      if (res.ok) {
        toast.success(`${m.label} ${value ? "on" : "off"}`, "Shows on the site within about a minute.");
      } else {
        setModules((cur) => cur && { ...cur, [m.key]: !value });
        toast.error(`Could not turn ${m.label} ${value ? "on" : "off"}`, (await readApiError(res, "Try again.")).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Website modules"
        description="Turn parts of the public site on or off. Each switch applies as you flip it."
      />
      {failed ? (
        <ErrorState title="Could not load the modules" onRetry={() => void load()} />
      ) : !modules ? (
        <SkeletonRows rows={8} label="Loading modules" />
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => (
            <Card key={group.title} title={group.title} description={group.description}>
              <ul className="divide-y divide-line">
                {group.modules.map((m) => (
                  <li key={m.key} className="py-3 first:pt-0 last:pb-0">
                    <Switch
                      checked={modules[m.key]}
                      disabled={pending.has(m.key)}
                      onChange={(v) => void flip(m, v)}
                      label={m.label}
                      description={m.helper}
                    />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

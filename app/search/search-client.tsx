"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { Button } from "@/components/site/shared/button";
import { LocaleLink } from "@/components/site/locale-link";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { localizeHref, splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { trackSearch } from "@/lib/pixel";
import { PriceDual } from "@/components/site/shared/price-dual";

export interface SearchEntry {
  type: "product" | "story";
  title: string;
  href: string;
  tags: string[];
  thumbnail: string;
  price?: number;
}

interface Props {
  entries: SearchEntry[];
}

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const score = (entry: SearchEntry, query: string): number => {
  if (!query) return 0;
  const tokens = tokenize(query);
  if (tokens.length === 0) return 0;
  const haystack = `${entry.title} ${entry.tags.join(" ")}`.toLowerCase();
  let s = 0;
  for (const t of tokens) {
    if (entry.title.toLowerCase().includes(t)) s += 5;
    if (haystack.includes(t)) s += 1;
  }
  return s;
};

type TypeFilter = "all" | "product" | "story";

export function SearchClient({ entries }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);

  // Search and filter live in the URL (rulebook section 4): a reload, the back
  // button and a shared link all keep the same results.
  const q = params.get("q") ?? "";
  const rawType = params.get("type");
  const type: TypeFilter = rawType === "product" || rawType === "story" ? rawType : "all";
  const setParams = useCallback(
    (next: { q?: string; type?: TypeFilter }) => {
      const sp = new URLSearchParams(params.toString());
      const nq = next.q ?? q;
      const nt = next.type ?? type;
      if (nq) sp.set("q", nq);
      else sp.delete("q");
      if (nt !== "all") sp.set("type", nt);
      else sp.delete("type");
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, q, type, pathname, router],
  );

  const matches = useMemo(() => {
    if (!q.trim()) return entries.slice(0, 12);
    return entries
      .map((e) => ({ e, s: score(e, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.e);
  }, [q, entries]);
  const counts = {
    all: matches.length,
    product: matches.filter((m) => m.type === "product").length,
    story: matches.filter((m) => m.type === "story").length,
  };
  const results = type === "all" ? matches : matches.filter((m) => m.type === type);

  // Meta Pixel Search — debounced so it fires once the user pauses typing,
  // not on every keystroke.
  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) return;
    const id = setTimeout(() => trackSearch(query), 800);
    return () => clearTimeout(id);
  }, [q]);

  return (
    <section className="px-6 md:px-10 mx-auto max-w-[1100px] py-8">
      <h1 className="font-display text-h1 text-ink mb-6">{t.search.title}</h1>
      <div className="mb-6 space-y-4">
        <SearchInput
          variant="storefront"
          value={q}
          onChange={(v) => setParams({ q: v })}
          placeholder={t.search.placeholder}
          aria-label={t.search.label}
          clearLabel={t.common.clearSearch}
          autoFocus
        />
        <SegmentedControl
          variant="storefront"
          aria-label={t.search.filterLabel}
          value={type}
          onChange={(v) => setParams({ type: v })}
          options={[
            { value: "all" as const, label: t.common.all, count: counts.all },
            { value: "product" as const, label: t.search.filterProducts, count: counts.product },
            { value: "story" as const, label: t.search.filterStories, count: counts.story },
          ]}
        />
      </div>
      <p className="label-eyebrow mb-6" role="status" aria-live="polite">
        {q ? `${results.length} ${t.search.results}` : t.search.browsePrompt}
      </p>
      {results.length === 0 ? (
        <EmptyState
          surface
          title={t.search.noMatches}
          description={t.search.noMatchesHint}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button href={localizeHref("/products", locale)} variant="primary">
                {t.search.browseShop}
              </Button>
              <Button href={localizeHref("/stories", locale)} variant="ghost">
                {t.search.readStories}
              </Button>
            </div>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {results.map((r) => (
            <li key={r.href}>
              <LocaleLink
                href={r.href}
                className="group flex gap-3 items-start p-3 border border-line hover:border-mute bg-surface transition-colors"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.thumbnail}
                  alt=""
                  loading="lazy"
                  className="w-16 h-20 object-cover flex-shrink-0 bg-cream"
                />
                <div className="min-w-0">
                  <p className="label-eyebrow mb-1">
                    {r.type === "product" ? t.search.typeProduct : t.search.typeStory}
                  </p>
                  <p className="font-display text-lg text-ink group-hover:text-accent line-clamp-2 leading-tight">
                    {r.title}
                  </p>
                  {r.price != null && <PriceDual npr={r.price} className="mt-1 text-small text-ink" />}
                </div>
              </LocaleLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

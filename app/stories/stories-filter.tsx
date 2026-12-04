"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { BlogCategory, BlogPostSummary } from "@/lib/api/types";
import { listBlogPosts } from "@/lib/api/browser";
import { splitLocale, type Locale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { StoryCard } from "@/components/site/cards/story-card";
import { ErrorState } from "@/components/ui/error-state";
import { Select } from "@/components/ui/select";
import { SegmentedControl } from "@/components/ui/segmented-control";

interface Props {
  initialPosts: BlogPostSummary[];
  categories: BlogCategory[];
  locale: Locale;
}

export function StoriesFilter({ initialPosts, categories, locale: initialLocale }: Props) {
  const pathname = usePathname();
  const { locale } = splitLocale(pathname);
  const t = getDictionary(locale);
  const [active, setActive] = useState<string | undefined>(undefined);
  const [posts, setPosts] = useState(initialPosts);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    listBlogPosts({ categorySlug: active, limit: 24 }, locale)
      .then((res) => {
        if (!cancelled) setPosts(res.posts);
      })
      .catch(() => {
        // The first load only refreshes what the server already drew: keep it on failure.
        if (!cancelled && (active !== undefined || attempt > 0)) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [active, locale, attempt]);

  // One topic offers nothing to choose between, so no filter is drawn. Up to
  // five choices (with "All") are a segmented control; more are a Select.
  const options = [
    { value: "", label: `${t.common.all} (${initialPosts.length})` },
    ...categories.map((c) => ({ value: c.slug, label: `${c.name} (${c.postCount})` })),
  ];

  return (
    <>
      {categories.length > 1 && (
        <div className="mb-10">
          {options.length <= 5 ? (
            <SegmentedControl
              variant="storefront"
              aria-label={t.blog.filterLabel}
              value={active ?? ""}
              onChange={(v) => setActive(v || undefined)}
              options={options}
            />
          ) : (
            <div className="max-w-xs">
              <Select
                aria-label={t.blog.filterLabel}
                value={active ?? ""}
                onChange={(v) => setActive(v || undefined)}
                options={options}
              />
            </div>
          )}
        </div>
      )}
      <div aria-busy={loading}>
        {failed ? (
          <ErrorState
            title={t.blog.loadFailed}
            description={t.forms.loadFailedBody}
            retryLabel={t.common.retry}
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : posts.length === 0 ? (
          <p className="py-20 text-center text-ink-soft">{t.emptyStates.noStoriesInCategory}</p>
        ) : (
          <div
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 transition-opacity ${loading ? "opacity-60" : ""}`}
          >
            {posts.map((p) => (
              <StoryCard key={p.id} post={p} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

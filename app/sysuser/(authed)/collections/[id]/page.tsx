"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ImageField } from "@/components/sysuser/image-uploader";
import { ProductPicker } from "@/components/sysuser/product-picker";
import { SeoPanel, emptySeo, type SeoState } from "@/components/sysuser/seo-panel";
import { useListBackHref } from "@/components/sysuser/list-return";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { Banner } from "@/components/ui/banner";
import { confirm } from "@/components/ui/confirm";
import { ErrorState } from "@/components/ui/error-state";
import { Field } from "@/components/ui/field";
import { Menu } from "@/components/ui/menu";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { SlugInput } from "@/components/ui/slug-input";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { apiErrorMessage } from "@/components/sysuser/api-error";

interface State {
  slug: string;
  title: string;
  titleNe: string | null;
  subtitle: string;
  subtitleNe: string | null;
  description: string;
  descriptionNe: string | null;
  heroImageUrl: string;
  position: number;
  productIds: string[];
  seo: SeoState;
  // Nepali SEO text has no field in SeoPanel; carried through so a save never wipes it.
  seoTitleNe: string | null;
  seoDescriptionNe: string | null;
}

const BLANK: State = {
  slug: "",
  title: "",
  titleNe: null,
  subtitle: "",
  subtitleNe: null,
  description: "",
  descriptionNe: null,
  heroImageUrl: "",
  position: 0,
  productIds: [],
  seo: emptySeo(),
  seoTitleNe: null,
  seoDescriptionNe: null,
};

interface Loaded {
  slug: string;
  title: string;
  titleNe?: string | null;
  subtitle?: string | null;
  subtitleNe?: string | null;
  description?: string | null;
  descriptionNe?: string | null;
  heroImageUrl?: string | null;
  position?: number;
  products?: { productId: string }[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoTitleNe?: string | null;
  seoDescriptionNe?: string | null;
  ogImageUrl?: string | null;
  canonicalUrl?: string | null;
  noindex?: boolean;
  twitterCard?: "summary" | "summary_large_image" | null;
}

function fromServer(c: Loaded): State {
  return {
    slug: c.slug,
    title: c.title,
    titleNe: c.titleNe ?? null,
    subtitle: c.subtitle ?? "",
    subtitleNe: c.subtitleNe ?? null,
    description: c.description ?? "",
    descriptionNe: c.descriptionNe ?? null,
    heroImageUrl: c.heroImageUrl ?? "",
    position: c.position ?? 0,
    productIds: (c.products ?? []).map((p) => p.productId),
    seo: {
      seoTitle: c.seoTitle ?? "",
      seoDescription: c.seoDescription ?? "",
      ogImageUrl: c.ogImageUrl ?? "",
      canonicalUrl: c.canonicalUrl ?? "",
      noindex: c.noindex ?? false,
      twitterCard: c.twitterCard ?? "summary_large_image",
    },
    seoTitleNe: c.seoTitleNe ?? null,
    seoDescriptionNe: c.seoDescriptionNe ?? null,
  };
}

export default function CollectionEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const listHref = useListBackHref("/sysuser/collections");
  const [state, setState] = useState<State>(BLANK);
  const [saved, setSaved] = useState<string>(JSON.stringify(BLANK));
  const [loadedSlug, setLoadedSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; slug?: string }>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/sysuser/collections/${id}`);
      if (res.status === 404) {
        setLoadError("This collection does not exist (it may have been deleted).");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      const next = fromServer(j.collection);
      setState(next);
      setSaved(JSON.stringify(next));
      setLoadedSlug(next.slug);
    } catch {
      setLoadError("Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const dirty = useMemo(() => !loading && JSON.stringify(state) !== saved, [state, saved, loading]);
  useUnsavedGuard(dirty);

  const patch = (p: Partial<State>) => setState((s) => ({ ...s, ...p }));

  const save = async () => {
    const errs: typeof fieldErrors = {};
    if (!state.title.trim()) errs.title = "Give the collection a title.";
    if (!state.slug.trim()) errs.slug = "The address is needed (lowercase letters, numbers and dashes).";
    setFieldErrors(errs);
    setError(null);
    if (errs.title || errs.slug) {
      setError("Fix the highlighted fields and save again.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/sysuser/collections/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // Every field the GET returns and the PUT accepts, so a save never
        // wipes what was set over MCP (SEO, Nepali text).
        body: JSON.stringify({
          slug: state.slug,
          title: state.title.trim(),
          titleNe: state.titleNe || null,
          subtitle: state.subtitle || null,
          subtitleNe: state.subtitleNe || null,
          description: state.description.trim() || null,
          descriptionNe: state.descriptionNe || null,
          heroImageUrl: state.heroImageUrl || null,
          position: state.position,
          productIds: state.productIds,
          seoTitle: state.seo.seoTitle || null,
          seoDescription: state.seo.seoDescription || null,
          seoTitleNe: state.seoTitleNe || null,
          seoDescriptionNe: state.seoDescriptionNe || null,
          ogImageUrl: state.seo.ogImageUrl || null,
          canonicalUrl: state.seo.canonicalUrl || null,
          noindex: state.seo.noindex,
          twitterCard: state.seo.twitterCard,
        }),
      });
      if (!res.ok) {
        setError(await apiErrorMessage(res, "The collection was not saved. Try again."));
        return;
      }
      setSaved(JSON.stringify(state));
      setLastSavedAt(new Date());
      toast.success("Saved", state.title);
    } catch {
      setError("The collection was not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete collection "${state.title}"?`,
      description: "The products stay in the catalog. The collection's page is removed.",
      variant: "danger",
      confirmLabel: `Delete "${state.title}"`,
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/collections/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(`Could not delete "${state.title}"`, "Nothing was removed. Try again.");
      return;
    }
    toast.success(`Deleted "${state.title}"`);
    // The page is no longer dirty from the user's point of view.
    setSaved(JSON.stringify(state));
    router.push("/sysuser/collections");
  };

  const back = { href: listHref, label: "Collections" };

  if (loadError) {
    return (
      <div>
        <PageHeader title="Collection" back={back} />
        <ErrorState
          title="Could not open this collection"
          description={loadError}
          onRetry={loadError.startsWith("This") ? undefined : () => void load()}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div role="status" aria-label="Loading collection">
        <PageHeader title="Collection" back={back} />
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <PageHeader
        title={state.title || "Collection"}
        back={back}
        actions={
          <Menu items={[{ label: "Delete collection", danger: true, onSelect: () => void remove() }]} />
        }
      />

      <div className="space-y-8 pb-6">
        {error && (
          <Banner tone="error" title="Not saved">
            {error}
          </Banner>
        )}

        <Section title="Basics">
          <div className="space-y-4">
            <div>
              <BilingualField
                label="Title"
                required
                enValue={state.title}
                neValue={state.titleNe}
                onEnChange={(v) => {
                  patch({ title: v });
                  setFieldErrors((e) => ({ ...e, title: undefined }));
                }}
                onNeChange={(v) => patch({ titleNe: v })}
              />
              {fieldErrors.title && (
                <div role="alert" className="mt-1 text-xs text-rakta">
                  {fieldErrors.title}
                </div>
              )}
            </div>
            <BilingualField
              label="Subtitle"
              multiline
              enValue={state.subtitle}
              neValue={state.subtitleNe}
              onEnChange={(v) => patch({ subtitle: v })}
              onNeChange={(v) => patch({ subtitleNe: v })}
            />
            <BilingualField
              label="Intro (shown above the pieces; 150 to 300 words help it rank)"
              multiline
              enValue={state.description}
              neValue={state.descriptionNe}
              onEnChange={(v) => patch({ description: v })}
              onNeChange={(v) => patch({ descriptionNe: v })}
            />
            <Field
              label="Address"
              required
              hint="Part of the web address (/collections/…). Changing it breaks old links."
              error={fieldErrors.slug}
            >
              {/* Tied to the loaded address, so editing the title never moves the URL. */}
              <SlugInput
                value={state.slug}
                onChange={(v) => {
                  patch({ slug: v });
                  setFieldErrors((e) => ({ ...e, slug: undefined }));
                }}
                source={loadedSlug}
              />
            </Field>
          </div>
        </Section>

        <Section title="Hero image" description="Shown at the top of the collection page.">
          <ImageField
            label="Hero image"
            aspect="aspect-[16/7]"
            value={state.heroImageUrl}
            onChange={(url) => patch({ heroImageUrl: url })}
          />
        </Section>

        <Section title="Products" description="Shown in this order on the collection page.">
          <ProductPicker selectedIds={state.productIds} onChange={(ids) => patch({ productIds: ids })} />
        </Section>

        <Section title="Search and sharing" description="How this collection looks in Google and in link previews.">
          <SeoPanel
            state={state.seo}
            onChange={(seo) => patch({ seo })}
            pathPrefix="/collections"
            slug={state.slug}
            fallbackTitle={state.title}
            fallbackDescription={state.subtitle}
          />
        </Section>
      </div>

      {/* Below lg the bottom nav is fixed over the viewport edge: lift the bar above it (shared bar sits at bottom-0). */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 md:bottom-0">
        <StickySaveBar
          visible={dirty}
          saving={saving}
          onSave={() => void save()}
          onDiscard={() => {
            setState(JSON.parse(saved) as State);
            setFieldErrors({});
            setError(null);
          }}
          lastSavedAt={lastSavedAt}
        />
      </div>
    </div>
  );
}

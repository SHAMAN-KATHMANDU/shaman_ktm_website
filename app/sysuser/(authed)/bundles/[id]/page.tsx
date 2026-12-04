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
import { MoneyInput } from "@/components/ui/money-input";
import { NumberInput } from "@/components/ui/number-input";
import { PageHeader } from "@/components/ui/page-header";
import { FieldGrid, Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { SlugInput } from "@/components/ui/slug-input";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";

interface State {
  slug: string;
  title: string;
  titleNe: string | null;
  description: string;
  descriptionNe: string | null;
  price: number | null;
  compareAtPrice: number | null;
  thumbnailUrl: string;
  position: number;
  productIds: string[];
  /** How many of each product the bundle holds (default 1). */
  quantities: Record<string, number>;
  seo: SeoState;
  // Nepali SEO text has no field in SeoPanel; carried through so a save never wipes it.
  seoTitleNe: string | null;
  seoDescriptionNe: string | null;
}

const BLANK: State = {
  slug: "",
  title: "",
  titleNe: null,
  description: "",
  descriptionNe: null,
  price: null,
  compareAtPrice: null,
  thumbnailUrl: "",
  position: 0,
  productIds: [],
  quantities: {},
  seo: emptySeo(),
  seoTitleNe: null,
  seoDescriptionNe: null,
};

interface Loaded {
  slug: string;
  title: string;
  titleNe?: string | null;
  description?: string | null;
  descriptionNe?: string | null;
  price: number;
  compareAtPrice?: number | null;
  thumbnailUrl?: string | null;
  position?: number;
  items?: { productId: string; quantity?: number }[];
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
    description: c.description ?? "",
    descriptionNe: c.descriptionNe ?? null,
    price: c.price,
    compareAtPrice: c.compareAtPrice ?? null,
    thumbnailUrl: c.thumbnailUrl ?? "",
    position: c.position ?? 0,
    productIds: (c.items ?? []).map((i) => i.productId),
    quantities: Object.fromEntries((c.items ?? []).map((i) => [i.productId, i.quantity ?? 1])),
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

export default function BundleEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const listHref = useListBackHref("/sysuser/bundles");
  const [state, setState] = useState<State>(BLANK);
  const [saved, setSaved] = useState<string>(JSON.stringify(BLANK));
  const [loadedSlug, setLoadedSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; slug?: string; price?: string }>({});

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/sysuser/bundles/${id}`);
      if (res.status === 404) {
        setLoadError("This bundle does not exist (it may have been deleted).");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      const next = fromServer(j.bundle);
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
    if (!state.title.trim()) errs.title = "Give the bundle a title.";
    if (!state.slug.trim()) errs.slug = "The address is needed (lowercase letters, numbers and dashes).";
    if (state.price === null) errs.price = "Enter the bundle price (0 if it is free).";
    setFieldErrors(errs);
    setError(null);
    if (errs.title || errs.slug || errs.price) {
      setError("Fix the highlighted fields and save again.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/sysuser/bundles/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // Every field the GET returns and the PUT accepts, so a save never
        // wipes what was set over MCP (SEO, Nepali text).
        body: JSON.stringify({
          slug: state.slug,
          title: state.title.trim(),
          titleNe: state.titleNe || null,
          description: state.description || null,
          descriptionNe: state.descriptionNe || null,
          price: state.price ?? 0,
          compareAtPrice: state.compareAtPrice,
          thumbnailUrl: state.thumbnailUrl || null,
          position: state.position,
          items: state.productIds.map((productId, position) => ({
            productId,
            quantity: Math.max(1, state.quantities[productId] ?? 1),
            position,
          })),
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
        const j = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(j?.message && j.message !== "ok" ? j.message : "The bundle was not saved. Try again.");
        return;
      }
      setSaved(JSON.stringify(state));
      setLastSavedAt(new Date());
      toast.success("Saved", state.title);
    } catch {
      setError("The bundle was not saved. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete bundle "${state.title}"?`,
      description: "The products stay in the catalog. The bundle is removed from the shop.",
      variant: "danger",
      confirmLabel: `Delete "${state.title}"`,
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/bundles/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(`Could not delete "${state.title}"`, "Nothing was removed. Try again.");
      return;
    }
    toast.success(`Deleted "${state.title}"`);
    // The page is no longer dirty from the user's point of view.
    setSaved(JSON.stringify(state));
    router.push("/sysuser/bundles");
  };

  const back = { href: listHref, label: "Bundles" };

  if (loadError) {
    return (
      <div>
        <PageHeader title="Bundle" back={back} />
        <ErrorState
          title="Could not open this bundle"
          description={loadError}
          onRetry={loadError.startsWith("This") ? undefined : () => void load()}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div role="status" aria-label="Loading bundle">
        <PageHeader title="Bundle" back={back} />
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
        title={state.title || "Bundle"}
        back={back}
        actions={
          <Menu items={[{ label: "Delete bundle", danger: true, onSelect: () => void remove() }]} />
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
              label="Description"
              multiline
              enValue={state.description}
              neValue={state.descriptionNe}
              onEnChange={(v) => patch({ description: v })}
              onNeChange={(v) => patch({ descriptionNe: v })}
            />
            <Field
              label="Address"
              required
              hint="Part of the web address (/bundles/…). Changing it breaks old links."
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

        <Section title="Price" description="Whole rupees.">
          <FieldGrid>
            <Field label="Bundle price" required error={fieldErrors.price}>
              <MoneyInput
                value={state.price}
                onChange={(v) => {
                  patch({ price: v });
                  setFieldErrors((e) => ({ ...e, price: undefined }));
                }}
              />
            </Field>
            <Field label="Compare-at price" hint="The higher price shown struck through. Leave empty for none.">
              <MoneyInput value={state.compareAtPrice} onChange={(v) => patch({ compareAtPrice: v })} />
            </Field>
          </FieldGrid>
        </Section>

        <Section title="Thumbnail" description="The picture shown for the bundle in shop lists.">
          <ImageField
            label="Thumbnail"
            value={state.thumbnailUrl}
            onChange={(url) => patch({ thumbnailUrl: url })}
          />
        </Section>

        <Section title="Items" description="What the customer gets, in the order shown on the page.">
          <ProductPicker
            selectedIds={state.productIds}
            onChange={(ids) => patch({ productIds: ids })}
            emptyText="No products in this bundle yet."
            renderItemExtra={(productId) => (
              <div className="w-36">
                <NumberInput
                  aria-label="Quantity"
                  min={1}
                  value={state.quantities[productId] ?? 1}
                  onChange={(n) =>
                    setState((s) => ({ ...s, quantities: { ...s.quantities, [productId]: Math.max(1, n ?? 1) } }))
                  }
                />
              </div>
            )}
          />
        </Section>

        <Section title="Search and sharing" description="How this bundle looks in Google and in link previews.">
          <SeoPanel
            state={state.seo}
            onChange={(seo) => patch({ seo })}
            pathPrefix="/bundles"
            slug={state.slug}
            fallbackTitle={state.title}
            fallbackDescription={state.description}
          />
        </Section>
      </div>

      {/* Below lg the bottom nav is fixed over the viewport edge: lift the bar above it (shared bar sits at bottom-0). */}
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 lg:bottom-0">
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

"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { Banner } from "@/components/ui/banner";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { FieldGrid } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/ui/money-input";
import { confirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { SeoPanel, type SeoState } from "@/components/sysuser/seo-panel";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { ProductPicker } from "@/components/sysuser/product-picker";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/web-form-errors";

const ELEMENTS = ["metal", "earth", "wood", "plant", "water", "air"] as const;

interface State {
  slug: string;
  name: string;
  nameNe: string | null;
  element: (typeof ELEMENTS)[number];
  duration: string;
  durationNe: string | null;
  price: number | null;
  hero: string;
  summary: string;
  summaryNe: string | null;
  whatToExpect: string;
  whatToExpectNe: string;
  relatedProductSlugs: string[];
  position: number;
  seo: SeoState;
}

interface ProductRef {
  id: string;
  slug: string;
}

const lines = (t: string) =>
  t
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

function fromRow(s: Record<string, unknown>): State {
  return {
    slug: String(s.slug),
    name: String(s.name ?? ""),
    nameNe: (s.nameNe as string | null) ?? null,
    element: s.element as State["element"],
    duration: String(s.duration ?? ""),
    durationNe: (s.durationNe as string | null) ?? null,
    price: Number(s.pricePerSession ?? 0),
    hero: (s.hero as string) ?? "",
    summary: String(s.summary ?? ""),
    summaryNe: (s.summaryNe as string | null) ?? null,
    whatToExpect: ((s.whatToExpect as string[]) ?? []).join("\n"),
    whatToExpectNe: ((s.whatToExpectNe as string[] | null) ?? []).join("\n"),
    relatedProductSlugs: (s.relatedProductSlugs as string[]) ?? [],
    position: Number(s.position ?? 0),
    seo: {
      seoTitle: (s.seoTitle as string) ?? "",
      seoDescription: (s.seoDescription as string) ?? "",
      ogImageUrl: (s.ogImageUrl as string) ?? "",
      canonicalUrl: (s.canonicalUrl as string) ?? "",
      noindex: !!s.noindex,
      twitterCard: (s.twitterCard as SeoState["twitterCard"]) ?? "summary_large_image",
    },
  };
}

export default function ServiceEditorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<State | null>(null);
  const [snap, setSnap] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "failed">("loading");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<ProductRef[] | null>(null);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/sysuser/services");
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { services?: Record<string, unknown>[] };
      const row = (j.services ?? []).find((x) => x.slug === slug);
      if (!row) {
        setStatus("missing");
        return;
      }
      const next = fromRow(row);
      setState(next);
      setSnap(JSON.stringify(next));
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  }, [slug]);

  useEffect(() => {
    void load();
    // The picker works in product ids; the service stores slugs.
    fetch("/api/sysuser/products?light=1")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setProducts((j.products ?? []) as ProductRef[]))
      .catch(() => setProducts(null));
  }, [load]);

  // Back keeps the list's search and page (the list page remembers them).
  const [listQuery, setListQuery] = useState("");
  useEffect(() => {
    try {
      setListQuery(sessionStorage.getItem("sk-services-list") ?? "");
    } catch {}
  }, []);

  const dirty = !!state && JSON.stringify(state) !== snap;
  useUnsavedGuard(dirty);

  const back = { href: `/sysuser/services${listQuery ? `?${listQuery}` : ""}`, label: "Services" };

  if (status === "loading") {
    return (
      <div>
        <PageHeader title="Service" back={back} />
        <SkeletonRows rows={6} label="Loading service" />
      </div>
    );
  }
  if (status === "failed") {
    return (
      <div>
        <PageHeader title="Service" back={back} />
        <ErrorState title="Could not load this service" onRetry={() => void load()} />
      </div>
    );
  }
  if (status === "missing" || !state) {
    return (
      <div>
        <PageHeader title="Service" back={back} />
        <ErrorState
          title="This service does not exist"
          description="It may have been deleted or renamed."
          action={<Button variant="secondary" onClick={() => router.push(back.href)}>Back to services</Button>}
        />
      </div>
    );
  }

  const patch = (p: Partial<State>) => setState({ ...state, ...p });

  const save = async () => {
    setError(null);
    setFieldErrors({});
    if (!state.name.trim()) {
      setFieldErrors({ name: "Name is required" });
      setError("Fix the highlighted field and save again.");
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/sysuser/services/${slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: state.slug,
        name: state.name.trim(),
        nameNe: state.nameNe || null,
        element: state.element,
        duration: state.duration,
        durationNe: state.durationNe || null,
        pricePerSession: state.price ?? 0,
        hero: state.hero || null,
        summary: state.summary,
        summaryNe: state.summaryNe || null,
        whatToExpect: lines(state.whatToExpect),
        // [] (not null) so clearing the field sticks; the website then shows English.
        whatToExpectNe: lines(state.whatToExpectNe),
        relatedProductSlugs: state.relatedProductSlugs,
        position: state.position,
        seoTitle: state.seo.seoTitle || null,
        seoDescription: state.seo.seoDescription || null,
        ogImageUrl: state.seo.ogImageUrl || null,
        canonicalUrl: state.seo.canonicalUrl || null,
        noindex: state.seo.noindex,
        twitterCard: state.seo.twitterCard,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await readApiError(res);
      setFieldErrors(err.fields);
      setError(err.message);
      return;
    }
    const saved = { ...state, price: state.price ?? 0 };
    setState(saved);
    setSnap(JSON.stringify(saved));
    toast.success("Service saved");
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete service "${state.name}"?`,
      description: "It disappears from the website. This cannot be undone.",
      variant: "danger",
      confirmLabel: "Delete service",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/services/${slug}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Delete failed", (await readApiError(res, "Try again.")).message);
      return;
    }
    toast.success(`Deleted "${state.name}"`);
    router.push(back.href);
  };

  const bySlug = new Map((products ?? []).map((p) => [p.slug, p.id]));
  const byId = new Map((products ?? []).map((p) => [p.id, p.slug]));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={state.name || "Service"}
        back={back}
        actions={<Menu items={[{ label: "Delete service", danger: true, onSelect: () => void remove() }]} />}
      />

      <div className="space-y-6">
        {error && <Banner tone="error" title={error} />}

        <Card title="Basics">
          <div className="space-y-4">
            <FieldGrid cols={2}>
              <div>
                <BilingualField
                  label="Name"
                  required
                  enValue={state.name}
                  neValue={state.nameNe}
                  onEnChange={(v) => patch({ name: v })}
                  onNeChange={(v) => patch({ nameNe: v })}
                />
                {fieldErrors.name && <p className="mt-1 text-xs text-rakta" role="alert">{fieldErrors.name}</p>}
              </div>
              <Field label="Element">
                <Select
                  value={state.element}
                  onChange={(v) => patch({ element: v as State["element"] })}
                  options={ELEMENTS.map((el) => ({ value: el, label: el[0]!.toUpperCase() + el.slice(1) }))}
                />
              </Field>
            </FieldGrid>
            <FieldGrid cols={2}>
              <BilingualField
                label="Duration"
                enValue={state.duration}
                neValue={state.durationNe}
                onEnChange={(v) => patch({ duration: v })}
                onNeChange={(v) => patch({ durationNe: v })}
                placeholder="60 min"
              />
              <Field label="Price per session" error={fieldErrors.pricePerSession}>
                <MoneyInput value={state.price} onChange={(v) => patch({ price: v })} />
              </Field>
            </FieldGrid>
          </div>
        </Card>

        <Card title="Page content">
          <div className="space-y-4">
            <Field label="Hero image" error={fieldErrors.hero}>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  {state.hero && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={state.hero} alt="" className="h-20 w-32 object-cover" />
                  )}
                  <ImageUploader
                    onUploaded={(url) => patch({ hero: url })}
                    label={state.hero ? "Replace image" : "Upload image"}
                  />
                  {state.hero && (
                    <Button size="sm" variant="secondary" onClick={() => patch({ hero: "" })}>
                      Remove
                    </Button>
                  )}
                </div>
                <TextInput
                  aria-label="Hero image address"
                  value={state.hero}
                  onChange={(e) => patch({ hero: e.target.value })}
                  placeholder="Or paste an image address"
                />
              </div>
            </Field>
            <BilingualField
              label="Summary"
              multiline
              enValue={state.summary}
              neValue={state.summaryNe}
              onEnChange={(v) => patch({ summary: v })}
              onNeChange={(v) => patch({ summaryNe: v })}
            />
            <Field label="What to expect" hint="One point per line.">
              <Textarea rows={5} value={state.whatToExpect} onChange={(e) => patch({ whatToExpect: e.target.value })} />
            </Field>
            <Field label="What to expect (नेपाली)" hint="One point per line. Left empty, the website shows the English points.">
              <Textarea
                rows={5}
                value={state.whatToExpectNe}
                onChange={(e) => patch({ whatToExpectNe: e.target.value })}
              />
            </Field>
            <Field label="Related products" error={fieldErrors.relatedProductSlugs} hint="Shown under the service on the website.">
              {products ? (
                <ProductPicker
                  selectedIds={state.relatedProductSlugs.map((s) => bySlug.get(s)).filter((id): id is string => !!id)}
                  onChange={(ids) =>
                    patch({ relatedProductSlugs: ids.map((id) => byId.get(id)).filter((s): s is string => !!s) })
                  }
                  emptyText="No related products yet."
                />
              ) : (
                <Banner tone="warning" title="Products did not load">
                  Related products are kept as they are. Reload the page to change them.
                </Banner>
              )}
            </Field>
          </div>
        </Card>

        <Card title="Search and social">
          <SeoPanel
            state={state.seo}
            onChange={(seo) => patch({ seo })}
            pathPrefix="/energy"
            slug={state.slug}
            fallbackTitle={state.name}
            fallbackDescription={state.summary}
          />
        </Card>
      </div>

      <div className="mt-6">
        <StickySaveBar
          visible={dirty}
          saving={saving}
          onSave={() => void save()}
          onDiscard={() => {
            setState(JSON.parse(snap) as State);
            setError(null);
            setFieldErrors({});
          }}
        />
      </div>
    </div>
  );
}

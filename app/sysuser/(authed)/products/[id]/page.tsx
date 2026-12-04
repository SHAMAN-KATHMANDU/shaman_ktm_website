"use client";

import { use, useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Star, Trash2, X } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { FieldGrid } from "@/components/ui/section";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { TagInput } from "@/components/ui/tag-input";
import { NumberInput } from "@/components/ui/number-input";
import { MoneyInput } from "@/components/ui/money-input";
import { SlugInput } from "@/components/ui/slug-input";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Menu } from "@/components/ui/menu";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { MarkdownEditor } from "@/components/sysuser/markdown-editor";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { SeoPanel } from "@/components/sysuser/seo-panel";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { createProductDraft } from "@/components/sysuser/new-product";
import {
  type AttributeRow,
  type DimensionsState,
  type Editing,
  type ProductVariationState,
  ELEMENT_SLUGS,
  buildProductPayload,
  editingFromApi,
  emptyDimensions,
} from "@/lib/sysuser/product-editor";
import type { ElementSlug } from "@/lib/api/types";

// Fallback when /api/sysuser/elements fails; the real names and colours come
// from there so renames made on the Elements page reach this editor.
const ELEMENT_FALLBACK: Record<ElementSlug, { name: string; accent: string }> = {
  metal: { name: "Metal", accent: "#a98e52" },
  earth: { name: "Earth", accent: "#8a6f4e" },
  wood: { name: "Wood", accent: "#77603f" },
  plant: { name: "Plant", accent: "#6b8456" },
  water: { name: "Water", accent: "#5f7c82" },
  air: { name: "Air", accent: "#8c99a6" },
};

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
] as const;

const STATUS_HINT = {
  draft: "Hidden from the public site.",
  published: "Live on the public site.",
  archived: "Off the catalogue, kept for history.",
} as const;

const LIST_QUERY_KEY = "sk-products-list";

// Decimal number for measurements: the numeric keypad with a decimal point, no
// stepper (14 cm is not 140 taps) and no float noise.
function DecimalInput({
  value,
  onChange,
  id,
  suffix,
  "aria-label": ariaLabel,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  id?: string;
  suffix?: string;
  "aria-label"?: string;
}) {
  const [draft, setDraft] = useState(value == null ? "" : String(value));
  useEffect(() => {
    // Follow outside changes (discard, reload) but not our own typing ("1." stays "1.").
    if ((draft === "" ? null : Number(draft)) !== value) {
       
      setDraft(value == null ? "" : String(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className="relative">
      <TextInput
        id={id}
        aria-label={ariaLabel}
        inputMode="decimal"
        value={draft}
        onChange={(e) => {
          const [whole, ...frac] = e.target.value.replace(/[^0-9.]/g, "").split(".");
          const raw = frac.length ? `${whole}.${frac.join("")}` : whole;
          setDraft(raw);
          const n = raw === "" ? null : Number(raw);
          onChange(n === null || Number.isFinite(n) ? n : value);
        }}
        className={suffix ? "pr-10" : ""}
      />
      {suffix && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink-soft">
          {suffix}
        </span>
      )}
    </div>
  );
}

// An English field and its Nepali twin in one frame with the same "NE missing"
// badge as BilingualField, for the Markdown and SEO pairs it cannot hold.
function NepaliPair({
  label,
  hasNe,
  children,
}: {
  label: string;
  hasNe: boolean;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden border border-line">
      <div className="flex items-center justify-between gap-2 bg-surface px-3.5 py-2">
        <span className="text-[10.5px] font-bold uppercase tracking-wider text-ink-soft">
          {label}
          <span className="mx-1 font-normal">·</span>EN /{" "}
          <span className="font-devanagari normal-case tracking-normal">नेपाली</span>
        </span>
        {hasNe ? (
          <span className="inline-flex items-center bg-accent-tint px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-deep">
            NE ✓
          </span>
        ) : (
          <span className="inline-flex items-center bg-rakta-tint px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rakta-deep">
            NE missing
          </span>
        )}
      </div>
      <div className="space-y-4 p-3.5">{children}</div>
    </div>
  );
}

export default function ProductEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const pathname = usePathname();
  const isNewParam = useSearchParams().get("new") === "1";
  const toast = useToast();
  const [state, setState] = useState<Editing | null>(null);
  // The state as loaded or last saved: the dirty check, Discard and the stock delta all read it.
  const [base, setBase] = useState<Editing | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [elements, setElements] = useState(ELEMENT_FALLBACK);
  const [loadError, setLoadError] = useState<null | "missing" | "failed">(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [justCreated, setJustCreated] = useState(false);
  const [tab, setTab] = useState("basics");
  const [listHref, setListHref] = useState("/sysuser/products");
  // Once a product is live its address stays put when renamed. The name it
  // had when first seen as published is kept here, so a save cannot move it.
  const [slugFrozen, setSlugFrozen] = useState<{ id: string; name: string } | null>(null);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);

  const dirty = !!state && !!base && JSON.stringify(state) !== JSON.stringify(base);
  useUnsavedGuard(dirty);

  useEffect(() => {
    try {
      const q = sessionStorage.getItem(LIST_QUERY_KEY);
       
      if (q) setListHref(`/sysuser/products?${q}`);
    } catch {}
  }, []);

  const load = useCallback(async () => {
    try {
      const [pr, cr, er, tr] = await Promise.all([
        fetch(`/api/sysuser/products/${id}`),
        fetch("/api/sysuser/categories"),
        fetch("/api/sysuser/elements").catch(() => null),
        fetch("/api/sysuser/products?light=1").catch(() => null),
      ]);
      if (pr.status === 404) {
        setLoadError("missing");
        return;
      }
      if (!pr.ok) throw new Error("product");
      const prod = await pr.json();
      const cats = cr.ok ? await cr.json() : { categories: [] };
      const els = er && er.ok ? await er.json() : null;
      if (els?.elements) {
        const next = { ...ELEMENT_FALLBACK };
        for (const row of els.elements as { slug: string; name?: string; accent?: string }[]) {
          if ((ELEMENT_SLUGS as string[]).includes(row.slug)) {
            const s = row.slug as ElementSlug;
            next[s] = { name: row.name || next[s].name, accent: row.accent || next[s].accent };
          }
        }
        setElements(next);
      }
      const next = editingFromApi(prod.product);
      if (tr && tr.ok) {
        // The catalogue's most used tags, offered as one-tap chips.
        const all = (await tr.json()) as { products?: { tags?: string[] }[] };
        const count = new Map<string, number>();
        for (const p of all.products ?? []) for (const t of p.tags ?? []) count.set(t, (count.get(t) ?? 0) + 1);
        setTagSuggestions([...count].sort((a, b) => b[1] - a[1]).map(([t]) => t));
      }
      setSlugFrozen((prev) =>
        prev && prev.id === id ? prev : next.status !== "draft" ? { id, name: next.name } : null,
      );
      setState(next);
      setBase(next);
      setCategories(cats.categories ?? []);
      setLoadError(null);
    } catch {
      setLoadError("failed");
    }
  }, [id]);

  useEffect(() => {
     
    void load();
  }, [load]);

  if (loadError === "missing") {
    return (
      <div>
        <PageHeader back={{ href: listHref, label: "Products" }} title="Product not found" />
        <ErrorState
          title="Product not found"
          description="It may have been deleted. Go back to the product list."
        />
      </div>
    );
  }
  if (loadError === "failed") {
    return (
      <div>
        <PageHeader back={{ href: listHref, label: "Products" }} title="Product" />
        <ErrorState
          title="Could not load this product"
          onRetry={() => {
            setLoadError(null);
            void load();
          }}
        />
      </div>
    );
  }
  if (!state || !base) {
    return (
      <div>
        <PageHeader back={{ href: listHref, label: "Products" }} title="Product" />
        <SkeletonRows rows={6} label="Loading product" />
      </div>
    );
  }

  const set = (patch: Partial<Editing>) => setState((s) => (s ? { ...s, ...patch } : s));
  const setDim = (patch: Partial<DimensionsState>) =>
    setState((s) => (s ? { ...s, dimensions: { ...s.dimensions, ...patch } } : s));

  // A product that is already live keeps its address when it is renamed; a
  // draft's address follows its name until it is first published.
  const slugSource =
    slugFrozen?.id === id ? slugFrozen.name : base.status === "draft" ? state.name : base.name;

  const save = async () => {
    if (!state.name.trim()) {
      setNameError("Name is required.");
      setTab("basics");
      return;
    }
    setNameError(null);
    setFormError(null);
    setSaving(true);
    let res: Response | null = null;
    try {
      res = await fetch(`/api/sysuser/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildProductPayload(state, base)),
      });
    } catch {}
    if (!res || !res.ok) {
      const j = res ? ((await res.json().catch(() => null)) as { message?: string } | null) : null;
      setSaving(false);
      setFormError(j?.message ?? "The server could not be reached. Your changes are still here; try again.");
      toast.error("Save failed", j?.message ?? "Try again.");
      return;
    }
    // Re-read so new variants get their ids and stock shows the server's truth.
    await load();
    setSaving(false);
    setLastSavedAt(new Date());
    toast.success("Saved", state.name);
    if (isNewParam && !justCreated) {
      setJustCreated(true);
      router.replace(pathname);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete product "${state.name}"?`,
      description:
        "Removes the product with its photos and variants, and takes it out of any bundles or collections. Past orders keep their own copy of the details. A product that has been sold is archived instead.",
      variant: "danger",
      confirmLabel: "Delete product",
    });
    if (!ok) return;
    let res: Response | null = null;
    try {
      res = await fetch(`/api/sysuser/products/${id}`, { method: "DELETE" });
    } catch {}
    if (!res || !res.ok) {
      toast.error("Could not delete", "Nothing was changed. Try again.");
      return;
    }
    const j = (await res.json().catch(() => null)) as { archived?: boolean } | null;
    if (j?.archived) {
      toast.info("Archived instead", "It has sales history, so it was archived, not deleted.");
      await load();
      return;
    }
    toast.success("Deleted", state.name);
    router.push(listHref);
  };

  const addAnother = async () => {
    const newId = await createProductDraft(toast.error);
    if (newId) router.push(`/sysuser/products/${newId}?new=1`);
  };

  // ── photos ──
  const addImage = (url: string) =>
    setState((s) =>
      s
        ? {
            ...s,
            images: [...s.images, { url, alt: null, altNe: null, position: s.images.length, variationSku: null }],
            thumbnailUrl: s.thumbnailUrl || url,
          }
        : s,
    );
  const moveImage = (i: number, dir: -1 | 1) => {
    const next = [...state.images];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set({ images: next });
  };
  const removeImage = (i: number) => {
    const gone = state.images[i];
    const images = state.images.filter((_, idx) => idx !== i);
    // Removing the cover hands the cover to the first remaining photo.
    set({
      images,
      thumbnailUrl: gone.url === state.thumbnailUrl ? (images[0]?.url ?? "") : state.thumbnailUrl,
    });
  };

  // ── variants ──
  const addVariation = () =>
    set({
      variations: [
        ...state.variations,
        {
          id: null,
          sku: state.slug.toUpperCase() + "-" + (state.variations.length + 1),
          price: state.price,
          stock: 0,
          aggregateStock: 0,
          onlineStock: 0,
          attributes: [],
          label: "",
          color: "",
          size: "",
          dimensions: emptyDimensions(),
          mrp: null,
          costPrice: null,
          wholesalePrice: null,
          active: true,
        },
      ],
    });
  const patchVariation = (i: number, patch: Partial<ProductVariationState>) =>
    setState((s) =>
      s ? { ...s, variations: s.variations.map((v, idx) => (idx === i ? { ...v, ...patch } : v)) } : s,
    );
  const patchAttributes = (i: number, fn: (rows: AttributeRow[]) => AttributeRow[]) =>
    setState((s) =>
      s
        ? { ...s, variations: s.variations.map((v, idx) => (idx === i ? { ...v, attributes: fn(v.attributes) } : v)) }
        : s,
    );
  const removeVariation = async (i: number) => {
    const v = state.variations[i];
    if (v.id) {
      const ok = await confirm({
        title: `Remove variant "${v.sku}"?`,
        description:
          "It is removed when you save. A variant that has stock history is retired instead of deleted.",
        variant: "danger",
        confirmLabel: "Remove variant",
      });
      if (!ok) return;
    }
    set({ variations: state.variations.filter((_, idx) => idx !== i) });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: listHref, label: "Products" }}
        title={state.name || "Untitled product"}
        meta={
          <>
            <Badge tone={base.status === "published" ? "success" : "muted"}>{base.status}</Badge>
            <span className="font-mono">/products/{base.slug}</span>
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<ExternalLink size={12} />}
              onClick={() => window.open(`/products/${base.slug}`, "_blank")}
              disabled={base.status !== "published"}
              title={base.status !== "published" ? "Publish the product to open it on the site" : undefined}
            >
              Open on site
            </Button>
            <Menu
              items={[
                { label: "Delete product", icon: <Trash2 size={14} />, danger: true, onSelect: remove },
              ]}
            />
          </>
        }
      />

      {justCreated && !dirty && (
        <Banner
          tone="success"
          title="Product saved"
          action={
            <Button variant="secondary" size="sm" icon={<Plus size={12} />} onClick={addAnother}>
              Add another product
            </Button>
          }
        >
          {base.status === "published" ? "It is live on the site." : "It is saved as a draft. Set Status to Published when it is ready."}
        </Banner>
      )}
      {formError && (
        <Banner tone="error" title="Could not save this product">
          {formError}
        </Banner>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Tabs defaultValue="basics" value={tab} onValueChange={setTab}>
            {/* On phones the strip scrolls; the fade shows there are more tabs. */}
            <div className="relative">
              <TabList>
                <Tab value="basics">Basics</Tab>
                <Tab value="stock">Stock &amp; variants</Tab>
                <Tab value="description">Description</Tab>
                <Tab value="website">Website</Tab>
                <Tab value="more">More</Tab>
              </TabList>
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-bone to-transparent sm:hidden"
              />
            </div>

            <TabPanel value="basics">
              <Card>
                <div className="space-y-5">
                  <div>
                    <BilingualField
                      label="Name"
                      required
                      enValue={state.name}
                      neValue={state.nameNe}
                      onEnChange={(name) => {
                        setNameError(null);
                        set({ name });
                      }}
                      onNeChange={(nameNe) => set({ nameNe })}
                    />
                    {nameError && (
                      <div role="alert" className="mt-1.5 text-xs text-rakta">
                        {nameError}
                      </div>
                    )}
                  </div>

                  <Field
                    label="Photos"
                    hint="The starred photo is the cover on cards and in search. The first upload becomes the cover; reorder with the arrows."
                  >
                    <div className="space-y-2">
                      {state.images.length === 0 && (
                        <div className="border border-dashed border-line p-6 text-center text-xs text-ink-soft">
                          No photos yet. Upload one below.
                        </div>
                      )}
                      {state.images.map((img, i) => {
                        const cover = state.thumbnailUrl === img.url;
                        return (
                          <div
                            key={`${img.url}-${i}`}
                            className="flex flex-wrap items-center gap-3 border border-line bg-bone p-2"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img.url} alt="" className="h-14 w-14 shrink-0 object-cover" />
                            <div className="min-w-[10rem] flex-1">
                              <TextInput
                                value={img.alt ?? ""}
                                placeholder="Alt text (describe the photo)"
                                aria-label={`Alt text for photo ${i + 1}`}
                                onChange={(e) => {
                                  const next = [...state.images];
                                  next[i] = { ...next[i], alt: e.target.value };
                                  set({ images: next });
                                }}
                              />
                              {cover && <div className="mt-1 text-[11px] font-medium text-metal-text">Cover photo</div>}
                            </div>
                            <div className="flex items-center">
                              <IconButton
                                icon={<Star size={14} fill={cover ? "currentColor" : "none"} />}
                                label={cover ? "Cover photo" : "Make cover photo"}
                                aria-pressed={cover}
                                className={cover ? "text-metal-text" : ""}
                                onClick={() => set({ thumbnailUrl: img.url })}
                              />
                              <IconButton
                                icon={<ArrowUp size={14} />}
                                label="Move photo earlier"
                                disabled={i === 0}
                                onClick={() => moveImage(i, -1)}
                              />
                              <IconButton
                                icon={<ArrowDown size={14} />}
                                label="Move photo later"
                                disabled={i === state.images.length - 1}
                                onClick={() => moveImage(i, 1)}
                              />
                              <IconButton
                                icon={<Trash2 size={14} />}
                                label="Remove photo"
                                tone="danger"
                                onClick={() => removeImage(i)}
                              />
                            </div>
                          </div>
                        );
                      })}
                      <ImageUploader onUploaded={addImage} label="+ Upload photos" multiple />
                    </div>
                  </Field>

                  <FieldGrid cols={2}>
                    <Field label="Category" hint="Shown on the product page and /categories/<slug>.">
                      <Select
                        value={state.categoryId}
                        onChange={(v) => set({ categoryId: v })}
                        options={[
                          { value: "", label: "None" },
                          ...categories.map((c) => ({ value: c.id, label: c.name })),
                        ]}
                      />
                    </Field>
                    <Field label="Price" required>
                      <MoneyInput
                        value={state.price}
                        onChange={(v) => set({ price: v ?? 0 })}
                        currency={state.currency}
                      />
                    </Field>
                    <Field label="Compare-at price" hint="Shown struck through when set.">
                      <MoneyInput
                        value={state.compareAtPrice}
                        onChange={(v) => set({ compareAtPrice: v })}
                        currency={state.currency}
                      />
                    </Field>
                    <div className="flex items-end pb-2">
                      <Checkbox
                        checked={!state.priceOnEnquiry}
                        onChange={(v) => set({ priceOnEnquiry: !v })}
                        label="Show the price on the site"
                        description="Unticked: the page says “Price on enquiry” with a WhatsApp button."
                      />
                    </div>
                  </FieldGrid>

                  <Field label="Status" hint={STATUS_HINT[state.status]}>
                    <SegmentedControl
                      aria-label="Status"
                      value={state.status}
                      onChange={(v) => set({ status: v })}
                      options={STATUS_OPTIONS.map((o) => ({ ...o }))}
                    />
                  </Field>

                  <Field label="Elements" hint="The product appears under each ticked element on /products.">
                    <div className="flex flex-wrap gap-2">
                      {ELEMENT_SLUGS.map((slug) => {
                        const on = state.elementSlugs.includes(slug);
                        return (
                          <div
                            key={slug}
                            className="flex min-h-11 items-center border border-line bg-bone px-3"
                            style={{ borderLeftWidth: 4, borderLeftColor: elements[slug].accent }}
                          >
                            <Checkbox
                              checked={on}
                              label={elements[slug].name}
                              onChange={(v) =>
                                set({
                                  elementSlugs: v
                                    ? [...state.elementSlugs, slug]
                                    : state.elementSlugs.filter((x) => x !== slug),
                                })
                              }
                            />
                          </div>
                        );
                      })}
                    </div>
                  </Field>

                  <Field label="Tags" hint="Used by search and filters.">
                    <TagInput value={state.tags} onChange={(v) => set({ tags: v })} suggestions={tagSuggestions} />
                  </Field>

                  <Field
                    label="Slug"
                    hint={
                      base.status === "draft"
                        ? "The web address. It follows the name until the product is published."
                        : "The web address. Changing it breaks links people already have."
                    }
                  >
                    <SlugInput key={id} value={state.slug} source={slugSource} onChange={(v) => set({ slug: v })} />
                  </Field>
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="stock">
              <Card
                title="Variants"
                description="Optional: sizes or finishes with their own SKU, price and stock. Existing stock is managed in Stock."
                actions={
                  <Button size="sm" variant="secondary" icon={<Plus size={12} />} onClick={addVariation}>
                    Add variant
                  </Button>
                }
              >
                {state.variations.length === 0 ? (
                  <div className="border border-dashed border-line p-6 text-center text-xs text-ink-soft">
                    No variants. The product sells as a single item.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {state.variations.map((v, i) => (
                      <div key={v.id ?? `new-${i}`} className="space-y-3 border border-line bg-bone p-3">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_160px_160px]">
                          <Field label="SKU">
                            <TextInput value={v.sku} onChange={(e) => patchVariation(i, { sku: e.target.value })} />
                          </Field>
                          <Field label="Price">
                            <MoneyInput
                              value={v.price}
                              onChange={(val) => patchVariation(i, { price: val ?? 0 })}
                              currency={state.currency}
                            />
                          </Field>
                          {v.id ? (
                            <Field label="Stock">
                              <div className="border border-line bg-surface px-3 py-2 text-xs">
                                <div>
                                  Online: <strong>{v.onlineStock}</strong>
                                  <span className="text-ink-soft"> · all outlets {v.aggregateStock}</span>
                                </div>
                                <Link href="/sysuser/stock" className="text-metal-text hover:underline">
                                  Move or count in Stock
                                </Link>
                              </div>
                            </Field>
                          ) : (
                            <Field label="Opening stock (Online)">
                              <NumberInput
                                value={v.stock}
                                onChange={(val) => patchVariation(i, { stock: val ?? 0 })}
                                min={0}
                              />
                            </Field>
                          )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <Field label="Label">
                            <TextInput
                              value={v.label}
                              placeholder="Small / Antique finish"
                              onChange={(e) => patchVariation(i, { label: e.target.value })}
                            />
                          </Field>
                          <Field label="Color">
                            <TextInput value={v.color} onChange={(e) => patchVariation(i, { color: e.target.value })} />
                          </Field>
                          <Field label="Size">
                            <TextInput value={v.size} onChange={(e) => patchVariation(i, { size: e.target.value })} />
                          </Field>
                        </div>

                        <div className="space-y-2 border-t border-line pt-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                              Attributes
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<Plus size={12} />}
                              onClick={() => patchAttributes(i, (rows) => [...rows, { key: "", value: "" }])}
                            >
                              Add attribute
                            </Button>
                          </div>
                          {v.attributes.length === 0 ? (
                            <div className="text-xs text-ink-soft">
                              None. A key and value such as “finish” and “antique brass”. Rows with an empty key are
                              dropped on save.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {v.attributes.map((row, j) => (
                                <div key={j} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[200px_1fr_auto]">
                                  <TextInput
                                    value={row.key}
                                    placeholder="key"
                                    aria-label="Attribute key"
                                    className="col-span-2 sm:col-span-1"
                                    onChange={(e) =>
                                      patchAttributes(i, (rows) =>
                                        rows.map((r, k) => (k === j ? { ...r, key: e.target.value } : r)),
                                      )
                                    }
                                  />
                                  <TextInput
                                    value={row.value}
                                    placeholder="value"
                                    aria-label="Attribute value"
                                    onChange={(e) =>
                                      patchAttributes(i, (rows) =>
                                        rows.map((r, k) => (k === j ? { ...r, value: e.target.value } : r)),
                                      )
                                    }
                                  />
                                  <IconButton
                                    icon={<X size={14} />}
                                    label="Remove attribute"
                                    onClick={() => patchAttributes(i, (rows) => rows.filter((_, k) => k !== j))}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                          <Checkbox
                            checked={v.active}
                            onChange={(next) => patchVariation(i, { active: next })}
                            label="Active (can be sold)"
                          />
                          <Button variant="danger" size="sm" onClick={() => removeVariation(i)}>
                            Remove variant
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {state.variations.length === 0 && (
              <Card
                title="Stock without variants"
                description="For a product with no variants. Leave blank to not track stock (always available). Products with variants track stock per variant."
              >
                <FieldGrid cols={3}>
                  <Field label="Stock quantity">
                    <NumberInput
                      value={state.stockQuantity}
                      onChange={(v) => set({ stockQuantity: v })}
                      min={0}
                      placeholder="Not tracked"
                    />
                  </Field>
                </FieldGrid>
              </Card>
              )}
            </TabPanel>

            <TabPanel value="description">
              <Card
                title="Description"
                description="Markdown. Use ## How to Use, ## Element Story and ## Care Instructions to fill the product page tabs."
              >
                <NepaliPair label="Description" hasNe={!!state.descriptionNe?.trim()}>
                  <Field label="English">
                    <MarkdownEditor value={state.description} onChange={(v) => set({ description: v })} />
                  </Field>
                  <Field label="नेपाली (Nepali)" hint="Optional. Blank shows the English text.">
                    <MarkdownEditor
                      rows={10}
                      value={state.descriptionNe ?? ""}
                      onChange={(v) => set({ descriptionNe: v || null })}
                      placeholder="Description in Nepali (Markdown)"
                    />
                  </Field>
                </NepaliPair>
              </Card>
            </TabPanel>

            <TabPanel value="website">
              <Card title="On the site">
                <div className="space-y-3">
                  <Checkbox
                    checked={state.isFeatured}
                    onChange={(v) => set({ isFeatured: v })}
                    label="Featured on the homepage"
                    description="Eligible for the curated lineup. The homepage editor still has to pick it."
                  />
                  <Checkbox
                    checked={state.isNewRelease}
                    onChange={(v) => set({ isNewRelease: v })}
                    label="New release"
                    description="Adds a NEW badge on cards across the site."
                  />
                </div>
              </Card>
              <Card title="Search and social">
                <SeoPanel
                  state={state.seo}
                  onChange={(seo) => set({ seo })}
                  pathPrefix="/products"
                  slug={state.slug}
                  fallbackTitle={state.name}
                  fallbackDescription={state.description.slice(0, 160)}
                />
                <div className="mt-6">
                  <NepaliPair
                    label="SEO title and description"
                    hasNe={!!(state.seoTitleNe?.trim() && state.seoDescriptionNe?.trim())}
                  >
                    <div className="text-xs text-ink-soft">
                      The Nepali twins of the English SEO title and description above. Blank falls back to the English
                      text.
                    </div>
                    <Field label="SEO title (नेपाली)">
                      <TextInput
                        value={state.seoTitleNe ?? ""}
                        onChange={(e) => set({ seoTitleNe: e.target.value || null })}
                      />
                    </Field>
                    <Field label="SEO description (नेपाली)">
                      <Textarea
                        rows={3}
                        value={state.seoDescriptionNe ?? ""}
                        onChange={(e) => set({ seoDescriptionNe: e.target.value || null })}
                      />
                    </Field>
                  </NepaliPair>
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="more">
              <Card title="Codes and currency">
                <FieldGrid cols={2}>
                  <Field label="SKU" hint="Optional product-level code. Variants have their own.">
                    <TextInput value={state.sku} onChange={(e) => set({ sku: e.target.value })} />
                  </Field>
                  <Field label="Vendor / supplier ID" hint="Optional internal reference.">
                    <TextInput value={state.vendorId} onChange={(e) => set({ vendorId: e.target.value })} />
                  </Field>
                  <Field label="Currency" hint="Only changes the label. Amounts are not converted.">
                    <SegmentedControl
                      aria-label="Currency"
                      value={state.currency}
                      onChange={(v) => set({ currency: v })}
                      options={["NPR", "USD", "EUR"].map((c) => ({ value: c, label: c }))}
                    />
                  </Field>
                  {(state.legacyImsCode || state.qrPayload) && (
                    <Field label="IMS and QR codes" hint="Set by the reporting system. Kept as they are when you save.">
                      <div className="border border-line bg-surface px-3 py-2 font-mono text-xs">
                        {state.legacyImsCode && <div>IMS {state.legacyImsCode}</div>}
                        {state.qrPayload && <div>QR {state.qrPayload}</div>}
                      </div>
                    </Field>
                  )}
                </FieldGrid>
              </Card>

              <Card title="Wholesale" description="The trade catalogue at /wholesale shows the minimum order and an Enquire button. The wholesale price is never public.">
                <div className="space-y-4">
                  <Checkbox
                    checked={state.wholesaleEnabled}
                    onChange={(v) => set({ wholesaleEnabled: v })}
                    label="List in the wholesale catalogue"
                  />
                  <FieldGrid cols={2}>
                    <Field label="Base wholesale price" hint="Admin and MCP only. Tier discounts are applied on the B2B deal.">
                      <MoneyInput
                        value={state.wholesalePrice}
                        onChange={(v) => set({ wholesalePrice: v })}
                        currency={state.currency}
                      />
                    </Field>
                    <Field label="Minimum order quantity" hint="Blank shows “Minimum on enquiry”.">
                      <NumberInput
                        value={state.moq}
                        onChange={(v) => set({ moq: v })}
                        min={1}
                        placeholder="On enquiry"
                      />
                    </Field>
                  </FieldGrid>
                </div>
              </Card>

              <Card title="Dimensions" description="Shown on the product page. Fill only what applies.">
                <div className="space-y-4">
                  <FieldGrid cols={4}>
                    <Field label="Length">
                      <DecimalInput value={state.dimensions.length} onChange={(v) => setDim({ length: v })} suffix={state.dimensions.unit} />
                    </Field>
                    <Field label="Width">
                      <DecimalInput value={state.dimensions.width} onChange={(v) => setDim({ width: v })} suffix={state.dimensions.unit} />
                    </Field>
                    <Field label="Height">
                      <DecimalInput value={state.dimensions.height} onChange={(v) => setDim({ height: v })} suffix={state.dimensions.unit} />
                    </Field>
                    <Field label="Diameter">
                      <DecimalInput value={state.dimensions.diameter} onChange={(v) => setDim({ diameter: v })} suffix={state.dimensions.unit} />
                    </Field>
                  </FieldGrid>
                  <FieldGrid cols={4}>
                    <Field label="Length unit">
                      <SegmentedControl
                        aria-label="Length unit"
                        value={state.dimensions.unit}
                        onChange={(v) => setDim({ unit: v })}
                        options={[
                          { value: "cm", label: "cm" },
                          { value: "in", label: "in" },
                        ]}
                      />
                    </Field>
                    <Field label="Weight">
                      <DecimalInput value={state.dimensions.weight} onChange={(v) => setDim({ weight: v })} suffix={state.dimensions.weightUnit} />
                    </Field>
                    <Field label="Weight unit">
                      <SegmentedControl
                        aria-label="Weight unit"
                        value={state.dimensions.weightUnit}
                        onChange={(v) => setDim({ weightUnit: v })}
                        options={[
                          { value: "g", label: "g" },
                          { value: "kg", label: "kg" },
                        ]}
                      />
                    </Field>
                  </FieldGrid>
                  <Field label="Note" hint="Free text, e.g. “H 12cm × Ø 14cm, 620g”.">
                    <TextInput value={state.dimensions.note} onChange={(e) => setDim({ note: e.target.value })} />
                  </Field>
                </div>
              </Card>

              <Card
                title="Sound sample"
                description="Optional MP3 or M4A, e.g. a singing bowl struck once. Shows a player on the product page."
              >
                {state.audioUrl ? (
                  <div className="flex items-center gap-3">
                    <audio controls preload="none" src={state.audioUrl} className="min-w-0 flex-1" />
                    <IconButton
                      icon={<Trash2 size={14} />}
                      label="Remove sound sample"
                      tone="danger"
                      onClick={() => set({ audioUrl: "" })}
                    />
                  </div>
                ) : (
                  <ImageUploader
                    onUploaded={(url) => set({ audioUrl: url })}
                    label="+ Upload sound"
                    accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
                  />
                )}
              </Card>
            </TabPanel>
          </Tabs>
        </div>

        {/* right column: live preview */}
        <aside className="hidden space-y-4 lg:block">
          <div className="sticky top-20 space-y-4">
            <Card title="Live preview">
              <div className="overflow-hidden border border-line bg-bone">
                {state.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={state.thumbnailUrl} alt="" className="aspect-square w-full object-cover" />
                ) : (
                  <div className="flex aspect-square items-center justify-center text-xs text-ink-soft">
                    No cover photo
                  </div>
                )}
                <div className="p-3">
                  <div className="font-display text-sm">{state.name || "Untitled"}</div>
                  <div className="mt-1 flex items-baseline gap-2 text-xs">
                    <span className="tabular-nums text-metal-text">
                      {state.priceOnEnquiry ? "Price on enquiry" : `${state.currency} ${state.price.toLocaleString()}`}
                    </span>
                    {state.compareAtPrice && !state.priceOnEnquiry && (
                      <span className="tabular-nums text-ink-soft line-through">
                        {state.currency} {state.compareAtPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {state.isFeatured && <Badge tone="gold">★ Featured</Badge>}
                {state.isNewRelease && <Badge tone="success">NEW</Badge>}
                <Badge tone={state.status === "published" ? "success" : "muted"}>{state.status}</Badge>
              </div>
            </Card>
          </div>
        </aside>
      </div>

      <StickySaveBar
        visible={dirty}
        saving={saving}
        onSave={save}
        onDiscard={() => {
          setState(base);
          setFormError(null);
          setNameError(null);
        }}
        lastSavedAt={lastSavedAt}
      />
    </div>
  );
}

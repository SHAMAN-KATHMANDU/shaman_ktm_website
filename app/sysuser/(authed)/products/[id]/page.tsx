"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Star, Trash2, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { FieldGrid } from "@/components/ui/section";
import { Field, TextInput } from "@/components/ui/field";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TagInput } from "@/components/ui/tag-input";
import { NumberInput } from "@/components/ui/number-input";
import { MoneyInput } from "@/components/ui/money-input";
import { SlugInput } from "@/components/ui/slug-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { MarkdownEditor } from "@/components/sysuser/markdown-editor";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { SeoPanel, type SeoState, emptySeo } from "@/components/sysuser/seo-panel";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ProductDetailsFields, detailsFromApi, detailsToPayload, type DetailsState } from "@/components/sysuser/rebuild/product-details-fields";
import type { ElementSlug } from "@/lib/api/types";

interface ProductImageState {
  url: string;
  alt: string | null;
  altNe: string | null;
  position: number;
  // Which variation this photo belongs to, named by SKU (never by id — see
  // ProductImageSchema). null = a product-gallery photo. Carried through the
  // editor with no control of its own for now: assigning a photo to a
  // variation is a follow-up, but a value set over MCP must survive a save
  // made here, and before this it did not.
  variationSku: string | null;
}

// Every field ProductVariationSchema accepts lives here, whether or not it has
// a control below. The save payload is rebuilt from this state, and
// updateProduct() maps an omitted field to null, so a field missing from this
// interface is a field erased on every ordinary admin save.
// label / color / size / active / attributes have UI; dimensions / mrp /
// costPrice / wholesalePrice are carried through untouched so a value set over
// MCP survives an edit made here.
interface ProductVariationState {
  id: string | null;
  sku: string;
  price: number;
  stock: number;
  aggregateStock: number;
  onlineStock: number;
  attributes: AttributeRow[];
  label: string;
  color: string;
  size: string;
  dimensions: DimensionsState;
  mrp: number | null;
  costPrice: number | null;
  wholesalePrice: number | null;
  active: boolean;
}

// attributes is a Record<string, string> on the wire, but an editable list has
// to keep row identity while a key is being retyped — writing straight to the
// record would collapse two rows into one the moment a key is cleared — so it
// is held as ordered pairs and serialized back on save.
interface AttributeRow {
  key: string;
  value: string;
}

const attributeRows = (
  attrs: Record<string, string> | null | undefined,
): AttributeRow[] =>
  Object.entries(attrs ?? {}).map(([key, value]) => ({
    key,
    value: String(value ?? ""),
  }));

const attributeRecord = (rows: AttributeRow[]): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const row of rows) {
    const key = row.key.trim();
    if (key) out[key] = row.value;
  }
  return out;
};

interface DimensionsState {
  length: number | null;
  width: number | null;
  height: number | null;
  diameter: number | null;
  weight: number | null;
  unit: "cm" | "in";
  weightUnit: "g" | "kg";
  note: string;
}

const emptyDimensions = (): DimensionsState => ({
  length: null,
  width: null,
  height: null,
  diameter: null,
  weight: null,
  unit: "cm",
  weightUnit: "g",
  note: "",
});

// The two halves of the dimensions round-trip, shared by the product-level
// editor and the (UI-less) per-variation carry so both survive a save the same
// way. Normalizing on load is what guarantees the value sent back validates,
// even when the stored Json blob came from somewhere else.
const dimensionsFromApi = (
  d: Partial<DimensionsState> | null | undefined,
): DimensionsState => ({
  length: d?.length ?? null,
  width: d?.width ?? null,
  height: d?.height ?? null,
  diameter: d?.diameter ?? null,
  weight: d?.weight ?? null,
  unit: d?.unit ?? "cm",
  weightUnit: d?.weightUnit ?? "g",
  note: d?.note ?? "",
});

const dimensionsToPayload = (dims: DimensionsState) => {
  const hasDims =
    dims.length != null ||
    dims.width != null ||
    dims.height != null ||
    dims.diameter != null ||
    dims.weight != null ||
    dims.note.trim() !== "";
  if (!hasDims) return null;
  return {
    length: dims.length,
    width: dims.width,
    height: dims.height,
    diameter: dims.diameter,
    weight: dims.weight,
    unit: dims.unit,
    weightUnit: dims.weightUnit,
    note: dims.note.trim() || null,
  };
};

interface Editing {
  slug: string;
  name: string;
  nameNe: string | null;
  description: string;
  descriptionNe: string | null;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  currency: string;
  stockQuantity: number | null;
  dimensions: DimensionsState;
  details?: DetailsState; // unset until loaded; see product-details-fields
  thumbnailUrl: string;
  audioUrl: string;
  vendorId: string;
  elementSlugs: ElementSlug[];
  categoryId: string;
  isFeatured: boolean;
  isNewRelease: boolean;
  priceOnEnquiry: boolean;
  wholesaleEnabled: boolean;
  wholesalePrice: number | null;
  moq: number | null;
  position: number;
  status: "draft" | "published" | "archived";
  publishedAt: string | null;
  tags: string[];
  images: ProductImageState[];
  variations: ProductVariationState[];
  seo: SeoState;
}

const empty: Editing = {
  slug: "",
  name: "",
  nameNe: null,
  description: "",
  descriptionNe: null,
  sku: "",
  price: 0,
  compareAtPrice: null,
  currency: "NPR",
  stockQuantity: null,
  dimensions: emptyDimensions(),
  thumbnailUrl: "",
  audioUrl: "",
  vendorId: "",
  elementSlugs: [],
  categoryId: "",
  isFeatured: false,
  isNewRelease: false,
  priceOnEnquiry: false,
  wholesaleEnabled: false,
  wholesalePrice: null,
  moq: null,
  position: 0,
  status: "published",
  publishedAt: null,
  tags: [],
  images: [],
  variations: [],
  seo: emptySeo(),
};

const ELEMENT_OPTIONS: { value: ElementSlug; label: string; accent: string }[] = [
  { value: "metal", label: "Metal", accent: "#a98e52" },
  { value: "earth", label: "Earth", accent: "#8a6f4e" },
  { value: "wood", label: "Wood", accent: "#77603f" },
  { value: "plant", label: "Plant", accent: "#6b8456" },
  { value: "water", label: "Water", accent: "#5f7c82" },
  { value: "air", label: "Air", accent: "#8c99a6" },
];

function normalizeElementSlugs(p: {
  elementSlugs?: string[];
  elementSlug?: string | null;
}): ElementSlug[] {
  const VALID = new Set<string>([
    "metal",
    "earth",
    "wood",
    "plant",
    "water",
    "air",
  ]);
  const fromArr = (p.elementSlugs ?? []).filter((s): s is ElementSlug =>
    VALID.has(s),
  );
  if (fromArr.length > 0) return fromArr;
  if (p.elementSlug && VALID.has(p.elementSlug))
    return [p.elementSlug as ElementSlug];
  return [];
}

export default function ProductEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<Editing>(empty);
  const [snap, setSnap] = useState<string>("");
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [tab, setTab] = useState("overview");

  const dirty = JSON.stringify(state) !== snap;
  useUnsavedGuard(dirty);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch(`/api/sysuser/products/${id}`).then((r) => r.json()),
      fetch("/api/sysuser/categories").then((r) => r.json()),
    ]).then(([prod, cats]) => {
      if (!alive) return;
      const p = prod.product;
      if (p) {
        const skuByVariationId = new Map<string, string>(
          ((p.variations ?? []) as { id: string; sku: string }[]).map((v) => [
            v.id,
            v.sku,
          ]),
        );
        const next: Editing = {
          slug: p.slug,
          name: p.name,
          nameNe: p.nameNe ?? null,
          description: p.description ?? "",
          descriptionNe: p.descriptionNe ?? null,
          sku: p.sku ?? "",
          price: p.price ?? 0,
          compareAtPrice: p.compareAtPrice ?? null,
          currency: p.currency ?? "NPR",
          stockQuantity: p.stockQuantity ?? null,
          dimensions: dimensionsFromApi(p.dimensions),
          details: detailsFromApi(p),
          thumbnailUrl: p.thumbnailUrl ?? "",
          audioUrl: p.audioUrl ?? "",
          vendorId: p.vendorId ?? "",
          elementSlugs: normalizeElementSlugs(p),
          categoryId: p.categoryId ?? "",
          isFeatured: !!p.isFeatured,
          isNewRelease: !!p.isNewRelease,
          priceOnEnquiry: !!p.priceOnEnquiry,
          wholesaleEnabled: !!p.wholesaleEnabled,
          wholesalePrice: p.wholesalePrice ?? null,
          moq: p.moq ?? null,
          position: p.position ?? 0,
          status: p.status ?? "published",
          publishedAt: p.publishedAt ?? null,
          tags: p.tags ?? [],
          images: (p.images ?? []).map(
            (img: {
              url: string;
              alt: string | null;
              altNe: string | null;
              position: number;
              variationId: string | null;
            }) => ({
              url: img.url,
              alt: img.alt,
              altNe: img.altNe ?? null,
              position: img.position,
              // The API returns the raw row, which carries variationId; the
              // write contract speaks SKU. Resolving here (rather than
              // reading a variationSku that is not on the wire) is what makes
              // the round-trip real instead of silently null.
              variationSku: skuByVariationId.get(img.variationId ?? "") ?? null,
            }),
          ),
          variations: (p.variations ?? []).map(
            (v: {
              id: string;
              sku: string;
              price: number;
              stock: number;
              aggregateStock: number;
              onlineStock: number;
              attributes: Record<string, string>;
              label: string | null;
              color: string | null;
              size: string | null;
              dimensions: Partial<DimensionsState> | null;
              mrp: number | null;
              costPrice: number | null;
              wholesalePrice: number | null;
              active: boolean;
            }) => ({
              id: v.id,
              sku: v.sku,
              price: v.price,
              stock: v.stock,
              aggregateStock: v.aggregateStock,
              onlineStock: v.onlineStock,
              attributes: attributeRows(v.attributes),
              label: v.label ?? "",
              color: v.color ?? "",
              size: v.size ?? "",
              dimensions: dimensionsFromApi(v.dimensions),
              mrp: v.mrp ?? null,
              costPrice: v.costPrice ?? null,
              wholesalePrice: v.wholesalePrice ?? null,
              active: v.active ?? true,
            }),
          ),
          seo: {
            seoTitle: p.seoTitle ?? "",
            seoDescription: p.seoDescription ?? "",
            ogImageUrl: p.ogImageUrl ?? "",
            canonicalUrl: p.canonicalUrl ?? "",
            noindex: !!p.noindex,
            twitterCard: p.twitterCard ?? "summary_large_image",
          },
        };
        setState(next);
        setSnap(JSON.stringify(next));
      }
      setCategories(cats.categories ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const save = async () => {
    setSaving(true);
    const dimensions = dimensionsToPayload(state.dimensions);
    const liveVariationSkus = new Set(state.variations.map((v) => v.sku));
    const body = {
      slug: state.slug,
      name: state.name,
      nameNe: state.nameNe || null,
      description: state.description,
      descriptionNe: state.descriptionNe || null,
      sku: state.sku || null,
      price: state.price,
      compareAtPrice: state.compareAtPrice ?? null,
      currency: state.currency,
      stockQuantity: state.stockQuantity,
      // The value as loaded (or last saved): the server applies only the
      // difference, so orders placed while this form was open aren't erased.
      ...(snap
        ? { stockQuantityBase: (JSON.parse(snap) as Editing).stockQuantity }
        : {}),
      dimensions,
      ...detailsToPayload(state.details),
      thumbnailUrl: state.thumbnailUrl || null,
      audioUrl: state.audioUrl || null,
      vendorId: state.vendorId || null,
      elementSlugs: state.elementSlugs,
      categoryId: state.categoryId || null,
      isFeatured: state.isFeatured,
      isNewRelease: state.isNewRelease,
      priceOnEnquiry: state.priceOnEnquiry,
      wholesaleEnabled: state.wholesaleEnabled,
      wholesalePrice: state.wholesalePrice ?? null,
      moq: state.moq ?? null,
      position: state.position,
      status: state.status,
      publishedAt: state.publishedAt,
      tags: state.tags,
      images: state.images.map((img, idx) => ({
        url: img.url,
        alt: img.alt,
        altNe: img.altNe,
        position: idx,
        // A SKU whose variation this payload no longer contains would be
        // rejected outright (resolveImageVariationIds throws 400), and with no
        // UI to clear it the editor would be stuck unsaveable. Demoting the
        // photo to the gallery instead is not a workaround — it is exactly
        // what the database does on its own: ProductImage.variationId is
        // ON DELETE SET NULL precisely so removing a variation demotes its
        // photos rather than destroying them.
        variationSku:
          img.variationSku && liveVariationSkus.has(img.variationSku)
            ? img.variationSku
            : null,
      })),
      variations: state.variations.map((v) => ({
        id: v.id ?? undefined,
        sku: v.sku,
        price: v.price,
        stock: v.stock,
        attributes: attributeRecord(v.attributes),
        label: v.label.trim() || null,
        color: v.color.trim() || null,
        size: v.size.trim() || null,
        dimensions: dimensionsToPayload(v.dimensions),
        mrp: v.mrp ?? null,
        costPrice: v.costPrice ?? null,
        wholesalePrice: v.wholesalePrice ?? null,
        active: v.active,
      })),
      seoTitle: state.seo.seoTitle || null,
      seoDescription: state.seo.seoDescription || null,
      ogImageUrl: state.seo.ogImageUrl || null,
      canonicalUrl: state.seo.canonicalUrl || null,
      noindex: state.seo.noindex,
      twitterCard: state.seo.twitterCard,
    };
    const res = await fetch(`/api/sysuser/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { message?: string } | null;
      toast.error("Save failed", j?.message ?? "Try again.");
      return;
    }
    setSnap(JSON.stringify(state));
    setLastSavedAt(new Date());
    toast.success("Saved", state.name);
  };

  // ⌘S binding
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, dirty]);

  const remove = async () => {
    const ok = await confirm({
      title: `Delete "${state.name}"?`,
      description:
        "This cannot be undone. Linked bundles and collections will lose this item.",
      variant: "danger",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    await fetch(`/api/sysuser/products/${id}`, { method: "DELETE" });
    toast.success("Deleted");
    router.push("/sysuser/products");
  };

  const addImage = (url: string) => {
    setState((s) => ({
      ...s,
      images: [
        ...s.images,
        {
          url,
          alt: null,
          altNe: null,
          position: s.images.length,
          variationSku: null,
        },
      ],
      thumbnailUrl: s.thumbnailUrl || url,
    }));
  };
  const moveImage = (i: number, dir: -1 | 1) => {
    const next = [...state.images];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setState({ ...state, images: next });
  };
  const removeImage = (i: number) =>
    setState({
      ...state,
      images: state.images.filter((_, idx) => idx !== i),
    });
  const setThumbnail = (url: string) =>
    setState({ ...state, thumbnailUrl: url });

  const setDim = (patch: Partial<DimensionsState>) =>
    setState((s) => ({ ...s, dimensions: { ...s.dimensions, ...patch } }));

  const addVariation = () => {
    setState({
      ...state,
      variations: [
        ...state.variations,
        {
          id: null,
          sku:
            state.slug.toUpperCase() + "-" + (state.variations.length + 1),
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
  };

  const patchVariation = (i: number, patch: Partial<ProductVariationState>) =>
    setState((s) => ({
      ...s,
      variations: s.variations.map((v, idx) =>
        idx === i ? { ...v, ...patch } : v,
      ),
    }));

  const patchAttributes = (
    i: number,
    fn: (rows: AttributeRow[]) => AttributeRow[],
  ) =>
    setState((s) => ({
      ...s,
      variations: s.variations.map((v, idx) =>
        idx === i ? { ...v, attributes: fn(v.attributes) } : v,
      ),
    }));

  if (loading) return <div className="text-ink-soft">Loading…</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        crumbs={[
          { label: "Catalog" },
          { label: "Products", href: "/sysuser/products" },
          { label: state.name || "New" },
        ]}
        title={state.name || "Untitled product"}
        description={state.slug || "—"}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<ExternalLink size={12} />}
              onClick={() =>
                window.open(`/products/${state.slug}`, "_blank")
              }
              disabled={state.status !== "published"}
            >
              Open on site
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={<Trash2 size={12} />}
              onClick={remove}
            >
              Delete
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Tabs defaultValue="overview" value={tab} onValueChange={setTab}>
            <TabList>
              <Tab value="overview">Overview</Tab>
              <Tab value="media">Media</Tab>
              <Tab value="description">Description</Tab>
              <Tab value="pricing">Pricing & Variants</Tab>
              <Tab value="visibility">Visibility</Tab>
              <Tab value="seo">SEO</Tab>
            </TabList>

            <TabPanel value="overview">
              <Card>
                <FieldGrid cols={2}>
                  <BilingualField
                    label="Name"
                    required
                    enValue={state.name}
                    neValue={state.nameNe}
                    onEnChange={(v) => setState({ ...state, name: v })}
                    onNeChange={(v) => setState({ ...state, nameNe: v })}
                  />
                  <Field label="Slug" hint="URL: /products/<slug>">
                    <SlugInput
                      value={state.slug}
                      source={state.name}
                      onChange={(v) => setState({ ...state, slug: v })}
                    />
                  </Field>
                  <Field
                    label="SKU"
                    hint="Optional product-level code. Variants have their own SKUs."
                  >
                    <TextInput
                      value={state.sku}
                      onChange={(e) =>
                        setState({ ...state, sku: e.target.value })
                      }
                    />
                  </Field>
                </FieldGrid>
                <div className="mt-4">
                  <Field
                    label="Elements"
                    hint="Product appears under each matching element chip on /products. Toggle all that apply."
                  >
                    <div className="flex flex-wrap gap-2">
                      {ELEMENT_OPTIONS.map((opt) => {
                        const on = state.elementSlugs.includes(opt.value);
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={on}
                            aria-label={`${opt.label} element — ${on ? "selected" : "not selected"}`}
                            onClick={() =>
                              setState((s) => ({
                                ...s,
                                elementSlugs: on
                                  ? s.elementSlugs.filter((x) => x !== opt.value)
                                  : [...s.elementSlugs, opt.value],
                              }))
                            }
                            className={`border px-3 py-2 text-xs font-medium transition ${
                              on
                                ? "border-metal bg-metal-tint"
                                : "border-line text-ink-soft hover:border-metal/50"
                            }`}
                            style={
                              on
                                ? { borderLeftWidth: 4, borderLeftColor: opt.accent }
                                : undefined
                            }
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                </div>
                <div className="mt-4">
                  <Field
                    label="Category"
                    hint="Product type (e.g. Singing Bowls, Bracelets). Shown on the product page and /categories/<slug>."
                  >
                    <Select
                      value={state.categoryId}
                      onChange={(v) =>
                        setState({ ...state, categoryId: v })
                      }
                      options={[
                        { value: "", label: "— None —" },
                        ...categories.map((c) => ({
                          value: c.id,
                          label: c.name,
                        })),
                      ]}
                      searchable
                    />
                  </Field>
                </div>
                <div className="mt-4">
                  <Field label="Tags" hint="Used by search and filters.">
                    <TagInput
                      value={state.tags}
                      onChange={(v) => setState({ ...state, tags: v })}
                    />
                  </Field>
                </div>
                <div className="mt-4">
                  <Field
                    label="Vendor / supplier ID"
                    hint="Optional internal reference for the source vendor."
                  >
                    <TextInput
                      value={state.vendorId}
                      onChange={(e) =>
                        setState({ ...state, vendorId: e.target.value })
                      }
                    />
                  </Field>
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="media">
              <Card
                title="Images"
                description="The first image is the public thumbnail. Reorder with ↑ / ↓."
              >
                <div className="space-y-2">
                  {state.images.length === 0 && (
                    <div className="border border-dashed border-line p-6 text-center text-xs text-ink-soft">
                      No images yet — upload one to get started.
                    </div>
                  )}
                  {state.images.map((img, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 border border-line bg-bone p-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt=""
                        className="h-14 w-14 object-cover"
                      />
                      <div className="flex-1 space-y-1">
                        <input
                          value={img.alt ?? ""}
                          placeholder="Alt text…"
                          onChange={(e) => {
                            const next = [...state.images];
                            next[i] = { ...next[i], alt: e.target.value };
                            setState({ ...state, images: next });
                          }}
                          className="w-full bg-transparent text-sm focus:outline-none"
                        />
                        <div className="font-mono text-[10px] text-ink-soft">
                          {img.url.split("/").pop()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setThumbnail(img.url)}
                        title="Set as thumbnail"
                        className={`p-1 transition ${
                          state.thumbnailUrl === img.url
                            ? "text-metal-text"
                            : "text-ink-soft hover:text-ink"
                        }`}
                      >
                        <Star
                          size={14}
                          fill={
                            state.thumbnailUrl === img.url
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(i, -1)}
                        className="p-1 text-ink-soft hover:text-ink"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(i, 1)}
                        className="p-1 text-ink-soft hover:text-ink"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="p-1 text-rakta hover:text-rakta-deep"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <ImageUploader
                    onUploaded={addImage}
                    label="+ Upload images"
                    multiple
                  />
                </div>
              </Card>
              <Card
                title="Sound sample"
                description="Optional MP3 or M4A, e.g. a singing bowl struck once and left to ring. Shows a player on the product page."
              >
                {state.audioUrl ? (
                  <div className="flex items-center gap-3">
                    <audio
                      controls
                      preload="none"
                      src={state.audioUrl}
                      className="flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setState({ ...state, audioUrl: "" })}
                      className="p-1 text-rakta hover:text-rakta-deep"
                      aria-label="Remove sound sample"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <ImageUploader
                    onUploaded={(url) => setState({ ...state, audioUrl: url })}
                    label="+ Upload sound"
                    accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
                  />
                )}
              </Card>
            </TabPanel>

            <TabPanel value="description">
              <Card
                title="Description"
                description="Markdown, shown as written on the product page. Material, Dimensions, Element, Care and Finish have their own fields in Details."
              >
                <div className="space-y-6">
                  <MarkdownEditor
                    value={state.description}
                    onChange={(v) => setState({ ...state, description: v })}
                  />
                  <Field label="नेपाली (Nepali)">
                    <textarea
                      rows={8}
                      value={state.descriptionNe ?? ""}
                      onChange={(e) =>
                        setState({ ...state, descriptionNe: e.target.value || null })
                      }
                      placeholder="Description in Nepali (Markdown, optional)"
                      className="w-full border border-line bg-bone px-3 py-2 text-sm outline-none transition focus:border-metal disabled:opacity-50"
                    />
                  </Field>
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="pricing">
              <Card title="Pricing">
                <div className="mb-4">
                  <Switch
                    checked={!state.priceOnEnquiry}
                    onChange={(v) =>
                      setState({ ...state, priceOnEnquiry: !v })
                    }
                    label="Show price on this product"
                    description="Off: hides NPR and shows ‘Price on enquiry’ with a WhatsApp CTA. On (default): public price is visible."
                  />
                </div>
                <FieldGrid cols={3}>
                  <Field label="Price" required>
                    <MoneyInput
                      value={state.price}
                      onChange={(v) =>
                        setState({ ...state, price: v ?? 0 })
                      }
                      currency={state.currency}
                    />
                  </Field>
                  <Field
                    label="Compare-at price"
                    hint="Shown struck-through if set."
                  >
                    <MoneyInput
                      value={state.compareAtPrice}
                      onChange={(v) =>
                        setState({ ...state, compareAtPrice: v })
                      }
                      currency={state.currency}
                    />
                  </Field>
                  <Field label="Currency">
                    <Select
                      value={state.currency}
                      onChange={(v) => setState({ ...state, currency: v })}
                      options={[
                        { value: "NPR", label: "NPR" },
                        { value: "USD", label: "USD" },
                        { value: "EUR", label: "EUR" },
                      ]}
                    />
                  </Field>
                </FieldGrid>
              </Card>

              <Card
                title="Wholesale"
                description="The trade catalogue at /wholesale. It shows the MOQ and an Enquire button — the wholesale price is never rendered publicly, in the feed, or in JSON-LD."
              >
                <div className="mb-4">
                  <Switch
                    checked={state.wholesaleEnabled}
                    onChange={(v) =>
                      setState({ ...state, wholesaleEnabled: v })
                    }
                    label="List in the wholesale catalogue"
                    description="Off (default): retail only. The wholesale section is a curated subset, not the whole catalogue."
                  />
                </div>
                <FieldGrid cols={2}>
                  <Field
                    label="Base wholesale price"
                    hint="Admin and MCP only — never shown to the public. Tier discounts (T1/T2/T3) are applied on the B2B deal, not here."
                  >
                    <MoneyInput
                      value={state.wholesalePrice}
                      onChange={(v) => setState({ ...state, wholesalePrice: v })}
                      currency={state.currency}
                    />
                  </Field>
                  <Field
                    label="Minimum order quantity"
                    hint="Shown on the wholesale card. Blank = 'Minimum on enquiry'."
                  >
                    <NumberInput
                      value={state.moq}
                      onChange={(v) => setState({ ...state, moq: v })}
                      min={1}
                      placeholder="On enquiry"
                    />
                  </Field>
                </FieldGrid>
              </Card>

              <Card
                title="Inventory"
                description="Product-level stock. Leave blank = not tracked (always available). Products with variants track stock per variant below instead."
              >
                <FieldGrid cols={3}>
                  <Field label="Stock quantity" hint="Blank = untracked.">
                    <NumberInput
                      value={state.stockQuantity}
                      onChange={(v) => setState({ ...state, stockQuantity: v })}
                      min={0}
                      placeholder="Untracked"
                    />
                  </Field>
                </FieldGrid>
              </Card>

              <ProductDetailsFields value={state.details} onChange={(details) => setState((s) => ({ ...s, details }))} />

              <Card
                title="Dimensions"
                description="Physical measurements shown on the product page. Fill only what applies."
              >
                <FieldGrid cols={3}>
                  <Field label="Length">
                    <NumberInput
                      value={state.dimensions.length}
                      onChange={(v) => setDim({ length: v })}
                      min={0}
                      step={0.1}
                    />
                  </Field>
                  <Field label="Width">
                    <NumberInput
                      value={state.dimensions.width}
                      onChange={(v) => setDim({ width: v })}
                      min={0}
                      step={0.1}
                    />
                  </Field>
                  <Field label="Height">
                    <NumberInput
                      value={state.dimensions.height}
                      onChange={(v) => setDim({ height: v })}
                      min={0}
                      step={0.1}
                    />
                  </Field>
                  <Field label="Diameter">
                    <NumberInput
                      value={state.dimensions.diameter}
                      onChange={(v) => setDim({ diameter: v })}
                      min={0}
                      step={0.1}
                    />
                  </Field>
                  <Field label="Length unit">
                    <Select
                      value={state.dimensions.unit}
                      onChange={(v) => setDim({ unit: v as "cm" | "in" })}
                      options={[
                        { value: "cm", label: "cm" },
                        { value: "in", label: "in" },
                      ]}
                    />
                  </Field>
                  <div />
                  <Field label="Weight">
                    <NumberInput
                      value={state.dimensions.weight}
                      onChange={(v) => setDim({ weight: v })}
                      min={0}
                      step={0.1}
                    />
                  </Field>
                  <Field label="Weight unit">
                    <Select
                      value={state.dimensions.weightUnit}
                      onChange={(v) => setDim({ weightUnit: v as "g" | "kg" })}
                      options={[
                        { value: "g", label: "g" },
                        { value: "kg", label: "kg" },
                      ]}
                    />
                  </Field>
                </FieldGrid>
                <div className="mt-4">
                  <Field
                    label="Note"
                    hint="Free-form, e.g. “H 12cm × Ø 14cm, 620g”."
                  >
                    <TextInput
                      value={state.dimensions.note}
                      onChange={(e) => setDim({ note: e.target.value })}
                    />
                  </Field>
                </div>
              </Card>

              <Card
                title="Variants"
                description="Optional SKUs with their own price + Online opening stock + attributes. Existing stock is ledger-managed."
                actions={
                  <Button size="sm" variant="secondary" onClick={addVariation}>
                    + Add variant
                  </Button>
                }
              >
                {state.variations.length === 0 ? (
                  <div className="border border-dashed border-line p-6 text-center text-xs text-ink-soft">
                    No variants — the product sells as a single item.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {state.variations.map((v, i) => (
                      <div
                        key={i}
                        className="space-y-3 border border-line bg-bone p-3"
                      >
                        <div className="grid gap-2 md:grid-cols-[1fr_140px_120px_auto]">
                          <Field label="SKU">
                            <TextInput
                              value={v.sku}
                              onChange={(e) =>
                                patchVariation(i, { sku: e.target.value })
                              }
                            />
                          </Field>
                          <Field label="Price">
                            <MoneyInput
                              value={v.price}
                              onChange={(val) =>
                                patchVariation(i, { price: val ?? 0 })
                              }
                              currency={state.currency}
                            />
                          </Field>
                          {v.id ? (
                            <Field label="Stock (read-only)">
                              <div className="border border-line bg-surface px-3 py-2 text-xs">
                                <div>Online: <strong>{v.onlineStock}</strong></div>
                                <div className="text-ink-soft">All pools: {v.aggregateStock}</div>
                              </div>
                            </Field>
                          ) : (
                            <Field label="Online opening stock">
                              <NumberInput
                                value={v.stock}
                                onChange={(val) =>
                                  patchVariation(i, { stock: val ?? 0 })
                                }
                                min={0}
                              />
                            </Field>
                          )}
                          <div className="flex items-end">
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() =>
                                setState({
                                  ...state,
                                  variations: state.variations.filter(
                                    (_, idx) => idx !== i,
                                  ),
                                })
                              }
                            >
                              Remove
                            </Button>
                          </div>
                        </div>

                        <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
                          <Field label="Label">
                            <TextInput
                              value={v.label}
                              placeholder="Small / Antique finish"
                              onChange={(e) =>
                                patchVariation(i, { label: e.target.value })
                              }
                            />
                          </Field>
                          <Field label="Color">
                            <TextInput
                              value={v.color}
                              onChange={(e) =>
                                patchVariation(i, { color: e.target.value })
                              }
                            />
                          </Field>
                          <Field label="Size">
                            <TextInput
                              value={v.size}
                              onChange={(e) =>
                                patchVariation(i, { size: e.target.value })
                              }
                            />
                          </Field>
                          <div className="flex items-end pb-2.5">
                            <Checkbox
                              checked={v.active}
                              onChange={(next) =>
                                patchVariation(i, { active: next })
                              }
                              label="Active"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-line pt-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
                              Attributes
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                patchAttributes(i, (rows) => [
                                  ...rows,
                                  { key: "", value: "" },
                                ])
                              }
                            >
                              + Add attribute
                            </Button>
                          </div>
                          {v.attributes.length === 0 ? (
                            <div className="text-xs text-ink-soft">
                              None yet — a key/value pair such as “finish” /
                              “antique brass”. Rows with an empty key are
                              dropped on save.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {v.attributes.map((row, j) => (
                                <div
                                  key={j}
                                  className="grid gap-2 md:grid-cols-[200px_1fr_auto]"
                                >
                                  <TextInput
                                    value={row.key}
                                    placeholder="key"
                                    onChange={(e) =>
                                      patchAttributes(i, (rows) =>
                                        rows.map((r, k) =>
                                          k === j
                                            ? { ...r, key: e.target.value }
                                            : r,
                                        ),
                                      )
                                    }
                                  />
                                  <TextInput
                                    value={row.value}
                                    placeholder="value"
                                    onChange={(e) =>
                                      patchAttributes(i, (rows) =>
                                        rows.map((r, k) =>
                                          k === j
                                            ? { ...r, value: e.target.value }
                                            : r,
                                        ),
                                      )
                                    }
                                  />
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      patchAttributes(i, (rows) =>
                                        rows.filter((_, k) => k !== j),
                                      )
                                    }
                                  >
                                    Remove
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </TabPanel>

            <TabPanel value="visibility">
              <Card title="Status">
                <Field label="Publish state">
                  <RadioGroup
                    variant="card"
                    cols={3}
                    value={state.status}
                    onChange={(v) => setState({ ...state, status: v })}
                    options={[
                      {
                        value: "draft",
                        label: "Draft",
                        description: "Hidden from the public site.",
                      },
                      {
                        value: "published",
                        label: "Published",
                        description: "Live on the public site.",
                      },
                      {
                        value: "archived",
                        label: "Archived",
                        description: "Off-catalog, kept for history.",
                      },
                    ]}
                  />
                </Field>
              </Card>

              <Card title="Homepage curation">
                <div className="space-y-3">
                  <Switch
                    checked={state.isFeatured}
                    onChange={(v) =>
                      setState({ ...state, isFeatured: v })
                    }
                    label="Featured on homepage"
                    description="Eligible for the curated 'New releases' lineup. The homepage editor still has to pick it."
                  />
                  <Switch
                    checked={state.isNewRelease}
                    onChange={(v) =>
                      setState({ ...state, isNewRelease: v })
                    }
                    label="New release"
                    description="Adds a 'NEW' badge on cards across the site."
                  />
                </div>
              </Card>
            </TabPanel>

            <TabPanel value="seo">
              <Card title="Search & social">
                <SeoPanel
                  state={state.seo}
                  onChange={(seo) => setState({ ...state, seo })}
                  pathPrefix="/products"
                  slug={state.slug}
                  fallbackTitle={state.name}
                  fallbackDescription={state.description.slice(0, 160)}
                />
              </Card>
            </TabPanel>
          </Tabs>
        </div>

        {/* right column — live preview */}
        <aside className="hidden space-y-4 lg:block">
          <div className="sticky top-20 space-y-4">
            <Card title="Live preview">
              <div className="overflow-hidden border border-line bg-bone">
                {state.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={state.thumbnailUrl}
                    alt=""
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-square items-center justify-center text-xs text-ink-soft">
                    No thumbnail
                  </div>
                )}
                <div className="p-3">
                  <div className="font-display text-sm">
                    {state.name || "Untitled"}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2 text-xs">
                    <span className="text-metal-text tabular-nums">
                      {state.currency} {state.price.toLocaleString()}
                    </span>
                    {state.compareAtPrice && (
                      <span className="text-ink-soft line-through tabular-nums">
                        {state.currency}{" "}
                        {state.compareAtPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {state.isFeatured && <Badge tone="gold">★ Featured</Badge>}
                {state.isNewRelease && <Badge tone="success">NEW</Badge>}
                <Badge
                  tone={state.status === "published" ? "success" : "muted"}
                >
                  {state.status}
                </Badge>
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
          if (snap) setState(JSON.parse(snap));
        }}
        lastSavedAt={lastSavedAt}
      />
    </div>
  );
}

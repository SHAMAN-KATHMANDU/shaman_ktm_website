"use client";

// WP-04: editor for the new homepage blocks (product wall, signature pieces,
// three magazine blocks, four material panels, stories). Self-contained: it
// loads the stored config, and saves through PUT /api/sysuser/homepage (same
// role rules as the rest of the page). The PUT keeps any field a body leaves
// out, but this save also sends the stored older fields back unchanged so the
// schema's defaults never reset them.

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { ProductPicker } from "@/components/sysuser/product-picker";
import { CurationPicker } from "@/components/sysuser/curation-picker";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { Select } from "@/components/ui/select";
import { MATERIAL_FAMILIES } from "@/lib/catalogue/filters";

interface Magazine {
  imageUrl: string;
  heading: string;
  headingNe: string;
  text: string;
  textNe: string;
  source: "collection" | "products";
  collectionSlug: string;
  productIds: string[];
}
interface Panel {
  family: string;
  imageUrl: string;
  heading: string;
  headingNe: string;
  text: string;
  textNe: string;
}
interface State {
  wall: string[];
  signature: string[];
  magazines: Magazine[];
  panels: Panel[];
  stories: string[];
}

const BLOCKS = [
  { name: "Block A · statues and wood", fallback: "ganesha-wooden-statues" },
  { name: "Block B · home objects", fallback: "the-furniture-room" },
  { name: "Block C · jewellery", fallback: "gem-rings" },
];
const FAMILY_OPTIONS = [
  { value: "", label: "— none —" },
  ...MATERIAL_FAMILIES.map((f) => ({ value: f, label: f })),
];

const s = (v: unknown) => (typeof v === "string" ? v : "");

export function HomepageV2Editor() {
  const [state, setState] = useState<State | null>(null);
  const [collections, setCollections] = useState<{ slug: string; title: string }[]>([]);
  const [posts, setPosts] = useState<{ slug: string; title: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/sysuser/homepage").then((r) => r.json()),
      fetch("/api/sysuser/collections").then((r) => r.json()),
      fetch("/api/sysuser/blog/posts").then((r) => r.json()),
    ]).then(([h, c, p]) => {
      const d = h.homepage ?? {};
      setState({
        wall: d.wallProductIds ?? [],
        signature: d.signatureProductIds ?? [],
        magazines: BLOCKS.map((_, i) => {
          const b = d.magazineBlocks?.[i] ?? {};
          const picked: string[] = b.productIds ?? [];
          return {
            imageUrl: s(b.imageUrl), heading: s(b.heading), headingNe: s(b.headingNe),
            text: s(b.text), textNe: s(b.textNe),
            source: picked.length ? "products" : "collection",
            collectionSlug: s(b.collectionSlug), productIds: picked,
          };
        }),
        panels: Array.from({ length: 4 }, (_, i) => {
          const b = d.materialPanels?.[i] ?? {};
          return {
            family: s(b.family), imageUrl: s(b.imageUrl), heading: s(b.heading),
            headingNe: s(b.headingNe), text: s(b.text), textNe: s(b.textNe),
          };
        }),
        stories: d.storySlugs ?? [],
      });
      setCollections(c.collections ?? []);
      setPosts(p.posts ?? []);
    });
  }, []);

  if (!state) return <div className="text-ink-soft">Loading homepage blocks…</div>;

  const set = (patch: Partial<State>) => setState({ ...state, ...patch });
  const setMag = (i: number, patch: Partial<Magazine>) =>
    set({ magazines: state.magazines.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const setPanel = (i: number, patch: Partial<Panel>) =>
    set({ panels: state.panels.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  const signatureBad = state.signature.length !== 0 && state.signature.length !== 8;
  const storiesBad = state.stories.length > 2;
  const nul = (v: string) => v.trim() || null;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      // Fresh copy of the stored older fields, so they go back unchanged.
      const fresh = await fetch("/api/sysuser/homepage").then((r) => r.json());
      const magazineBlocks = state.magazines.map((m) => ({
        imageUrl: nul(m.imageUrl), heading: nul(m.heading), headingNe: nul(m.headingNe),
        text: nul(m.text), textNe: nul(m.textNe),
        collectionSlug: m.source === "collection" ? nul(m.collectionSlug) : null,
        productIds: m.source === "products" ? m.productIds.slice(0, 4) : null,
      }));
      const anyMag = magazineBlocks.some((m) => Object.values(m).some((v) => v));
      const res = await fetch("/api/sysuser/homepage", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(fresh.homepage ?? {}),
          wallProductIds: state.wall,
          signatureProductIds: state.signature,
          magazineBlocks: anyMag ? magazineBlocks : [],
          materialPanels: state.panels
            .filter((p) => p.family)
            .map((p) => ({
              family: p.family, imageUrl: nul(p.imageUrl), heading: nul(p.heading),
              headingNe: nul(p.headingNe), text: nul(p.text), textNe: nul(p.textNe),
            })),
          storySlugs: state.stories.slice(0, 2),
        }),
      });
      const j = (await res.json().catch(() => null)) as { message?: string } | null;
      setMsg(res.ok ? { ok: true, text: "Saved. The homepage updates within a minute." } : { ok: false, text: j?.message ?? "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const collectionOptions = [
    { value: "", label: "— block default —" },
    ...collections.map((c) => ({ value: c.slug, label: `${c.title} (${c.slug})` })),
  ];

  return (
    <div className="space-y-8" data-testid="homepage-v2-editor">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Homepage blocks</h2>
        <Button onClick={save} disabled={saving || signatureBad || storiesBad}>
          {saving ? "Saving…" : "Save homepage blocks"}
        </Button>
      </div>
      {msg && (
        <div
          role="status"
          className={`border p-3 text-sm ${msg.ok ? "border-accent/40 bg-accent-tint text-accent-deep" : "border-rakta/40 bg-rakta-tint text-rakta"}`}
        >
          {msg.text}
        </div>
      )}
      <p className="text-xs text-ink-soft">
        Anything left empty here falls back: the wall is the shop&rsquo;s first 12 pieces, the signature list the next 8,
        magazine blocks come from their collection, material panels use the drafted copy, stories are the latest two.
        The page shows 3 pieces in each magazine block; the new-arrivals and gifts rails show 6 (the 6 newest, and the
        first 6 of the gifts collection).
      </p>

      <section className="space-y-3 border border-line bg-bone p-4">
        <h3 className="font-display text-xl">Product wall (top of the page)</h3>
        <p className="text-xs text-ink-soft">8 to 12 pieces, in this order. Each links to its product.</p>
        <ProductPicker max={12} selectedIds={state.wall} onChange={(wall) => set({ wall })} emptyText="Nothing picked: the shop's first 12 pieces." />
      </section>

      <section className="space-y-3 border border-line bg-bone p-4">
        <h3 className="font-display text-xl">Signature pieces (dark band)</h3>
        <p className="text-xs text-ink-soft">Exactly 8, or none to use the 8 after the wall.</p>
        {signatureBad && (
          <div role="alert" className="border border-rakta/40 bg-rakta-tint p-2 text-xs text-rakta">
            {state.signature.length} picked. Pick exactly 8, or clear them all.
          </div>
        )}
        <ProductPicker max={8} selectedIds={state.signature} onChange={(signature) => set({ signature })} emptyText="Nothing picked: the 8 after the wall." />
      </section>

      {BLOCKS.map((b, i) => {
        const m = state.magazines[i];
        return (
          <section key={b.name} className="space-y-3 border border-line bg-bone p-4">
            <h3 className="font-display text-xl">{b.name}</h3>
            <Field label="Photograph" hint="Empty = the collection's cover, else the first piece's photo.">
              <div className="flex flex-col gap-2">
                <TextInput value={m.imageUrl} onChange={(e) => setMag(i, { imageUrl: e.target.value })} />
                <ImageUploader onUploaded={(url) => setMag(i, { imageUrl: url })} />
              </div>
            </Field>
            <BilingualField label="Heading" enValue={m.heading} neValue={m.headingNe} onEnChange={(v) => setMag(i, { heading: v })} onNeChange={(v) => setMag(i, { headingNe: v ?? "" })} hint="Empty = the drafted heading." />
            <BilingualField label="Text" multiline enValue={m.text} neValue={m.textNe} onEnChange={(v) => setMag(i, { text: v })} onNeChange={(v) => setMag(i, { textNe: v ?? "" })} hint="Two or three sentences. Empty = the drafted text." />
            <Field label="Pieces come from">
              <Select
                value={m.source}
                onChange={(v) => setMag(i, { source: v as Magazine["source"] })}
                options={[{ value: "collection", label: "A collection (next 3 pieces)" }, { value: "products", label: "Picked products (the first 3 show)" }]}
              />
            </Field>
            {m.source === "collection" ? (
              <Field label="Collection" hint={`Empty = ${b.fallback}.`}>
                <Select searchable value={m.collectionSlug} onChange={(v) => setMag(i, { collectionSlug: v })} options={collectionOptions} placeholder="— block default —" />
              </Field>
            ) : (
              <ProductPicker max={4} selectedIds={m.productIds} onChange={(productIds) => setMag(i, { productIds })} emptyText="Pick up to 4 products; the page shows the first 3." />
            )}
          </section>
        );
      })}

      <section className="space-y-3 border border-line bg-bone p-4">
        <h3 className="font-display text-xl">Material stories</h3>
        <p className="text-xs text-ink-soft">
          Up to four panels, each linking to the shop filtered by that material. Leave all four empty for the drafted
          four: wood, brass and metal, shell and pearl, bamboo and rope.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {state.panels.map((p, i) => (
            <div key={i} className="space-y-3 border border-line bg-cream p-3">
              <span className="text-xs uppercase tracking-wider text-ink-soft">Panel {i + 1}</span>
              <Field label="Material">
                <Select value={p.family} onChange={(v) => setPanel(i, { family: v })} options={FAMILY_OPTIONS} placeholder="— none —" />
              </Field>
              <Field label="Photograph" hint="Empty = a piece of that material.">
                <div className="flex flex-col gap-2">
                  <TextInput value={p.imageUrl} onChange={(e) => setPanel(i, { imageUrl: e.target.value })} />
                  <ImageUploader onUploaded={(url) => setPanel(i, { imageUrl: url })} />
                </div>
              </Field>
              <BilingualField label="Heading" enValue={p.heading} neValue={p.headingNe} onEnChange={(v) => setPanel(i, { heading: v })} onNeChange={(v) => setPanel(i, { headingNe: v ?? "" })} />
              <BilingualField label="Text" multiline enValue={p.text} neValue={p.textNe} onEnChange={(v) => setPanel(i, { text: v })} onNeChange={(v) => setPanel(i, { textNe: v ?? "" })} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 border border-line bg-bone p-4">
        <h3 className="font-display text-xl">Stories</h3>
        <p className="text-xs text-ink-soft">Up to 2. Empty = the latest two.</p>
        {storiesBad && (
          <div role="alert" className="border border-rakta/40 bg-rakta-tint p-2 text-xs text-rakta">
            Pick at most 2 stories.
          </div>
        )}
        <CurationPicker
          items={posts.map((p) => ({ id: p.slug, label: p.title, hint: p.slug }))}
          selectedIds={state.stories}
          onChange={(stories) => set({ stories })}
          searchPlaceholder="Search stories…"
        />
      </section>
    </div>
  );
}

"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { FieldGrid } from "@/components/ui/section";
import { Field, TextInput } from "@/components/ui/field";
import { Tabs, TabList, Tab, TabPanel } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { TagInput } from "@/components/ui/tag-input";
import { NumberInput } from "@/components/ui/number-input";
import { SlugInput } from "@/components/ui/slug-input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banner } from "@/components/ui/banner";
import { Menu } from "@/components/ui/menu";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { DateTimeInput } from "@/components/ui/datetime-input";
import { BilingualMarkdownEditor } from "@/components/sysuser/markdown-editor";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { SeoPanel, type SeoState, emptySeo } from "@/components/sysuser/seo-panel";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { normalizeVideoEmbedUrl } from "@/lib/markdown";
import { apiErrorMessage } from "@/lib/sysuser/api-error";
import { BilingualField } from "@/components/sysuser/bilingual-field";

interface Editing {
  slug: string;
  title: string;
  titleNe: string | null;
  excerpt: string;
  excerptNe: string | null;
  bodyMarkdown: string;
  bodyMarkdownNe: string | null;
  heroImageUrl: string;
  heroVideoEmbedUrl: string;
  authorName: string;
  categorySlug: string;
  tags: string[];
  isFeatured: boolean;
  status: "draft" | "published";
  publishedAt: string | null;
  readingMinutes: number;
  seo: SeoState;
}

// Same key the posts list writes, so "Blog" goes back to the same filters.
const LIST_QUERY_KEY = "sk-blog-list";

function fromServer(p: Record<string, unknown>): Editing {
  const s = (k: string) => (p[k] as string | null | undefined) ?? "";
  return {
    slug: s("slug"),
    title: s("title"),
    titleNe: (p.titleNe as string | null) ?? null,
    excerpt: s("excerpt"),
    excerptNe: (p.excerptNe as string | null) ?? null,
    bodyMarkdown: s("bodyMarkdown"),
    bodyMarkdownNe: (p.bodyMarkdownNe as string | null) ?? null,
    heroImageUrl: s("heroImageUrl"),
    heroVideoEmbedUrl: s("heroVideoEmbedUrl"),
    authorName: s("authorName") || "Shaman Kathmandu",
    categorySlug: s("categorySlug"),
    tags: (p.tags as string[] | undefined) ?? [],
    isFeatured: !!p.isFeatured,
    status: p.status === "published" ? "published" : "draft",
    publishedAt: (p.publishedAt as string | null) ?? null,
    readingMinutes: (p.readingMinutes as number | undefined) ?? 3,
    seo: {
      seoTitle: s("seoTitle"),
      seoDescription: s("seoDescription"),
      ogImageUrl: s("ogImageUrl"),
      canonicalUrl: s("canonicalUrl"),
      noindex: !!p.noindex,
      twitterCard: p.twitterCard === "summary" ? "summary" : "summary_large_image",
    },
  };
}

export default function BlogEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<Editing>(() => ({ ...fromServer({}), seo: emptySeo() }));
  const [base, setBase] = useState<Editing | null>(null);
  const [categories, setCategories] = useState<{ slug: string; name: string }[]>([]);
  const [knownTags, setKnownTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<"failed" | "missing" | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const dirty = base !== null && JSON.stringify(state) !== JSON.stringify(base);
  useUnsavedGuard(dirty);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [pr, cr, tr] = await Promise.all([
        fetch(`/api/sysuser/blog/posts/${id}`),
        fetch("/api/sysuser/blog/categories"),
        fetch("/api/sysuser/blog/tags"),
      ]);
      if (pr.status === 404) {
        setLoadError("missing");
        return;
      }
      if (!pr.ok) throw new Error("post");
      const next = fromServer(((await pr.json()) as { post: Record<string, unknown> }).post);
      setState(next);
      setBase(next);
      setCategories(cr.ok ? (((await cr.json()) as { categories?: { slug: string; name: string }[] }).categories ?? []) : []);
      setKnownTags(tr.ok ? (((await tr.json()) as { tags?: { name: string }[] }).tags ?? []).map((t) => t.name) : []);
    } catch {
      setLoadError("failed");
    } finally {
      setLoading(false);
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  const patch = (p: Partial<Editing>) => setState((s) => ({ ...s, ...p }));

  const videoEmbed = state.heroVideoEmbedUrl ? normalizeVideoEmbedUrl(state.heroVideoEmbedUrl) : null;
  const videoError = state.heroVideoEmbedUrl && !videoEmbed ? "Use a YouTube or Vimeo address." : undefined;

  const save = async () => {
    if (!state.title.trim()) return setFormError("Give the post a title before saving.");
    if (!state.slug) return setFormError("The address (slug) cannot be empty. Open the Story tab and fill it in.");
    if (videoError) return setFormError("Fix the featured video address in the Hero & video tab: use a YouTube or Vimeo link.");
    setSaving(true);
    setFormError(null);
    const body = {
      slug: state.slug,
      title: state.title,
      titleNe: state.titleNe ?? null,
      excerpt: state.excerpt,
      excerptNe: state.excerptNe ?? null,
      bodyMarkdown: state.bodyMarkdown,
      bodyMarkdownNe: state.bodyMarkdownNe ?? null,
      heroImageUrl: state.heroImageUrl || null,
      heroVideoEmbedUrl: state.heroVideoEmbedUrl || null,
      authorName: state.authorName,
      categorySlug: state.categorySlug || null,
      tags: state.tags,
      isFeatured: state.isFeatured,
      status: state.status,
      // Publishing stamps the moment once; the server's value then comes back into the form.
      publishedAt: state.status === "published" ? state.publishedAt || new Date().toISOString() : state.publishedAt,
      readingMinutes: state.readingMinutes,
      seoTitle: state.seo.seoTitle || null,
      seoDescription: state.seo.seoDescription || null,
      ogImageUrl: state.seo.ogImageUrl || null,
      canonicalUrl: state.seo.canonicalUrl || null,
      noindex: state.seo.noindex,
      twitterCard: state.seo.twitterCard,
    };
    const res = await fetch(`/api/sysuser/blog/posts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      setFormError(await apiErrorMessage(res, "Save failed. Try again."));
      return;
    }
    const saved = fromServer(((await res.json()) as { post: Record<string, unknown> }).post);
    const wasStatus = base?.status;
    setState(saved);
    setBase(saved);
    setLastSavedAt(new Date());
    toast.success(
      saved.status === "published" && wasStatus !== "published"
        ? "Published"
        : saved.status === "draft" && wasStatus === "published"
          ? "Unpublished"
          : "Saved",
      saved.title,
    );
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete post "${base?.title ?? state.title}"?`,
      description: "This cannot be undone. To hide it instead, set it to Draft.",
      variant: "danger",
      confirmLabel: "Delete post",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/blog/posts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete the post", await apiErrorMessage(res, "Try again."));
      return;
    }
    toast.success("Post deleted", base?.title);
    router.push(listHref());
  };

  const listHref = () => {
    let qs = "";
    try {
      qs = sessionStorage.getItem(LIST_QUERY_KEY) ?? "";
    } catch {}
    return qs ? `/sysuser/blog?${qs}` : "/sysuser/blog";
  };

  if (loading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading post">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <SkeletonRows rows={4} label="Loading post" />
      </div>
    );
  }

  if (loadError || !base) {
    return (
      <div className="space-y-4">
        <PageHeader title="Blog post" back={{ href: listHref(), label: "Blog" }} />
        <ErrorState
          title={loadError === "missing" ? "This post no longer exists" : "Could not load this post"}
          description={loadError === "missing" ? "It may have been deleted. Go back to the list." : undefined}
          onRetry={loadError === "missing" ? undefined : load}
        />
      </div>
    );
  }

  const live = base.status === "published";

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: listHref(), label: "Blog" }}
        title={base.title || "Untitled post"}
        meta={
          <>
            <Badge tone={live ? "success" : "muted"}>{base.status}</Badge>
            <span className="font-mono">/stories/{base.slug}</span>
          </>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<ExternalLink size={12} />}
              disabled={!live}
              title={live ? undefined : "Publish the post to see it on the site"}
              onClick={() => window.open(`/stories/${base.slug}`, "_blank")}
            >
              Open on site
            </Button>
            <Menu items={[{ label: "Delete post…", danger: true, onSelect: remove }]} />
          </>
        }
      />

      {formError && (
        <Banner tone="error" title="Could not save">
          {formError}
        </Banner>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <FieldGrid cols={2}>
              <Field label="Status">
                <SegmentedControl
                  aria-label="Status"
                  value={state.status}
                  onChange={(status) => patch({ status })}
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "published", label: "Published" },
                  ]}
                />
              </Field>
              <Field label="Published at" hint="Empty uses the moment you save it as Published.">
                {/* DateTimeInput's own row does not wrap; let it wrap here so it never overflows a phone or the card. */}
                <div className="[&>div]:flex-wrap [&_input]:min-w-[12rem]">
                  <DateTimeInput value={state.publishedAt} onChange={(publishedAt) => patch({ publishedAt })} />
                </div>
              </Field>
            </FieldGrid>
          </Card>

          <Tabs defaultValue="story">
            <TabList>
              <Tab value="story">Story</Tab>
              <Tab value="hero">Hero & video</Tab>
              <Tab value="meta">Details</Tab>
              <Tab value="seo">SEO</Tab>
            </TabList>

            <TabPanel value="story">
              <Card>
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-2">
                    <BilingualField
                      label="Title"
                      required
                      enValue={state.title}
                      neValue={state.titleNe}
                      onEnChange={(v) => patch({ title: v })}
                      onNeChange={(v) => patch({ titleNe: v })}
                    />
                    <Field
                      label="Address (slug)"
                      hint={
                        live
                          ? "This post is live. Changing the address breaks links people already have."
                          : "The web address: /stories/<address>. It follows the title until you publish."
                      }
                    >
                      {/* A live post keeps its address when retitled: the link source stays its saved title; the key remounts the field after a save so it restarts unlinked from the new title. */}
                      <SlugInput
                        key={lastSavedAt?.getTime() ?? 0}
                        value={state.slug}
                        source={base.status === "draft" ? state.title : base.title}
                        onChange={(v) => patch({ slug: v })}
                      />
                    </Field>
                  </div>
                  <BilingualField
                    label="Excerpt"
                    multiline
                    enValue={state.excerpt}
                    neValue={state.excerptNe}
                    onEnChange={(v) => patch({ excerpt: v })}
                    onNeChange={(v) => patch({ excerptNe: v })}
                    placeholder="Shown on cards and previews."
                  />
                </div>
              </Card>

              <Card title="Body" description="Markdown. Use ▶ Video on the toolbar to embed YouTube or Vimeo.">
                <BilingualMarkdownEditor
                  en={state.bodyMarkdown}
                  ne={state.bodyMarkdownNe}
                  onEnChange={(v) => patch({ bodyMarkdown: v })}
                  onNeChange={(v) => patch({ bodyMarkdownNe: v })}
                />
              </Card>
            </TabPanel>

            <TabPanel value="hero">
              <Card title="Hero image">
                <Field label="Image address" hint="Falls back to the brand banner if empty.">
                  <div className="flex flex-wrap items-center gap-2">
                    <TextInput
                      value={state.heroImageUrl}
                      onChange={(e) => patch({ heroImageUrl: e.target.value })}
                      placeholder="https://media.…"
                      className="min-w-0 flex-1"
                    />
                    <ImageUploader onUploaded={(url) => patch({ heroImageUrl: url })} label="Upload" />
                  </div>
                </Field>
                {state.heroImageUrl && (
                  <div className="mt-3 space-y-2">
                    <div className="overflow-hidden border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={state.heroImageUrl} alt="" className="aspect-[3/2] w-full object-cover" />
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => patch({ heroImageUrl: "" })}>
                      Remove image
                    </Button>
                  </div>
                )}
              </Card>

              <Card
                title="Featured video"
                description="Plays on the home page in the featured story slot, replacing the hero image."
              >
                <Field label="YouTube or Vimeo address" error={videoError}>
                  <TextInput
                    value={state.heroVideoEmbedUrl}
                    onChange={(e) => patch({ heroVideoEmbedUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=…"
                  />
                </Field>
                {videoEmbed && (
                  <div className="mt-3 overflow-hidden border border-line">
                    <iframe src={videoEmbed} title="Featured video preview" className="aspect-video w-full" allowFullScreen />
                  </div>
                )}
              </Card>
            </TabPanel>

            <TabPanel value="meta">
              <Card>
                <FieldGrid cols={3}>
                  <Field label="Author">
                    <TextInput value={state.authorName} onChange={(e) => patch({ authorName: e.target.value })} />
                  </Field>
                  <Field label="Category">
                    <Select
                      value={state.categorySlug}
                      onChange={(v) => patch({ categorySlug: v })}
                      options={[
                        { value: "", label: "None" },
                        ...categories.map((c) => ({ value: c.slug, label: c.name })),
                      ]}
                    />
                  </Field>
                  <Field label="Reading minutes">
                    <NumberInput
                      value={state.readingMinutes}
                      onChange={(v) => patch({ readingMinutes: v ?? 1 })}
                      min={1}
                    />
                  </Field>
                </FieldGrid>
                <div className="mt-4">
                  <Field label="Tags" hint="Tap an existing tag to add it, so spelling stays the same.">
                    <TagInput value={state.tags} onChange={(tags) => patch({ tags })} suggestions={knownTags} />
                  </Field>
                </div>
              </Card>

              <Card title="Home page">
                <Checkbox
                  checked={state.isFeatured}
                  onChange={(isFeatured) => patch({ isFeatured })}
                  label="Feature this post"
                  description="Puts it first when the home page picks stories automatically. A story chosen by hand in the Homepage editor shows either way."
                />
              </Card>
            </TabPanel>

            <TabPanel value="seo">
              <Card title="Search & social">
                <SeoPanel
                  state={state.seo}
                  onChange={(seo) => patch({ seo })}
                  pathPrefix="/stories"
                  slug={state.slug}
                  fallbackTitle={state.title}
                  fallbackDescription={state.excerpt}
                />
              </Card>
            </TabPanel>
          </Tabs>
        </div>

        <aside className="hidden space-y-4 lg:block">
          <div className="sticky top-20 space-y-4">
            <Card title="Live preview">
              <div className="overflow-hidden border border-line bg-bone">
                {videoEmbed ? (
                  <iframe src={videoEmbed} title="Featured video preview" className="aspect-video w-full" allowFullScreen />
                ) : state.heroImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={state.heroImageUrl} alt="" className="aspect-[3/2] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[3/2] items-center justify-center text-xs text-ink-soft">No hero</div>
                )}
                <div className="p-3">
                  <div className="font-display text-sm">{state.title || "Untitled"}</div>
                  <div className="mt-1 line-clamp-2 text-xs text-ink-soft">{state.excerpt || "—"}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                {state.isFeatured && <Badge tone="gold">★ Featured</Badge>}
                <Badge tone={state.status === "published" ? "success" : "muted"}>{state.status}</Badge>
                <Badge tone="neutral">{state.readingMinutes} min</Badge>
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
        }}
        lastSavedAt={lastSavedAt}
      />
    </div>
  );
}

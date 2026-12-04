"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";
import { Menu } from "@/components/ui/menu";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { SlugInput } from "@/components/ui/slug-input";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { BilingualMarkdownEditor } from "@/components/sysuser/markdown-editor";
import { SeoPanel, type SeoState, emptySeo } from "@/components/sysuser/seo-panel";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { confirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { apiErrorMessage } from "@/lib/sysuser/api-error";

interface State {
  slug: string;
  title: string;
  titleNe: string | null;
  bodyMarkdown: string;
  bodyMarkdownNe: string | null;
  seo: SeoState;
}

// Same key the pages list writes, so "Pages" goes back to the same search.
const LIST_QUERY_KEY = "sk-pages-list";

function fromServer(p: Record<string, unknown>): State {
  const s = (k: string) => (p[k] as string | null | undefined) ?? "";
  return {
    slug: s("slug"),
    title: s("title"),
    titleNe: (p.titleNe as string | null) ?? null,
    bodyMarkdown: s("bodyMarkdown"),
    bodyMarkdownNe: (p.bodyMarkdownNe as string | null) ?? null,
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

export default function PageEditorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<State>({ ...fromServer({}), seo: emptySeo() });
  const [base, setBase] = useState<State | null>(null);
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
      const res = await fetch(`/api/sysuser/pages/${slug}`);
      if (res.status === 404) {
        setLoadError("missing");
        return;
      }
      if (!res.ok) throw new Error("page");
      const next = fromServer(((await res.json()) as { page: Record<string, unknown> }).page);
      setState(next);
      setBase(next);
    } catch {
      setLoadError("failed");
    } finally {
      setLoading(false);
    }
  }, [slug]);
  useEffect(() => {
    void load();
  }, [load]);

  const listHref = () => {
    let qs = "";
    try {
      qs = sessionStorage.getItem(LIST_QUERY_KEY) ?? "";
    } catch {}
    return qs ? `/sysuser/pages?${qs}` : "/sysuser/pages";
  };

  const patch = (p: Partial<State>) => setState((s) => ({ ...s, ...p }));

  const save = async () => {
    if (!state.title.trim()) return setFormError("Give the page a title before saving.");
    if (!state.slug) return setFormError("The address cannot be empty.");
    setSaving(true);
    setFormError(null);
    const res = await fetch(`/api/sysuser/pages/${slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: state.slug,
        title: state.title,
        titleNe: state.titleNe || null,
        bodyMarkdown: state.bodyMarkdown,
        bodyMarkdownNe: state.bodyMarkdownNe || null,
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
      setFormError(await apiErrorMessage(res, "Save failed. Try again."));
      return;
    }
    const saved = fromServer(((await res.json()) as { page: Record<string, unknown> }).page);
    setState(saved);
    setBase(saved);
    setLastSavedAt(new Date());
    toast.success("Page saved", saved.title);
    // The editor's address is the page's address: follow it when it changed.
    if (saved.slug !== slug) router.replace(`/sysuser/pages/${saved.slug}`);
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete page "${base?.title ?? state.title}"?`,
      description: "The address stops working. This cannot be undone.",
      variant: "danger",
      confirmLabel: "Delete page",
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/pages/${slug}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Could not delete the page", await apiErrorMessage(res, "Try again."));
      return;
    }
    toast.success("Page deleted", base?.title);
    router.push(listHref());
  };

  if (loading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading page">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-9 w-2/3" />
        <SkeletonRows rows={4} label="Loading page" />
      </div>
    );
  }

  if (loadError || !base) {
    return (
      <div className="space-y-4">
        <PageHeader title="Page" back={{ href: listHref(), label: "Pages" }} />
        <ErrorState
          title={loadError === "missing" ? "This page no longer exists" : "Could not load this page"}
          description={loadError === "missing" ? "It may have been deleted. Go back to the list." : undefined}
          onRetry={loadError === "missing" ? undefined : load}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: listHref(), label: "Pages" }}
        title={base.title || "Untitled page"}
        meta={<span className="font-mono">/pages/{base.slug}</span>}
        actions={
          <>
            <Button
              variant="secondary"
              icon={<ExternalLink size={12} />}
              onClick={() => window.open(`/pages/${base.slug}`, "_blank")}
            >
              Open on site
            </Button>
            <Menu items={[{ label: "Delete page…", danger: true, onSelect: remove }]} />
          </>
        }
      />

      {formError && (
        <Banner tone="error" title="Could not save">
          {formError}
        </Banner>
      )}

      <Card title="Page">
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
            <Field label="Address (slug)" hint="The page is at /pages/<address>. Changing it breaks links people already have.">
              {/* Pages are always live, so the address never follows a retitle. The key remounts the field after a save, so it restarts unlinked from the new title. */}
              <SlugInput key={lastSavedAt?.getTime() ?? 0} value={state.slug} source={base.title} onChange={(v) => patch({ slug: v })} />
            </Field>
          </div>
          <BilingualMarkdownEditor
            en={state.bodyMarkdown}
            ne={state.bodyMarkdownNe}
            onEnChange={(v) => patch({ bodyMarkdown: v })}
            onNeChange={(v) => patch({ bodyMarkdownNe: v })}
          />
        </div>
      </Card>

      <Card title="Search & social">
        <SeoPanel
          state={state.seo}
          onChange={(seo) => patch({ seo })}
          pathPrefix="/pages"
          slug={state.slug}
          fallbackTitle={state.title}
          fallbackDescription=""
        />
      </Card>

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

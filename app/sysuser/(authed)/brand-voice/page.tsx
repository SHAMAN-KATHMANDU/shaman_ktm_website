"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { MarkdownEditor } from "@/components/sysuser/markdown-editor";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { useToast } from "@/components/ui/toast";

interface BrandVoice {
  version: number;
  updatedAt: string | null;
  updatedBy: string | null;
  markdown: string;
  isDefault: boolean;
}

export default function BrandVoicePage() {
  const toast = useToast();
  const [doc, setDoc] = useState<BrandVoice | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  useEffect(() => {
    fetch("/api/sysuser/brand-voice")
      .then((r) => r.json())
      .then((j) => {
        setDoc(j.brandVoice);
        setText(j.brandVoice.markdown);
      })
      .catch(() => toast.error("Could not load the brand voice"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = doc ? text !== doc.markdown : false;
  useUnsavedGuard(dirty);

  const save = useCallback(async () => {
    setSaving(true);
    const res = await fetch("/api/sysuser/brand-voice", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markdown: text }),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error("Save failed");
      return;
    }
    const j = await res.json();
    setDoc(j.brandVoice);
    setSavedAt(new Date());
    toast.success(
      `Brand voice saved as version ${j.brandVoice.version}`,
      "AI connections read it with get_brand_voice.",
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, saving, save]);

  if (!doc) return <div className="text-ink-soft">Loading…</div>;

  return (
    <div className="space-y-6">
      <PageHeader
        crumbs={[{ label: "Site" }, { label: "Brand voice" }]}
        title="Brand voice"
        description="How every product, collection, page and blog text is written. AI connections call get_brand_voice and follow this guide."
        actions={
          <Button onClick={save} loading={saving} disabled={!dirty}>
            Save
          </Button>
        }
      />

      <Card title="Version">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-soft">Version</dt>
            <dd className="font-medium">{doc.version}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Last saved</dt>
            <dd className="font-medium">
              {doc.updatedAt
                ? new Date(doc.updatedAt).toLocaleString()
                : "Not saved yet (built-in text)"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Saved by</dt>
            <dd className="font-medium">{doc.updatedBy ?? "—"}</dd>
          </div>
        </dl>
      </Card>

      <Card title="Guide" description="Markdown. Saving raises the version by one.">
        <MarkdownEditor value={text} onChange={setText} rows={32} splitPreview />
      </Card>

      <StickySaveBar
        visible={dirty}
        saving={saving}
        onSave={save}
        onDiscard={() => setText(doc.markdown)}
        lastSavedAt={savedAt}
      />
    </div>
  );
}

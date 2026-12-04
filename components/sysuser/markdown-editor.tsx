"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { renderMarkdown } from "@/lib/markdown";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { ImageUploader } from "@/components/sysuser/image-uploader";

interface Props {
  value: string;
  onChange: (next: string) => void;
  rows?: number;
  placeholder?: string;
  /** When true, render the preview side-by-side rather than tabbed. */
  splitPreview?: boolean;
}

/**
 * Plain-textarea markdown editor with a thin toolbar that wraps selected
 * text in inline marks or inserts block directives. Pairs with the project's
 * lib/markdown.ts which understands :::video[URL]::: blocks and YouTube/
 * Vimeo iframes.
 */
export function MarkdownEditor({
  value,
  onChange,
  rows = 18,
  placeholder,
  splitPreview = false,
}: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<"edit" | "preview" | "split">(
    splitPreview ? "split" : "edit",
  );

  // Keep mode in sync if the parent flips splitPreview.
  useEffect(() => {
    if (splitPreview && mode === "edit") setMode("split");
    if (!splitPreview && mode === "split") setMode("edit");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splitPreview]);

  const previewHtml = useMemo(() => renderMarkdown(value), [value]);

  const replaceSelection = (
    transform: (selected: string) => string,
    fallback?: string,
  ) => {
    const ta = ref.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const before = value.slice(0, start);
    const selection = value.slice(start, end);
    const after = value.slice(end);
    const replacement = transform(selection || fallback || "");
    const next = `${before}${replacement}${after}`;
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      const cursor = before.length + replacement.length;
      ta.setSelectionRange(cursor, cursor);
    });
  };

  const insertVideo = async () => {
    const url = await askPrompt({
      title: "Embed video",
      label: "YouTube or Vimeo URL",
      placeholder: "https://www.youtube.com/watch?v=…",
    });
    if (!url) return;
    replaceSelection(() => `\n\n:::video[${url.trim()}]:::\n\n`);
  };

  const insertLink = async () => {
    const href = await askPrompt({
      title: "Add link",
      label: "Where should it go?",
      description: "A page on this site such as /pages/about, or a full address such as https://…",
      placeholder: "/pages/about or https://…",
      confirmLabel: "Add link",
      validate: (v) => (v ? null : "Enter an address"),
    });
    if (!href) return;
    replaceSelection((s) => `[${s || "link text"}](${href})`);
  };

  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const openImage = () => {
    setImageUrl("");
    setImageAlt("");
    setImageOpen(true);
  };
  const insertImage = () => {
    if (!imageUrl.trim()) return;
    // Brackets and parentheses would end the image syntax early.
    const url = imageUrl.trim().replace(/\(/g, "%28").replace(/\)/g, "%29");
    const alt = imageAlt.replace(/[[\]]/g, "");
    setImageOpen(false);
    replaceSelection(() => `\n\n![${alt}](${url})\n\n`);
  };

  const editor = (
    <Textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={
        placeholder ?? "Write in Markdown. Use ▶ Video to embed YouTube/Vimeo."
      }
      className="font-mono"
    />
  );

  const preview = (
    <div
      className="prose-admin min-h-[200px] border border-line bg-bone p-4 text-sm"
      dangerouslySetInnerHTML={{ __html: previewHtml }}
    />
  );

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <ToolbarBtn label="Bold" onClick={() => replaceSelection((s) => `**${s || "bold"}**`)}>
          B
        </ToolbarBtn>
        <ToolbarBtn label="Italic" onClick={() => replaceSelection((s) => `_${s || "italic"}_`)}>
          I
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 1"
          onClick={() => replaceSelection((s) => `\n\n# ${s || "Heading"}\n\n`)}
        >
          H1
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 2"
          onClick={() => replaceSelection((s) => `\n\n## ${s || "Heading"}\n\n`)}
        >
          H2
        </ToolbarBtn>
        <ToolbarBtn
          label="Heading 3"
          onClick={() => replaceSelection((s) => `\n\n### ${s || "Heading"}\n\n`)}
        >
          H3
        </ToolbarBtn>
        <ToolbarBtn
          label="Bulleted list"
          onClick={() =>
            replaceSelection((s) =>
              s
                ? s.split("\n").map((line) => `- ${line}`).join("\n")
                : "- Item one\n- Item two",
            )
          }
        >
          • List
        </ToolbarBtn>
        <ToolbarBtn label="Quote" onClick={() => replaceSelection((s) => `> ${s || "Quote"}`)}>
          “ Quote
        </ToolbarBtn>
        <ToolbarBtn label="Add link" onClick={insertLink}>
          Link
        </ToolbarBtn>
        <ToolbarBtn label="Insert image" onClick={openImage}>
          Image
        </ToolbarBtn>
        <ToolbarBtn label="Embed video" onClick={insertVideo}>
          ▶ Video
        </ToolbarBtn>
        <div className="ml-auto">
          <SegmentedControl
            size="sm"
            aria-label="Editor view"
            value={mode}
            onChange={setMode}
            options={[
              { value: "edit", label: "Write" },
              { value: "split", label: "Split" },
              { value: "preview", label: "Preview" },
            ]}
          />
        </div>
      </div>

      {mode === "edit" && editor}
      {mode === "preview" && preview}
      {mode === "split" && (
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          {editor}
          {preview}
        </div>
      )}

      <Drawer
        open={imageOpen}
        onOpenChange={setImageOpen}
        title="Insert image"
        description="Upload a photo or pick one from the library."
        footer={
          <>
            <Button variant="secondary" onClick={() => setImageOpen(false)}>
              Cancel
            </Button>
            <Button onClick={insertImage} disabled={!imageUrl.trim()}>
              Insert image
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <ImageUploader onUploaded={setImageUrl} />
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="max-h-48 w-full border border-line object-contain" />
          )}
          <Field label="Image address" hint="Filled in by Upload or the library. You can also paste an address.">
            <TextInput
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://media.shamankathmandu.com/…"
            />
          </Field>
          <Field label="Description for screen readers" hint="Leave empty for a purely decorative image.">
            <TextInput value={imageAlt} onChange={(e) => setImageAlt(e.target.value)} />
          </Field>
        </div>
      </Drawer>
    </div>
  );
}

/**
 * English and Nepali bodies in one place: a switch above one full editor, so
 * the Nepali text gets the same toolbar and preview as the English.
 */
export function BilingualMarkdownEditor({
  en,
  ne,
  onEnChange,
  onNeChange,
  rows,
}: {
  en: string;
  ne: string | null;
  onEnChange: (next: string) => void;
  onNeChange: (next: string | null) => void;
  rows?: number;
}) {
  const [lang, setLang] = useState<"en" | "ne">("en");
  return (
    <div className="space-y-3">
      <SegmentedControl
        aria-label="Body language"
        value={lang}
        onChange={setLang}
        options={[
          { value: "en", label: "English" },
          { value: "ne", label: ne?.trim() ? "नेपाली" : "नेपाली (missing)" },
        ]}
      />
      {lang === "en" ? (
        <MarkdownEditor key="en" value={en} onChange={onEnChange} rows={rows} />
      ) : (
        <MarkdownEditor
          key="ne"
          value={ne ?? ""}
          onChange={(v) => onNeChange(v || null)}
          rows={rows}
          placeholder="Body in Nepali (Markdown, optional). Leave empty to show the English."
        />
      )}
    </div>
  );
}

function ToolbarBtn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="min-h-8 border border-line px-2 py-1 transition hover:bg-cream pointer-coarse:min-h-11 pointer-coarse:px-3"
    >
      {children}
    </button>
  );
}

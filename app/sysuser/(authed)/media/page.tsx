"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Film, ImageIcon, Music, Sparkles } from "lucide-react";
import { ImageUploader } from "@/components/sysuser/image-uploader";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Field, Textarea, TextInput } from "@/components/ui/field";
import { ListToolbar } from "@/components/ui/list-toolbar";
import { Menu } from "@/components/ui/menu";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useListState, useScrollRestore } from "@/components/ui/use-list-state";

interface Row {
  id: string;
  key: string;
  url: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  createdAt: string;
}

const TYPES = [
  { value: "", label: "All" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
  { value: "audio", label: "Audio" },
] as const;

// Photos, videos and the MP3/M4A sound samples products use.
const UPLOAD_ACCEPT = "image/*,video/*,audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a";

const PAGE_SIZE = 60;

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const fileName = (key: string) => key.split("/").pop() ?? key;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function MediaPage() {
  return (
    <Suspense fallback={null}>
      <MediaLibrary />
    </Suspense>
  );
}

function MediaLibrary() {
  const toast = useToast();
  const { state, set, clear, isFiltered } = useListState({ q: "", type: "", page: "1" });
  const page = Math.max(1, Number(state.page) || 1);

  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<Row | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFailed(false);
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (state.q) params.set("q", state.q);
    if (state.type) params.set("mime", state.type);
    fetch(`/api/sysuser/media?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((j) => {
        if (cancelled) return;
        setRows(j.media ?? []);
        setTotal(j.meta?.total ?? 0);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, state.q, state.type, reloadKey]);

  useScrollRestore(!loading);

  // An empty page past the end (last file deleted, stale link): go to the last page.
  useEffect(() => {
    if (!loading && !failed && rows.length === 0 && page > 1) {
      set({ page: String(Math.max(1, Math.ceil(total / PAGE_SIZE))) }, { resetPage: false });
    }
  }, [loading, failed, rows.length, page, total, set]);

  const reload = useCallback(() => setReloadKey((n) => n + 1), []);

  // One toast per batch, not one per file.
  const uploadedCount = useRef(0);
  const uploadedTimer = useRef<number | null>(null);
  const onUploaded = () => {
    uploadedCount.current += 1;
    if (uploadedTimer.current) window.clearTimeout(uploadedTimer.current);
    uploadedTimer.current = window.setTimeout(() => {
      const n = uploadedCount.current;
      uploadedCount.current = 0;
      toast.success(n === 1 ? "File uploaded" : `${n} files uploaded`);
      if (page !== 1) set({ page: "1" });
      reload();
    }, 500);
  };

  const cleanupOrphans = async () => {
    const ok = await confirm({
      title: "Clean up broken files?",
      description:
        "Checks the newest 500 files and deletes the library entries whose file is missing from storage (they show as broken thumbnails after a failed upload).",
      variant: "danger",
      confirmLabel: "Clean up",
    });
    if (!ok) return;
    setCleaning(true);
    try {
      const res = await fetch("/api/sysuser/media/cleanup", { method: "POST" });
      const j = (await res.json().catch(() => ({}))) as { removed?: number; scanned?: number };
      if (!res.ok) {
        toast.error("Clean up failed", "Nothing was removed. Try again.");
        return;
      }
      toast.success(
        j.removed
          ? `Removed ${j.removed} broken ${j.removed === 1 ? "entry" : "entries"}`
          : `Checked the newest ${j.scanned ?? 0} files: all look fine`,
      );
      reload();
    } finally {
      setCleaning(false);
    }
  };

  const remove = async (row: Row) => {
    const inUploads = row.key.startsWith("uploads/");
    const ok = await confirm({
      title: `Delete ${fileName(row.key)}?`,
      description: inUploads
        ? "Removes the file from storage for good. Anything still using it will show a broken image."
        : "Removes it from this library. The file itself stays in shared storage, so a page that links to it keeps working.",
      variant: "danger",
      confirmLabel: `Delete ${fileName(row.key)}`,
    });
    if (!ok) return;
    const res = await fetch(`/api/sysuser/media/${row.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error(`Could not delete ${fileName(row.key)}`, "Nothing was removed. Try again.");
      return;
    }
    toast.success(`Deleted ${fileName(row.key)}`);
    if (selected?.id === row.id) setSelected(null);
    reload();
  };

  const copyUrl = async (row: Row) => {
    if (!(await copyText(row.url))) {
      toast.error("Could not copy", "Select the address in the file panel and copy it by hand.");
      return;
    }
    setCopiedId(row.id);
    setTimeout(() => setCopiedId((c) => (c === row.id ? null : c)), 1200);
  };

  const uploader = (
    <ImageUploader
      primary
      compact
      library={false}
      dropAnywhere
      accept={UPLOAD_ACCEPT}
      label="Upload files"
      multiple
      onUploaded={onUploaded}
    />
  );

  return (
    <div>
      <PageHeader
        title="Photos & files"
        actions={
          <>
            <Menu
              items={[
                {
                  label: cleaning ? "Cleaning up…" : "Clean up broken files",
                  icon: <Sparkles size={14} />,
                  disabled: cleaning,
                  onSelect: () => void cleanupOrphans(),
                },
              ]}
            />
            {uploader}
          </>
        }
      />

      <ListToolbar
        search={
          <SearchInput
            value={state.q}
            onChange={(q) => set({ q })}
            placeholder="Search by file name or alt text…"
          />
        }
        end={
          <SegmentedControl
            aria-label="File type"
            value={state.type}
            onChange={(type) => set({ type })}
            options={TYPES.map((t) => ({ value: t.value, label: t.label }))}
          />
        }
        count={loading || (total === 0 && !isFiltered) ? undefined : `${total} ${total === 1 ? "file" : "files"}`}
        onClear={isFiltered ? clear : null}
      />

      {failed ? (
        <ErrorState title="Could not load the files" onRetry={reload} />
      ) : loading && rows.length === 0 ? (
        <div
          role="status"
          aria-label="Loading files"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <Skeleton key={i} className="aspect-square border border-line" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        isFiltered ? (
          <EmptyState
            icon={<ImageIcon size={20} />}
            title="No files match"
            description="Try another word or file type, or use Clear filters above."
          />
        ) : (
          <EmptyState
            icon={<ImageIcon size={20} />}
            title="No files yet"
            description="Photos, videos and sound samples you upload appear here, and in every Pick from library."
            action={
              <ImageUploader
                compact
                library={false}
                accept={UPLOAD_ACCEPT}
                label="Upload the first files"
                multiple
                onUploaded={onUploaded}
              />
            }
          />
        )
      ) : (
        <>
          <ul
            aria-label="Files"
            aria-busy={loading || undefined}
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
          >
            {rows.map((m) => (
              <li key={m.id} className="overflow-hidden border border-line bg-bone transition hover:border-metal">
                <button
                  type="button"
                  onClick={() => setSelected(m)}
                  className="block w-full text-left"
                  aria-label={`Open ${fileName(m.key)}`}
                >
                  {m.mime.startsWith("image/") ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.url} alt={m.alt ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
                  ) : m.mime.startsWith("video/") ? (
                    <div className="relative">
                      <video src={m.url} className="aspect-square w-full object-cover" muted playsInline preload="metadata" />
                      <Film size={16} aria-hidden className="absolute bottom-1.5 left-1.5 text-bone drop-shadow" />
                    </div>
                  ) : (
                    <div className="flex aspect-square w-full flex-col items-center justify-center gap-1 bg-surface p-3 text-xs text-ink-soft">
                      <Music size={18} aria-hidden />
                      {m.mime}
                    </div>
                  )}
                  <div className="px-2 pt-2 text-[11px]">
                    <div className="truncate text-ink">{fileName(m.key)}</div>
                    <div className="flex items-center justify-between tabular-nums text-ink-soft">
                      <span>{formatBytes(m.bytes)}</span>
                      {m.width && m.height ? (
                        <span>
                          {m.width}×{m.height}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
                <div className="p-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void copyUrl(m)}
                    icon={copiedId === m.id ? <Check size={12} /> : <Copy size={12} />}
                    className="w-full justify-start text-metal-text"
                  >
                    {copiedId === m.id ? "Copied" : "Copy address"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          {total > PAGE_SIZE && (
            <div className="mt-4">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={(p) => set({ page: String(p) }, { resetPage: false })}
              />
            </div>
          )}
        </>
      )}

      {selected && (
        <DetailDrawer
          row={selected}
          onClose={() => setSelected(null)}
          onSaved={(next) => {
            setRows((rs) => rs.map((r) => (r.id === next.id ? next : r)));
            setSelected(next);
          }}
          onDelete={() => void remove(selected)}
        />
      )}
    </div>
  );
}

function DetailDrawer({
  row,
  onClose,
  onSaved,
  onDelete,
}: {
  row: Row;
  onClose: () => void;
  onSaved: (next: Row) => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  const [alt, setAlt] = useState(row.alt ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAlt(row.alt ?? "");
  }, [row.id, row.alt]);

  const dirty = useMemo(() => alt !== (row.alt ?? ""), [alt, row.alt]);
  useUnsavedGuard(dirty);

  // Closing with unsaved edits asks first (the unsaved guard only covers reloads and links).
  const requestClose = async () => {
    if (
      dirty &&
      !saving &&
      !(await confirm({
        title: "Discard your changes?",
        description: "What you typed here has not been saved.",
        confirmLabel: "Discard",
        variant: "danger",
      }))
    )
      return;
    onClose();
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/sysuser/media/${row.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt: alt.trim() || null }),
      });
      if (!res.ok) {
        setError("The description was not saved. Try again.");
        return;
      }
      const j = (await res.json()) as { media: Row };
      toast.success("Saved", fileName(row.key));
      onSaved(j.media);
    } finally {
      setSaving(false);
    }
  };

  const copyUrl = async () => {
    if (!(await copyText(row.url))) {
      setError("Could not copy. Select the address and copy it by hand.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <Drawer
      open
      onOpenChange={(next) => {
        if (!next) void requestClose();
      }}
      title={fileName(row.key)}
      description={row.mime}
      width="xl"
      footer={
        <>
          <Button variant="danger" onClick={onDelete} className="mr-auto">
            Delete
          </Button>
          <Button onClick={() => void save()} loading={saving} disabled={!dirty}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {error && (
          <div role="alert" className="border border-rakta/40 bg-rakta-tint p-3 text-sm text-rakta-deep">
            {error}
          </div>
        )}
        <div className="overflow-hidden border border-line bg-surface">
          {row.mime.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.url} alt={alt} className="max-h-[50vh] w-full object-contain" />
          ) : row.mime.startsWith("video/") ? (
            <video src={row.url} controls className="max-h-[50vh] w-full" />
          ) : row.mime.startsWith("audio/") ? (
            <audio src={row.url} controls className="w-full p-3" />
          ) : (
            <div className="p-12 text-center text-xs text-ink-soft">No preview for {row.mime}</div>
          )}
        </div>

        <Field label="Alt text" hint="Describe the picture for screen readers and search engines.">
          <Textarea
            rows={2}
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            placeholder="e.g. Hand-hammered singing bowl on a wooden stand"
          />
        </Field>

        <Field label="Address">
          <div className="flex items-center gap-2">
            <TextInput
              readOnly
              value={row.url}
              onFocus={(e) => e.currentTarget.select()}
              className="font-mono text-xs"
            />
            <Button
              variant="secondary"
              onClick={() => void copyUrl()}
              icon={copied ? <Check size={12} /> : <Copy size={12} />}
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </Field>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <Stat label="Size" value={formatBytes(row.bytes)} />
          <Stat label="Dimensions" value={row.width && row.height ? `${row.width} × ${row.height}` : "—"} />
          <Stat label="Type" value={row.mime} />
          <Stat label="Uploaded" value={new Date(row.createdAt).toLocaleString()} />
          <div className="col-span-2">
            <Stat label="Storage key" value={row.key} mono />
          </div>
        </dl>
      </div>
    </Drawer>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-soft">{label}</dt>
      <dd className={`mt-0.5 break-all text-ink ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

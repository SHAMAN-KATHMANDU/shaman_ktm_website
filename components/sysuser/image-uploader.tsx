"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { SkeletonRows } from "@/components/ui/skeleton";

interface SignResponse {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

interface MediaRow {
  id: string;
  key: string;
  url: string;
  mime: string;
  bytes: number;
}

type QueueStatus = "pending" | "uploading" | "uploaded" | "error";

interface QueueItem {
  id: string;
  name: string;
  status: QueueStatus;
  error?: string;
}

interface UploadTask {
  item: QueueItem;
  file: File;
}

function readImageDimensions(
  file: File,
): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith("image/")) return Promise.resolve(null);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function isAcceptableFile(file: File, accept: string): boolean {
  const tokens = accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const fileType = (file.type || "").toLowerCase();
  const fileName = file.name.toLowerCase();
  return tokens.some((token) => {
    if (token.endsWith("/*")) {
      const prefix = token.slice(0, -1);
      return fileType.startsWith(prefix);
    }
    if (token.startsWith(".")) return fileName.endsWith(token);
    return fileType === token;
  });
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
) {
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const item = items[index];
      index += 1;
      if (!item) continue;
      await worker(item);
    }
  });
  await Promise.all(workers);
}

const LIBRARY_PAGE = 48;

/**
 * Direct browser → R2 upload via /api/sysuser/media/sign, plus a
 * "Pick from library" drawer that browses existing /api/sysuser/media.
 * Calls onUploaded(publicUrl) when either path resolves; with `multiple` the
 * library lets you tick several files and add them in one go.
 */
export function ImageUploader({
  onUploaded,
  accept = "image/*",
  label = "Upload",
  multiple = false,
  library: showLibrary = true,
  compact = false,
  dropAnywhere = false,
  primary = false,
}: {
  onUploaded: (publicUrl: string) => void;
  accept?: string;
  label?: string;
  multiple?: boolean;
  /** Offer "Pick from library". Off on the library page itself (picking there would do nothing). */
  library?: boolean;
  /** Just the buttons: no dashed drop zone or hint line (for single-image fields and page headers). */
  compact?: boolean;
  /** Dropping files anywhere on the page uploads them (the library page). */
  dropAnywhere?: boolean;
  /** Make Upload the screen's one primary button (the library page). */
  primary?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [library, setLibrary] = useState<MediaRow[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [libraryTotal, setLibraryTotal] = useState(0);
  const [libraryPage, setLibraryPage] = useState(1);
  const [libraryReload, setLibraryReload] = useState(0);
  const [ticked, setTicked] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // handleFiles runs long after render; always call the latest callback.
  const onUploadedRef = useRef(onUploaded);
  useEffect(() => {
    onUploadedRef.current = onUploaded;
  });

  const updateQueue = (id: string, patch: Partial<QueueItem>) => {
    setQueue((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const uploadSingleFile = async (item: QueueItem, file: File) => {
    updateQueue(item.id, { status: "uploading", error: undefined });

    const signRes = await fetch("/api/sysuser/media/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        bytes: file.size,
      }),
    });
    if (!signRes.ok) throw new Error(`Sign failed: ${signRes.status}`);
    const sign = (await signRes.json()) as SignResponse;

    const putRes = await fetch(sign.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    if (!putRes.ok) throw new Error(`Upload failed: ${putRes.status}`);

    const dims = await readImageDimensions(file).catch(() => null);

    const confirmRes = await fetch("/api/sysuser/media/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: sign.key,
        width: dims?.width ?? null,
        height: dims?.height ?? null,
      }),
    });
    if (!confirmRes.ok) {
      const j = (await confirmRes.json().catch(() => null)) as {
        message?: string;
      } | null;
      throw new Error(j?.message ?? `Confirm failed: ${confirmRes.status}`);
    }

    updateQueue(item.id, { status: "uploaded", error: undefined });
    onUploadedRef.current(sign.publicUrl);
  };

  const handleFiles = async (incoming: File[]) => {
    const selected = multiple ? incoming : incoming.slice(0, 1);
    if (selected.length === 0) return;

    const accepted = selected.filter((file) => isAcceptableFile(file, accept));
    const rejected = selected.filter((file) => !isAcceptableFile(file, accept));

    const acceptedQueue: QueueItem[] = accepted.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      status: "pending",
    }));
    const acceptedTasks: UploadTask[] = acceptedQueue.map((item, idx) => ({
      item,
      file: accepted[idx]!,
    }));
    const rejectedQueue: QueueItem[] = rejected.map((file, idx) => ({
      id: `${Date.now()}-rejected-${idx}-${file.name}`,
      name: file.name,
      status: "error",
      error: "File type not allowed by this uploader",
    }));

    setQueue([...acceptedQueue, ...rejectedQueue]);
    setError(null);
    if (accepted.length === 0) return;

    setBusy(true);
    try {
      await runWithConcurrency(acceptedTasks, 3, async ({ item, file }) => {
        try {
          await uploadSingleFile(item, file);
        } catch (err) {
          const message = (err as Error).message;
          updateQueue(item.id, { status: "error", error: message });
          setError(message);
        }
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFilesRef = useRef(handleFiles);
  useEffect(() => {
    handleFilesRef.current = handleFiles;
  });

  // Restrict the picker to the same mime family the uploader accepts.
  // accept="image/*" → mimeFilter="image"; accept="video/*" → "video".
  const mimeFilter = accept.split(",")[0]?.split("/")[0] ?? "";

  useEffect(() => {
    if (!pickerOpen) return;
    let cancelled = false;
    setLibraryLoading(true);
    setLibraryError(false);
    const params = new URLSearchParams({
      pageSize: String(LIBRARY_PAGE),
      page: String(libraryPage),
    });
    if (mimeFilter) params.set("mime", mimeFilter);
    if (search) params.set("q", search);
    fetch(`/api/sysuser/media?${params.toString()}`)
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((j) => {
        if (cancelled) return;
        const rows: MediaRow[] = j.media ?? [];
        setLibrary((cur) => (libraryPage === 1 ? rows : [...cur, ...rows]));
        setLibraryTotal(j.meta?.total ?? rows.length);
      })
      .catch(() => {
        if (!cancelled) setLibraryError(true);
      })
      .finally(() => {
        if (!cancelled) setLibraryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pickerOpen, mimeFilter, search, libraryPage, libraryReload]);

  // Page-wide drop (the library page): any file dropped on the window uploads.
  useEffect(() => {
    if (!dropAnywhere) return;
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
    let depth = 0;
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth += 1;
      setDragOver(true);
    };
    const over = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      // A dropzone inside the page already took this drop (it calls preventDefault): don't upload twice.
      const handled = e.defaultPrevented;
      e.preventDefault();
      depth = 0;
      setDragOver(false);
      const dropped = Array.from(e.dataTransfer?.files ?? []);
      if (!handled && dropped.length > 0) void handleFilesRef.current(dropped);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [dropAnywhere]);

  const openLibrary = () => {
    setLibrary([]);
    setLibraryPage(1);
    setTicked([]);
    setSearch("");
    setPickerOpen(true);
  };

  const pick = (url: string) => {
    onUploaded(url);
    setPickerOpen(false);
  };

  const addTicked = async () => {
    const urls = ticked;
    setPickerOpen(false);
    for (const url of urls) {
      onUploadedRef.current(url);
      // Let the host re-render between picks.
      await new Promise((r) => setTimeout(r, 16));
    }
  };

  const toggleTick = (url: string) =>
    setTicked((cur) => (cur.includes(url) ? cur.filter((u) => u !== url) : [...cur, url]));

  const buttons = (
    <div className="inline-flex flex-wrap items-center gap-2">
      {/* A button (not a <label>) opens the picker: the uploader often
          sits inside a <Field> label, and labels must not nest. */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={busy}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) void handleFiles(files);
          e.target.value = "";
        }}
        className="hidden"
      />
      <Button
        variant={primary ? "primary" : "secondary"}
        loading={busy}
        onClick={() => fileInputRef.current?.click()}
      >
        {busy ? "Uploading…" : label}
      </Button>
      {showLibrary && (
        <Button variant="secondary" onClick={openLibrary}>
          Pick from library
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-1">
      {compact ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const dropped = Array.from(e.dataTransfer.files ?? []);
            if (dropped.length > 0) void handleFiles(dropped);
          }}
        >
          {buttons}
        </div>
      ) : (
        <div
          className={`border border-dashed p-3 transition ${
            dragOver ? "border-metal bg-metal-tint" : "border-line bg-bone/40"
          }`}
          onDragEnter={(e) => {
            e.preventDefault();
            dragDepthRef.current += 1;
            setDragOver(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
            if (dragDepthRef.current === 0) setDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragDepthRef.current = 0;
            setDragOver(false);
            const dropped = Array.from(e.dataTransfer.files ?? []);
            if (dropped.length > 0) void handleFiles(dropped);
          }}
        >
          {buttons}
          <p className="mt-2 text-xs text-ink-soft">
            or drop {multiple ? "files" : "a file"} here
          </p>
        </div>
      )}
      {dropAnywhere && dragOver && (
        <div className="pointer-events-none fixed inset-0 z-[900] flex items-center justify-center border-4 border-dashed border-metal bg-metal-tint/70 text-lg font-medium text-metal-ink">
          Drop to upload
        </div>
      )}
      {queue.length > 0 && (
        <ul className="space-y-1 border border-line bg-bone p-2 text-xs">
          {queue.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{item.name}</span>
              <span className={item.status === "error" ? "text-rakta" : "text-ink-soft"}>
                {item.status === "error" ? item.error : item.status}
              </span>
            </li>
          ))}
        </ul>
      )}
      {error && <div className="text-xs text-rakta">{error}</div>}

      {showLibrary && (
        <Drawer
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          title="Pick from library"
          description={
            multiple
              ? "Tick the files you want, then add them."
              : "Tap a file to use it."
          }
          footer={
            multiple ? (
              <>
                <Button variant="secondary" onClick={() => setPickerOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => void addTicked()} disabled={ticked.length === 0}>
                  {ticked.length ? `Add ${ticked.length}` : "Add"}
                </Button>
              </>
            ) : undefined
          }
        >
          <div className="space-y-3">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setLibraryPage(1);
              }}
              placeholder="Search by filename or alt text…"
            />
            {libraryError ? (
              <ErrorState
                title="Could not load the library"
                onRetry={() => setLibraryReload((n) => n + 1)}
              />
            ) : libraryLoading && library.length === 0 ? (
              <SkeletonRows rows={4} label="Loading library" />
            ) : library.length === 0 ? (
              <EmptyState
                icon={<ImageIcon size={20} />}
                title={search ? "No files match that search" : "No files yet"}
                description={search ? undefined : "Upload one with the Upload button."}
              />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {library.map((m) => {
                    const on = ticked.includes(m.url);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={multiple ? on : undefined}
                        onClick={() => (multiple ? toggleTick(m.url) : pick(m.url))}
                        className={`group overflow-hidden border text-left transition ${
                          on ? "border-metal-ink bg-metal-tint ring-2 ring-metal" : "border-line bg-cream hover:border-metal"
                        }`}
                        title={m.key}
                      >
                        {m.mime.startsWith("image/") ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.url} alt="" className="aspect-square w-full object-cover" />
                        ) : (
                          <div className="flex aspect-square w-full items-center justify-center bg-bone p-3 text-[10px] text-ink-soft">
                            {m.mime}
                          </div>
                        )}
                        <div className="truncate p-1.5 text-[10px] text-ink-soft">
                          {m.key.split("/").pop()}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {library.length < libraryTotal && (
                  <div className="flex justify-center">
                    <Button
                      variant="secondary"
                      loading={libraryLoading}
                      onClick={() => setLibraryPage((p) => p + 1)}
                    >
                      Load more ({libraryTotal - library.length} left)
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </Drawer>
      )}
    </div>
  );
}

/**
 * A single-image field: preview with Replace / Remove, instead of a URL box
 * beside a drop zone. Upload and "Pick from library" live under Replace.
 */
export function ImageField({
  value,
  onChange,
  label = "Image",
  aspect = "aspect-[4/3]",
  accept = "image/*",
}: {
  value: string | null | undefined;
  onChange: (next: string) => void;
  label?: string;
  /** Tailwind aspect class for the preview. */
  aspect?: string;
  accept?: string;
}) {
  return (
    <div className="space-y-2">
      <div className={`${aspect} w-full max-w-sm overflow-hidden border border-line bg-cream`}>
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={`${label} preview`} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-ink-soft">
            No image
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ImageUploader
          compact
          accept={accept}
          label={value ? "Upload new" : "Upload"}
          onUploaded={onChange}
        />
        {value && (
          <Button variant="ghost" onClick={() => onChange("")}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

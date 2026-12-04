"use client";

import { useEffect, useRef } from "react";
import { Button } from "./button";
import { Kbd } from "./kbd";

export function StickySaveBar({
  visible,
  saving,
  onSave,
  onDiscard,
  lastSavedAt,
}: {
  visible: boolean;
  saving?: boolean;
  onSave: () => void;
  onDiscard?: () => void;
  lastSavedAt?: Date | null;
}) {
  // ⌘S / Ctrl+S saves whenever the bar is showing, on every form page that
  // uses it (the hint below used to promise this on pages that lacked it).
  const latest = useRef({ visible, saving, onSave });
  useEffect(() => {
    latest.current = { visible, saving, onSave };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const l = latest.current;
        if (l.visible && !l.saving) l.onSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 lg:bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-bone/95 px-3 py-2.5 text-ink shadow-lift backdrop-blur sm:px-4 sm:py-3"
      style={{
        animation: "sk-slide-up 200ms ease-out both",
        // Below 1024px the admin's fixed bottom bar sits under this one (see bottom offset).
      }}
    >
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="h-2 w-2 shrink-0 bg-metal" aria-hidden />
        <span className="font-medium">Unsaved changes</span>
        {lastSavedAt && (
          <span className="hidden text-xs text-ink-soft sm:inline">
            · Last saved {timeAgo(lastSavedAt)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {onDiscard && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onDiscard}
            
          >
            Discard
          </Button>
        )}
        <Button onClick={onSave} loading={saving} size="sm">
          <span>Save</span>
          <span className="hidden sm:inline-block">
            <Kbd>⌘S</Kbd>
          </span>
        </Button>
      </div>
    </div>
  );
}

function timeAgo(d: Date): string {
  const sec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (sec < 5) return "just now";
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  return d.toLocaleString();
}

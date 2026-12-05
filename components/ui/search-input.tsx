"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

// List search. Debounced, so the list updates as you type (no Enter needed);
// Escape or the clear button empties it.
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  delayMs = 250,
  "aria-label": ariaLabel,
  autoFocus,
  variant = "admin",
  clearLabel = "Clear search",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  delayMs?: number;
  "aria-label"?: string;
  autoFocus?: boolean;
  /** "storefront": 48 px, 16 px text, surface ground, pine focus. */
  variant?: "admin" | "storefront";
  clearLabel?: string;
}) {
  const sf = variant === "storefront";
  const [draft, setDraft] = useState(value);
  // Values this box sent that the parent (the URL) has not echoed back yet.
  const sent = useRef<string[]>([]);
  const emit = (next: string) => {
    if (next !== value) sent.current.push(next); // an unchanged value is never echoed
    onChange(next);
  };

  // Follow outside changes (e.g. "Clear filters", back navigation). An echo of
  // what the box itself sent is ignored: a slow navigation must not overwrite
  // letters typed since.
  useEffect(() => {
    const i = sent.current.indexOf(value);
    if (i >= 0) {
      sent.current = sent.current.slice(i + 1);
      return;
    }
    sent.current = [];
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === value) return;
    const t = window.setTimeout(() => emit(draft), delayMs);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- emit only reads refs and onChange
  }, [draft, value, delayMs, onChange]);

  return (
    <div className="relative w-full">
      <Search
        size={sf ? 16 : 14}
        aria-hidden
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-soft ${sf ? "left-4" : "left-3"}`}
      />
      <input
        type="search"
        value={draft}
        autoFocus={autoFocus}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && draft) {
            e.stopPropagation();
            setDraft("");
            emit("");
          }
          if (e.key === "Enter") emit(draft);
        }}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={`w-full text-ink outline-none transition [&::-webkit-search-cancel-button]:hidden ${
          sf
            ? "h-12 border border-line bg-surface pl-11 pr-12 text-base placeholder:text-mute focus:border-accent focus:ring-[3px] focus:ring-accent/20"
            : "h-9 border border-line-strong bg-bone pl-9 pr-9 text-sm focus:border-metal focus:ring-[3px] focus:ring-metal/20 pointer-coarse:h-11 pointer-coarse:text-base"
        }`}
      />
      {draft && (
        <button
          type="button"
          onClick={() => {
            setDraft("");
            emit("");
          }}
          aria-label={clearLabel}
          title={clearLabel}
          className={`absolute right-0 top-0 inline-flex items-center justify-center text-ink-soft hover:text-ink ${
            sf ? "h-12 w-12" : "h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11"
          }`}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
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

  // Follow outside changes (e.g. "Clear filters", back navigation).
  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === value) return;
    const t = window.setTimeout(() => onChange(draft), delayMs);
    return () => window.clearTimeout(t);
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
            onChange("");
          }
          if (e.key === "Enter") onChange(draft);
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
            onChange("");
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

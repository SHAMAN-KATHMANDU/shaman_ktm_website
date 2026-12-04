"use client";

import { useEffect, useRef } from "react";
import { Link2, Link2Off } from "lucide-react";
import { TextInput } from "./field";

export function slugifyLite(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

/**
 * Slug field that auto-syncs from a sibling field (e.g. title) until the user
 * types into it manually OR clicks the link icon to break the auto-sync.
 */
export function SlugInput({
  value,
  onChange,
  source,
  placeholder = "auto-from-title",
  id,
}: {
  value: string;
  onChange: (next: string) => void;
  source: string;
  placeholder?: string;
  id?: string;
}) {
  const linkedRef = useRef<boolean>(value === "" || value === slugifyLite(source));

  useEffect(() => {
    if (linkedRef.current) {
      onChange(slugifyLite(source));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const linked = linkedRef.current;

  return (
    <div className="flex w-full overflow-hidden border border-line bg-bone focus-within:border-metal">
      <button
        type="button"
        title={linked ? "Linked to title" : "Manual"}
        aria-label={linked ? "Address follows the title. Click to set it by hand." : "Address set by hand. Click to follow the title."}
        aria-pressed={linked}
        onClick={() => {
          linkedRef.current = !linkedRef.current;
          if (linkedRef.current) onChange(slugifyLite(source));
        }}
        className={`flex h-9 w-9 items-center justify-center border-r border-line transition ${
          linked
            ? "text-metal-text"
            : "text-ink-soft hover:text-ink"
        }`}
      >
        {linked ? <Link2 size={14} /> : <Link2Off size={14} />}
      </button>
      <TextInput
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          linkedRef.current = false;
          onChange(slugifyLite(e.target.value));
        }}
        className="border-0 focus:border-0"
      />
    </div>
  );
}

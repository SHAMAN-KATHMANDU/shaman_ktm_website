"use client";

import { TextInput } from "./field";

/** Today as "YYYY-MM-DD" in the browser's own time zone (Nepal for staff). */
export function todayLocal(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

/**
 * Date-only field ("YYYY-MM-DD"). The native date picker gives the right
 * picker and keyboard on phones. Rulebook: every date uses this, never free
 * text or three dropdowns.
 */
export function DateInput({
  value,
  onChange,
  min,
  max,
  id,
  showToday = false,
  "aria-label": ariaLabel,
}: {
  value: string | null | undefined;
  onChange: (next: string | null) => void;
  min?: string;
  max?: string;
  id?: string;
  showToday?: boolean;
  "aria-label"?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <TextInput
        id={id}
        type="date"
        value={value ?? ""}
        min={min}
        max={max}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value || null)}
        className="flex-1"
      />
      {showToday && (
        <button
          type="button"
          onClick={() => onChange(todayLocal())}
          className="h-9 border border-line px-3 text-xs text-ink hover:bg-surface pointer-coarse:h-11"
        >
          Today
        </button>
      )}
    </div>
  );
}

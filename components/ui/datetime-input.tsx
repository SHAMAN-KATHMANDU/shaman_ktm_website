"use client";

import { TextInput } from "./field";

/** "YYYY-MM-DDTHH:mm" in the browser's own time zone (Nepal for staff). */
export function toLocalDateTimeInput(d: Date): string {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

/**
 * Date-and-time field. Shows the stored instant in local time and saves the
 * picked local time back as a UTC ISO string. (It used to show the UTC wall
 * time, which in Nepal read 5:45 early and moved the instant on every edit.)
 */
export function DateTimeInput({
  value,
  onChange,
  id,
}: {
  value: string | null; // ISO
  onChange: (next: string | null) => void;
  id?: string;
}) {
  const local = value ? toLocalDateTimeInput(new Date(value)) : "";

  return (
    <div className="flex items-center gap-2">
      <TextInput
        id={id}
        type="datetime-local"
        value={local}
        onChange={(e) => {
          if (!e.target.value) {
            onChange(null);
            return;
          }
          // "YYYY-MM-DDTHH:mm" without a zone parses as local time.
          onChange(new Date(e.target.value).toISOString());
        }}
        className="flex-1"
      />
      <button
        type="button"
        onClick={() => onChange(new Date().toISOString())}
        className="h-9 border border-line px-3 text-xs text-ink hover:bg-surface pointer-coarse:h-11"
      >
        Now
      </button>
      <button
        type="button"
        onClick={() => onChange(null)}
        className="h-9 border border-line px-3 text-xs text-ink hover:bg-surface pointer-coarse:h-11"
      >
        Clear
      </button>
    </div>
  );
}

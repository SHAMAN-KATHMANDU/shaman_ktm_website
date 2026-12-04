"use client";

import { Minus, Plus } from "lucide-react";

export function NumberInput({
  value,
  onChange,
  min,
  max,
  step = 1,
  placeholder,
  disabled,
  id,
  "aria-label": ariaLabel,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  const clamp = (n: number) => {
    if (min !== undefined && n < min) return min;
    if (max !== undefined && n > max) return max;
    return n;
  };
  const adj = (delta: number) => {
    const next = clamp((value ?? 0) + delta);
    onChange(next);
  };

  return (
    <div data-control className="inline-flex h-9 w-full items-center overflow-hidden border border-line-strong bg-bone focus-within:border-metal pointer-coarse:h-11">
      <button
        type="button"
        disabled={disabled}
        onClick={() => adj(-step)}
        className="flex h-full w-9 shrink-0 items-center justify-center border-r border-line text-ink-soft transition hover:bg-surface hover:text-ink pointer-coarse:w-11"
        aria-label="Decrease"
      >
        <Minus size={12} />
      </button>
      <input
        id={id}
        aria-label={ariaLabel}
        type="number"
        // Phone number pads have no minus key: offer one only where negatives are allowed.
        inputMode={min === undefined || min < 0 ? "text" : step % 1 === 0 ? "numeric" : "decimal"}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "") {
            onChange(null);
            return;
          }
          const n = Number(v);
          if (!Number.isFinite(n)) return;
          onChange(clamp(n));
        }}
        disabled={disabled}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-center text-sm tabular-nums text-ink focus:outline-none pointer-coarse:text-base"
        style={{ MozAppearance: "textfield" }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => adj(step)}
        className="flex h-full w-9 shrink-0 items-center justify-center border-l border-line text-ink-soft transition hover:bg-surface hover:text-ink pointer-coarse:w-11"
        aria-label="Increase"
      >
        <Plus size={12} />
      </button>
    </div>
  );
}

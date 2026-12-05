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
  variant = "admin",
  decreaseLabel = "Decrease",
  increaseLabel = "Increase",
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
  /** "storefront": 48 px control, 46 px buttons on every device, surface ground, pine focus, buttons stop at min and max. */
  variant?: "admin" | "storefront";
  decreaseLabel?: string;
  increaseLabel?: string;
}) {
  const sf = variant === "storefront";
  const atMin = sf && min !== undefined && (value ?? 0) <= min;
  const atMax = sf && max !== undefined && (value ?? 0) >= max;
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
    <div
      data-control
      className={
        sf
          ? "inline-flex h-12 w-full items-center overflow-hidden border border-line bg-surface focus-within:border-accent"
          : "inline-flex h-9 w-full items-center overflow-hidden border border-line-strong bg-bone focus-within:border-metal pointer-coarse:h-11"
      }
    >
      <button
        type="button"
        disabled={disabled || atMin}
        onClick={() => adj(-step)}
        className={`flex h-full shrink-0 items-center justify-center border-r border-line text-ink-soft transition hover:text-ink ${sf ? "w-12 hover:bg-cream disabled:opacity-40" : "w-9 hover:bg-surface pointer-coarse:w-11"}`}
        aria-label={decreaseLabel}
      >
        <Minus size={12} />
      </button>
      <input
        id={id}
        aria-label={ariaLabel}
        type="number"
        min={min}
        max={max}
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
        className={`h-full min-w-0 flex-1 bg-transparent text-center tabular-nums text-ink focus:outline-none ${sf ? "px-2 text-base" : "px-3 text-sm pointer-coarse:text-base"}`}
        style={{ MozAppearance: "textfield" }}
      />
      <button
        type="button"
        disabled={disabled || atMax}
        onClick={() => adj(step)}
        className={`flex h-full shrink-0 items-center justify-center border-l border-line text-ink-soft transition hover:text-ink ${sf ? "w-12 hover:bg-cream disabled:opacity-40" : "w-9 hover:bg-surface pointer-coarse:w-11"}`}
        aria-label={increaseLabel}
      >
        <Plus size={12} />
      </button>
    </div>
  );
}

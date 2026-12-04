"use client";

import { ReactNode, useRef } from "react";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  /** Optional count shown after the label, e.g. open orders. */
  count?: number;
}

// Rulebook: pick 1 of 2-5 short options, every option visible. One tab stop;
// arrow keys move the choice (ARIA radio group). Wraps instead of overflowing
// on narrow screens.
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  "aria-label": ariaLabel,
  size = "md",
  fullWidth,
  disabled,
}: {
  value: T | undefined;
  onChange: (next: T) => void;
  options: SegmentOption<T>[];
  "aria-label"?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const move = (dir: 1 | -1) => {
    const next = (activeIndex + dir + options.length) % options.length;
    onChange(options[next].value);
    const btns = ref.current?.querySelectorAll<HTMLButtonElement>("[role=radio]");
    btns?.[next]?.focus();
  };

  const h = size === "sm" ? "min-h-8" : "min-h-9";

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      className={`${fullWidth ? "flex w-full" : "inline-flex max-w-full"} flex-wrap border border-line bg-bone p-1 ${disabled ? "opacity-50" : ""}`}
      onKeyDown={(e) => {
        if (disabled) return;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      {options.map((o, i) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={i === activeIndex ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`flex ${h} items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium transition pointer-coarse:min-h-11 ${
              fullWidth ? "flex-1" : ""
            } ${
              active ? "bg-metal-tint text-metal-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.icon}
            {o.label}
            {o.count !== undefined && (
              <span className={`tabular-nums ${active ? "text-metal-ink" : "text-ink-soft"}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

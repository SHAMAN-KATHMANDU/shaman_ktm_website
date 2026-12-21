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
  "aria-labelledby": ariaLabelledby,
  id,
  size = "md",
  fullWidth,
  disabled,
  variant = "admin",
  iconOnly,
}: {
  value: T | undefined;
  onChange: (next: T) => void;
  options: SegmentOption<T>[];
  "aria-label"?: string;
  "aria-labelledby"?: string;
  id?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
  /** "storefront": 44 px options on every device, hairline frame, the chosen one filled pine. */
  variant?: "admin" | "storefront";
  /** Show only the icons (labels stay for screen readers and as tooltips). Needs an icon on every option. */
  iconOnly?: boolean;
}) {
  const sf = variant === "storefront";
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

  const h = sf ? "min-h-11" : size === "sm" ? "min-h-8" : "min-h-9";

  return (
    <div
      ref={ref}
      id={id}
      role="radiogroup"
      aria-label={ariaLabelledby ? undefined : ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      className={`${fullWidth ? "flex w-full" : "inline-flex max-w-full"} flex-wrap ${sf ? "gap-1 border border-line bg-surface p-1" : "bg-cream p-0.5"} ${disabled ? "opacity-50" : ""}`}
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
            title={iconOnly ? o.label : undefined}
            className={`flex ${h} items-center justify-center gap-1.5 py-1.5 font-medium transition ${
              sf ? "px-4 text-sm" : iconOnly ? "px-2.5 text-xs pointer-coarse:min-h-11 pointer-coarse:min-w-11" : "px-3 text-xs pointer-coarse:min-h-11"
            } ${fullWidth ? "flex-1" : ""} ${
              active
                ? sf
                  ? "bg-accent text-surface"
                  : "bg-bone text-ink shadow-card"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {o.icon}
            {iconOnly ? <span className="sr-only">{o.label}</span> : o.label}
            {o.count !== undefined && (
              <span className={`tabular-nums ${sf && active ? "text-surface" : "text-ink-soft"}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

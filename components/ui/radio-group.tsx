"use client";

import { ReactNode } from "react";
import { SegmentedControl } from "./segmented-control";

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
  accent?: string;
}

interface RadioGroupProps<T extends string> {
  value: T | undefined;
  onChange: (next: T) => void;
  options: RadioOption<T>[];
  variant?: "segmented" | "card";
  cols?: 1 | 2 | 3 | 4 | 6;
  /** "storefront": one column that stays one column on phones, surface cards, 44 px or taller. */
  tone?: "admin" | "storefront";
  "aria-labelledby"?: string;
  "aria-label"?: string;
  id?: string;
  disabled?: boolean;
}

export function RadioGroup<T extends string>({
  value,
  onChange,
  options,
  variant = "segmented",
  cols = 3,
  tone = "admin",
  id,
  disabled,
  ...aria
}: RadioGroupProps<T>) {
  const sf = tone === "storefront";
  if (variant === "segmented") {
    // One implementation of the segmented look and keyboard: SegmentedControl.
    return (
      <SegmentedControl
        value={value}
        onChange={onChange}
        options={options}
        id={id}
        disabled={disabled}
        variant={sf ? "storefront" : "admin"}
        {...aria}
      />
    );
  }

  // card variant
  const colsClass = {
    1: "md:grid-cols-1",
    2: "md:grid-cols-2",
    3: "md:grid-cols-3",
    4: "md:grid-cols-4",
    6: "md:grid-cols-6",
  }[cols];

  return (
    <div
      id={id}
      role="radiogroup"
      aria-disabled={disabled || undefined}
      {...aria}
      className={`grid gap-2 ${sf ? "grid-cols-1" : `grid-cols-2 ${colsClass}`}`}
      onKeyDown={(e) => {
        if (disabled) return;
        const dir =
          e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = Math.max(0, options.findIndex((o) => o.value === value));
        const next = (i + dir + options.length) % options.length;
        onChange(options[next].value);
        e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
      }}
    >
      {options.map((o, i) => {
        const active = value === o.value;
        const stop = options.some((x) => x.value === value) ? active : i === 0;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={stop ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={`group flex flex-col items-start gap-1.5 border p-3 text-left transition disabled:opacity-50 ${
              sf ? "min-h-11 bg-surface px-4" : "bg-bone"
            } ${
              active
                ? "border-metal-deep bg-metal-tint"
                : "border-line hover:border-metal/50"
            }`}
            style={
              active && o.accent
                ? { boxShadow: `inset 4px 0 0 0 ${o.accent}` }
                : undefined
            }
          >
            <div className="flex w-full items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium">
                {o.icon || (o.accent && (
                  <span
                    className="inline-block h-3 w-3"
                    style={{ background: o.accent }}
                  />
                ))}
                {o.label}
              </span>
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                  active
                    ? "border-metal-deep"
                    : "border-line"
                }`}
              >
                {active && (
                  <span className="h-1.5 w-1.5 bg-metal-deep" />
                )}
              </span>
            </div>
            {o.description && (
              <span className="text-xs text-ink-soft">{o.description}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

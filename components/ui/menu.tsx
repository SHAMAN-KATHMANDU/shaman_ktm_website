"use client";

import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

export interface MenuItem {
  label: string;
  onSelect: () => void;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

// Overflow menu for many or rare actions (export, duplicate, delete on a
// record page). The trigger keeps a visible "More" label by default.
export function Menu({
  items,
  label = "More",
  iconOnly = false,
  align = "end",
  icon,
}: {
  items: MenuItem[];
  label?: string;
  iconOnly?: boolean;
  align?: "start" | "end";
  /** Replaces the "more" dots in the trigger (the top bar's account menu uses the staff initial). */
  icon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const triggerId = useId();
  const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    ref.current
      ?.querySelectorAll<HTMLButtonElement>("[role=menuitem]")
      [hl]?.focus();
  }, [open, hl]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const step = (dir: 1 | -1) => {
    const pos = enabled.indexOf(hl);
    const next = enabled[(pos + dir + enabled.length) % enabled.length];
    if (next !== undefined) setHl(next);
  };

  if (items.length === 0) return null;

  return (
    <div
      ref={ref}
      className="relative inline-block"
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          close();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          step(1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          step(-1);
        } else if (e.key === "Tab") {
          setOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => {
          setHl(enabled[0] ?? 0);
          setOpen((v) => !v);
        }}
        className={`inline-flex h-9 items-center justify-center gap-1.5 border border-line bg-bone text-sm text-ink transition hover:border-ink hover:bg-surface pointer-coarse:h-11 ${
          iconOnly ? "w-9 pointer-coarse:w-11" : "px-3"
        }`}
      >
        {icon ?? <MoreHorizontal size={16} aria-hidden />}
        {!iconOnly && label}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          data-popover
          aria-labelledby={triggerId}
          className={`absolute z-50 mt-1 min-w-[12rem] border border-line bg-bone py-1 shadow-lift ${
            align === "end" ? "right-0" : "left-0"
          }`}
        >
          {items.map((it, i) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              tabIndex={i === hl ? 0 : -1}
              disabled={it.disabled}
              onMouseEnter={() => !it.disabled && setHl(i)}
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
              className={`flex min-h-9 w-full items-center gap-2 px-3 py-2 text-left text-sm transition focus:bg-cream focus:outline-none disabled:opacity-40 pointer-coarse:min-h-11 ${
                it.danger ? "text-rakta" : "text-ink"
              } hover:bg-cream`}
            >
              {it.icon}
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

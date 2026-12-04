"use client";

// Custom popover Select / combobox. Rulebook: use it for 6+ options or loaded
// data; it turns searchable automatically at 6+ options. For 2-5 options use
// SegmentedControl instead.

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

interface SelectProps {
  value: string | null | undefined;
  onChange: (next: string) => void;
  options: SelectOption[];
  placeholder?: string;
  /** Defaults to true at 6+ options. */
  searchable?: boolean;
  emptyLabel?: string;
  disabled?: boolean;
  /** Accessible name when there is no visible label wired to the trigger. */
  "aria-label"?: string;
  id?: string;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Select…",
  searchable,
  emptyLabel = "No matches",
  disabled,
  "aria-label": ariaLabel,
  id,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [highlight, setHighlight] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const isSearchable = searchable ?? options.length >= 6;

  const filtered = useMemo(() => {
    if (!search) return options;
    const q = search.toLowerCase();
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        o.value.toLowerCase().includes(q) ||
        (o.description ?? "").toLowerCase().includes(q),
    );
  }, [search, options]);

  const selected = options.find((o) => o.value === value);

  const close = (refocus = true) => {
    setOpen(false);
    setSearch("");
    if (refocus) triggerRef.current?.focus();
  };

  const choose = (o: SelectOption) => {
    onChange(o.value);
    close();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const openList = () => {
    const i = options.findIndex((o) => o.value === value);
    setHighlight(i >= 0 ? i : 0);
    setOpen(true);
  };

  // Keys are handled on this component, not on window, so Escape here does not
  // also close a Dialog or Drawer around it.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openList();
      } else if (
        isSearchable &&
        e.key.length === 1 &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key !== " "
      ) {
        // Type-to-search: the first letter opens the list and starts the search.
        e.preventDefault();
        setSearch(e.key);
        setHighlight(0);
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(filtered.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = filtered[highlight];
      if (o) choose(o);
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={ref} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? close(false) : openList())}
        className={`flex h-9 w-full items-center justify-between gap-2 border px-3 text-left text-sm text-ink transition pointer-coarse:h-11 ${
          open ? "border-metal" : "border-line-strong hover:border-ink-soft"
        } bg-bone ${disabled ? "opacity-50" : ""}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2 truncate">
          {selected?.icon}
          <span className={`truncate ${selected ? "" : "text-ink-soft"}`}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown size={14} className="shrink-0 text-ink-soft" aria-hidden />
      </button>

      {open && (
        <div data-popover className="absolute z-50 mt-1 w-full min-w-[12rem] overflow-hidden border border-line bg-bone shadow-lift">
          {isSearchable && (
            <div className="flex items-center gap-2 border-b border-line px-2 py-1.5">
              <Search size={12} className="text-ink-soft" aria-hidden />
              <input
                autoFocus
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setHighlight(0);
                }}
                placeholder="Type to search…"
                aria-label="Search options"
                aria-controls={listId}
                className="h-8 w-full bg-transparent text-sm text-ink focus:outline-none pointer-coarse:h-10"
              />
            </div>
          )}
          <div id={listId} role="listbox" className="max-h-72 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-ink-soft">{emptyLabel}</div>
            )}
            {filtered.map((o, i) => {
              const active = value === o.value;
              const hl = highlight === i;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  tabIndex={-1}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => choose(o)}
                  className={`flex min-h-9 w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink transition pointer-coarse:min-h-11 ${
                    hl ? "bg-cream" : ""
                  }`}
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center text-metal-text">
                    {active && <Check size={12} />}
                  </span>
                  {o.icon}
                  <span className="flex-1">
                    <span className={active ? "font-medium text-metal-ink" : ""}>
                      {o.label}
                    </span>
                    {o.description && (
                      <span className="ml-2 text-xs text-ink-soft">
                        {o.description}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

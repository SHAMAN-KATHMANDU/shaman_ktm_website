"use client";

import { useId, useState } from "react";
import { TextInput } from "@/components/ui/field";

export interface ItemOption {
  id: string;
  label: string;
  /** Searched and shown beside the label. */
  sku?: string | null;
}

// Type-to-find box for one catalogue item (product, variation and SKU in one
// line). It is a real input, so a drawer can focus it on open and the person
// types straight away; the list sits in the page flow so a bottom sheet never
// clips it. Field wires id and aria-* onto the input.
export function ItemPicker({
  options,
  value,
  onChange,
  onPicked,
  id,
  ...aria
}: {
  options: ItemOption[];
  /** Selected variation id, or "". */
  value: string;
  onChange: (id: string) => void;
  /** Called after a pick, so the drawer can move on to the quantity. */
  onPicked?: () => void;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(0);
  const listId = useId();
  const selected = options.find((o) => o.id === value);

  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = selected
    ? []
    : tokens.length
      ? options.filter((o) => tokens.every((t) => `${o.label} ${o.sku ?? ""}`.toLowerCase().includes(t))).slice(0, 8)
      : [];
  const showList = open && !selected && tokens.length > 0;

  const choose = (o: ItemOption) => {
    onChange(o.id);
    setQuery("");
    setOpen(false);
    setHl(0);
    onPicked?.();
  };

  return (
    <div>
      <TextInput
        {...aria}
        id={id}
        data-autofocus
        role="combobox"
        aria-expanded={showList && rows.length > 0}
        aria-controls={listId}
        aria-activedescendant={showList && rows[hl] ? `${listId}-${hl}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Search product, variation or SKU…"
        value={selected ? selected.label : query}
        onFocus={(e) => {
          setOpen(true);
          if (selected) e.currentTarget.select();
        }}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          if (selected) onChange("");
          setQuery(e.target.value);
          setHl(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHl((h) => Math.min(rows.length - 1, h + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHl((h) => Math.max(0, h - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (showList && rows[hl]) choose(rows[hl]);
          } else if (e.key === "Escape" && showList) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {showList && (
        <ul id={listId} role="listbox" aria-label="Items" className="mt-1 max-h-60 overflow-y-auto border border-line bg-bone">
          {rows.length === 0 && <li className="px-3 py-2 text-sm text-ink-soft">No item matches.</li>}
          {rows.map((o, i) => (
            <li key={o.id} role="presentation">
              {/* onMouseDown keeps focus in the box, so the pick is not lost to a blur. */}
              <button
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={i === hl}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onMouseEnter={() => setHl(i)}
                className={`flex min-h-9 w-full items-center px-3 py-2 text-left text-sm text-ink pointer-coarse:min-h-11 ${
                  i === hl ? "bg-cream" : ""
                }`}
              >
                {o.label}
                {o.sku && <span className="ml-2 text-xs text-ink-soft">{o.sku}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

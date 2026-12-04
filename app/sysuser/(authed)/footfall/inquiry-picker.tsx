"use client";

import { useId, useState } from "react";
import { TextInput } from "@/components/ui/field";

export interface InquiryOption {
  id: string;
  label: string;
  /** Searched and shown beside the label. */
  sku?: string | null;
}

export type InquiryPick = { variationId: string; label: string } | { variationId: null; label: string };

type Row = { kind: "variation"; id: string; label: string; sku?: string | null } | { kind: "free"; label: string };

// One box for "what did they ask about": type, pick a catalogue item (product,
// variation and SKU in one line) or keep what you typed as free text. The list
// sits in the page flow, not floating, so a drawer on a phone never clips it.
export function InquiryPicker({
  options,
  value,
  onValueChange,
  onPick,
  placeholder = "Product, or what they asked about",
}: {
  options: InquiryOption[];
  value: string;
  onValueChange: (next: string) => void;
  onPick: (pick: InquiryPick) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hl, setHl] = useState(0);
  const listId = useId();
  const text = value.trim();
  const q = text.toLowerCase();

  const rows: Row[] = [];
  if (q) {
    for (const o of options) {
      if (rows.length >= 8) break;
      if (`${o.label} ${o.sku ?? ""}`.toLowerCase().includes(q)) rows.push({ kind: "variation", id: o.id, label: o.label, sku: o.sku });
    }
    rows.push({ kind: "free", label: text });
  }

  const choose = (r: Row) => {
    onPick(r.kind === "variation" ? { variationId: r.id, label: r.label } : { variationId: null, label: r.label });
    onValueChange("");
    setHl(0);
  };

  return (
    <div>
      <TextInput
        role="combobox"
        aria-expanded={open && rows.length > 0}
        aria-controls={listId}
        aria-activedescendant={open && rows[hl] ? `${listId}-${hl}` : undefined}
        aria-label="Asked about"
        maxLength={200}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onValueChange(e.target.value);
          setHl(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHl((h) => Math.min(rows.length - 1, h + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHl((h) => Math.max(0, h - 1));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (rows[hl]) choose(rows[hl]);
          } else if (e.key === "Escape" && open && rows.length) {
            e.stopPropagation();
            setOpen(false);
          }
        }}
      />
      {open && rows.length > 0 && (
        <ul id={listId} role="listbox" aria-label="Suggestions" className="mt-1 max-h-60 overflow-y-auto border border-line bg-bone">
          {rows.map((r, i) => (
            <li key={r.kind === "variation" ? r.id : "free"} role="presentation">
              {/* onMouseDown keeps focus in the box, so the pick is not lost to a blur. */}
              <button
                id={`${listId}-${i}`}
                type="button"
                role="option"
                aria-selected={i === hl}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(r)}
                onMouseEnter={() => setHl(i)}
                className={`flex min-h-9 w-full items-center px-3 py-2 text-left text-sm text-ink pointer-coarse:min-h-11 ${
                  i === hl ? "bg-cream" : ""
                }`}
              >
                {r.kind === "variation" ? (
                  <span>
                    {r.label}
                    {r.sku && <span className="ml-2 text-xs text-ink-soft">{r.sku}</span>}
                  </span>
                ) : (
                  <span>
                    Add “{r.label}” <span className="text-xs text-ink-soft">(not in the catalogue)</span>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

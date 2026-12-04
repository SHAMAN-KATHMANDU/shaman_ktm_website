"use client";

import { ReactNode, useId, useState } from "react";
import { ChevronRight } from "lucide-react";

// "More details" sections: rarely needed fields stay one tap away instead of
// lengthening every form. The button says what is inside.
export function Disclosure({
  label,
  children,
  defaultOpen = false,
  onOpenChange,
}: {
  label: string;
  children: ReactNode;
  defaultOpen?: boolean;
  /** For lazy loading: called with the new state on every toggle. */
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen(!open);
          onOpenChange?.(!open);
        }}
        className="inline-flex min-h-9 items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink pointer-coarse:min-h-11"
      >
        <ChevronRight size={14} aria-hidden className={`transition-transform ${open ? "rotate-90" : ""}`} />
        {label}
      </button>
      <div id={id} hidden={!open} className="mt-3 space-y-4">
        {children}
      </div>
    </div>
  );
}

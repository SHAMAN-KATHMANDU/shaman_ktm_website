"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useOverlay } from "./use-overlay";

// Centred modal. Rulebook: only for blocking or destructive decisions (confirm,
// prompt) and short focused tasks. Forms of up to ~6 fields use Drawer; long
// forms get their own page.
export interface DialogProps {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<DialogProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
};

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
}: DialogProps) {
  const { panelRef, onKeyDown } = useOverlay(open, () => onOpenChange(false));
  const titleId = useId();
  const descId = useId();

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[900] flex items-center justify-center p-4"
      onKeyDown={onKeyDown}
    >
      <div
        className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        data-dialog
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full ${SIZE_CLASSES[size]} flex-col border border-line bg-bone shadow-card outline-none`}
        onClick={(e) => e.stopPropagation()}
      >
        {(title || description) && (
          <div className="border-b border-line p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                {title && (
                  <h3 id={titleId} className="font-display text-lg text-ink">
                    {title}
                  </h3>
                )}
                {description && (
                  <p id={descId} className="mt-1 text-sm text-ink-soft">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="-m-1 inline-flex h-9 w-9 shrink-0 items-center justify-center text-ink-soft transition hover:bg-cream hover:text-ink pointer-coarse:h-11 pointer-coarse:w-11"
                aria-label="Close"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}
        {children && <div className="overflow-y-auto p-5">{children}</div>}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface p-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

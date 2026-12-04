"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useOverlay } from "./use-overlay";
import { confirm } from "./confirm";

// Record drawer. Rulebook: short create/edit (up to ~6 fields) and quick edits
// of 1-3 fields, with the list still visible behind it. A right-hand panel from
// 640px up; a bottom sheet on phones so the footer action sits in thumb reach.
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = "lg",
  dirty = false,
  discardTitle = "Discard your changes?",
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  /** A function gets `requestClose`, the guarded close a Cancel button should call. */
  footer?: React.ReactNode | ((requestClose: () => void) => React.ReactNode);
  width?: "md" | "lg" | "xl";
  /** Ask before a backdrop tap, Escape or the close button throws away typed input. */
  dirty?: boolean;
  /** Names the record in the discard question ("Discard changes to the quote for X?"). */
  discardTitle?: string;
}) {
  const requestClose = async () => {
    if (dirty) {
      const ok = await confirm({
        title: discardTitle,
        description: "What you typed in this panel has not been saved.",
        confirmLabel: "Discard",
        cancelLabel: "Keep editing",
        variant: "danger",
      });
      if (!ok) return;
    }
    onOpenChange(false);
  };
  const { panelRef, onKeyDown } = useOverlay(open, () => void requestClose());
  const titleId = useId();

  if (!open || typeof document === "undefined") return null;

  const w =
    width === "md"
      ? "sm:max-w-md"
      : width === "xl"
        ? "sm:max-w-2xl"
        : "sm:max-w-lg";

  return createPortal(
    <div className="fixed inset-0 z-[800]" onKeyDown={onKeyDown}>
      <div
        className="absolute inset-0 bg-ink/55 backdrop-blur-sm"
        onClick={() => void requestClose()}
        style={{ animation: "sk-fade-in 200ms ease-out both" }}
        aria-hidden
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={`sk-drawer-panel absolute inset-x-0 bottom-0 flex max-h-[92dvh] w-full flex-col border-t border-line bg-bone shadow-lift outline-none sm:inset-x-auto sm:right-0 sm:top-0 sm:h-full sm:max-h-none ${w} sm:border-l sm:border-t-0`}
      >
        {(title || description) && (
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="font-display text-lg text-ink">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-0.5 text-xs text-ink-soft">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void requestClose()}
              className="-m-1 inline-flex h-9 w-9 shrink-0 items-center justify-center text-ink-soft hover:bg-cream hover:text-ink pointer-coarse:h-11 pointer-coarse:w-11"
              aria-label="Close"
              title="Close"
            >
              <X size={18} />
            </button>
          </header>
        )}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <footer
            className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface p-4"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            {typeof footer === "function" ? footer(() => void requestClose()) : footer}
          </footer>
        )}
      </aside>
    </div>,
    document.body,
  );
}

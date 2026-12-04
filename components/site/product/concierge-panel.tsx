"use client";

// A short panel for the two concierge services (WP-06, D-65): a native modal
// <dialog>, so the browser gives Escape, a focus trap, an inert page behind it
// and focus back on the link that opened it. A bottom sheet below `md`.

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "@/components/site/icons";
import { Button } from "@/components/site/shared/button";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  ctaLabel: string;
  href: string;
  closeLabel: string;
}

export function ConciergePanel({ open, onClose, title, body, ctaLabel, href, closeLabel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Escape fires "close" on a native dialog; keep the parent's state in step.
      onClose={onClose}
      // A click on the backdrop lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 mt-auto w-full max-w-none border-0 border-t border-line bg-ground p-0 text-ink backdrop:bg-ink/60 md:m-auto md:max-w-md md:border"
    >
      {open && (
        <div className="relative px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center text-ink hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <CloseIcon size={18} />
          </button>
          <h2 id={titleId} className="mb-4 pr-10 font-display text-2xl leading-tight">
            {title}
          </h2>
          <p className="mb-6 text-sm leading-relaxed text-ink-soft">{body}</p>
          <Button href={href} external variant="primary" size="lg" className="w-full">
            {ctaLabel}
          </Button>
        </div>
      )}
    </dialog>
  );
}

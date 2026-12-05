"use client";

// A button that opens a panel of links (Shop panel, account menu). A plain
// disclosure, not an ARIA menu: Enter/Space/click toggles, ArrowDown on the
// button opens and lands on the first link, Up/Down/Home/End move between
// the panel's links, Escape closes and returns focus to the button, and
// leaving the panel by Tab or by a click elsewhere closes it. Nothing opens
// on hover alone.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

export const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

interface Props {
  /** Accessible name of the button when it shows an icon only. */
  label?: string;
  trigger: ReactNode;
  triggerClassName: string;
  /** Wrapper classes: "relative" for a small menu, none for a full-width panel. */
  rootClassName?: string;
  panelClassName: string;
  /** Receives `close` so links inside can shut the panel on click. */
  children: (close: () => void) => ReactNode;
}

export function NavDisclosure({
  label,
  trigger,
  triggerClassName,
  rootClassName,
  panelClassName,
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const focusFirst = useRef(false);
  const panelId = useId();

  // Any navigation closes the panel (links, back button, locale switch).
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    if (focusFirst.current) {
      focusFirst.current = false;
      panelRef.current?.querySelector<HTMLElement>("a[href], button")?.focus();
    }
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const close = () => setOpen(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    const onButton = e.target === buttonRef.current;
    if (onButton && e.key === "ArrowDown") {
      e.preventDefault();
      focusFirst.current = true;
      if (open) {
        focusFirst.current = false;
        panelRef.current?.querySelector<HTMLElement>("a[href], button")?.focus();
      } else {
        setOpen(true);
      }
      return;
    }
    if (!open || onButton) return;
    const items = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>("a[href], button") ?? [],
    );
    const i = items.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    const next =
      e.key === "ArrowDown"
        ? items[(i + 1) % items.length]
        : e.key === "ArrowUp"
          ? items[(i - 1 + items.length) % items.length]
          : e.key === "Home"
            ? items[0]
            : e.key === "End"
              ? items[items.length - 1]
              : null;
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  return (
    <div
      ref={rootRef}
      className={rootClassName}
      onKeyDown={onKeyDown}
      // Tab out closes. A null relatedTarget (Safari does not focus buttons or
      // links on click) is ignored so a click inside is never cancelled.
      onBlur={(e) => {
        const to = e.relatedTarget as Node | null;
        if (open && to && !rootRef.current?.contains(to)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`${triggerClassName} ${FOCUS_RING}`}
      >
        {trigger}
      </button>
      <div ref={panelRef} id={panelId} hidden={!open} className={panelClassName}>
        {open ? children(close) : null}
      </div>
    </div>
  );
}

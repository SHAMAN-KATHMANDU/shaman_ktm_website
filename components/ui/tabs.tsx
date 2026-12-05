"use client";

import { ReactNode, createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface TabsCtx {
  value: string;
  setValue: (v: string) => void;
}

const Ctx = createContext<TabsCtx | null>(null);

export function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  children,
}: {
  defaultValue: string;
  value?: string;
  onValueChange?: (v: string) => void;
  children: ReactNode;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const value = controlledValue ?? internal;
  const setValue = (v: string) => {
    setInternal(v);
    onValueChange?.(v);
  };
  return <Ctx.Provider value={{ value, setValue }}>{children}</Ctx.Provider>;
}

// Fades the cut-off edge when tabs overflow, so phones show there is more.
function useOverflowFade() {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setFade(el.scrollWidth - el.scrollLeft - el.clientWidth > 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      el.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  return { ref, fadeClass: fade ? "[mask-image:linear-gradient(to_right,black_85%,transparent)]" : "" };
}

export function TabList({ children }: { children: ReactNode }) {
  const { ref, fadeClass } = useOverflowFade();
  return (
    <div
      ref={ref}
      // position:relative keeps visually-hidden children inside the scroller
      // (otherwise they widen the whole page on phones).
      className={`relative flex max-w-full flex-nowrap gap-0 overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${fadeClass}`}
      role="tablist"
    >
      {children}
    </div>
  );
}

export function Tab({
  value,
  children,
  badge,
  count,
}: {
  value: string;
  children: ReactNode;
  badge?: ReactNode;
  /** A number shown after the label, e.g. orders waiting in this view. */
  count?: number;
}) {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("Tab must be within Tabs");
  const active = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={() => ctx.setValue(value)}
      className={`relative -mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap px-3 py-2 text-sm font-medium transition pointer-coarse:min-h-11 ${
        active
          ? "text-ink"
          : "text-ink-soft hover:text-ink"
      }`}
    >
      {children}
      {count !== undefined && (
        <span className="tabular-nums text-xs font-normal text-ink-soft">{count}</span>
      )}
      {badge}
      {active && (
        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-ink" />
      )}
    </button>
  );
}

export function TabPanel({
  value,
  children,
}: {
  value: string;
  children: ReactNode;
}) {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("TabPanel must be within Tabs");
  if (ctx.value !== value) return null;
  return (
    <div role="tabpanel" className="mt-6 space-y-6">
      {children}
    </div>
  );
}

// Tabs whose views are separate routes (e.g. Blog: Posts / Categories / Tags).
// Rulebook: views of one area are tabs, not extra sidebar entries.
export function TabLinks({
  tabs,
  label,
}: {
  tabs: { href: string; label: string; exact?: boolean }[];
  label: string;
}) {
  const pathname = usePathname();
  // The longest matching href wins, so /blog does not also light up on /blog/tags.
  const active = tabs
    .filter((t) => (t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(t.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav
      aria-label={label}
      className="relative mb-6 flex max-w-full flex-nowrap overflow-x-auto border-b border-line [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((t) => {
        const on = t.href === active;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`relative -mb-px inline-flex shrink-0 items-center whitespace-nowrap px-3 py-2 text-sm font-medium transition pointer-coarse:min-h-11 ${
              on ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
            {on && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}

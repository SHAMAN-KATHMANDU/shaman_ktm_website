"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// Rulebook (persistence): a list's search, filters, sort and page live in the
// URL, so they survive opening a record and coming back, a reload and a
// shared link. Values equal to their default are left out of the URL.
export function useListState<T extends Record<string, string>>(defaults: T) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const defaultsKey = JSON.stringify(defaults);

  const state = useMemo(() => {
    const d = JSON.parse(defaultsKey) as T;
    const out = { ...d };
    for (const k of Object.keys(d) as (keyof T)[]) {
      const v = params.get(k as string);
      if (v !== null) out[k] = v as T[keyof T];
    }
    return out;
  }, [params, defaultsKey]);

  const set = useCallback(
    (patch: Partial<T>, opts: { resetPage?: boolean } = {}) => {
      const d = JSON.parse(defaultsKey) as T;
      const next = new URLSearchParams(params.toString());
      const merged = { ...state, ...patch } as T;
      // Any filter change goes back to page 1 unless told otherwise.
      if (opts.resetPage !== false && "page" in d && !("page" in patch)) {
        merged["page" as keyof T] = d["page" as keyof T];
      }
      for (const k of Object.keys(d)) {
        const v = merged[k as keyof T];
        if (v === undefined || v === d[k as keyof T] || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router, state, defaultsKey],
  );

  const clear = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const d = JSON.parse(defaultsKey) as T;
  const isFiltered = (Object.keys(d) as (keyof T)[]).some(
    (k) => k !== "page" && k !== "size" && k !== "limit" && state[k] !== d[k],
  );

  return { state, set, clear, isFiltered };
}

// Restores the window scroll position for this URL once the list has data
// (Next restores scroll before client-fetched rows exist, so it lands at 0).
export function useScrollRestore(ready: boolean) {
  const pathname = usePathname();
  const params = useSearchParams();
  const key = `sk-scroll:${pathname}?${params.toString()}`;
  const restored = useRef(false);

  const url = `${pathname}?${params.toString()}`;

  useEffect(() => {
    const save = () => {
      // Only once this view has been restored (a short loading list clamps
      // the scroll), and only while the address is still this list's (opening
      // a record scrolls to 0 before this list unmounts).
      if (!restored.current) return;
      const here = `${window.location.pathname}?${new URLSearchParams(window.location.search).toString()}`;
      if (here !== url) return;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {}
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key, url]);

  useEffect(() => {
    if (!ready || restored.current) return;
    let y = 0;
    try {
      y = Number(sessionStorage.getItem(key) ?? 0);
    } catch {}
    window.requestAnimationFrame(() => {
      if (y > 0) window.scrollTo(0, y);
      restored.current = true;
    });
  }, [ready, key]);
}

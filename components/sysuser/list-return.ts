"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// A record page's "back to the list" link keeps the list's search, filters and
// page. The list remembers its query string for this browser tab; the record
// reads it back (rulebook: a record page has a back link to its list).

const KEY = (path: string) => `sk-list-query:${path}`;

/** Call on a list page: remembers its current query string. */
export function useRememberListQuery() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    try {
      sessionStorage.setItem(KEY(pathname), search ? `?${search}` : "");
    } catch {}
  }, [pathname, search]);
}

const noSubscribe = () => () => {};

/** Call on a record page: the list's href with its remembered query. */
export function useListBackHref(listPath: string): string {
  const q = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return sessionStorage.getItem(KEY(listPath)) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  return listPath + q;
}

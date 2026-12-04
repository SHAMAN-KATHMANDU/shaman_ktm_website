"use client";

import { useCallback, useEffect, useState } from "react";

// Loads JSON for a list or record. Keeps the previous result on screen while a
// new URL loads (no flash to empty), checks res.ok, and exposes retry/reload
// for ErrorState and for refreshing after a save.
export function useLoad<T>(url: string | null) {
  const [res, setRes] = useState<{ url: string; n: number; data?: T; failed?: boolean } | null>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!url) return;
    let live = true;
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return (await r.json()) as T;
      })
      .then((data) => live && setRes({ url, n, data }))
      .catch(() => live && setRes((p) => ({ url, n, data: p?.data, failed: true })));
    return () => {
      live = false;
    };
  }, [url, n]);

  const reload = useCallback(() => setN((x) => x + 1), []);
  const current = !!url && res?.url === url && res.n === n;
  return {
    data: res?.data,
    loading: !!url && !current,
    failed: current && !!res?.failed,
    reload,
  };
}

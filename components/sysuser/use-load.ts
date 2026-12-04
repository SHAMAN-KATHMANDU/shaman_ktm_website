"use client";

import { useCallback, useEffect, useState } from "react";

// Loads JSON for a list or record. Keeps the previous result on screen while a
// new URL loads (no flash to empty), checks res.ok, and exposes retry/reload
// for ErrorState and for refreshing after a save. `status` is the HTTP status
// of a failed load (404 = the record is gone), 0 when the request never landed.
export function useLoad<T>(url: string | null) {
  const [res, setRes] = useState<{ url: string; n: number; data?: T; failed?: number } | null>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!url) return;
    let live = true;
    fetch(url)
      .then(async (r) => {
        if (!r.ok) return { url, n, failed: r.status };
        return { url, n, data: (await r.json()) as T };
      })
      .catch(() => ({ url, n, failed: 0 }))
      .then((next) => {
        if (!live) return;
        setRes((p) => ("data" in next ? next : { ...next, data: p?.data }));
      });
    return () => {
      live = false;
    };
  }, [url, n]);

  const reload = useCallback(() => setN((x) => x + 1), []);
  const current = !!url && res?.url === url && res.n === n;
  return {
    data: res?.data,
    loading: !!url && !current,
    failed: current && res?.failed !== undefined,
    status: current ? res?.failed : undefined,
    reload,
  };
}

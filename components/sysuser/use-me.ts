"use client";

import { useEffect, useState } from "react";

export interface Me {
  user: { email?: string; name?: string | null; role?: string } | null;
  /** The staff record linked to this login: outlet and "sold by" defaults. */
  staff: { id: string; name: string; defaultShowroomKey: string | null; active: boolean } | null;
}

// One /auth/me request per page load, shared by the shell and every form.
let cached: Promise<Me> | null = null;

export function loadMe(): Promise<Me> {
  if (!cached) {
    cached = fetch("/api/sysuser/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => ({ user: j?.user ?? null, staff: j?.staff ?? null }))
      .catch(() => {
        cached = null;
        return { user: null, staff: null };
      });
  }
  return cached;
}

export function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    let live = true;
    loadMe().then((m) => live && setMe(m));
    return () => {
      live = false;
    };
  }, []);
  return me;
}

/** Remembers a per-browser "last used" choice (payment method, courier, source). */
export function lastUsed(key: string): string {
  try {
    return window.localStorage.getItem(`sk-last:${key}`) ?? "";
  } catch {
    return "";
  }
}

export function rememberLastUsed(key: string, value: string | null | undefined) {
  try {
    if (value) window.localStorage.setItem(`sk-last:${key}`, value);
  } catch {}
}

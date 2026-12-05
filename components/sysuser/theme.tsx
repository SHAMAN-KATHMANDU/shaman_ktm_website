"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { THEME_KEY, parsePref, resolveMode, type ThemePref } from "./theme-script";

// One small store: the saved choice (localStorage, tried defensively) and the
// system setting. The server and the first client render both see "system",
// then React re-reads the real value, so there is no hydration warning.

const CHANGE = "sk-admin-theme-change";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readPref(): ThemePref {
  try {
    return parsePref(window.localStorage.getItem(THEME_KEY));
  } catch {
    return "system";
  }
}

function systemDark(): boolean {
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  const mq = window.matchMedia?.(DARK_QUERY);
  window.addEventListener(CHANGE, cb);
  window.addEventListener("storage", cb);
  mq?.addEventListener?.("change", cb);
  return () => {
    window.removeEventListener(CHANGE, cb);
    window.removeEventListener("storage", cb);
    mq?.removeEventListener?.("change", cb);
  };
}

export function useThemePref(): [ThemePref, (next: ThemePref) => void] {
  const pref = useSyncExternalStore(subscribe, readPref, () => "system" as ThemePref);
  const set = (next: ThemePref) => {
    try {
      if (next === "system") window.localStorage.removeItem(THEME_KEY);
      else window.localStorage.setItem(THEME_KEY, next);
    } catch {}
    window.dispatchEvent(new Event(CHANGE));
  };
  return [pref, set];
}

/** Keeps data-admin-mode in step with the choice and the system setting.
 *  The inline script does the first paint; this covers live changes, the
 *  login and reset pages, and client-side navigation (inline scripts do not
 *  run on a client render). */
export function ThemeSync() {
  useSyncExternalStore(subscribe, () => `${readPref()}:${systemDark()}`, () => "");
  useLayoutEffect(() => {
    const mode = resolveMode(readPref(), systemDark());
    // All of them: the loading fallback carries its own wrapper beside the layout's.
    document.querySelectorAll("[data-admin-theme]").forEach((el) => el.setAttribute("data-admin-mode", mode));
  });
  return null;
}

const OPTIONS = [
  { value: "system" as const, label: "System", icon: <Monitor size={14} aria-hidden /> },
  { value: "light" as const, label: "Light", icon: <Sun size={14} aria-hidden /> },
  { value: "dark" as const, label: "Dark", icon: <Moon size={14} aria-hidden /> },
];

/** System / Light / Dark. `iconOnly` for the top bar, labelled in the phone sheet. */
export function ThemeControl({ iconOnly = false }: { iconOnly?: boolean }) {
  const [pref, setPref] = useThemePref();
  return (
    <SegmentedControl
      aria-label="Colour theme"
      size="sm"
      iconOnly={iconOnly}
      value={pref}
      onChange={setPref}
      options={OPTIONS}
    />
  );
}

"use client";

// Default loading UI for the entire app. Per-route loading.tsx files override
// this for sections that have richer skeletons.

import { usePathname } from "next/navigation";
import { THEME_KEY, parsePref, resolveMode } from "@/components/sysuser/theme-script";
import { ThemeScriptTag } from "@/components/sysuser/theme-script-tag";

// Client mounts do not run the inline script, so set the mode on the node.
function setMode(el: HTMLElement | null) {
  if (!el) return;
  let pref = null;
  let dark = false;
  try { pref = window.localStorage.getItem(THEME_KEY); } catch {}
  try { dark = window.matchMedia("(prefers-color-scheme: dark)").matches; } catch {}
  el.setAttribute("data-admin-mode", resolveMode(parsePref(pref), dark));
}

export default function Loading() {
  // This fallback also shows for the admin, which keeps its own theme: only
  // mark storefront paths so the palette does not flip while a page streams.
  const pathname = usePathname() ?? "";
  const admin = pathname.startsWith("/sysuser");
  const storefront = !admin && !pathname.startsWith("/upload");
  // On a cold start this fallback can stream before the admin layout (and its
  // theme script) does, so it must carry the admin theme itself or a dark
  // admin flashes the light default.
  if (admin) {
    return (
      <div
        data-admin-theme
        ref={setMode}
        suppressHydrationWarning
        className="min-h-screen bg-bone text-ink flex items-center justify-center px-6"
      >
        <ThemeScriptTag />
        <Progress storefront={false} />
      </div>
    );
  }
  return (
    <div
      {...(storefront ? { "data-storefront": "" } : {})}
      className="min-h-[60vh] flex items-center justify-center px-6"
    >
      <Progress storefront={storefront} />
    </div>
  );
}

function Progress({ storefront }: { storefront: boolean }) {
  return (
    <div className="text-center">
      {/* A slim line travelling along a hairline — square, quiet. */}
      <div className="mx-auto h-px w-40 overflow-hidden bg-line" aria-hidden>
        <div className={`h-full w-1/3 ${storefront ? "bg-accent" : "bg-metal-deep"} animate-lux-progress`} />
      </div>
      <p className="mt-4 text-xs uppercase tracking-[0.2em] text-ink-soft">
        Loading
      </p>
    </div>
  );
}

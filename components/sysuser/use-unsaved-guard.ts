"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { confirm } from "@/components/ui/confirm";

// Rulebook (persistence): unsaved input warns before it is lost. Covers reloads
// and closing the tab (beforeunload) and links inside the admin (sidebar,
// breadcrumbs, back links), which beforeunload never sees in a client-side app.
export function useUnsavedGuard(dirty: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab/window
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      void confirm({
        title: "Leave without saving?",
        description: "Your changes on this page have not been saved.",
        confirmLabel: "Leave",
        cancelLabel: "Stay",
        variant: "danger",
      }).then((ok) => {
        if (ok) {
          window.removeEventListener("beforeunload", onBeforeUnload);
          router.push(url.pathname + url.search + url.hash);
        }
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    // Capture phase, so this runs before Next's <Link> navigates.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router]);
}

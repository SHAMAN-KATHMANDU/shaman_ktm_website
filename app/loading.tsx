"use client";

// Default loading UI for the entire app. Per-route loading.tsx files override
// this for sections that have richer skeletons.

import { usePathname } from "next/navigation";

export default function Loading() {
  // This fallback also shows for the admin, which keeps its own theme: only
  // mark storefront paths so the palette does not flip while a page streams.
  const pathname = usePathname() ?? "";
  const storefront = !pathname.startsWith("/sysuser") && !pathname.startsWith("/upload");
  return (
    <div
      {...(storefront ? { "data-storefront": "" } : {})}
      className="min-h-[60vh] flex items-center justify-center px-6"
    >
      <div className="text-center">
        {/* A slim line travelling along a hairline — square, quiet. */}
        <div className="mx-auto h-px w-40 overflow-hidden bg-line" aria-hidden>
          <div className={`h-full w-1/3 ${storefront ? "bg-accent" : "bg-metal-deep"} animate-lux-progress`} />
        </div>
        <p className="mt-4 text-xs uppercase tracking-[0.2em] text-ink-soft">
          Loading
        </p>
      </div>
    </div>
  );
}

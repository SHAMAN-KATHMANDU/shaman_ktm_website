// Loading state for storefront routes (loading.tsx): a heading bar and rows,
// shown the moment navigation starts. Rulebook section 4: never a blank area.
// `data-storefront` keeps the palette from flipping while the page streams.

import { Skeleton } from "@/components/ui/skeleton";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/getDictionary";

export async function PageSkeleton({
  variant = "list",
  narrow = false,
}: {
  variant?: "list" | "article" | "form";
  narrow?: boolean;
}) {
  const label = getDictionary(await getLocale()).common.loading;
  return (
    <section
      data-storefront
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`mx-auto px-6 py-12 md:px-10 ${narrow ? "max-w-[460px]" : "max-w-[1100px]"}`}
    >
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="mb-10 h-10 w-2/3 max-w-md" />
      {variant === "list" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[4/3] w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      )}
      {variant === "article" && (
        <div className="max-w-[760px] space-y-4">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className={`h-4 ${i % 3 === 2 ? "w-2/3" : "w-full"}`} />
          ))}
        </div>
      )}
      {variant === "form" && (
        <div className="space-y-5">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-12 w-full" />
            </div>
          ))}
          <Skeleton className="h-14 w-full" />
        </div>
      )}
      <span className="sr-only">{label}</span>
    </section>
  );
}

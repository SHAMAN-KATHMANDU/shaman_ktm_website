"use client";

// A product with no approved review shows no review block (D-60 details), only
// this quiet link, which opens the existing review form.

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ReviewForm } from "@/components/site/shared/review-form";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";

export function WriteReview({ productId }: { productId: string }) {
  const t = getDictionary(splitLocale(usePathname()).locale).reviews;
  const [open, setOpen] = useState(false);
  return (
    <section className="mt-16 border-t border-line pt-6">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="write-review-form"
        className="label-nav text-[11px] text-mute underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {t.formHeading}
      </button>
      {open && (
        <div id="write-review-form" className="mt-8 max-w-xl">
          <ReviewForm productId={productId} />
        </div>
      )}
    </section>
  );
}

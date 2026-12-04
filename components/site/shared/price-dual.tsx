"use client";

import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { formatNpr } from "@/lib/format";

interface Props {
  npr: number;
  /** Whole dollars at today's rate; WP-07 supplies it. Omitted, only NPR shows. */
  usd?: number | null;
  className?: string;
}

/** "NPR 60,000" with, when `usd` is given, "approx. USD 410" beside it. */
export function PriceDual({ npr, usd, className = "" }: Props) {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 tabular-nums ${className}`}>
      <span>{formatNpr(npr)}</span>
      {usd != null && (
        <span className="text-mute">
          {t.product.approxUsd.replace("{n}", Math.round(usd).toLocaleString("en-US"))}
        </span>
      )}
    </span>
  );
}

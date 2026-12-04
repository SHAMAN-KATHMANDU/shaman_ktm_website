"use client";

import { usePathname } from "next/navigation";
import { splitLocale } from "@/lib/i18n/locale";
import { getDictionary } from "@/lib/i18n/getDictionary";
import { formatNpr } from "@/lib/format";
import { nprToUsd } from "@/lib/fx/convert";
import { useFx } from "./fx-context";

interface Props {
  npr: number;
  /** Whole dollars; overrides the daily rate from the root layout. Omitted and without a rate, only NPR shows. */
  usd?: number | null;
  className?: string;
  /** Extra classes for the dollar figure, e.g. a smaller size beside a large price. */
  usdClassName?: string;
}

/** "NPR 60,000" with "approx. USD 410" beside it at the day's NRB rate (D-61, D-62). */
export function PriceDual({ npr, usd, className = "", usdClassName = "" }: Props) {
  const { locale } = splitLocale(usePathname());
  const t = getDictionary(locale);
  const fx = useFx();
  const dollars = usd !== undefined ? usd : nprToUsd(npr, fx?.rate);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 tabular-nums ${className}`}>
      <span>{formatNpr(npr)}</span>
      {dollars != null && (
        <span
          className={`text-mute ${usdClassName}`}
          title={fx ? t.product.fxNote.replace("{date}", fx.date).replace("{rate}", fx.rate.toFixed(2)) : undefined}
        >
          {t.product.approxUsd.replace("{n}", Math.round(dollars).toLocaleString("en-US"))}
        </span>
      )}
    </span>
  );
}

/** One line under a price block saying which rate the dollars use; nothing without a rate. */
export function FxNote({ className = "" }: { className?: string }) {
  const { locale } = splitLocale(usePathname());
  const fx = useFx();
  if (!fx) return null;
  return (
    <p className={`text-small text-mute ${className}`}>
      {getDictionary(locale).product.fxNote.replace("{date}", fx.date).replace("{rate}", fx.rate.toFixed(2))}
    </p>
  );
}

/** Pure FX helpers, safe to import from client components. */

/** Whole US dollars for an NPR amount, at `rate` NPR per 1 USD. null when the rate is unusable. */
export function nprToUsd(npr: number, rate: number | null | undefined): number | null {
  if (!rate || !Number.isFinite(rate) || rate <= 0 || !Number.isFinite(npr)) return null;
  return Math.round(npr / rate);
}

/** Calendar day (YYYY-MM-DD) in Nepal time, UTC+5:45 with no daylight saving. */
export function nepalDay(at: Date): string {
  return new Date(at.getTime() + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
}

export interface FxRateInfo {
  /** NPR per 1 USD. */
  rate: number;
  /** The day the source published this rate for, YYYY-MM-DD. */
  date: string;
}

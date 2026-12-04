// Delivery-log date ranges, always in Nepal time (UTC+05:45, no daylight
// saving): a "day" starts at 00:00 Nepal time whatever the browser's zone is.
// The old page sent "From" as UTC midnight (05:45 Nepal) but "To" in local
// time, so the first 5h45m of the From day were missing.

export type DeliveryPeriod = "all" | "today" | "week" | "month" | "custom";

const NPT_OFFSET_MIN = 5 * 60 + 45;

/** Today's date as YYYY-MM-DD in Nepal. */
export function nepalToday(now: Date = new Date()): string {
  return new Date(now.getTime() + NPT_OFFSET_MIN * 60_000).toISOString().slice(0, 10);
}

const startOf = (ymd: string) => new Date(`${ymd}T00:00:00+05:45`).toISOString();
const endOf = (ymd: string) => new Date(`${ymd}T23:59:59.999+05:45`).toISOString();

/** The `from`/`to` ISO instants the API expects, or none for all time. */
export function deliveryRange(
  period: DeliveryPeriod,
  custom: { from?: string; to?: string } = {},
  now: Date = new Date(),
): { from?: string; to?: string } {
  const today = nepalToday(now);
  if (period === "today") return { from: startOf(today), to: endOf(today) };
  if (period === "week") {
    // Weeks run Sunday to Saturday, as the shops keep them.
    const [y, m, d] = today.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const sunday = new Date(Date.UTC(y, m - 1, d - dow)).toISOString().slice(0, 10);
    return { from: startOf(sunday), to: endOf(today) };
  }
  if (period === "month") return { from: startOf(`${today.slice(0, 8)}01`), to: endOf(today) };
  if (period === "custom") {
    return {
      from: custom.from ? startOf(custom.from) : undefined,
      to: custom.to ? endOf(custom.to) : undefined,
    };
  }
  return {};
}

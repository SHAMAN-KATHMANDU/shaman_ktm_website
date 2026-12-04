// Labels and date ranges the sales screens share. Pure, safe in the browser.
import { adToBs, bsToAd } from "@/lib/dates";

export const CHANNELS = [
  { value: "showroom", label: "Showroom" },
  { value: "online", label: "Online" },
  { value: "wholesale_b2b", label: "Wholesale" },
  { value: "event", label: "Event" },
];

export const channelLabel = (v: string) =>
  CHANNELS.find((c) => c.value === v)?.label ?? v;

export const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  void: "Void",
};

export const STATUS_TONE: Record<string, "neutral" | "gold" | "success" | "danger" | "muted"> = {
  draft: "muted",
  confirmed: "success",
  void: "danger",
};

export type SalePeriod = "today" | "week" | "month" | "all";

export const PERIODS: { value: SalePeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
];

const KATHMANDU_OFFSET = "+05:45";

function nepalYmd(now: Date): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * The `from` instant (ISO, Nepal midnight) for a period filter, or undefined
 * for all time. Week starts on Sunday; month is the Bikram Sambat month the
 * sales list already shows dates in.
 */
export function periodFrom(period: string, now: Date = new Date()): string | undefined {
  const today = nepalYmd(now);
  let day: string;
  if (period === "today") day = today;
  else if (period === "week") {
    const t = new Date(`${today}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - t.getUTCDay());
    day = t.toISOString().slice(0, 10);
  } else if (period === "month") {
    const bs = adToBs(now); // "YYYY-MM-DD" in BS
    day = bsToAd(`${bs.slice(0, 7)}-01`).toISOString().slice(0, 10);
  } else return undefined;
  return `${day}T00:00:00${KATHMANDU_OFFSET}`;
}

// Vocabulary and date helpers shared by the Leads list and the lead page.

export const STATUSES = ["new", "hot", "warm", "cold", "purchase", "dnc"] as const;
export type LeadStatusValue = (typeof STATUSES)[number];
export const TERMINAL = ["purchase", "dnc"];

export const STATUS_TONE: Record<string, "neutral" | "gold" | "success" | "danger" | "muted"> = {
  new: "neutral",
  hot: "gold",
  warm: "gold",
  cold: "muted",
  purchase: "success",
  dnc: "danger",
};

export const STATUS_LABEL: Record<string, string> = {
  new: "New",
  hot: "Hot",
  warm: "Warm",
  cold: "Cold",
  purchase: "Purchased",
  dnc: "Do not contact",
};

export const INTERESTS = [
  { value: "retail", label: "Retail" },
  { value: "wholesale_b2b", label: "Wholesale" },
  { value: "custom_order", label: "Custom order" },
];

export const interestLabel = (v: string) =>
  INTERESTS.find((i) => i.value === v)?.label ?? v;

// Same shape the API enforces (LEAD_PHONE_PATTERN), so the form can say so first.
export const PHONE_PATTERN = /^\+?[0-9 ()-]{7,20}$/;

const NEPAL = "Asia/Kathmandu";

/** The Nepal-local calendar day of an ISO instant, "YYYY-MM-DD" (what DateInput holds). */
export function nepalDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return new Intl.DateTimeFormat("en-CA", { timeZone: NEPAL }).format(new Date(iso));
}

/** A DateInput day as the ISO instant the API stores: UTC midnight of that day (what the Telegram lead flow writes, so MCP readers see one convention). */
export function dateToIso(day: string | null | undefined): string | null {
  if (!day) return null;
  return new Date(`${day}T00:00:00Z`).toISOString();
}

/** "4 Dec 2026" for a stored instant, in Nepal time. */
export function fmtDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: NEPAL,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function fmtDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: NEPAL,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Where the lead page's back link returns to (keeps the list's filters). */
export const LIST_RETURN_KEY = "sk-crm-list";

import { prisma } from "@/lib/db";
import { nepalDay, type FxRateInfo } from "./convert";

// D-82: the rate is Nepal Rastra Bank's published daily rate for USD. We use
// the BUYING rate: it is what a bank pays in rupees for a dollar, so NPR / buy
// is the dollars a visitor needs to cover a price (the selling rate would show
// a slightly smaller, flattering figure).
const NRB_URL = "https://www.nrb.org.np/api/forex/v1/rates";
const SOURCE = "nrb-buy";
const TIMEOUT_MS = 4000;
const RETRY_AFTER_FAILURE_MS = 60 * 60_000;

export interface FxRow extends FxRateInfo {
  fetchedAt: Date;
}

export interface FxStore {
  latest(): Promise<FxRow | null>;
  save(row: FxRow): Promise<void>;
}

const asDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

export const prismaFxStore: FxStore = {
  async latest() {
    const r = await prisma.fxRate.findFirst({
      where: { currency: "USD" },
      orderBy: { date: "desc" },
    });
    return r ? { rate: r.rate, date: r.date.toISOString().slice(0, 10), fetchedAt: r.fetchedAt } : null;
  },
  async save(row) {
    await prisma.fxRate.upsert({
      where: { date_currency: { date: asDate(row.date), currency: "USD" } },
      create: { date: asDate(row.date), currency: "USD", rate: row.rate, source: SOURCE, fetchedAt: row.fetchedAt },
      update: { rate: row.rate, source: SOURCE, fetchedAt: row.fetchedAt },
    });
  },
};

// NRB enters a day's rate a few seconds after Nepal midnight, so a row fetched before
// 00:05 that still carries yesterday's date is not today's rate yet.
function isFresh(row: FxRow, today: string): boolean {
  if (nepalDay(row.fetchedAt) !== today) return false;
  if (row.date === today) return true;
  const nepal = new Date(row.fetchedAt.getTime() + (5 * 60 + 45) * 60_000);
  return nepal.getUTCHours() * 60 + nepal.getUTCMinutes() >= 5;
}

/** Newest USD buying rate in NRB's answer (units are divided out). Throws when there is none. */
export function parseNrbUsd(body: unknown): FxRateInfo {
  const payload = (body as { data?: { payload?: unknown } })?.data?.payload;
  let best: FxRateInfo | null = null;
  for (const entry of Array.isArray(payload) ? payload : []) {
    const rates: unknown[] = Array.isArray(entry?.rates) ? entry.rates : [];
    const usd = rates.find((r) => (r as { currency?: { iso3?: string } })?.currency?.iso3 === "USD") as
      | { currency: { unit?: number }; buy?: string }
      | undefined;
    const rate = Number(usd?.buy) / (usd?.currency.unit || 1);
    const date = String(entry?.date ?? "");
    if (usd && rate > 0 && Number.isFinite(rate) && /^\d{4}-\d{2}-\d{2}$/.test(date) && (!best || date > best.date)) {
      best = { rate, date };
    }
  }
  if (!best) throw new Error("NRB answer holds no USD rate");
  return best;
}

async function fetchNrbUsd(fetchFn: typeof fetch, now: Date): Promise<FxRateInfo> {
  // A week back, so a day NRB has not published yet still returns the previous rate.
  const from = nepalDay(new Date(now.getTime() - 7 * 86_400_000));
  const url = `${NRB_URL}?page=1&per_page=10&from=${from}&to=${nepalDay(now)}`;
  const res = await fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  if (!res.ok) throw new Error(`NRB answered ${res.status}`);
  return parseNrbUsd(await res.json());
}

// In-process throttle on top of the stored fetchedAt: one fetch per Nepal day on
// success; after a failure, at most one retry an hour. shortcut: a single server
// process (one container), so no cross-instance lock; add one if we scale out.
let doneDay: string | null = null;
let lastAttempt = 0;

export function resetFxThrottle(): void {
  doneDay = null;
  lastAttempt = 0;
  memo = null;
}

/**
 * Fetches today's rate unless one was already fetched this Nepal day. Never
 * throws: when the source is down or slow the last good rate stays in the store.
 * Call it from `after()` so it never holds up a page.
 */
export async function refreshFxRate(
  deps: { store?: FxStore; fetchFn?: typeof fetch; now?: Date } = {},
): Promise<"fetched" | "fresh" | "skipped" | "failed"> {
  const { store = prismaFxStore, fetchFn = fetch, now = new Date() } = deps;
  const today = nepalDay(now);
  if (doneDay === today) return "fresh";
  if (now.getTime() - lastAttempt < RETRY_AFTER_FAILURE_MS) return "skipped";
  lastAttempt = now.getTime();
  try {
    const latest = await store.latest();
    if (latest && isFresh(latest, today)) {
      doneDay = today;
      lastAttempt = 0; // a fresh check must not hold back tomorrow's first fetch
      return "fresh";
    }
    await store.save({ ...(await fetchNrbUsd(fetchFn, now)), fetchedAt: now });
    doneDay = today;
    lastAttempt = 0;
    return "fetched";
  } catch (err) {
    console.warn("[fx] USD rate refresh failed, keeping the last good rate:", (err as Error).message);
    return "failed";
  }
}

/** The last good USD rate and the day it was published for; null before the first successful fetch. */
export async function readFxRate(store: FxStore = prismaFxStore): Promise<FxRateInfo | null> {
  try {
    const row = await store.latest();
    return row ? { rate: row.rate, date: row.date } : null;
  } catch {
    return null;
  }
}

// Read for the root layout: a rate changes once a day, so a found rate is kept five
// minutes in memory (null is never kept, so the first fetch shows up at once).
let memo: { value: FxRateInfo; at: number } | null = null;

export async function getFxRate(now = Date.now()): Promise<FxRateInfo | null> {
  if (memo && now - memo.at < 5 * 60_000) return memo.value;
  const value = await readFxRate();
  memo = value ? { value, at: now } : null;
  return value;
}

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

import { nepalDay, nprToUsd } from "@/lib/fx/convert";
import { parseNrbUsd, readFxRate, refreshFxRate, resetFxThrottle, type FxRow, type FxStore } from "@/lib/fx/rate";

const nrb = (buy: string, date = "2026-12-05", unit = 1) => ({
  data: {
    payload: [
      {
        date,
        rates: [
          { currency: { iso3: "INR", unit: 100 }, buy: "160.00", sell: "160.15" },
          { currency: { iso3: "USD", unit }, buy, sell: "999" },
        ],
      },
    ],
  },
});
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as Response;

function memoryStore(initial: FxRow | null = null): FxStore & { rows: FxRow[] } {
  const rows: FxRow[] = initial ? [initial] : [];
  return {
    rows,
    latest: async () => [...rows].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null,
    save: async (r) => void rows.push(r),
  };
}

beforeEach(() => resetFxThrottle());

describe("nprToUsd", () => {
  it("rounds to whole dollars", () => {
    expect(nprToUsd(60000, 146.5)).toBe(410);
    expect(nprToUsd(1000, 147.39)).toBe(7);
    expect(nprToUsd(73, 147)).toBe(0);
  });
  it("returns null for an unusable rate", () => {
    expect(nprToUsd(60000, null)).toBeNull();
    expect(nprToUsd(60000, 0)).toBeNull();
    expect(nprToUsd(60000, NaN)).toBeNull();
  });
});

describe("nepalDay", () => {
  it("rolls over at 18:15 UTC", () => {
    expect(nepalDay(new Date("2026-12-05T18:14:00Z"))).toBe("2026-12-05");
    expect(nepalDay(new Date("2026-12-05T18:15:00Z"))).toBe("2026-12-06");
  });
});

describe("parseNrbUsd", () => {
  it("takes the USD buying rate of the newest day and divides the unit out", () => {
    expect(parseNrbUsd(nrb("147.39"))).toEqual({ rate: 147.39, date: "2026-12-05" });
    expect(parseNrbUsd(nrb("1473.9", "2026-12-05", 10)).rate).toBeCloseTo(147.39);
  });
  it("throws when there is no USD rate", () => {
    expect(() => parseNrbUsd({ data: { payload: [] } })).toThrow();
    expect(() => parseNrbUsd(null)).toThrow();
  });
});

describe("refreshFxRate", () => {
  const now = new Date("2026-12-05T06:00:00Z");

  it("fetches once, stores the rate, and does not fetch again the same Nepal day", async () => {
    const store = memoryStore();
    const fetchFn = vi.fn(async () => ok(nrb("147.39")));
    expect(await refreshFxRate({ store, fetchFn, now })).toBe("fetched");
    expect(await refreshFxRate({ store, fetchFn, now: new Date("2026-12-05T12:00:00Z") })).toBe("fresh");
    resetFxThrottle(); // a restart: the stored fetchedAt still stops a second fetch
    expect(await refreshFxRate({ store, fetchFn, now: new Date("2026-12-05T13:00:00Z") })).toBe("fresh");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(store.rows).toHaveLength(1);
    expect(await readFxRate(store)).toEqual({ rate: 147.39, date: "2026-12-05" });
  });

  it("fetches again the next Nepal day", async () => {
    const store = memoryStore();
    const fetchFn = vi.fn(async () => ok(nrb("147.39")));
    await refreshFxRate({ store, fetchFn, now });
    await refreshFxRate({ store, fetchFn: async () => ok(nrb("148.00", "2026-12-06")), now: new Date("2026-12-06T06:00:00Z") });
    expect(await readFxRate(store)).toEqual({ rate: 148, date: "2026-12-06" });
  });

  it("keeps the last good rate and its date when the source is down or slow", async () => {
    const store = memoryStore({ rate: 147.39, date: "2026-12-04", fetchedAt: new Date("2026-12-04T06:00:00Z") });
    const down = vi.fn(async () => Promise.reject(new Error("timeout")));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await refreshFxRate({ store, fetchFn: down, now })).toBe("failed");
    expect(await readFxRate(store)).toEqual({ rate: 147.39, date: "2026-12-04" });
    const bad = vi.fn(async () => ({ ok: false, status: 503 }) as Response);
    resetFxThrottle();
    expect(await refreshFxRate({ store, fetchFn: bad, now })).toBe("failed");
    expect(store.rows).toHaveLength(1);
  });

  it("retries a failed fetch at most once an hour", async () => {
    const store = memoryStore();
    const fetchFn = vi.fn(async () => Promise.reject(new Error("down")));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await refreshFxRate({ store, fetchFn, now });
    expect(await refreshFxRate({ store, fetchFn, now: new Date(now.getTime() + 30 * 60_000) })).toBe("skipped");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await refreshFxRate({ store, fetchFn, now: new Date(now.getTime() + 61 * 60_000) });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("refetches when the stored row was fetched just before NRB published the day", async () => {
    // 00:00:30 Nepal on 2026-12-05 = 2026-12-04T18:15:30Z: still yesterday's rate.
    const early = new Date("2026-12-04T18:15:30Z");
    const store = memoryStore({ rate: 147.39, date: "2026-12-04", fetchedAt: early });
    const fetchFn = vi.fn(async () => ok(nrb("148.00", "2026-12-05")));
    expect(await refreshFxRate({ store, fetchFn, now })).toBe("fetched");
    // a row fetched later in the day with an older date counts as fresh (NRB had nothing newer)
    resetFxThrottle();
    const late = memoryStore({ rate: 147.39, date: "2026-12-04", fetchedAt: new Date("2026-12-05T02:00:00Z") });
    expect(await refreshFxRate({ store: late, fetchFn, now })).toBe("fresh");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("a fresh check late in the day does not block the first fetch after midnight", async () => {
    const store = memoryStore({ rate: 147.39, date: "2026-12-05", fetchedAt: new Date("2026-12-05T10:00:00Z") });
    const fetchFn = vi.fn(async () => ok(nrb("148.00", "2026-12-06")));
    expect(await refreshFxRate({ store, fetchFn, now: new Date("2026-12-05T18:00:00Z") })).toBe("fresh");
    expect(await refreshFxRate({ store, fetchFn, now: new Date("2026-12-05T18:30:00Z") })).toBe("fetched");
  });

  it("reads null before any rate exists, and when the store throws", async () => {
    expect(await readFxRate(memoryStore())).toBeNull();
    expect(await readFxRate({ latest: async () => Promise.reject(new Error("db")), save: async () => {} })).toBeNull();
  });
});

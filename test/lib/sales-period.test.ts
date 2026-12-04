import { describe, expect, it } from "vitest";
import { periodFrom } from "@/lib/sales/ui";

describe("periodFrom (Nepal local dates)", () => {
  // 2026-08-09 20:30 UTC is already 2026-08-10 02:15 in Kathmandu: a Monday,
  // in Bikram Sambat 2083-04-25.
  const now = new Date("2026-08-09T20:30:00Z");

  it("all time has no lower bound", () => {
    expect(periodFrom("all", now)).toBeUndefined();
  });
  it("today starts at Nepal midnight of the Nepal date", () => {
    expect(periodFrom("today", now)).toBe("2026-08-10T00:00:00+05:45");
  });
  it("week starts on the Sunday before", () => {
    expect(periodFrom("week", now)).toBe("2026-08-09T00:00:00+05:45");
  });
  it("month starts on the first of the BS month", () => {
    // 2083-04-01 BS = 2026-07-17 AD (Shrawan 1)
    expect(periodFrom("month", now)).toBe("2026-07-17T00:00:00+05:45");
  });
});

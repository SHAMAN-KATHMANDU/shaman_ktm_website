import { describe, expect, it } from "vitest";
import { deliveryRange, nepalToday } from "@/components/sysuser/orders/delivery-range";

// 2026-12-04 is a Friday. 20:00 UTC on Dec 3 is already 01:45 on Dec 4 in Nepal.
const now = new Date("2026-12-03T20:00:00Z");

describe("delivery range (Nepal time)", () => {
  it("uses the Nepal date, not the UTC date", () => {
    expect(nepalToday(now)).toBe("2026-12-04");
  });

  it("a day starts at 00:00 Nepal (18:15 UTC the day before)", () => {
    expect(deliveryRange("today", {}, now)).toEqual({
      from: "2026-12-03T18:15:00.000Z",
      to: "2026-12-04T18:14:59.999Z",
    });
  });

  it("custom From and To use the same zone", () => {
    const r = deliveryRange("custom", { from: "2026-12-01", to: "2026-12-01" });
    expect(r.from).toBe("2026-11-30T18:15:00.000Z");
    expect(r.to).toBe("2026-12-01T18:14:59.999Z");
  });

  it("the week starts on Sunday and the month on the 1st", () => {
    expect(deliveryRange("week", {}, now).from).toBe("2026-11-28T18:15:00.000Z"); // Sun 29 Nov
    expect(deliveryRange("month", {}, now).from).toBe("2026-11-30T18:15:00.000Z"); // 1 Dec
  });

  it("all time has no bounds", () => {
    expect(deliveryRange("all")).toEqual({});
  });
});

import { describe, it, expect } from "vitest";
import { isEmail, isPhone, phoneDigitCount } from "@/lib/form-checks";

describe("form checks", () => {
  it("accepts ordinary email addresses and rejects the rest", () => {
    expect(isEmail("a@b.co")).toBe(true);
    expect(isEmail("  name@example.com ")).toBe(true);
    expect(isEmail("name@example")).toBe(false);
    expect(isEmail("name example@x.com")).toBe(false);
    expect(isEmail("")).toBe(false);
  });

  it("counts digits only, so spaces, dashes and +977 do not matter", () => {
    expect(phoneDigitCount("+977 981-234-5678")).toBe(13);
    expect(phoneDigitCount("98 12 34 56 78")).toBe(10);
  });

  it("keeps checkout's rule: at least 10 digits", () => {
    expect(isPhone("9812345678")).toBe(true);
    expect(isPhone("981234567")).toBe(false);
    expect(isPhone("+977-9812345678")).toBe(true);
  });
});

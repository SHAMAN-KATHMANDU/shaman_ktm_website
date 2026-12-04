import { describe, expect, it } from "vitest";
import { canBuyOnline, onlineUnits, productReady } from "@/lib/stock/buyable";

describe("online buying rule (checkout's own)", () => {
  it("variation: the selected variation's Online count decides", () => {
    expect(canBuyOnline(onlineUnits({ hasVariations: true, stockQuantity: 9, variationStock: 2 }))).toBe(true);
    // The product-level count is ignored once variations exist.
    expect(canBuyOnline(onlineUnits({ hasVariations: true, stockQuantity: 9, variationStock: 0 }))).toBe(false);
    expect(canBuyOnline(onlineUnits({ hasVariations: true, variationStock: undefined }))).toBe(false);
  });

  it("no variations: stockQuantity above zero", () => {
    expect(canBuyOnline(onlineUnits({ hasVariations: false, stockQuantity: 1 }))).toBe(true);
    expect(canBuyOnline(onlineUnits({ hasVariations: false, stockQuantity: 0 }))).toBe(false);
  });

  it("untracked (null or missing) is reserve only (D-85)", () => {
    expect(onlineUnits({ hasVariations: false, stockQuantity: null })).toBeNull();
    expect(canBuyOnline(onlineUnits({ hasVariations: false, stockQuantity: null }))).toBe(false);
    expect(canBuyOnline(onlineUnits({ hasVariations: false }))).toBe(false);
  });

  it("the catalogue's ready flag agrees with the product page", () => {
    expect(productReady(null, [])).toBe(false);
    expect(productReady(3, [])).toBe(true);
    expect(productReady(0, [])).toBe(false);
    expect(productReady(50, [0, 0])).toBe(false);
    expect(productReady(null, [0, 4])).toBe(true);
    expect(productReady(3, [], true)).toBe(false); // price on enquiry: reserved, not bought
  });
});

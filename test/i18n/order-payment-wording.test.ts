// R7-4 (D-121): the order page says "Payment pending" for any unpaid order and
// "Cash on delivery" only for the cash-on-delivery method, in both languages.
import { describe, it, expect } from "vitest";
import en from "@/lib/i18n/messages/en.json";
import ne from "@/lib/i18n/messages/ne.json";

describe("order page payment wording (D-121)", () => {
  it("an unpaid order of any method reads Payment pending, with no cash claim", () => {
    expect(en.account.orders.paymentPending).toBe("Payment pending");
    expect(ne.account.orders.paymentPending).toBe("भुक्तानी बाँकी");
  });

  it("only the cod method is called cash on delivery", () => {
    expect(en.account.orders.paymentMethods.cod).toBe("Cash on delivery");
    expect(ne.account.orders.paymentMethods.cod).toBe("डेलिभरीमा नगद");
    for (const lang of [en, ne]) {
      const others = { ...lang.account.orders.paymentMethods } as Record<string, string>;
      delete others.cod;
      for (const label of Object.values(others)) expect(label).not.toMatch(/cash on delivery|डेलिभरीमा नगद/i);
    }
  });
});

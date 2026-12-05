// The storefront Button renders type="button" unless told otherwise, so a form's
// main button must say type="submit" or clicking it (and Enter) sends nothing.
// The checkout API must accept the null the checkout form sends for empty notes.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const FORMS = ["app/account/login/page.tsx", "app/account/register/page.tsx", "app/account/forgot/page.tsx", "app/account/reset/page.tsx"];

describe("storefront account forms submit", () => {
  for (const file of FORMS) {
    it(`${file}: the button inside the form is type="submit"`, () => {
      const src = readFileSync(file, "utf8");
      const form = src.slice(src.indexOf("<form"), src.indexOf("</form>"));
      expect(form).toMatch(/<Button\b[^>]*type="submit"/);
    });
  }
});

describe("checkout notes", () => {
  it("the order API accepts notes: null (what the checkout page sends when empty)", () => {
    const page = readFileSync("app/checkout/page.tsx", "utf8");
    const api = readFileSync("app/api/customer/orders/route.ts", "utf8");
    expect(page).toContain("notes: notes.trim() || null");
    expect(api).toMatch(/notes: z\.string\(\)\.trim\(\)\.max\(500\)\.nullable\(\)\.optional\(\)/);
  });
  it("after placing an order the empty-cart redirect does not beat the order page", () => {
    const page = readFileSync("app/checkout/page.tsx", "utf8");
    expect(page).toMatch(/items\.length === 0 && !placedRef\.current/);
    expect(page.match(/placedRef\.current = true;\s*clear\(\);/g)?.length).toBe(2);
  });
  it("checkout no longer offers the closed Jhamsikhel zone (R4-1)", () => {
    const page = readFileSync("app/checkout/page.tsx", "utf8");
    expect(page).toContain('const DELIVERY_ZONES: DeliveryZone[] = ["thamel", "gongabu", "shipping"];');
  });
});

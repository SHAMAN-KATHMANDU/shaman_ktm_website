// WP-14 guard: public forms follow the component rulebook (docs/ui/component-rules.md).
// A source scan, like storefront-tokens.test.ts: cheap, and it fails on the old habits.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..", "..");
const FORM_FILES = [
  "app/checkout/page.tsx",
  "app/account/login/page.tsx",
  "app/account/register/page.tsx",
  "app/account/forgot/page.tsx",
  "app/account/reset/page.tsx",
  "app/account/password/page.tsx",
  "components/site/wholesale/wholesale-enquiry-form.tsx",
  "components/site/shared/review-form.tsx",
];
const src = (f: string) => readFileSync(join(ROOT, f), "utf8");

describe("public forms", () => {
  for (const f of FORM_FILES) {
    const s = src(f);
    it(`${f}: no native select, no type=number text box`, () => {
      expect(s).not.toMatch(/<select[\s>]/);
      expect(s).not.toMatch(/type="number"/);
    });
    it(`${f}: every form says noValidate (inline messages, not browser bubbles)`, () => {
      const forms = s.match(/<form[\s>]/g)?.length ?? 0;
      const quiet = s.match(/noValidate/g)?.length ?? 0;
      expect(quiet).toBeGreaterThanOrEqual(forms);
    });
  }

  it("the shared Button defaults to type=button, so a submit button must say type=\"submit\"", () => {
    // Login, register, forgot and reset once shipped buttons that never submitted.
    for (const f of FORM_FILES) {
      const s = src(f);
      const submitButtons = s.match(/<Button\b[^>]*>\s*\{[^}]*(submit|placeOrder|update)[^}]*\}/g) ?? [];
      for (const b of submitButtons) expect(b, `${f}: ${b}`).toMatch(/type="submit"/);
    }
  });

  it("checkout sends the same request body as before", () => {
    const s = src("app/checkout/page.tsx");
    expect(s).toContain("notes: notes.trim() || null");
    expect(s).toContain("paymentMethod,");
    expect(s).toContain('"/api/customer/orders"');
  });

  it("the cart uses a stepper with min and max, not hand-made − and + buttons", () => {
    const s = src("app/cart/page.tsx");
    expect(s).toContain("<NumberInput");
    expect(s).toContain("max={MAX_QUANTITY}");
  });
});

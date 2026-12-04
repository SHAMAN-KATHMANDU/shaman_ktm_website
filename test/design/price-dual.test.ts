import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/products" }));

import { PriceDual } from "@/components/site/shared/price-dual";

const text = (props: Parameters<typeof PriceDual>[0]) =>
  renderToStaticMarkup(createElement(PriceDual, props)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("PriceDual (WP-03)", () => {
  it("shows NPR alone until a USD figure is passed", () => {
    expect(text({ npr: 60000 })).toBe("NPR 60,000");
    expect(text({ npr: 60000, usd: null })).toBe("NPR 60,000");
  });

  it("adds whole-dollar approx. USD when given", () => {
    expect(text({ npr: 60000, usd: 409.6 })).toBe("NPR 60,000 approx. USD 410");
  });
});

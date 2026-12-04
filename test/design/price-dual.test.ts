import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/products" }));

import { PriceDual, FxNote } from "@/components/site/shared/price-dual";
import { FxProvider } from "@/components/site/shared/fx-context";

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

  it("computes the dollars from the daily rate in the layout when no usd is passed", () => {
    const fx = { rate: 146.5, date: "2026-12-05" };
    const html = renderToStaticMarkup(
      (createElement as (...a: unknown[]) => ReactElement)(FxProvider, { value: fx }, createElement(PriceDual, { npr: 60000 }), createElement(FxNote)),
    );
    const plain = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    expect(plain).toContain("NPR 60,000 approx. USD 410");
    expect(plain).toContain("2026-12-05");
    expect(html).toContain('title="');
  });

  it("shows NPR alone and no note without a rate", () => {
    expect(renderToStaticMarkup(createElement(FxNote))).toBe("");
    expect(text({ npr: 60000 })).toBe("NPR 60,000");
  });
});

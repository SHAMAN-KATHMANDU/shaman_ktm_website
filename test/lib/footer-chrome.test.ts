// WP-02: the footer renders the showrooms it is given (never a fixed count),
// hides Bundles while there are none, links the Exchange Policy, and gives
// every showroom its own WhatsApp link.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { Footer } from "@/components/site/layout/footer";
import { DEFAULT_HOME_COPY, DEFAULT_NAV_CONFIG } from "@/lib/site-content";
import type { Showroom } from "@/lib/api/types";

const showroom = (key: string, name: string, whatsapp: string): Showroom => ({
  key,
  name,
  address: `${name} street`,
  whatsapp,
  mapEmbedUrl: "",
});

function render(
  showrooms: Showroom[],
  opts: { hasBundles?: boolean; locale?: "en" | "ne" } = {},
) {
  return renderToStaticMarkup(
    createElement(Footer, {
      nav: DEFAULT_NAV_CONFIG,
      homeCopy: DEFAULT_HOME_COPY,
      showrooms,
      locale: opts.locale ?? "en",
      hasBundles: opts.hasBundles ?? false,
    }),
  );
}

describe("footer (WP-02)", () => {
  const three = [
    showroom("thamel", "Thamel", "+977 982-015-1135"),
    showroom("gongabu", "Gongabu", "9779820151135"),
    showroom("gatthaghar", "Gatthaghar", "9779800000000"),
  ];

  it("hides the Bundles link while there is no bundle, shows it when there is", () => {
    expect(render(three)).not.toContain('href="/bundles"');
    expect(render(three, { hasBundles: true })).toContain('href="/bundles"');
  });

  it("links the Exchange Policy and the email", () => {
    const html = render(three);
    expect(html).toContain('href="/pages/exchange"');
    expect(html).toContain("mailto:shamankathmandu@gmail.com");
  });

  it("renders exactly the showrooms it is given, each with a WhatsApp link", () => {
    const html = render(three);
    expect(html.match(/https:\/\/wa\.me\/\d+/g)?.length).toBe(3 + 1); // + social icon
    expect(html).toContain("https://wa.me/9779820151135");
    expect(html).not.toContain("Jhamsikhel");
    expect(render(three.slice(0, 2)).match(/WhatsApp (Thamel|Gongabu|Gatthaghar)/g)).toHaveLength(2);
  });

  it("uses the dark band tokens and no gold", () => {
    const html = render(three);
    expect(html).toContain("bg-band");
    expect(html).not.toMatch(/(?:bg|text|border|outline)-(?:metal|gold)/);
  });

  it("renders Nepali labels on /ne", () => {
    const html = render(three, { locale: "ne" });
    expect(html).toContain("साटफेर नीति");
    expect(html).toContain('href="/ne/pages/exchange"');
  });
});

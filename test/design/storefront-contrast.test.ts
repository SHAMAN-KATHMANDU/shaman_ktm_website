// WCAG AA (4.5:1) for every text pair the storefront theme allows (spec 3.2).
// Values are parsed from app/globals.css, the single source, so a token edit
// that breaks contrast fails here rather than in review.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EMAIL_COLORS, orderConfirmationEmail } from "@/lib/email";

const css = readFileSync(join(__dirname, "..", "..", "app", "globals.css"), "utf8");

/** First `--name: #hex` declaration in the file (plain Gallery plaster block first). */
function token(name: string): string {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\b`));
  if (!m) throw new Error(`token --${name} not found in app/globals.css`);
  return m[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const AA = 4.5;

describe("Gallery plaster tokens match the spec", () => {
  it("holds the exact spec values", () => {
    expect(token("ground").toUpperCase()).toBe("#ECEBE6");
    expect(token("surface").toUpperCase()).toBe("#F8F7F3");
    expect(token("ink").toUpperCase()).toBe("#161714");
    expect(token("mute").toUpperCase()).toBe("#65665F");
    expect(token("line").toUpperCase()).toBe("#D0CFC7");
    expect(token("accent").toUpperCase()).toBe("#2F4A3E");
    expect(token("band").toUpperCase()).toBe("#20262B");
    expect(token("band-tile").toUpperCase()).toBe("#2C343A");
    expect(token("band-ink").toUpperCase()).toBe("#E9E6DF");
    expect(token("band-mute").toUpperCase()).toBe("#A3A7A6");
    expect(token("seal-gold").toUpperCase()).toBe("#C4A35A");
  });
});

describe("text contrast on the light page", () => {
  const pairs: [string, string][] = [
    ["ink", "ground"],
    ["ink", "surface"],
    ["mute", "ground"],
    ["mute", "surface"],
    ["accent", "ground"],
    ["accent", "surface"],
    ["ink", "accent-tint"],
    ["accent", "accent-tint"],
    ["mute", "accent-tint"],
    // primary CTA: ground or surface text on a pine fill
    ["ground", "accent"],
    ["surface", "accent"],
    // ink buttons / ink wipe
    ["ground", "ink"],
  ];
  for (const [fg, bg] of pairs) {
    it(`${fg} on ${bg} is at least ${AA}:1`, () => {
      expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(AA);
    });
  }
  it("white on accent is at least 4.5:1 (CTA text may be plain white)", () => {
    expect(contrast("#FFFFFF", token("accent"))).toBeGreaterThanOrEqual(AA);
  });
});

describe("text contrast on the dark band", () => {
  for (const [fg, bg] of [
    ["band-ink", "band"],
    ["band-mute", "band"],
    ["band-ink", "band-tile"],
    ["band-mute", "band-tile"],
  ]) {
    it(`${fg} on ${bg} is at least ${AA}:1`, () => {
      expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(AA);
    });
  }
});

describe("kept status text shades stay readable on the new ground", () => {
  // rakta (sale, urgent), info (shipped) and the element text shades were tuned
  // on the old, lighter page. They are kept as they are; this guards them.
  for (const name of [
    "color-rakta",
    "color-rakta-deep",
    "color-info-deep",
    "color-el-metal-text",
    "color-el-earth-text",
    "color-el-wood-text",
    "color-el-plant-text",
    "color-el-water-text",
    "color-el-air-text",
  ]) {
    for (const bg of ["ground", "surface"]) {
      it(`${name} on ${bg} is at least ${AA}:1`, () => {
        expect(contrast(token(name), token(bg))).toBeGreaterThanOrEqual(AA);
      });
    }
  }
});

describe("order emails (D-113)", () => {
  it("mirror the Gallery plaster tokens and carry no gold", () => {
    for (const [name, hex] of Object.entries(EMAIL_COLORS)) {
      expect(hex.toUpperCase(), name).toBe(token(name).toUpperCase());
    }
    const { html } = orderConfirmationEmail({
      name: "A", number: "SK-1", items: [], total: 0, deliveryAddress: "x", orderUrl: "https://x.test",
    });
    expect(html).not.toMatch(/#c4a35a|#0a0806/i);
  });
  it("text and link colours pass AA on the card", () => {
    for (const fg of ["ink", "mute", "accent"] as const) {
      expect(contrast(EMAIL_COLORS[fg], EMAIL_COLORS.surface)).toBeGreaterThanOrEqual(AA);
    }
  });
});

describe("pure functions", () => {
  it("black on white is 21:1 and a colour on itself is 1:1", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrast("#2F4A3E", "#2F4A3E")).toBeCloseTo(1, 5);
  });
});

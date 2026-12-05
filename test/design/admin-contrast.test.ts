// WCAG contrast for the admin light and dark token sets. Values are parsed
// from app/globals.css, the single source. Text pairs need 4.5:1; outlines,
// focus rings and checked fills need 3:1. The pairs are the ones the admin
// components actually use (text-bone sits on the fills, the tints carry the
// status text, and so on).

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePref, resolveMode, THEME_SCRIPT } from "@/components/sysuser/theme-script";

const css = readFileSync(join(__dirname, "..", "..", "app", "globals.css"), "utf8");

/** The body of the first rule whose selector is exactly `selector`. */
function block(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`rule ${selector} not found in app/globals.css`);
  return css.slice(start, css.indexOf("\n}", start));
}

const LIGHT = block(":root:has([data-admin-theme])");
const DARK = block(':root:has([data-admin-theme][data-admin-mode="dark"])');

function tokens(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\b/g)) out[m[1]] = m[2];
  return out;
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

const NAMES = [
  "bone", "cream", "surface", "ink", "ink-soft", "line", "line-strong",
  "metal", "metal-deep", "metal-ink", "metal-text", "metal-tint",
  "accent", "accent-deep", "accent-tint", "rakta", "rakta-deep", "rakta-tint",
  "info", "info-deep", "info-tint", "disabled", "warn-tint", "warn-text",
];

// [foreground, background]
const TEXT: [string, string][] = [
  ["ink", "bone"], ["ink", "surface"], ["ink", "cream"],
  ["ink-soft", "bone"], ["ink-soft", "surface"], ["ink-soft", "cream"],
  ["metal-text", "bone"], ["metal-text", "surface"], ["metal-text", "metal-tint"],
  ["metal-ink", "bone"], ["metal-ink", "metal-tint"],
  ["ink", "metal-tint"], ["ink-soft", "metal-tint"],
  ["rakta", "bone"], ["rakta", "surface"], ["rakta", "rakta-tint"], ["rakta-deep", "rakta-tint"],
  ["accent-deep", "bone"], ["accent-deep", "accent-tint"],
  ["info-deep", "bone"], ["info-deep", "info-tint"],
  ["warn-text", "warn-tint"], ["ink", "warn-tint"],
  // text-bone on the fills: buttons, checked boxes and switches, the logo tile
  ["bone", "metal-ink"], ["bone", "metal-deep"], ["bone", "rakta"], ["bone", "rakta-deep"], ["bone", "ink"],
];
// [part, background]
const UI: [string, string][] = [
  ["line-strong", "bone"], ["line-strong", "surface"],
  ["metal", "bone"], ["metal-deep", "bone"],
];

for (const [label, body] of [["light", LIGHT], ["dark", DARK]] as const) {
  describe(`admin ${label} tokens`, () => {
    const t = tokens(body);
    it("defines every token the admin uses", () => {
      for (const n of NAMES) expect(t[n], `--color-${n}`).toBeDefined();
    });
    for (const [fg, bg] of TEXT) {
      it(`${fg} on ${bg} is at least 4.5:1`, () => {
        expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const [fg, bg] of UI) {
      it(`${fg} on ${bg} is at least 3:1`, () => {
        expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(3);
      });
    }
  });
}

describe("admin dark mode wiring", () => {
  it("is scoped to the admin and sets color-scheme: dark", () => {
    expect(DARK).toContain("color-scheme: dark");
    expect(css).not.toMatch(/^:root\s*\{[^}]*data-admin-mode/m);
  });
  it("chooses the mode from the saved choice, then the system", () => {
    expect(parsePref("dark")).toBe("dark");
    expect(parsePref("light")).toBe("light");
    expect(parsePref("nonsense")).toBe("system");
    expect(parsePref(null)).toBe("system");
    expect(resolveMode("system", true)).toBe("dark");
    expect(resolveMode("system", false)).toBe("light");
    expect(resolveMode("light", true)).toBe("light");
    expect(resolveMode("dark", false)).toBe("dark");
  });
  it("runs the same decision in the inline script", () => {
    const run = (saved: string | null, dark: boolean) => {
      const attrs: Record<string, string> = {};
      const el = { setAttribute: (k: string, v: string) => (attrs[k] = v) };
      new Function("localStorage", "matchMedia", "document", THEME_SCRIPT)(
        { getItem: () => saved },
        () => ({ matches: dark }),
        { currentScript: { parentElement: el }, querySelector: () => null },
      );
      return attrs["data-admin-mode"];
    };
    expect(run(null, true)).toBe("dark");
    expect(run(null, false)).toBe("light");
    expect(run("light", true)).toBe("light");
    expect(run("dark", false)).toBe("dark");
    expect(run("junk", true)).toBe("dark");
  });
  it("survives a blocked localStorage", () => {
    const attrs: Record<string, string> = {};
    const el = { setAttribute: (k: string, v: string) => (attrs[k] = v) };
    new Function("localStorage", "matchMedia", "document", THEME_SCRIPT)(
      { getItem: () => { throw new Error("blocked"); } },
      () => ({ matches: true }),
      { currentScript: { parentElement: el }, querySelector: () => null },
    );
    expect(attrs["data-admin-mode"]).toBe("dark");
  });
});

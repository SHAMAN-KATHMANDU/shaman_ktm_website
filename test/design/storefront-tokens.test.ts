// WP-01 guard: storefront code takes colour and type from the tokens in
// app/globals.css. Gold is retired from the UI (D-12), nothing waits at
// opacity 0 for a scroll observer (D-31), and no hex literals or font names
// creep back in. Documented exemptions (open question Q-31) are listed here.

import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(__dirname, "..", "..");
// Storefront source. Admin (app/sysuser, components/sysuser, components/ui),
// APIs and the staff uploader have their own themes.
const DIRS = ["app", "components/site", "components/shared", "context"];
const SKIP_DIRS = ["app/sysuser", "app/api", "app/upload"];

// Q-31 exemptions: files (or lines) that may keep literal colours or fonts.
const EXEMPT_FILES = [
  "app/global-error.tsx", // renders without the stylesheet
  "app/layout.tsx", // themeColor meta: browser chrome cannot read CSS variables
];
// Fonepay brand colours in checkout; the shared loading fallback keeps the
// admin's old bar colour on admin paths.
const EXEMPT_LINE = /#ce2027|#0a0d12|FONEPAY|storefront \? "bg-accent" : "bg-metal-deep"/i;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}

const files = DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => {
  const rel = relative(ROOT, f);
  return !SKIP_DIRS.some((s) => rel.startsWith(s));
});

function offenders(pattern: RegExp, { exempt = true } = {}): string[] {
  const hits: string[] = [];
  for (const file of files) {
    const rel = relative(ROOT, file);
    if (exempt && EXEMPT_FILES.includes(rel)) continue;
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (exempt && EXEMPT_LINE.test(line)) return;
        if (pattern.test(line)) hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });
  }
  return hits;
}

describe("storefront theme tokens (WP-01)", () => {
  it("no gold utility classes (metal-*) in storefront code", () => {
    expect(
      offenders(/\b(?:bg|text|border|outline|ring|from|via|to|fill|stroke|divide)-metal(?:-(?:deep|ink|text|tint))?(?![\w-])/),
    ).toEqual([]);
  });

  it("no hex or rgb colour literals outside the documented exemptions", () => {
    expect(offenders(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?!\w)|\brgba?\(/)).toEqual([]);
  });

  it("no font names outside the token stacks", () => {
    expect(offenders(/fontFamily:\s*["'](?!var\()|font-\[|Cormorant|DM Sans|Marcellus|Mulish|Georgia/)).toEqual([]);
  });

  it("no faux italic on the display face", () => {
    expect(offenders(/font-display[^"'`]*\bitalic\b/)).toEqual([]);
  });

  it("nothing waits for a scroll observer (D-31)", () => {
    expect(offenders(/data-reveal|ScrollReveal|hero-load|IntersectionObserver/, { exempt: false })).toEqual([]);
  });

  it("globals.css no longer carries the reveal machinery", () => {
    const css = readFileSync(join(ROOT, "app", "globals.css"), "utf8");
    expect(css).not.toMatch(/\[data-reveal|\.hero-load|\.sk-rv|\.js \[/);
  });

  it("element hues come from the AA-checked --el tokens, not data hex", () => {
    expect(offenders(/(?:meta|element)\.accent\b/)).toEqual([]);
  });

  it("the root error boundary only marks storefront paths", () => {
    const src = readFileSync(join(ROOT, "app/error.tsx"), "utf8");
    expect(src).not.toMatch(/<section\s+data-storefront/);
    expect(src).toContain('startsWith("/sysuser")');
  });

  it("the storefront scope is keyed to data-storefront and rendered by SiteShell", () => {
    const css = readFileSync(join(ROOT, "app", "globals.css"), "utf8");
    expect(css).toMatch(/:root:has\(\[data-storefront\]\)\s*{/);
    const shell = readFileSync(join(ROOT, "components/site/layout/site-shell.tsx"), "utf8");
    expect(shell).toContain("data-storefront");
    // The admin must never carry the marker.
    for (const file of walk(join(ROOT, "app/sysuser"))) {
      expect(readFileSync(file, "utf8"), relative(ROOT, file)).not.toContain("data-storefront");
    }
  });
});

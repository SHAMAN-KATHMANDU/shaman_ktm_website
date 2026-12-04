// The product details block (D-75, D-97, D-105): Material, Dimensions,
// Element, Care, Finish. Shared by the Zod schema, the page and the tests.

import type { Dimensions } from "@/lib/api/types";

export const FINISHES = [
  "oiled",
  "polished",
  "brushed",
  "painted",
  "plated",
  "natural",
] as const;
export type Finish = (typeof FINISHES)[number];

export const isFinish = (v: unknown): v is Finish =>
  typeof v === "string" && (FINISHES as readonly string[]).includes(v);

export type DetailLabel = "Material" | "Dimensions" | "Element" | "Care" | "Finish";

// Listings written before the fields existed (and the WP-10 workflow, which
// still writes the block as the last lines of the description) carry these as
// "- Material: …" or "Material: …" lines. Only these five labels: Energy and
// Origin lines are prose and stay. "Tags:" lines are dropped.
// Bold labels ("**Element:** Wood", "**Element**: Wood") are matched too.
const LINE_RE =
  /^\s*(?:[-*•]\s+)?(?:\*\*)?(Material|Dimensions|Element|Care|Finish)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*\S)\s*$/i;

// Keyword lists ("Tags: a, b, c") are search keywords, not customer text (F-10).
const TAGS_RE = /^\s*(?:[-*•]\s+)?(?:\*\*)?Tags?(?:\*\*)?\s*:.*$/i;

/**
 * Splits a description into the text to show and the details lines found in
 * it, so a value never shows twice (once in the text, once in the details list)
 * and never disappears when the structured field is still empty.
 */
export function extractDetailLines(description: string): {
  text: string;
  lines: Partial<Record<DetailLabel, string>>;
} {
  const lines: Partial<Record<DetailLabel, string>> = {};
  const kept: string[] = [];
  for (const line of description.replace(/\r\n/g, "\n").split("\n")) {
    if (TAGS_RE.test(line)) continue;
    const m = LINE_RE.exec(line);
    if (!m) {
      kept.push(line);
      continue;
    }
    const label = (m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()) as DetailLabel;
    lines[label] ??= m[2];
  }
  // Removing lines can leave runs of blank lines behind.
  const text = kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text, lines };
}

export interface DimensionLabels {
  dimLength: string;
  dimWidth: string;
  dimHeight: string;
  dimDiameter: string;
  dimWeight: string;
}

/** "Height 12 cm · Diameter 14 cm · Weight 620 g", plus the free note on a new line. */
export function dimensionsText(
  d: Dimensions | null | undefined,
  labels: DimensionLabels,
): string {
  if (!d) return "";
  const parts: string[] = [];
  const push = (label: string, val: number | null | undefined, unit: string) => {
    if (val != null) parts.push(`${label} ${val} ${unit}`);
  };
  push(labels.dimLength, d.length, d.unit);
  push(labels.dimWidth, d.width, d.unit);
  push(labels.dimHeight, d.height, d.unit);
  push(labels.dimDiameter, d.diameter, d.unit);
  push(labels.dimWeight, d.weight, d.weightUnit);
  const note = d.note?.trim();
  return [parts.join(" · "), note].filter(Boolean).join("\n");
}

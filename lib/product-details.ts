// The product details block (D-75, D-97, D-105): Material, Dimensions,
// Element, Care, Finish. Shared by the Zod schema, the page and the tests.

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
// Origin lines are prose and stay.
const LINE_RE = /^\s*(?:[-*•]\s*)?(Material|Dimensions|Element|Care|Finish)\s*:\s*(.*\S)\s*$/i;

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

// Mechanical part of the brand voice checklist (docs/rebuild/brand-voice.md,
// section 12) for ONE product listing. Pure: no I/O, no clock. It cannot judge
// tone, invented facts or Nepali quality; it catches what a regex can.
//
// Decisions the worked examples force (see docs/rebuild/WP-10.md):
// - The length band counts every word of the description, details block
//   included. Prose alone is 119 and 36 words in the two worked examples,
//   which would fail their own bands (120-180, 40-60).
// - Price 0 or unknown (priceOnEnquiry) has no band, so length is skipped.
// - "Energy sentence" is a keyword heuristic, see ENERGY_WORDS.

export interface ListingInput {
  name: string;
  /** Markdown: prose paragraphs, then the details block as "- Label: value". */
  description: string;
  /** Whole NPR rupees. 0, null or undefined = unknown, length is not checked. */
  price?: number | null;
  elementSlugs?: string[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  tags?: string[];
}

export interface CheckFailure {
  rule: string;
  message: string;
}

export const ELEMENTS = ["metal", "earth", "wood", "plant", "water", "air"] as const;
export const DETAIL_LABELS = ["Material", "Dimensions", "Element", "Care", "Finish"] as const;
export const BANNED_WORDS = [
  "luxury",
  "premium",
  "exquisite",
  "stunning",
  "vibes?",
  "good energy",
] as const;

const PROMISE_RE =
  /\b(heals?|healing (?:powers?|properties)|cures?|protects? (?:you|the wearer|the owner)|brings? wealth|guarantee[ds]?)\b/i;
const ENERGY_WORDS =
  /\b(energy|energies|calm|calming|aura|vibration|vibrations|chakras?|grounding|balance[sd]?|harmony|spirit|spiritual|soothing)\b/i;
const EMOJI_RE = /[\p{Emoji_Presentation}\u{1F000}-\u{1FAFF}☀-➿️]/u;
const SMALL_WORDS = new Set(["and", "of", "with", "in", "on", "for", "the", "a", "to"]);
// A line is part of the details block when it is bulleted "Label: value", or an
// unbulleted line that uses one of the old/known labels.
const BULLET_LINE_RE = /^\s*[-*•]\s*([A-Za-z]+(?: [A-Za-z]+)?)\s*:/;
const PLAIN_LABEL_RE =
  /^\s*(Material|Dimensions|Element|Care|Finish|Energy|Origin|Size|Weight|Colou?r)\s*:/i;

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

function detailLabel(line: string): string | null {
  const m = BULLET_LINE_RE.exec(line) ?? PLAIN_LABEL_RE.exec(line);
  return m ? m[1] : null;
}

/** Splits a description into prose and the details lines at its end. */
export function splitDescription(description: string): {
  prose: string;
  details: { label: string; value: string }[];
} {
  const lines = description.split("\n");
  const first = lines.findIndex((l) => detailLabel(l) !== null);
  const proseLines = first === -1 ? lines : lines.slice(0, first);
  const details = (first === -1 ? [] : lines.slice(first))
    .filter((l) => detailLabel(l) !== null)
    .map((l) => {
      const label = detailLabel(l) as string;
      return { label, value: l.slice(l.indexOf(":") + 1).trim() };
    });
  return { prose: proseLines.join("\n").trim(), details };
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function band(price: number): { min: number; max: number } {
  if (price < 3000) return { min: 40, max: 60 };
  if (price <= 30000) return { min: 60, max: 90 };
  return { min: 120, max: 180 };
}

function checkName(name: string, out: CheckFailure[]) {
  const fail = (message: string) => out.push({ rule: "name", message });
  const n = name.trim();
  if (!n) return fail("Name is empty.");
  if (!/,/.test(n) || n.split(",").some((p) => !p.trim()))
    fail('Name must be "Object, Material" (a comma between object and material).');
  if (/^hand(-|\s*made\b|\s*carved\b|\s*crafted\b)/i.test(n))
    fail('Name must not start with "Handmade" or "Hand-".');
  if (/\d+(\.\d+)?\s*(cm|mm|m|inch|inches|in|ft|kg|g|gm|grams?|ml|oz|mtr)\b/i.test(n) || /\d\s*[x×]\s*\d/i.test(n))
    fail("Name has a size or weight; sizes go in dimensions.");
  if (/\b[A-Za-z]{1,5}-?\d{2,}\b|\b\d+[A-Za-z]{1,3}-\d+\b/.test(n))
    fail("Name has a code.");
  if (/["“”]|(^|\s)['‘]|['’](\s|$)/.test(n)) fail("Name has quotation marks.");
  if (/[()[\]{}<>]/.test(n)) fail("Name has brackets.");
  const lower = n.split(/[\s,]+/).filter((w) => /^\p{Ll}/u.test(w) && !SMALL_WORDS.has(w));
  if (lower.length) fail(`Name is not Title Case: ${lower.join(", ")}.`);
}

export function checkListing(input: ListingInput): CheckFailure[] {
  const out: CheckFailure[] = [];
  const add = (rule: string, message: string) => out.push({ rule, message });

  checkName(input.name ?? "", out);

  const description = input.description ?? "";
  const { prose, details } = splitDescription(description);

  // Opening line: first sentence of the first paragraph.
  const firstPara = prose.split(/\n\s*\n/)[0] ?? "";
  const opening = sentences(firstPara)[0] ?? "";
  if (!opening) add("opening", "Description has no opening line.");
  else if (wordCount(opening) > 20)
    add("opening", `Opening line is ${wordCount(opening)} words; 20 at most.`);

  // Length by price band (whole description, details included).
  if (input.price && input.price > 0) {
    const { min, max } = band(input.price);
    const words = wordCount(description);
    if (words < min || words > max)
      add(
        "length",
        `Description is ${words} words; NPR ${input.price} needs ${min} to ${max}.`,
      );
  }

  // Banned words, punctuation, emoji, questions, promises.
  const haystack = [input.name, description, input.seoTitle, input.seoDescription]
    .filter(Boolean)
    .join("\n");
  for (const w of BANNED_WORDS)
    if (new RegExp(`\\b${w}\\b`, "i").test(haystack))
      add("banned-word", `Banned word: "${w}".`);
  if (/!/.test(haystack)) add("punctuation", "Exclamation mark found.");
  if (/\?/.test(haystack)) add("punctuation", "Question to the reader found.");
  if (EMOJI_RE.test(`${input.name}\n${haystack}`)) add("emoji", "Emoji found.");
  const promise = PROMISE_RE.exec(`${prose}\n${input.seoDescription ?? ""}`);
  if (promise) add("promise", `Promise word: "${promise[0]}".`);

  // At most one energy sentence (prose only).
  const energy = sentences(prose).filter((s) => ENERGY_WORDS.test(s));
  if (energy.length > 1)
    add("energy", `${energy.length} energy sentences; at most one.`);

  // Details block: present, only the five labels, each once, in order.
  if (details.length === 0) add("details", "No details block; at least a Material line is needed.");
  const seen: number[] = [];
  for (const d of details) {
    const idx = DETAIL_LABELS.findIndex((l) => l.toLowerCase() === d.label.toLowerCase());
    if (idx === -1) add("details", `"${d.label}:" is not an allowed details line.`);
    else if (seen.includes(idx)) add("details", `Details line "${d.label}:" appears twice.`);
    else {
      if (seen.length && idx < seen[seen.length - 1])
        add("details", `Details line "${d.label}:" is out of order.`);
      seen.push(idx);
    }
    if (!d.value) add("details", `Details line "${d.label}:" is empty.`);
  }

  // Elements: slugs and the Element line.
  const elementOk = (v: string) => (ELEMENTS as readonly string[]).includes(v.trim().toLowerCase());
  for (const s of input.elementSlugs ?? [])
    if (!elementOk(s)) add("element", `Element slug "${s}" is not one of the six.`);
  if ((input.elementSlugs ?? []).length > 2) add("element", "More than two elements.");
  const line = details.find((d) => d.label.toLowerCase() === "element");
  if (line) {
    const vals = line.value.split(/,|\band\b|\//i).map((v) => v.trim()).filter(Boolean);
    for (const v of vals)
      if (!elementOk(v)) add("element", `Element "${v}" is not one of the six.`);
    if (vals.length > 2) add("element", "More than two elements.");
    const slugs = new Set((input.elementSlugs ?? []).map((x) => x.toLowerCase()));
    if (input.elementSlugs && vals.some((v) => !slugs.has(v.toLowerCase())))
      add("element", "Element line does not match the element slugs.");
  }

  // SEO lengths (9.11 / brand voice section 11).
  if (input.seoTitle && input.seoTitle.length > 60)
    add("seo", `seoTitle is ${input.seoTitle.length} characters; 60 at most.`);
  if (input.seoDescription && input.seoDescription.length > 155)
    add("seo", `seoDescription is ${input.seoDescription.length} characters; 155 at most.`);

  // Tags: no brand name, no codes.
  for (const t of input.tags ?? []) {
    if (/shaman kathmandu/i.test(t)) add("tags", `Tag "${t}" has the brand name.`);
    else if (/\d{2,}/.test(t)) add("tags", `Tag "${t}" looks like a code.`);
  }

  return out;
}

// Brand voice checker (lib/brand-voice/check.ts): both worked examples of the
// guide must pass; crafted failures must each be caught with a reason. R5-5
// (D-115): the description is prose only; Material, Care and Finish lines in it
// are flagged as duplicated.

import { describe, it, expect } from "vitest";
import { checkListing, wordCount, type ListingInput } from "@/lib/brand-voice/check";

const GANESHA: ListingInput = {
  name: "Ganesha Statue, Saur Wood, Eternal Tree",
  price: 60000,
  elementSlugs: ["wood"],
  description: `AnantaVriksha Ganapati is a Ganesha (Gaṇeśa) hand-carved from solid saur wood.

The name means the eternal tree. Trunk and root lines overlap around the figure and run past the edge of the piece, as if the carving were still growing. Saur is a dense, warm-grained hardwood that holds fine detail. The amber-brown colour is the wood's own, brought forward with a light natural oil. Nothing is painted on top: what you see is the wood.

In Nepal, Ganesha is asked before any beginning. He is kept at the entrance, on a work desk, or wherever the next thing starts.

At 60 cm it holds an entrance table on its own. It sits well beside plain plaster, stone and brass.

Grain, tone and the root pattern vary from piece to piece.`,
};

const BRACELET: ListingInput = {
  name: "Shell Bracelet, Woven Cord",
  price: 550,
  elementSlugs: ["water"],
  description: `Three small natural shells threaded on a coloured woven cord. It is light on the wrist and easy to stack with other bracelets. The shells are natural, so size and tone vary a little. Shells carry the calm of the sea. Choose the cord colour at checkout.`,
};

const rules = (l: ListingInput) => checkListing(l).map((f) => f.rule);
const withName = (name: string) => rules({ ...BRACELET, name });
const withDesc = (description: string, extra: Partial<ListingInput> = {}) =>
  rules({ ...BRACELET, description, ...extra });

describe("brand voice checker: worked examples", () => {
  it("passes the Ganesha example", () => {
    expect(checkListing(GANESHA)).toEqual([]);
  });
  it("passes the Shell Bracelet example", () => {
    expect(checkListing(BRACELET)).toEqual([]);
  });
  it("counts words without bullet markers", () => {
    expect(wordCount("- Material: Solid saur wood")).toBe(4);
  });
});

describe("brand voice checker: name", () => {
  it.each([
    ["Handmade Shell Bracelet, Woven Cord"],
    ["Hand-carved Ganesha Statue, Saur Wood"],
    ["Ganesha Statue Saur Wood"],
    ["Ganesha Statue 60 cm, Saur Wood"],
    ["Singing Bowl 500g, Bronze"],
    ["Bracelet SK-1042, Shell"],
    ['Ganesha "Eternal" Statue, Saur Wood'],
    ["Ganesha Statue (Large), Saur Wood"],
    ["ganesha statue, saur wood"],
  ])("rejects %s", (name) => {
    expect(withName(name)).toContain("name");
  });
});

describe("brand voice checker: description", () => {
  const ok = BRACELET.description;
  it("flags an opening line over 20 words", () => {
    const long = Array(21).fill("word").join(" ") + ".";
    expect(withDesc(long + "\n\n" + ok)).toContain("opening");
  });
  it("flags length outside the price band", () => {
    expect(withDesc(ok, { price: 40000 })).toContain("length");
    expect(withDesc(ok, { price: 5000 })).toContain("length");
  });
  it("skips length when the price is unknown", () => {
    expect(withDesc(ok, { price: 0 })).not.toContain("length");
    expect(withDesc(ok, { price: null })).not.toContain("length");
  });
  it("flags banned words, exclamation, question and emoji", () => {
    for (const bad of ["A stunning bracelet.", "Premium shell.", "Good energy here.", "Wow!", "Do you wear shells?", "Shell 🐚 bracelet."])
      expect(withDesc(`${bad} ${ok}`), bad).toEqual(expect.arrayContaining([expect.any(String)]));
    expect(withDesc(`A stunning bracelet. ${ok}`)).toContain("banned-word");
    expect(withDesc(`Wow! ${ok}`)).toContain("punctuation");
    expect(withDesc(`Do you wear shells? ${ok}`)).toContain("punctuation");
    expect(withDesc(`Shell 🐚 bracelet. ${ok}`)).toContain("emoji");
  });
  it("flags promise words", () => {
    expect(withDesc(`This bracelet heals the wearer. ${ok}`)).toContain("promise");
    expect(withDesc(`It protects you from harm. ${ok}`)).toContain("promise");
    expect(withDesc(`Wealth is guaranteed. ${ok}`)).toContain("promise");
  });
  it("allows one energy sentence and flags two", () => {
    const plain = ok.replace("Shells carry the calm of the sea. ", "");
    expect(withDesc(plain)).not.toContain("energy");
    expect(withDesc(ok)).not.toContain("energy");
    expect(withDesc(`The spiritual balance is soothing. ${ok}`)).toContain("energy");
  });
});

describe("brand voice checker: fix round", () => {
  it("does not require a details block (the fields carry it)", () => {
    expect(withDesc(BRACELET.description)).not.toContain("details");
    expect(withDesc(BRACELET.description)).not.toContain("duplicated");
  });
  it("checks the name for banned words and punctuation", () => {
    expect(withName("Premium Singing Bowl, Bronze")).toContain("banned-word");
    expect(withName("Luxury Bowl, Brass")).toContain("banned-word");
    expect(withName("Singing Bowl, Bronze!")).toContain("punctuation");
    expect(withName("Singing Bowl, Bronze?")).toContain("punctuation");
  });
  it("flags more promise wording, also in the SEO description", () => {
    const ok = BRACELET.description;
    expect(withDesc(`It has healing powers. ${ok}`)).toContain("promise");
    expect(withDesc(`It protects the wearer. ${ok}`)).toContain("promise");
    expect(withDesc(`Good vibe. ${ok}`)).toContain("banned-word");
    expect(rules({ ...BRACELET, seoDescription: "Heals and calms." })).toContain("promise");
  });
  it("accepts a curly apostrophe in the name", () => {
    expect(withName("Buddha’s Hand Bowl, Brass")).not.toContain("name");
  });
});

describe("brand voice checker: details, element, SEO, tags", () => {
  const lines = "\n\n- Material: Natural shell, woven cord\n- Element: Water\n- Care: Wipe.\n- Finish: Natural";
  it("flags Material, Care and Finish lines in the description as duplicated, one per line", () => {
    const r = checkListing({ ...BRACELET, description: BRACELET.description + lines });
    const dup = r.filter((f) => f.rule === "duplicated").map((f) => f.message);
    expect(dup).toHaveLength(4);
    expect(dup.join(" ")).toMatch(/material field/);
    expect(dup.join(" ")).toMatch(/care field/);
    expect(dup.join(" ")).toMatch(/finish field/);
    expect(dup.join(" ")).toMatch(/elementSlugs/);
  });
  it("flags a plain 'Finish:' line too", () => {
    expect(withDesc(BRACELET.description + "\nFinish: Natural oil")).toContain("duplicated");
  });
  it("does not count the lines when it measures the length", () => {
    const r = checkListing({ ...BRACELET, description: BRACELET.description + lines });
    expect(r.some((f) => f.rule === "length")).toBe(false);
    expect(wordCount(BRACELET.description)).toBe(47);
  });
  it("still rejects the old Energy line and unknown labels", () => {
    expect(withDesc(BRACELET.description + "\n- Energy: Calm · Clarity · Focus")).toContain("details");
    expect(withDesc(BRACELET.description + "\nOrigin: Made in Kathmandu")).toContain("details");
  });
  it("rejects Fire and Ether element slugs", () => {
    expect(rules({ ...BRACELET, elementSlugs: ["fire"] })).toContain("element");
    expect(rules({ ...BRACELET, elementSlugs: ["ether"] })).toContain("element");
    expect(rules({ ...BRACELET, elementSlugs: ["water", "air", "earth"] })).toContain("element");
  });
  it("checks SEO lengths", () => {
    expect(rules({ ...BRACELET, seoTitle: "x".repeat(61) })).toContain("seo");
    expect(rules({ ...BRACELET, seoDescription: "x".repeat(156) })).toContain("seo");
    expect(
      rules({ ...BRACELET, seoTitle: "Shell Bracelet, Woven Cord | Shaman Kathmandu", seoDescription: "x".repeat(155) }),
    ).toEqual([]);
  });
  it("rejects brand name and codes in tags", () => {
    expect(rules({ ...BRACELET, tags: ["shell", "Shaman Kathmandu"] })).toContain("tags");
    expect(rules({ ...BRACELET, tags: ["sk1042"] })).toContain("tags");
    expect(rules({ ...BRACELET, tags: ["shell", "bracelet", "ocean"] })).toEqual([]);
  });
});

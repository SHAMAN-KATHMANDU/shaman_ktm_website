import { describe, expect, it } from "vitest";
import { extractDetailLines, isFinish } from "@/lib/product-details";
import { ProductSchema } from "@/lib/validation/schemas";

describe("extractDetailLines", () => {
  it("lifts bulleted and plain detail lines out of the text", () => {
    const { text, lines } = extractDetailLines(
      [
        "A bowl.",
        "",
        "- Material: Solid saur wood",
        "- Dimensions: Height 60 cm",
        "Element: wood",
        "- Care: Dust with a soft cloth.",
        "- Finish: Natural oil",
        "",
        "Energy: Calm",
      ].join("\n"),
    );
    expect(lines).toEqual({
      Material: "Solid saur wood",
      Dimensions: "Height 60 cm",
      Element: "wood",
      Care: "Dust with a soft cloth.",
      Finish: "Natural oil",
    });
    // Energy and Origin lines are prose and stay.
    expect(text).toBe("A bowl.\n\nEnergy: Calm");
  });

  it("keeps prose that follows the block and ignores mid-sentence labels", () => {
    const { text, lines } = extractDetailLines(
      "Opening. Care: keep dry.\n\n- Material: Brass\n\nA closing paragraph.",
    );
    expect(lines).toEqual({ Material: "Brass" });
    expect(text).toBe("Opening. Care: keep dry.\n\nA closing paragraph.");
  });

  it("keeps the first of a repeated label and leaves empty values alone", () => {
    const { lines, text } = extractDetailLines("- Care: first\n- Care: second\n- Finish:");
    expect(lines).toEqual({ Care: "first" });
    expect(text).toBe("- Finish:");
  });

  it("lifts bold-label lines and drops Tags lines", () => {
    const { text, lines } = extractDetailLines(
      "A figure.\n\n**Element:** Wood (Saur)\n**Care**: Dust it.\n\nTags: unicorn, wooden, Shaman Kathmandu",
    );
    expect(lines).toEqual({ Element: "Wood (Saur)", Care: "Dust it." });
    expect(text).toBe("A figure.");
  });

  it("returns the text unchanged when there is no block", () => {
    expect(extractDetailLines("Just words.").text).toBe("Just words.");
  });
});

describe("finish", () => {
  it("accepts the six values and null, rejects anything else", () => {
    const base = { slug: "a", name: "A, B", description: "x", price: 1 };
    for (const f of ["oiled", "polished", "brushed", "painted", "plated", "natural", null]) {
      expect(ProductSchema.safeParse({ ...base, finish: f }).success).toBe(true);
    }
    expect(ProductSchema.safeParse({ ...base, finish: "Natural oil" }).success).toBe(false);
    expect(ProductSchema.safeParse(base).success).toBe(true);
    expect(isFinish("plated")).toBe(true);
    expect(isFinish("gold")).toBe(false);
  });
});

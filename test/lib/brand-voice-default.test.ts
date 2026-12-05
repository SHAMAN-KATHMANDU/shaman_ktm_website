// The bundled default (code) must equal docs/rebuild/brand-voice.md: the Docker
// image has no docs/ folder, so code is what production serves until the
// owner saves a version. Regenerate with:
//   pnpm exec tsx scripts/gen-brand-voice-default.ts

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DEFAULT_BRAND_VOICE_MARKDOWN } from "@/lib/brand-voice/default-text";

describe("brand voice default text", () => {
  it("matches docs/rebuild/brand-voice.md exactly", () => {
    const doc = readFileSync(
      path.resolve(__dirname, "../../docs/rebuild/brand-voice.md"),
      "utf8",
    );
    expect(DEFAULT_BRAND_VOICE_MARKDOWN).toBe(doc);
  });
});

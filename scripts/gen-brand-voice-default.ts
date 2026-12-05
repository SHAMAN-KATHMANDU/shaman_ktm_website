// Regenerates lib/brand-voice/default-text.ts from docs/rebuild/brand-voice.md.
// The Docker image has no docs/ folder, so the default ships as code.
// Run: pnpm exec tsx scripts/gen-brand-voice-default.ts
import { readFileSync, writeFileSync } from "node:fs";

const md = readFileSync("docs/rebuild/brand-voice.md", "utf8");
writeFileSync(
  "lib/brand-voice/default-text.ts",
  `// GENERATED from docs/rebuild/brand-voice.md by scripts/gen-brand-voice-default.ts.
// Do not edit by hand: test/lib/brand-voice-default.test.ts fails on drift.
export const DEFAULT_BRAND_VOICE_MARKDOWN: string = ${JSON.stringify(md)};
`,
);

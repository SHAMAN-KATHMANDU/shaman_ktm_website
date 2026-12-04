// docs/mcp-tools.md is the reference for whoever connects an AI client, so it
// must list exactly the tools the server registers, with the role the code
// demands.

import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

function codeTools(): Map<string, string> {
  const out = new Map<string, string>();
  for (const dir of ["lib/mcp/tools", "lib/mcp/prompts"]) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts"))) {
      for (const part of readFileSync(join(dir, f), "utf8").split(/server\.registerTool\(\s*/).slice(1)) {
        const name = /^"([a-z_0-9]+)"/.exec(part)?.[1];
        if (name) out.set(name, /requireMcpRole\(ctx,\s*"(\w+)"\)/.exec(part)?.[1] ?? "any");
      }
    }
  }
  return out;
}

describe("docs/mcp-tools.md", () => {
  const doc = readFileSync("docs/mcp-tools.md", "utf8");
  const rows = new Map<string, string>();
  for (const m of doc.matchAll(/^\| `([a-z_0-9]+)` \| (\w+) \|/gm)) rows.set(m[1], m[2]);
  const code = codeTools();

  it("lists every registered tool and nothing else", () => {
    expect([...rows.keys()].sort()).toEqual([...code.keys()].sort());
  });

  it("states the role the code requires", () => {
    for (const [name, role] of code) expect(rows.get(name), name).toBe(role);
  });

  it("states the tool count", () => {
    expect(doc).toContain(`**${code.size} tools**`);
  });
});

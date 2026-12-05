// MCP: get_brand_voice / update_brand_voice registration, roles, version
// increment, the server instruction line, and the rewritten listing workflow.

import { describe, it, expect, vi, beforeEach } from "vitest";

const store: { row: { markdown: string; version: number; updatedAt: Date; updatedBy: string | null } | null } = { row: null };

vi.mock("@/lib/db", () => ({
  prisma: {
    brandVoice: {
      findUnique: vi.fn(async () => store.row),
      upsert: vi.fn(async ({ update, create }: { update: { markdown: string; updatedBy: string; version: { increment: number } }; create: { markdown: string; updatedBy: string; version: number } }) => {
        store.row = store.row
          ? { ...store.row, markdown: update.markdown, updatedBy: update.updatedBy, version: store.row.version + update.version.increment, updatedAt: new Date() }
          : { markdown: create.markdown, updatedBy: create.updatedBy, version: create.version, updatedAt: new Date() };
        return store.row;
      }),
    },
    adminLog: { create: vi.fn(async () => ({})) },
  },
}));

import { registerBrandVoiceTools } from "@/lib/mcp/tools/brand-voice";
import { createMcpServer } from "@/lib/mcp/server";
import { registerProductListingPrompt } from "@/lib/mcp/prompts/product-listing";
import type { McpContext } from "@/lib/mcp/auth";
import type { AdminRole } from "@/lib/auth/roles";
import { DEFAULT_BRAND_VOICE_MARKDOWN } from "@/lib/brand-voice/default-text";

type Handler = (args: Record<string, unknown>) => Promise<{ isError?: boolean; content: { type: string; text: string }[] }>;
interface Reg { description: string; handler: Handler }

function collect(register: (s: never, c: McpContext) => void, role: AdminRole) {
  const tools = new Map<string, Reg>();
  const server = {
    registerTool: (name: string, cfg: { description: string }, handler: Handler) =>
      tools.set(name, { description: cfg.description, handler }),
    registerPrompt: () => {},
  };
  const ctx: McpContext = { tokenId: "t", tokenName: "test", role, actor: "mcp:test" };
  register(server as never, ctx);
  return tools;
}
const json = (r: { content: { text: string }[] }) => JSON.parse(r.content[0].text);

beforeEach(() => {
  store.row = null;
});

describe("get_brand_voice / update_brand_voice", () => {
  it("registers both tools with the spec description", () => {
    const tools = collect(registerBrandVoiceTools, "viewer");
    expect([...tools.keys()].sort()).toEqual(["get_brand_voice", "update_brand_voice"]);
    expect(tools.get("get_brand_voice")?.description).toBe(
      "Call this before writing or editing any product, collection, page or blog text.",
    );
  });

  it("get returns version, updatedAt and markdown to a viewer (default = version 1)", async () => {
    const r = await collect(registerBrandVoiceTools, "viewer").get("get_brand_voice")!.handler({});
    expect(json(r)).toEqual({ version: 1, updatedAt: null, markdown: DEFAULT_BRAND_VOICE_MARKDOWN });
  });

  it("update is refused below editor", async () => {
    const r = await collect(registerBrandVoiceTools, "viewer").get("update_brand_voice")!.handler({ markdown: "# x" });
    expect(r.isError).toBe(true);
    expect(json(r).statusCode).toBe(403);
    expect(store.row).toBeNull();
  });

  it("update raises the version and get reads it back", async () => {
    const tools = collect(registerBrandVoiceTools, "editor");
    expect(json(await tools.get("update_brand_voice")!.handler({ markdown: "# A" })).version).toBe(2);
    expect(json(await tools.get("update_brand_voice")!.handler({ markdown: "# B" })).version).toBe(3);
    expect(json(await tools.get("get_brand_voice")!.handler({}))).toMatchObject({ version: 3, markdown: "# B" });
  });

  it("update rejects empty markdown", async () => {
    const r = await collect(registerBrandVoiceTools, "editor").get("update_brand_voice")!.handler({ markdown: "  " });
    expect(r.isError).toBe(true);
    expect(json(r).statusCode).toBe(400);
  });
});

describe("server wiring and listing workflow", () => {
  it("is registered on the server and named in its instructions", () => {
    const ctx: McpContext = { tokenId: "t", tokenName: "test", role: "viewer", actor: "mcp:test" };
    const server = createMcpServer(ctx) as unknown as {
      server: { _instructions?: string };
      _registeredTools: Record<string, unknown>;
    };
    expect(Object.keys(server._registeredTools)).toEqual(
      expect.arrayContaining(["get_brand_voice", "update_brand_voice"]),
    );
    expect(server.server._instructions).toContain(
      "Before writing any customer-facing text, call get_brand_voice and follow it.",
    );
  });

  it("rewrites the workflow per spec 11.3", async () => {
    const tools = collect(registerProductListingPrompt as never, "viewer");
    const text = (await tools.get("get_product_listing_workflow")!.handler({})).content[0].text;
    expect(text).toContain("Call get_brand_voice first and follow it exactly.");
    expect(text).toContain("If get_brand_voice fails, stop and tell the user.");
    expect(text).toContain('status: "draft"');
    expect(text).toContain("metal, earth, wood, plant, water, air");
    expect(text).toContain("Tone, naming and wording: as returned by get_brand_voice.");
    expect(text).toContain("tags: material, object type, motif. No codes, no brand name.");
    for (const gone of [
      "Earth / Water / Fire / Air / Ether",
      "healing properties",
      "made in Kathmandu",
      "status: published",
      "cat-bracelets",
      "Gold Turtle",
      "not luxury copywriting",
      '"Shaman Kathmandu"\n',
      "Energy: [",
    ])
      expect(text, gone).not.toContain(gone);
  });

  it("R5-5 and R5-6: details live in the fields, 'Natural oil' is natural", async () => {
    const tools = collect(registerProductListingPrompt as never, "viewer");
    const text = (await tools.get("get_product_listing_workflow")!.handler({})).content[0].text;
    expect(text).toContain("The description is prose only.");
    expect(text).toContain("update_product");
    expect(text).toContain("set_nepali_fields");
    expect(text).toContain('"Natural oil" is natural');
    expect(DEFAULT_BRAND_VOICE_MARKDOWN).toContain('"Natural oil" is natural');
    for (const gone of ['each starting\nwith "- " and a label', "Write the details as the last lines", "No other labels"])
      expect(text, gone).not.toContain(gone);
  });
});

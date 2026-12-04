// MCP tools for the brand voice guide. Same service as /api/sysuser/brand-voice
// (lib/cms/brand-voice.ts), which also audit-logs every save.

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { BrandVoiceSchema, getBrandVoice, saveBrandVoice } from "@/lib/cms/brand-voice";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import type { McpContext } from "../auth";

export function registerBrandVoiceTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "get_brand_voice",
    {
      title: "Get brand voice",
      description:
        "Call this before writing or editing any product, collection, page or blog text.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "viewer");
        const { version, updatedAt, markdown } = await getBrandVoice();
        return mcpJson({ version, updatedAt, markdown });
      } catch (err) {
        return mcpError(err, "get_brand_voice failed");
      }
    },
  );

  server.registerTool(
    "update_brand_voice",
    {
      title: "Update brand voice",
      description:
        "Replace the whole brand voice guide with new markdown and return the new version. Call get_brand_voice first and send the full edited text. Audit-logged.",
      inputSchema: BrandVoiceSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const { markdown } = BrandVoiceSchema.parse(args);
        const { version, updatedAt } = await saveBrandVoice(markdown, ctx.actor);
        return mcpJson({ version, updatedAt });
      } catch (err) {
        return mcpError(err, "update_brand_voice failed");
      }
    },
  );
}

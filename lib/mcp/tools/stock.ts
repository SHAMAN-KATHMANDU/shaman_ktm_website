// MCP tools for the per-showroom stock ledger (reporting system).
//
// Reads (staff+) are the vault-sync contract for monthly reports. Writes (D-102)
// are only the two the admin offers: a physical count (editor+, as
// /api/sysuser/stock/movements POST) and a showroom transfer (staff+, as
// /stock/transfers). Sales, orders and voids move stock through their own
// services. Every movement is appended to the ledger with the staff member
// behind the connection; nothing here edits or deletes a row.

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getLedger, getStockLevels, reconcileStockCount, transferStock } from "@/lib/stock";
import { StockAdjustmentSchema, StockTransferSchema } from "@/lib/validation/schemas";
import { logAction } from "@/lib/audit";
import { MOVEMENT_REASONS } from "@/lib/stock/constants";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import { requireMcpStaff } from "../staff";
import type { McpContext } from "../auth";

const dateFilters = {
  from: z
    .string()
    .datetime()
    .optional()
    .describe("ISO 8601 start of range, inclusive (e.g. 2026-08-01T00:00:00Z)"),
  to: z
    .string()
    .datetime()
    .optional()
    .describe("ISO 8601 end of range, inclusive"),
};

const pageFilters = {
  page: z.number().int().min(1).optional().describe("1-indexed page, default 1"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(500)
    .optional()
    .describe("Rows per page, default 100, max 500"),
};

export function registerStockTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "list_stock",
    {
      title: "List stock levels per showroom",
      description:
        "Current stock balance for each (product variation × inventory pool). The reserved `online` pool is what checkout can honour; physical showroom pools such as thamel or gongabu are not online-sellable. Quantities are materialized from the append-only movement ledger. Filter by showroomKey or variationId. Paginated (limit 1-500, default 100).",
      inputSchema: {
        showroomKey: z
          .string()
          .optional()
          .describe("Inventory pool key, e.g. online | thamel | gongabu"),
        variationId: z.string().optional(),
        ...pageFilters,
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { levels, total, page, limit } = await getStockLevels({
          showroomKey: args.showroomKey,
          variationId: args.variationId,
          page: args.page,
          limit: args.limit,
        });
        return mcpJson({
          stock: levels.map((l) => ({
            variationId: l.variationId,
            sku: l.variation.sku,
            variationLabel: l.variation.label,
            productName: l.variation.product.name,
            productSlug: l.variation.product.slug,
            showroomKey: l.showroomKey,
            qty: l.qty,
            updatedAt: l.updatedAt.toISOString(),
          })),
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_stock failed");
      }
    },
  );

  server.registerTool(
    "list_stock_movements",
    {
      title: "List stock movements (append-only ledger)",
      description: `Append-only stock ledger, newest first. Every row is one delta against one showroom's pool: positive = stock in, negative = stock out. Reasons: ${MOVEMENT_REASONS.join(" | ")}. Corrections are new reversing rows (reason "correction", refType "StockMovement", refId = the corrected row) — history is never edited. Filter by variationId, showroomKey, reason, and a from/to date range. Paginated (limit 1-500, default 100).`,
      inputSchema: {
        variationId: z.string().optional(),
        showroomKey: z
          .string()
          .optional()
          .describe("Showroom key, e.g. thamel | gongabu"),
        reason: z.enum(MOVEMENT_REASONS).optional(),
        ...dateFilters,
        ...pageFilters,
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { movements, total, page, limit } = await getLedger({
          variationId: args.variationId,
          showroomKey: args.showroomKey,
          reason: args.reason,
          from: args.from ? new Date(args.from) : undefined,
          to: args.to ? new Date(args.to) : undefined,
          page: args.page,
          limit: args.limit,
        });
        return mcpJson({
          movements: movements.map((m) => ({
            id: m.id,
            variationId: m.variationId,
            sku: m.variation.sku,
            variationLabel: m.variation.label,
            productName: m.variation.product.name,
            showroomKey: m.showroomKey,
            delta: m.delta,
            reason: m.reason,
            refType: m.refType,
            refId: m.refId,
            staffId: m.staffId,
            staffName: m.staff?.name ?? null,
            note: m.note,
            createdAt: m.createdAt.toISOString(),
          })),
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_stock_movements failed");
      }
    },
  );

  server.registerTool(
    "record_stock_count",
    {
      title: "Record a physical stock count",
      description:
        "Reconcile one (variation × pool) to an absolute counted quantity. The difference is derived server-side and appended to the ledger as a count movement with a note; nothing is edited. Needs the editor role (as the admin's stock page does). variationId from list_stock, showroomKey is the pool, countedQty is what was physically counted (>= 0). Recorded against the staff member behind this connection.",
      inputSchema: StockAdjustmentSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "editor");
        const d = StockAdjustmentSchema.parse(args);
        const staff = await requireMcpStaff(ctx);
        const movement = await reconcileStockCount({
          variationId: d.variationId,
          showroomKey: d.showroomKey,
          countedQty: d.countedQty,
          staffId: staff.id,
          note: d.note ?? undefined,
        });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "StockMovement",
          entityId: movement.id,
          summary: `Count reconciled to ${d.countedQty} (${movement.delta > 0 ? "+" : ""}${movement.delta}) on ${movement.variationId} @ ${movement.showroomKey}`,
        });
        return mcpJson({ movement });
      } catch (err) {
        return mcpError(err, "record_stock_count failed");
      }
    },
  );

  server.registerTool(
    "transfer_stock",
    {
      title: "Transfer stock between pools",
      description:
        "Move qty of one variation from one showroom pool to another: two ledger rows (minus at the source, plus at the destination) sharing a refId, applied together; refused with the shortfall if the source is short. Recorded against the staff member behind this connection.",
      inputSchema: StockTransferSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const d = StockTransferSchema.parse(args);
        const staff = await requireMcpStaff(ctx);
        const result = await transferStock({
          variationId: d.variationId,
          fromShowroomKey: d.fromShowroomKey,
          toShowroomKey: d.toShowroomKey,
          qty: d.qty,
          staffId: staff.id,
          note: d.note ?? undefined,
        });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "StockMovement",
          entityId: result.refId,
          summary: `Transfer ${d.qty} of ${d.variationId}: ${d.fromShowroomKey} → ${d.toShowroomKey}`,
        });
        return mcpJson(result);
      } catch (err) {
        return mcpError(err, "transfer_stock failed");
      }
    },
  );
}

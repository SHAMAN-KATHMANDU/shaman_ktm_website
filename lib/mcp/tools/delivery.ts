// MCP tool for the delivery log (reporting system, PR 4a).
//
// list_delivery_log is the thirteenth vault-sync tool. The other twelve cover CRM, sales, stock, B2B
// and marketing; this one answers the delivery half of the monthly report —
// what went out, with whom, how much cash came back, and how often a parcel
// failed to arrive first time. record_delivery_event (D-102) appends an event for
// a staff member, through the same lib and schema as /api/sysuser/orders/[id]/delivery.

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { listDeliveryLog, countDeliveryEvents, recordDeliveryEvent } from "@/lib/fulfilment";
import { DeliveryEventSchema } from "@/lib/validation/schemas";
import { logAction } from "@/lib/audit";
import {
  DELIVERY_EVENTS,
  type DeliveryEventName,
} from "@/lib/fulfilment/constants";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import { requireMcpStaff } from "../staff";
import type { McpContext } from "../auth";

export function registerDeliveryTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "list_delivery_log",
    {
      title: "List delivery events",
      description: `The append-only delivery log: one row per real thing that happened to a parcel, newest first. Events: ${DELIVERY_EVENTS.join(" | ")}. Every row carries both calendars (createdAt and dateBs), the order it belongs to, the courier if one was used, the staff member who recorded it, and codCollected where cash changed hands at the door. \`counts\` gives totals per event for the same filters MINUS the event filter, so a period's "delivered vs failed_attempt" is one call. Note this is the PHYSICAL journey, not the customer-facing status: an order's status (pending|confirmed|shipped|delivered|cancelled) lives on the order itself and is moved by update_order_status; a dispatch recorded here advances it automatically. Corrections are new events, never edits — there is deliberately no way to change or remove one. Filter by orderId, event, courierId, staffId and a date range. Paginated (limit 1-500, default 100).`,
      inputSchema: {
        orderId: z.string().optional(),
        event: z.enum(DELIVERY_EVENTS).optional(),
        courierId: z.string().optional(),
        staffId: z.string().optional(),
        from: z.string().datetime().optional().describe("ISO 8601 start, inclusive"),
        to: z.string().datetime().optional().describe("ISO 8601 end, inclusive"),
        page: z.number().int().min(1).optional(),
        limit: z.number().int().min(1).max(500).optional(),
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const filters = {
          orderId: args.orderId,
          courierId: args.courierId,
          staffId: args.staffId,
          from: args.from ? new Date(args.from) : undefined,
          to: args.to ? new Date(args.to) : undefined,
        };
        const [r, counts] = await Promise.all([
          listDeliveryLog({
            ...filters,
            event: args.event as DeliveryEventName | undefined,
            page: args.page,
            limit: args.limit,
          }),
          countDeliveryEvents(filters),
        ]);
        return mcpJson({
          events: r.events.map((e) => ({
            id: e.id,
            event: e.event,
            orderId: e.orderId,
            orderNumber: e.order.number,
            deliveryZone: e.order.deliveryZone,
            orderTotal: e.order.total,
            courier: e.courier?.label ?? null,
            courierId: e.courierId,
            trackingRef: e.trackingRef,
            codCollected: e.codCollected,
            landmark: e.landmark,
            recipientPhone: e.recipientPhone,
            staff: e.staff?.name ?? null,
            staffId: e.staffId,
            note: e.note,
            createdAt: e.createdAt.toISOString(),
            dateBs: e.dateBs,
          })),
          counts,
          total: r.total,
          page: r.page,
          limit: r.limit,
        });
      } catch (err) {
        return mcpError(err, "list_delivery_log failed");
      }
    },
  );

  server.registerTool(
    "record_delivery_event",
    {
      title: "Record a delivery event",
      description: `Append one event to an order's delivery log: ${DELIVERY_EVENTS.join(" | ")}. Pass orderId (the id from get_order / list_orders, not the order number) and event; optional courierId (list_couriers), trackingRef, codCollected (cash taken at the door, whole NPR), landmark, recipientPhone, note. A dispatch or delivery also moves the order's customer-facing status and may email the customer; the result carries statusWarning when the log was written but the status could not follow. Events cannot be edited or removed: record a correction as a new event. Recorded against the staff member behind this connection.`,
      inputSchema: { orderId: z.string().min(1), ...DeliveryEventSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { orderId, ...rest } = args;
        const d = DeliveryEventSchema.parse(rest);
        const staff = await requireMcpStaff(ctx);
        const { event, statusWarning } = await recordDeliveryEvent({
          orderId,
          event: d.event,
          staffId: staff.id,
          courierId: d.courierId ?? null,
          trackingRef: d.trackingRef ?? null,
          codCollected: d.codCollected ?? null,
          landmark: d.landmark ?? null,
          recipientPhone: d.recipientPhone ?? null,
          note: d.note ?? null,
          actor: ctx.actor,
        });
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "DeliveryEvent",
          entityId: event.id,
          summary: `Delivery log: ${d.event} on order ${orderId}`,
        });
        return mcpJson({ event, statusWarning });
      } catch (err) {
        return mcpError(err, "record_delivery_event failed");
      }
    },
  );
}

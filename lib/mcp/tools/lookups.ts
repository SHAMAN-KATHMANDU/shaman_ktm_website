// MCP lookups behind the ids other tools take: staff, lead sources, payment
// methods and couriers. Each mirrors the admin GET route of the same name
// (/api/sysuser/staff, lead-sources, payment-methods, couriers), all staff+.

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { prisma } from "@/lib/db";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import type { McpContext } from "../auth";

const includeInactive = {
  includeInactive: z
    .boolean()
    .optional()
    .describe("Also return rows that have been switched off (default false)"),
};

export function registerLookupTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "list_staff",
    {
      title: "List staff",
      description:
        "The staff directory: id, name, phone, default showroom, active flag and the linked admin login (email, role). Other tools take staff ids (assignedStaffId, ownerStaffId, staffId filters) and nothing else lists them. Filter with active=true|false.",
      inputSchema: { active: z.boolean().optional() },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const staff = await prisma.staff.findMany({
          where: args.active === undefined ? {} : { active: args.active },
          orderBy: { name: "asc" },
          include: {
            defaultShowroom: { select: { key: true, name: true } },
            adminUser: { select: { id: true, email: true, role: true } },
          },
        });
        return mcpJson({ staff });
      } catch (err) {
        return mcpError(err, "list_staff failed");
      }
    },
  );

  server.registerTool(
    "list_lead_sources",
    {
      title: "List lead sources",
      description:
        "The lead-source vocabulary (SMS, WhatsApp, Instagram DM, Walk-in, …): the ids that create_crm_lead and the list_crm_leads sourceId filter take.",
      inputSchema: includeInactive,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const leadSources = await prisma.leadSource.findMany({
          where: args.includeInactive ? {} : { active: true },
          orderBy: { label: "asc" },
        });
        return mcpJson({ leadSources });
      } catch (err) {
        return mcpError(err, "list_lead_sources failed");
      }
    },
  );

  server.registerTool(
    "list_payment_methods",
    {
      title: "List payment methods",
      description:
        "The controlled payment vocabulary (Cash, QR, eSewa, …): the paymentMethodId that create_sale, confirm_sale and add_b2b_payment take.",
      inputSchema: includeInactive,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const paymentMethods = await prisma.paymentMethodLookup.findMany({
          where: args.includeInactive ? {} : { active: true },
          orderBy: [{ channel: "asc" }, { label: "asc" }],
        });
        return mcpJson({ paymentMethods });
      } catch (err) {
        return mcpError(err, "list_payment_methods failed");
      }
    },
  );

  server.registerTool(
    "list_couriers",
    {
      title: "List couriers",
      description:
        "The courier vocabulary (inDrive, NCM, Pathao, Self-delivery, Customer pickup): the courierId that record_delivery_event takes and the list_delivery_log courierId filter.",
      inputSchema: includeInactive,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const couriers = await prisma.courier.findMany({
          where: args.includeInactive ? {} : { active: true },
          orderBy: { label: "asc" },
        });
        return mcpJson({ couriers });
      } catch (err) {
        return mcpError(err, "list_couriers failed");
      }
    },
  );
}

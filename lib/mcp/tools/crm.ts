// MCP tools for CRM leads (reporting system, Module A).
//
// Reads (staff+) feed the monthly reports. create_crm_lead / set_crm_lead_status /
// add_crm_followup (D-102) call the same lib/crm functions and schemas as
// /api/sysuser/crm, so every row keeps a server timestamp and the staff member
// behind the token as its author.

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  getLead,
  listLeads,
  countLeadsByStatus,
  createLead,
  changeLeadStatus,
  reopenLead,
  addFollowup,
} from "@/lib/crm";
import {
  CrmLeadSchema,
  CrmLeadStatusSchema,
  CrmFollowupSchema,
} from "@/lib/validation/schemas";
import { logAction } from "@/lib/audit";
import {
  LEAD_INTERESTS,
  LEAD_STATUSES,
  type LeadInterest,
  type LeadStatus,
} from "@/lib/crm/constants";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import { requireMcpStaff } from "../staff";
import type { McpContext } from "../auth";

const dateFilters = {
  from: z
    .string()
    .datetime()
    .optional()
    .describe("ISO 8601 start of createdAt range, inclusive"),
  to: z
    .string()
    .datetime()
    .optional()
    .describe("ISO 8601 end of createdAt range, inclusive"),
};

export function registerCrmTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "list_crm_leads",
    {
      title: "List CRM leads",
      description: `CRM leads, newest first, with per-status counts for the same filters (minus status) so a period's figures are derived rather than typed. Statuses: ${LEAD_STATUSES.join(" | ")} — hot = actively talking, warm = conversation started but not finalised, cold = no reply, purchase = converted, dnc = do not contact, new = untriaged intake. \`interest\` (${LEAD_INTERESTS.join(" | ")}) is how they want to buy and is separate from \`source\` (how they reached us). Filter by status, interest, sourceId, showroomKey, assignedStaffId, a name/phone search, and a createdAt range. Paginated (limit 1-500, default 100).`,
      inputSchema: {
        status: z.enum(LEAD_STATUSES).optional(),
        interest: z.enum(LEAD_INTERESTS).optional(),
        sourceId: z.string().optional(),
        showroomKey: z.string().optional().describe("e.g. thamel | gongabu"),
        assignedStaffId: z.string().optional(),
        q: z.string().optional().describe("Case-insensitive name or phone match"),
        ...dateFilters,
        page: z.number().int().min(1).optional(),
        limit: z.number().int().min(1).max(500).optional(),
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const filters = {
          interest: args.interest as LeadInterest | undefined,
          sourceId: args.sourceId,
          showroomKey: args.showroomKey,
          assignedStaffId: args.assignedStaffId,
          q: args.q,
          from: args.from ? new Date(args.from) : undefined,
          to: args.to ? new Date(args.to) : undefined,
        };
        const [{ leads, total, page, limit }, counts] = await Promise.all([
          listLeads({
            ...filters,
            status: args.status as LeadStatus | undefined,
            page: args.page,
            limit: args.limit,
          }),
          countLeadsByStatus(filters),
        ]);
        return mcpJson({
          leads: leads.map((l) => ({
            id: l.id,
            name: l.name,
            phone: l.phone,
            phoneAlt: l.phoneAlt,
            email: l.email,
            source: l.source.label,
            sourceId: l.sourceId,
            interest: l.interest,
            status: l.status,
            askedLocation: l.askedLocation,
            willVisit: l.willVisit,
            visitDate: l.visitDate?.toISOString() ?? null,
            followUpDate: l.followUpDate?.toISOString() ?? null,
            showroomKey: l.showroomKey,
            assignedStaff: l.assignedStaff?.name ?? null,
            createdByStaff: l.createdByStaff?.name ?? null, // null = submitted from the website, not written down by anyone
            linkedSaleId: l.linkedSaleId,
            linkedB2bAccountId: l.linkedB2bAccountId,
            followupCount: l._count.followups,
            evidenceUrl: l.evidenceUrl,
            notes: l.notes,
            createdAt: l.createdAt.toISOString(),
          })),
          counts,
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_crm_leads failed");
      }
    },
  );

  server.registerTool(
    "get_crm_lead",
    {
      title: "Get CRM lead",
      description:
        "One lead with its full append-only status history (oldest first — the row with fromStatus null is the lead's creation) and every logged follow-up (channel, whether the customer replied). Statuses are never overwritten in place, so this history is the authoritative record of how the lead moved. Get ids from list_crm_leads.",
      inputSchema: { id: z.string().min(1) },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const l = await getLead(args.id);
        return mcpJson({
          lead: {
            id: l.id,
            name: l.name,
            phone: l.phone,
            phoneAlt: l.phoneAlt,
            email: l.email,
            source: l.source.label,
            sourceId: l.sourceId,
            interest: l.interest,
            status: l.status,
            askedLocation: l.askedLocation,
            willVisit: l.willVisit,
            visitDate: l.visitDate?.toISOString() ?? null,
            followUpDate: l.followUpDate?.toISOString() ?? null,
            showroomKey: l.showroomKey,
            assignedStaff: l.assignedStaff?.name ?? null,
            createdByStaff: l.createdByStaff?.name ?? null, // null = submitted from the website, not written down by anyone
            linkedSaleId: l.linkedSaleId,
            linkedB2bAccountId: l.linkedB2bAccountId,
            evidenceUrl: l.evidenceUrl,
            notes: l.notes,
            createdAt: l.createdAt.toISOString(),
            statusHistory: l.statusHistory.map((h) => ({
              fromStatus: h.fromStatus,
              toStatus: h.toStatus,
              changedBy: h.changedByStaff?.name ?? null,
              note: h.note,
              at: h.createdAt.toISOString(),
            })),
            followups: l.followups.map((f) => ({
              id: f.id,
              channel: f.channel,
              gotResponse: f.gotResponse,
              notes: f.notes,
              followupAt: f.followupAt.toISOString(),
              staff: f.staff.name,
            })),
          },
        });
      } catch (err) {
        return mcpError(err, "get_crm_lead failed");
      }
    },
  );

  server.registerTool(
    "create_crm_lead",
    {
      title: "Create a CRM lead",
      description: `Record a new CRM lead. Needs name, phone, sourceId (list_lead_sources) and interest (${LEAD_INTERESTS.join(" | ")}); status defaults to "new" (move it later with set_crm_lead_status so the change leaves a history row). Optional: phoneAlt, email, askedLocation, willVisit, visitDate, followUpDate, assignedStaffId (list_staff), showroomKey, notes, evidenceUrl. Recorded against the staff member behind this connection.`,
      inputSchema: CrmLeadSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const d = CrmLeadSchema.parse(args);
        const staff = await requireMcpStaff(ctx);
        const lead = await createLead(
          {
            name: d.name,
            phone: d.phone,
            phoneAlt: d.phoneAlt || null,
            email: d.email || null,
            sourceId: d.sourceId,
            interest: d.interest,
            status: d.status,
            askedLocation: d.askedLocation,
            willVisit: d.willVisit,
            visitDate: d.visitDate ? new Date(d.visitDate) : null,
            followUpDate: d.followUpDate ? new Date(d.followUpDate) : null,
            assignedStaffId: d.assignedStaffId || null,
            showroomKey: d.showroomKey || null,
            notes: d.notes || null,
            evidenceUrl: d.evidenceUrl || null,
          },
          staff.id,
        );
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "CrmLead",
          entityId: lead.id,
          summary: `${lead.name} · ${lead.interest} · ${lead.status}`,
        });
        return mcpJson({ lead });
      } catch (err) {
        return mcpError(err, "create_crm_lead failed");
      }
    },
  );

  server.registerTool(
    "set_crm_lead_status",
    {
      title: "Set a CRM lead's status",
      description: `The only way to move a lead's status (${LEAD_STATUSES.join(" | ")}). Every call appends a dated, attributed history row in the same transaction. purchase and dnc are terminal: moving out of them needs reopen=true. Recorded against the staff member behind this connection.`,
      inputSchema: { leadId: z.string().min(1), ...CrmLeadStatusSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { leadId, ...rest } = args;
        const d = CrmLeadStatusSchema.parse(rest);
        const staff = await requireMcpStaff(ctx);
        const input = {
          leadId,
          toStatus: d.toStatus,
          changedByStaffId: staff.id,
          note: d.note ?? null,
        };
        const lead = d.reopen ? await reopenLead(input) : await changeLeadStatus(input);
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "CrmLead",
          entityId: lead.id,
          summary: `status → ${d.toStatus}${d.reopen ? " (reopened)" : ""}`,
        });
        return mcpJson({ lead });
      } catch (err) {
        return mcpError(err, "set_crm_lead_status failed");
      }
    },
  );

  server.registerTool(
    "add_crm_followup",
    {
      title: "Log a follow-up on a CRM lead",
      description:
        "Log one follow-up attempt against a lead: channel (whatsapp | call | sms | messenger | instagram | in_person), optional followupAt, gotResponse (did they reply) and notes. This is what makes \"we chased 14 leads, 3 replied\" answerable from records. Recorded against the staff member behind this connection.",
      inputSchema: { leadId: z.string().min(1), ...CrmFollowupSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { leadId, ...rest } = args;
        const d = CrmFollowupSchema.parse(rest);
        const staff = await requireMcpStaff(ctx);
        const followup = await addFollowup({
          leadId,
          staffId: staff.id,
          channel: d.channel,
          followupAt: d.followupAt ? new Date(d.followupAt) : undefined,
          gotResponse: d.gotResponse,
          notes: d.notes ?? null,
        });
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "CrmFollowup",
          entityId: followup.id,
          summary: `${followup.channel} · ${followup.gotResponse ? "replied" : "no reply"}`,
        });
        return mcpJson({ followup });
      } catch (err) {
        return mcpError(err, "add_crm_followup failed");
      }
    },
  );
}

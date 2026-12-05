// MCP tools for B2B / wholesale (reporting system, Module C).
//
// Outstanding balance and the dated stage pipeline are the two figures nothing
// tracked before this module, and both are derived here rather than maintained
// by hand in a spreadsheet. Reads are staff+. The writes (D-102) call the same
// lib/b2b functions with the same Zod schemas as /api/sysuser/b2b/*, are
// attributed to the token's staff member and audit-logged.

import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  changeDealStage,
  convertLeadToAccount,
  createDeal,
  getAccount,
  getDeal,
  listAccounts,
  listDeals,
  listPayments,
  listTiers,
  outstandingBalance,
  recordPayment,
  reopenDeal,
  replaceQuoteLines,
} from "@/lib/b2b";
import {
  B2bDealSchema,
  B2bDealStageSchema,
  B2bLeadConvertSchema,
  B2bPaymentSchema,
  B2bQuoteLinesSchema,
} from "@/lib/validation/schemas";
import { logAction } from "@/lib/audit";
import {
  B2B_ACCOUNT_STATUSES,
  B2B_ACCOUNT_TYPES,
  B2B_DEAL_STAGES,
  type B2bAccountStatus,
  type B2bAccountType,
  type B2bDealStage,
} from "@/lib/b2b/constants";
import { mcpJson, mcpError, requireMcpRole } from "../respond";
import { requireMcpStaff } from "../staff";
import type { McpContext } from "../auth";

const dateFilters = {
  from: z.string().datetime().optional().describe("ISO 8601 start, inclusive"),
  to: z.string().datetime().optional().describe("ISO 8601 end, inclusive"),
};

const pageFilters = {
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(500).optional(),
};

export function registerB2bTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "list_b2b_accounts",
    {
      title: "List B2B / wholesale accounts",
      description: `Trade accounts (${B2B_ACCOUNT_TYPES.join(" | ")}) with their tier and, for each one, a derived balance: invoiced (every non-draft sale booked to the account) minus everything received, plus the advances portion. A negative outstanding means the account is in credit, not an error. Statuses: ${B2B_ACCOUNT_STATUSES.join(" | ")}. Tiers carry the trade terms — tier 1 is 15% off MRP with 3% commission, tier 2 is 20%/5%, tier 3 is 25%/7%. Filter by status, accountType, tier, ownerStaffId, or a company/contact/phone search. Paginated (limit 1-500, default 100).`,
      inputSchema: {
        status: z.enum(B2B_ACCOUNT_STATUSES).optional(),
        accountType: z.enum(B2B_ACCOUNT_TYPES).optional(),
        tier: z.number().int().min(1).max(3).optional(),
        ownerStaffId: z.string().optional(),
        q: z.string().optional().describe("Company, contact person, or phone"),
        ...pageFilters,
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { accounts, total, page, limit } = await listAccounts({
          status: args.status as B2bAccountStatus | undefined,
          accountType: args.accountType as B2bAccountType | undefined,
          tier: args.tier,
          ownerStaffId: args.ownerStaffId,
          q: args.q,
          page: args.page,
          limit: args.limit,
        });
        return mcpJson({
          accounts: accounts.map((a) => ({
            id: a.id,
            companyName: a.companyName,
            contactPerson: a.contactPerson,
            phone: a.phone,
            email: a.email,
            address: a.address,
            panNo: a.panNo,
            accountType: a.accountType,
            status: a.status,
            tier: a.tier,
            tierTerms: a.tierData
              ? {
                  discountPct: a.tierData.discountPct,
                  targetMarginPct: a.tierData.targetMarginPct,
                  commissionPct: a.tierData.commissionPct,
                  minOrderValue: a.tierData.minOrderValue,
                  maxOrderValue: a.tierData.maxOrderValue,
                }
              : null,
            owner: a.ownerStaff?.name ?? null,
            sourceCrmLeadId: a.sourceCrmLeadId,
            showroomKey: a.showroomKey,
            dealCount: a._count.deals,
            paymentCount: a._count.payments,
            invoiced: a.balance.invoiced,
            paid: a.balance.paid,
            advances: a.balance.advances,
            outstanding: a.balance.outstanding,
            createdAt: a.createdAt.toISOString(),
          })),
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_b2b_accounts failed");
      }
    },
  );

  server.registerTool(
    "list_b2b_deals",
    {
      title: "List B2B deals",
      description: `Deals with a pipeline summary (count and quote value per stage) for the same filters. Stages, verbatim from the existing target list: ${B2B_DEAL_STAGES.join(" → ")} (won | lost | deferred are the outcomes). Stage history is append-only, so "samples sent on the 4th, quoted on the 9th" is recoverable per deal with get_b2b_deal; this tool reports the current stage plus the derived pipeline. quoteAmount is computed from the deal's quote lines when they exist. Both calendars are on every row (dateAd, dateBs). Filter by account, stage, owner, and a dateAd range. Paginated (limit 1-500, default 100).`,
      inputSchema: {
        b2bAccountId: z.string().optional(),
        stage: z.enum(B2B_DEAL_STAGES).optional(),
        ownerStaffId: z.string().optional(),
        ...dateFilters,
        ...pageFilters,
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { deals, total, page, limit, pipeline } = await listDeals({
          b2bAccountId: args.b2bAccountId,
          stage: args.stage as B2bDealStage | undefined,
          ownerStaffId: args.ownerStaffId,
          from: args.from ? new Date(args.from) : undefined,
          to: args.to ? new Date(args.to) : undefined,
          page: args.page,
          limit: args.limit,
        });
        return mcpJson({
          deals: deals.map((d) => ({
            id: d.id,
            dealName: d.dealName,
            stage: d.stage,
            account: d.b2bAccount.companyName,
            b2bAccountId: d.b2bAccountId,
            quoteAmount: d.quoteAmount,
            quoteLineCount: d._count.quoteLines,
            tierApplied: d.tierApplied,
            tierDiscountPct: d.tierData?.discountPct ?? null,
            expectedCloseDate: d.expectedCloseDate?.toISOString() ?? null,
            owner: d.ownerStaff?.name ?? null,
            linkedSaleId: d.linkedSaleId,
            dateAd: d.dateAd.toISOString(),
            dateBs: d.dateBs,
            notes: d.notes,
          })),
          pipeline,
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_b2b_deals failed");
      }
    },
  );

  server.registerTool(
    "list_b2b_payments",
    {
      title: "List B2B payments",
      description:
        "Money received from trade accounts, newest first, with the total for the same filters. `isAdvance` marks a payment taken before delivery — it still counts as money in hand, but is reported separately so a credit balance reads as credit. A negative amount is a refund. Every row carries both calendars (paidAt and dateBs) and the staff member who recorded it. Filter by account, advance-only, and a paidAt range. Paginated (limit 1-500, default 100).",
      inputSchema: {
        b2bAccountId: z.string().optional(),
        isAdvance: z.boolean().optional(),
        ...dateFilters,
        ...pageFilters,
      },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { payments, total, page, limit, totalReceived } =
          await listPayments({
            b2bAccountId: args.b2bAccountId,
            isAdvance: args.isAdvance,
            from: args.from ? new Date(args.from) : undefined,
            to: args.to ? new Date(args.to) : undefined,
            page: args.page,
            limit: args.limit,
          });
        return mcpJson({
          payments: payments.map((p) => ({
            id: p.id,
            account: p.b2bAccount.companyName,
            b2bAccountId: p.b2bAccountId,
            saleId: p.saleId,
            amount: p.amount,
            isAdvance: p.isAdvance,
            paymentMethod: p.paymentMethod?.label ?? null,
            reference: p.reference,
            note: p.note,
            paidAt: p.paidAt.toISOString(),
            dateBs: p.dateBs,
            recordedBy: p.recordedByStaff.name,
          })),
          totalReceived,
          total,
          page,
          limit,
        });
      } catch (err) {
        return mcpError(err, "list_b2b_payments failed");
      }
    },
  );

  server.registerTool(
    "get_b2b_account",
    {
      title: "Get B2B account",
      description:
        "One trade account with its tier terms, owner, source CRM lead, every deal (with quote lines and the dated stage history), every payment, its sales, and the derived balance (invoiced minus received, advances separate; negative = in credit). Get ids from list_b2b_accounts.",
      inputSchema: { id: z.string().min(1) },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        return mcpJson({ account: await getAccount(args.id) });
      } catch (err) {
        return mcpError(err, "get_b2b_account failed");
      }
    },
  );

  server.registerTool(
    "get_b2b_deal",
    {
      title: "Get B2B deal",
      description:
        "One deal with its account, owner, tier terms, quote lines (rate, discount, line total, margin) and the append-only stage history (who moved it, when, note). Get ids from list_b2b_deals.",
      inputSchema: { id: z.string().min(1) },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        return mcpJson({ deal: await getDeal(args.id) });
      } catch (err) {
        return mcpError(err, "get_b2b_deal failed");
      }
    },
  );

  server.registerTool(
    "list_b2b_tiers",
    {
      title: "List B2B tiers",
      description:
        "The trade tiers with their terms (discount, target margin, commission, order value band). The numbers are commercial policy: read here, never edited through MCP.",
      inputSchema: {},
    },
    async () => {
      try {
        requireMcpRole(ctx, "staff");
        return mcpJson({ tiers: await listTiers() });
      } catch (err) {
        return mcpError(err, "list_b2b_tiers failed");
      }
    },
  );

  server.registerTool(
    "convert_lead_to_b2b",
    {
      title: "Convert a CRM lead to a trade account",
      description:
        "Turn a wholesale-interest CRM lead into a trade account in one step (same as the admin's convert action). Both sides of the link are set together and a lead converts only once. Pass crmLeadId (from list_crm_leads) and the account details (companyName, accountType, optional tier 1-3, contact, owner). Recorded against the staff member behind this connection.",
      inputSchema: B2bLeadConvertSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const d = B2bLeadConvertSchema.parse(args);
        const staff = await requireMcpStaff(ctx);
        const a = d.account;
        const account = await convertLeadToAccount({
          crmLeadId: d.crmLeadId,
          createdByStaffId: staff.id,
          account: {
            companyName: a.companyName,
            contactPerson: a.contactPerson || null,
            phone: a.phone || null,
            email: a.email || null,
            address: a.address || null,
            panNo: a.panNo || null,
            accountType: a.accountType,
            tier: a.tier ?? null,
            status: a.status,
            ownerStaffId: a.ownerStaffId || null,
            showroomKey: a.showroomKey || null,
            notes: a.notes || null,
          },
        });
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "B2bAccount",
          entityId: account.id,
          summary: `Converted lead ${d.crmLeadId} → ${account.companyName}`,
        });
        return mcpJson({ account });
      } catch (err) {
        return mcpError(err, "convert_lead_to_b2b failed");
      }
    },
  );

  server.registerTool(
    "add_b2b_payment",
    {
      title: "Record a B2B payment",
      description:
        "Record money received from a trade account (append-only; a negative amount is a refund, zero is refused). Pass b2bAccountId plus the payment: amount (whole NPR), optional saleId, paidAt, paymentMethodId (list_payment_methods), isAdvance (taken before delivery), reference, note. Returns the payment and the account's new balance. Recorded against the staff member behind this connection.",
      inputSchema: { b2bAccountId: z.string().min(1), ...B2bPaymentSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { b2bAccountId, ...rest } = args;
        const d = B2bPaymentSchema.parse(rest);
        const staff = await requireMcpStaff(ctx);
        const payment = await recordPayment({
          b2bAccountId,
          amount: d.amount,
          saleId: d.saleId || null,
          paidAt: d.paidAt ? new Date(d.paidAt) : undefined,
          paymentMethodId: d.paymentMethodId || null,
          isAdvance: d.isAdvance,
          reference: d.reference || null,
          note: d.note || null,
          recordedByStaffId: staff.id,
        });
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "B2bPayment",
          entityId: payment.id,
          summary: `NPR ${payment.amount}${payment.isAdvance ? " (advance)" : ""} on account ${b2bAccountId}`,
        });
        return mcpJson({ payment, balance: await outstandingBalance(b2bAccountId) });
      } catch (err) {
        return mcpError(err, "add_b2b_payment failed");
      }
    },
  );

  server.registerTool(
    "create_b2b_deal",
    {
      title: "Create a B2B deal",
      description:
        "Open a deal on a trade account: b2bAccountId, dealName, optional stage (default is the first pipeline stage), quoteAmount, expectedCloseDate, ownerStaffId (list_staff), tierApplied 1-3, notes. Quote lines are added with set_b2b_quote_lines; later stage moves with set_b2b_deal_stage. Recorded against the staff member behind this connection.",
      inputSchema: B2bDealSchema.shape,
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const d = B2bDealSchema.parse(args);
        const staff = await requireMcpStaff(ctx);
        const deal = await createDeal(
          {
            b2bAccountId: d.b2bAccountId,
            dealName: d.dealName,
            stage: d.stage,
            quoteAmount: d.quoteAmount ?? null,
            expectedCloseDate: d.expectedCloseDate ? new Date(d.expectedCloseDate) : null,
            ownerStaffId: d.ownerStaffId || null,
            tierApplied: d.tierApplied ?? null,
            notes: d.notes || null,
          },
          staff.id,
        );
        logAction({
          actor: ctx.actor,
          action: "create",
          entity: "B2bDeal",
          entityId: deal.id,
          summary: `${deal.dealName} · ${deal.stage}`,
        });
        return mcpJson({ deal });
      } catch (err) {
        return mcpError(err, "create_b2b_deal failed");
      }
    },
  );

  server.registerTool(
    "set_b2b_deal_stage",
    {
      title: "Move a B2B deal to a stage",
      description: `The only way to move a deal along the pipeline (${B2B_DEAL_STAGES.join(" → ")}). Every call appends a dated, attributed stage-history row. A won or lost deal only moves again with reopen=true; linkedSaleId (a confirmed sale) is valid only when winning. Recorded against the staff member behind this connection.`,
      inputSchema: { dealId: z.string().min(1), ...B2bDealStageSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { dealId, ...rest } = args;
        const d = B2bDealStageSchema.parse(rest);
        const staff = await requireMcpStaff(ctx);
        const deal = d.reopen
          ? await reopenDeal({
              dealId,
              toStage: d.toStage,
              changedByStaffId: staff.id,
              note: d.note ?? null,
            })
          : await changeDealStage({
              dealId,
              toStage: d.toStage,
              changedByStaffId: staff.id,
              note: d.note ?? null,
              ...(d.linkedSaleId !== undefined ? { linkedSaleId: d.linkedSaleId } : {}),
            });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "B2bDeal",
          entityId: deal.id,
          summary: `stage → ${d.toStage}${d.reopen ? " (reopened)" : ""}`,
        });
        return mcpJson({ deal });
      } catch (err) {
        return mcpError(err, "set_b2b_deal_stage failed");
      }
    },
  );

  server.registerTool(
    "set_b2b_quote_lines",
    {
      title: "Replace a deal's quote lines",
      description:
        "Replace ALL quote lines of a deal (send the full list; get_b2b_deal shows the current ones). Send productId, optional variationId, qty and optionally a negotiated wholesaleRate; discount, line totals and margin are computed server-side from catalog prices and cost. Max 500 lines. Needs an active staff record behind this connection (the quote lines themselves carry no author; the audit log names the token).",
      inputSchema: { dealId: z.string().min(1), ...B2bQuoteLinesSchema.shape },
    },
    async (args) => {
      try {
        requireMcpRole(ctx, "staff");
        const { dealId, ...rest } = args;
        const d = B2bQuoteLinesSchema.parse(rest);
        await requireMcpStaff(ctx);
        const lines = await replaceQuoteLines({
          dealId,
          lines: d.lines.map((l) => ({
            productId: l.productId,
            variationId: l.variationId ?? null,
            qty: l.qty,
            wholesaleRate: l.wholesaleRate,
            note: l.note ?? null,
          })),
        });
        logAction({
          actor: ctx.actor,
          action: "update",
          entity: "B2bDeal",
          entityId: dealId,
          summary: `quote replaced: ${lines.length} line${lines.length === 1 ? "" : "s"}`,
        });
        return mcpJson({ lines });
      } catch (err) {
        return mcpError(err, "set_b2b_quote_lines failed");
      }
    },
  );
}

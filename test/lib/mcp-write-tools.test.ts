// D-102: the staff-attributed MCP writes. The libs they call have their own
// tests; this pins the seam: role, the 409 when no active staff record is
// linked, the staff id handed to the lib, the schema, and one audit entry.

import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => {
  const fn = () => vi.fn<(...a: unknown[]) => Promise<Record<string, unknown>>>(async () => ({ id: "r1", saleNo: "S-1", totalAmount: 100, channel: "showroom", name: "L", interest: "retail", status: "new", dealName: "D", stage: "lead", amount: 5, isAdvance: false, delta: 1, variationId: "v", showroomKey: "thamel", visitorsTotal: 3, source: "walk_in", gotResponse: true, channel2: "x", companyName: "Co" }));
  return {
    tools: new Map<string, (args: Record<string, unknown>) => Promise<{ isError?: boolean; content: { text: string }[] }>>(),
    staffRow: { current: { id: "st1", name: "Sita", defaultShowroomKey: "thamel", active: true } as null | { id: string; name: string; defaultShowroomKey: string | null; active: boolean } },
    logAction: vi.fn(),
    createSaleDraft: fn(),
    confirmSale: fn(),
    voidSale: vi.fn<(...a: unknown[]) => Promise<Record<string, unknown>>>(async () => ({ voided: { id: "r1", saleNo: "S-1" }, reversal: { saleNo: "S-2" } })),
    createLead: fn(),
    changeLeadStatus: fn(),
    reopenLead: fn(),
    addFollowup: fn(),
    promoteMemberLead: fn(),
    reconcileStockCount: fn(),
    transferStock: vi.fn<(...a: unknown[]) => Promise<Record<string, unknown>>>(async () => ({ refId: "ref1" })),
    convertLeadToAccount: fn(),
    createDeal: fn(),
    changeDealStage: fn(),
    reopenDeal: fn(),
    replaceQuoteLines: vi.fn<(...a: unknown[]) => Promise<unknown[]>>(async () => [{ id: "l1" }]),
    recordPayment: fn(),
    outstandingBalance: vi.fn(async () => ({ outstanding: 0 })),
    recordFootfall: fn(),
    recordDeliveryEvent: vi.fn<(...a: unknown[]) => Promise<Record<string, unknown>>>(async () => ({ event: { id: "e1" }, statusWarning: null })),
    createStaffReview: fn(),
  };
});

vi.mock("@modelcontextprotocol/sdk/server/mcp.js", () => ({
  McpServer: class {
    registerTool(name: string, _c: unknown, handler: never) {
      h.tools.set(name, handler);
    }
    registerPrompt() {}
  },
}));
vi.mock("@/lib/db", () => ({
  prisma: { staff: { findUnique: vi.fn(async () => h.staffRow.current) } },
}));
vi.mock("@/lib/audit", () => ({ logAction: h.logAction }));
vi.mock("@/lib/sales", () => ({ createSaleDraft: h.createSaleDraft, confirmSale: h.confirmSale, voidSale: h.voidSale, listSales: vi.fn(), getSale: vi.fn() }));
vi.mock("@/lib/crm", () => ({ createLead: h.createLead, changeLeadStatus: h.changeLeadStatus, reopenLead: h.reopenLead, addFollowup: h.addFollowup, promoteMemberLead: h.promoteMemberLead, getLead: vi.fn(), listLeads: vi.fn(), countLeadsByStatus: vi.fn() }));
vi.mock("@/lib/stock", () => ({ reconcileStockCount: h.reconcileStockCount, transferStock: h.transferStock, getLedger: vi.fn(), getStockLevels: vi.fn() }));
vi.mock("@/lib/b2b", () => ({ convertLeadToAccount: h.convertLeadToAccount, createDeal: h.createDeal, changeDealStage: h.changeDealStage, reopenDeal: h.reopenDeal, replaceQuoteLines: h.replaceQuoteLines, recordPayment: h.recordPayment, outstandingBalance: h.outstandingBalance, getAccount: vi.fn(), getDeal: vi.fn(), listTiers: vi.fn(), listAccounts: vi.fn(), listDeals: vi.fn(), listPayments: vi.fn() }));
vi.mock("@/lib/marketing", () => ({ recordFootfall: h.recordFootfall, listFootfall: vi.fn(), listSocialMetrics: vi.fn(), listAdSpend: vi.fn(), listContentLog: vi.fn() }));
vi.mock("@/lib/fulfilment", () => ({ recordDeliveryEvent: h.recordDeliveryEvent, listDeliveryLog: vi.fn(), countDeliveryEvents: vi.fn() }));
vi.mock("@/lib/cms/reviews", () => ({ createStaffReview: h.createStaffReview }));

import { createMcpServer } from "@/lib/mcp/server";
import type { McpContext } from "@/lib/mcp/auth";

const ctx: McpContext = { tokenId: "t", tokenName: "claude", role: "staff", actor: "mcp:claude", adminUserId: "u1", adminEmail: "sita@x.co" };
createMcpServer(ctx);
const call = async (tool: string, args: Record<string, unknown>) => {
  const r = await h.tools.get(tool)!(args);
  return { isError: !!r.isError, body: JSON.parse(r.content[0].text) };
};

const sale = { channel: "showroom", lines: [{ productId: "p1", variationId: "v1", qty: 1 }] };

// tool, args, the lib mock that must be called, entity the audit row names
const WRITES: [string, Record<string, unknown>, { mock: { calls: unknown[][] } }, string][] = [
  ["create_sale", sale, h.createSaleDraft, "Sale"],
  ["confirm_sale", { saleId: "s1" }, h.confirmSale, "Sale"],
  ["void_sale", { saleId: "s1", reason: "wrong item" }, h.voidSale, "Sale"],
  ["transfer_stock", { variationId: "v", fromShowroomKey: "thamel", toShowroomKey: "gongabu", qty: 1 }, h.transferStock, "StockMovement"],
  ["create_crm_lead", { name: "Ram", phone: "9800000000", sourceId: "src", interest: "retail" }, h.createLead, "CrmLead"],
  ["set_crm_lead_status", { leadId: "l1", toStatus: "hot" }, h.changeLeadStatus, "CrmLead"],
  ["add_crm_followup", { leadId: "l1", channel: "call", gotResponse: true }, h.addFollowup, "CrmFollowup"],
  ["convert_lead_to_b2b", { crmLeadId: "l1", account: { companyName: "Co", accountType: "hotel" } }, h.convertLeadToAccount, "B2bAccount"],
  ["add_b2b_payment", { b2bAccountId: "a1", amount: 500 }, h.recordPayment, "B2bPayment"],
  ["create_b2b_deal", { b2bAccountId: "a1", dealName: "D" }, h.createDeal, "B2bDeal"],
  ["set_b2b_deal_stage", { dealId: "d1", toStage: "won" }, h.changeDealStage, "B2bDeal"],
  ["set_b2b_quote_lines", { dealId: "d1", lines: [{ productId: "p1", qty: 2 }] }, h.replaceQuoteLines, "B2bDeal"],
  ["record_footfall", { showroomKey: "thamel", visitorsTotal: 3, source: "walk_in" }, h.recordFootfall, "FootfallEntry"],
  ["record_delivery_event", { orderId: "o1", event: "packed" }, h.recordDeliveryEvent, "DeliveryEvent"],
  ["promote_member_lead", { id: "m1" }, h.promoteMemberLead, "CrmLead"],
];

beforeEach(() => {
  vi.clearAllMocks();
  ctx.role = "staff";
  ctx.adminUserId = "u1";
  h.staffRow.current = { id: "st1", name: "Sita", defaultShowroomKey: "thamel", active: true };
});

describe("staff-attributed writes", () => {
  it.each(WRITES)("%s calls its lib once with the staff id and logs one audit entry", async (tool, args, lib, entity) => {
    const { isError, body } = await call(tool, args);
    expect(isError, JSON.stringify(body)).toBe(false);
    expect(lib).toHaveBeenCalledTimes(1);
    // Quote lines carry no author column; only the staff check and the audit row apply.
    if (tool !== "set_b2b_quote_lines") expect(JSON.stringify(lib.mock.calls[0])).toContain("st1");
    expect(h.logAction).toHaveBeenCalledTimes(1);
    expect(h.logAction.mock.calls[0][0]).toMatchObject({ actor: "mcp:claude", entity });
  });

  it.each(WRITES)("%s is refused with a 409 when no staff record is linked", async (tool, args, lib) => {
    h.staffRow.current = null;
    const { isError, body } = await call(tool, args);
    expect(isError).toBe(true);
    expect(body.statusCode).toBe(409);
    expect(body.error).toContain("No staff record is linked to sita@x.co");
    expect(lib).not.toHaveBeenCalled();
    expect(h.logAction).not.toHaveBeenCalled();
  });

  it("refuses when the staff record is inactive", async () => {
    h.staffRow.current = { id: "st1", name: "Sita", defaultShowroomKey: null, active: false };
    const { body } = await call("create_sale", sale);
    expect(body.statusCode).toBe(409);
    expect(body.error).toContain("inactive");
  });

  it("refuses a legacy token that has no admin behind it", async () => {
    ctx.adminUserId = null;
    const { body } = await call("create_sale", sale);
    expect(body.statusCode).toBe(409);
    expect(body.error).toContain("not linked to an admin account");
    expect(h.createSaleDraft).not.toHaveBeenCalled();
  });

  it("a viewer token is refused (403) before any staff lookup", async () => {
    ctx.role = "viewer";
    for (const [tool, args, lib] of WRITES) {
      const { body } = await call(tool, args);
      expect(body.statusCode, tool).toBe(403);
      expect(lib, tool).not.toHaveBeenCalled();
    }
  });
});

describe("what the writes hand to the libs", () => {
  it("create_sale records a draft as input source mcp and defaults the showroom", async () => {
    await call("create_sale", { channel: "showroom", lines: sale.lines });
    const [input, staffId] = h.createSaleDraft.mock.calls[0] as unknown as [Record<string, unknown>, string];
    expect(input).toMatchObject({ channel: "showroom", showroomKey: "thamel", inputSource: "mcp" });
    expect(staffId).toBe("st1");
  });

  it("void_sale needs a reason", async () => {
    const { isError, body } = await call("void_sale", { saleId: "s1", reason: "  " });
    expect(isError).toBe(true);
    expect(body.statusCode).toBe(400);
    expect(h.voidSale).not.toHaveBeenCalled();
  });

  it("confirm_sale passes the confirming staff member", async () => {
    await call("confirm_sale", { saleId: "s1", closeCrmLead: true });
    expect(h.confirmSale.mock.calls[0][0]).toMatchObject({ saleId: "s1", confirmedByStaffId: "st1", closeCrmLead: true });
  });

  it("set_crm_lead_status reopens only when asked", async () => {
    await call("set_crm_lead_status", { leadId: "l1", toStatus: "hot", reopen: true });
    expect(h.reopenLead).toHaveBeenCalledTimes(1);
    expect(h.changeLeadStatus).not.toHaveBeenCalled();
  });

  it("add_b2b_payment refuses a zero amount", async () => {
    const { body } = await call("add_b2b_payment", { b2bAccountId: "a1", amount: 0 });
    expect(body.statusCode).toBe(400);
    expect(h.recordPayment).not.toHaveBeenCalled();
  });

  it("record_delivery_event passes the staff id and the token as actor", async () => {
    await call("record_delivery_event", { orderId: "o1", event: "dispatched", courierId: "c1" });
    expect(h.recordDeliveryEvent.mock.calls[0][0]).toMatchObject({ orderId: "o1", staffId: "st1", actor: "mcp:claude", courierId: "c1" });
  });
});

describe("stock count needs the editor role, like the admin stock page", () => {
  it("a staff token is refused, an editor token is recorded", async () => {
    const args = { variationId: "v", showroomKey: "thamel", countedQty: 4 };
    const refused = await call("record_stock_count", args);
    expect(refused.body.statusCode).toBe(403);
    ctx.role = "editor";
    const ok = await call("record_stock_count", args);
    expect(ok.isError).toBe(false);
    expect(h.reconcileStockCount.mock.calls[0][0]).toMatchObject({ countedQty: 4, staffId: "st1" });
  });
});

describe("create_review", () => {
  it("is editor-only and saves through the shared service as the token actor", async () => {
    const args = { productId: "p1", source: "whatsapp", rating: 5, title: "Lovely", body: "Beautiful bowl", authorName: "Anu" };
    expect((await call("create_review", args)).body.statusCode).toBe(403);
    ctx.role = "editor";
    expect((await call("create_review", args)).isError).toBe(false);
    expect(h.createStaffReview.mock.calls[0][1]).toBe("mcp:claude");
    const bad = await call("create_review", { ...args, serviceSlug: "x" });
    expect(bad.body.statusCode).toBe(400);
  });
});

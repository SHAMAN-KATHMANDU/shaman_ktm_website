// Smoke test for the staff-attributed MCP writes (WP-13), through a real
// in-memory MCP client against a LOCAL throwaway database.
// Run: set -a; . <dev.env>; set +a; pnpm tsx scripts/mcp-writes-smoke.ts
// It writes rows (stock count, sale, lead, deal, review ...), so it refuses to
// run against anything that is not localhost.

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { prisma } from "../lib/db";
import { createMcpServer } from "../lib/mcp/server";

const host = new URL(process.env.DATABASE_URL ?? "postgresql://none@none/none").hostname;
if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error(`Refusing to run: DATABASE_URL host is "${host}", not localhost.`);
  process.exit(2);
}

let failures = 0;
const check = (ok: boolean, label: string, extra?: unknown) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || extra === undefined ? "" : "  " + JSON.stringify(extra).slice(0, 300)}`);
  if (!ok) failures++;
};

async function connect(adminUserId: string | null, role: "owner" | "staff" | "viewer", adminEmail: string | null) {
  const server = createMcpServer({ tokenId: "smoke", tokenName: "smoke", role, actor: "mcp:smoke", adminUserId, adminEmail });
  const [c, s] = InMemoryTransport.createLinkedPair();
  await server.connect(s);
  const client = new Client({ name: "smoke", version: "0.0.0" });
  await client.connect(c);
  return async (name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args });
    const text = (r.content as { text: string }[])[0].text;
    // The SDK rejects input that breaks the tool's schema before the handler runs.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a smoke script reads loose JSON
    let body: any;
    try {
      body = JSON.parse(text);
    } catch {
      body = { error: text, statusCode: 400 };
    }
    return { isError: !!r.isError, body };
  };
}

async function main() {
  const startedAt = new Date();
  const staff = await prisma.staff.findFirst({ where: { active: true, adminUserId: { not: null } }, include: { adminUser: true } });
  if (!staff?.adminUser) throw new Error("No active staff row linked to an admin user in the throwaway DB.");
  const call = await connect(staff.adminUserId, "owner", staff.adminUser.email);

  // lookups
  const [methods, sources, couriers, tiers, staffList] = await Promise.all([
    call("list_payment_methods"), call("list_lead_sources"), call("list_couriers"), call("list_b2b_tiers"), call("list_staff"),
  ]);
  check(methods.body.paymentMethods?.length > 0, "list_payment_methods");
  check(sources.body.leadSources?.length > 0, "list_lead_sources");
  check(couriers.body.couriers?.length > 0, "list_couriers");
  check(tiers.body.tiers?.length > 0, "list_b2b_tiers");
  check(staffList.body.staff?.some((s: { id: string }) => s.id === staff.id), "list_staff");

  // stock + sale lifecycle: count -> draft moves nothing -> confirm takes stock -> void puts it back
  // A physical pool only gets a balance by transfer, so start from a variation
  // that has online stock.
  const online = await prisma.stockLevel.findFirst({ where: { showroomKey: "online", qty: { gte: 6 } } });
  if (!online) throw new Error("No variation with 6+ online stock in the throwaway DB.");
  const variation = await prisma.productVariation.findUniqueOrThrow({ where: { id: online.variationId }, select: { id: true, productId: true } });
  const level = async (key: string) =>
    (await call("list_stock", { variationId: variation.id, showroomKey: key })).body.stock?.[0]?.qty ?? 0;

  const seed = await call("transfer_stock", { variationId: variation.id, fromShowroomKey: "online", toShowroomKey: "thamel", qty: 5 });
  check(!seed.isError, "transfer_stock online -> thamel (gives the pool a balance)", seed.body);
  const count = await call("record_stock_count", { variationId: variation.id, showroomKey: "thamel", countedQty: 10, note: "smoke" });
  check(!count.isError && (await level("thamel")) === 10, "record_stock_count sets thamel to 10", count.body);
  const draft = await call("create_sale", { channel: "showroom", showroomKey: "thamel", lines: [{ productId: variation.productId, variationId: variation.id, qty: 2 }] });
  check(!draft.isError && draft.body.sale?.status === "draft", "create_sale makes a draft", draft.body);
  check((await level("thamel")) === 10, "a draft moves no stock");
  const sale = draft.body.sale;
  const row = await prisma.sale.findUnique({ where: { id: sale.id } });
  check(row?.inputSource === "mcp" && row.enteredByStaffId === staff.id, "draft is attributed to the staff member, source mcp");
  const confirmed = await call("confirm_sale", { saleId: sale.id });
  check(!confirmed.isError && confirmed.body.sale?.status === "confirmed" && (await level("thamel")) === 8, "confirm_sale takes 2 from stock", confirmed.body);
  const voided = await call("void_sale", { saleId: sale.id, reason: "smoke test" });
  check(!voided.isError && voided.body.reversal && (await level("thamel")) === 10, "void_sale appends a reversal and puts stock back", voided.body);
  check((await call("void_sale", { saleId: sale.id, reason: "" })).isError, "void_sale refuses an empty reason");
  const moved = await call("transfer_stock", { variationId: variation.id, fromShowroomKey: "thamel", toShowroomKey: "gongabu", qty: 1 });
  check(!moved.isError && (await level("thamel")) === 9 && (await level("gongabu")) >= 1, "transfer_stock moves one unit", moved.body);

  // CRM -> B2B
  const sourceId = sources.body.leadSources[0].id;
  const lead = await call("create_crm_lead", { name: "Smoke Wholesale", phone: "9800000001", sourceId, interest: "wholesale_b2b" });
  check(!lead.isError && lead.body.lead?.id, "create_crm_lead", lead.body);
  const hot = await call("set_crm_lead_status", { leadId: lead.body.lead.id, toStatus: "hot", note: "smoke" });
  check(!hot.isError && hot.body.lead?.status === "hot", "set_crm_lead_status", hot.body);
  const fu = await call("add_crm_followup", { leadId: lead.body.lead.id, channel: "whatsapp", gotResponse: true });
  check(!fu.isError && fu.body.followup?.id, "add_crm_followup", fu.body);
  const acct = await call("convert_lead_to_b2b", { crmLeadId: lead.body.lead.id, account: { companyName: "Smoke Hotel", accountType: "hotel", tier: 1 } });
  check(!acct.isError && acct.body.account?.id, "convert_lead_to_b2b", acct.body);
  const acctId = acct.body.account.id;
  const deal = await call("create_b2b_deal", { b2bAccountId: acctId, dealName: "Smoke deal" });
  check(!deal.isError && deal.body.deal?.id, "create_b2b_deal", deal.body);
  const dealId = deal.body.deal.id;
  const quote = await call("set_b2b_quote_lines", { dealId, lines: [{ productId: variation.productId, variationId: variation.id, qty: 3 }] });
  check(!quote.isError && quote.body.lines?.length === 1, "set_b2b_quote_lines", quote.body);
  const stage = await call("set_b2b_deal_stage", { dealId, toStage: "quoted", note: "smoke" });
  check(!stage.isError, "set_b2b_deal_stage", stage.body);
  const pay = await call("add_b2b_payment", { b2bAccountId: acctId, amount: 1000, isAdvance: true });
  check(!pay.isError && pay.body.balance, "add_b2b_payment returns the balance", pay.body);
  const ga = await call("get_b2b_account", { id: acctId });
  const gd = await call("get_b2b_deal", { id: dealId });
  check(!ga.isError && ga.body.account?.payments?.length === 1, "get_b2b_account", ga.body);
  check(!gd.isError && gd.body.deal?.stageHistory?.length >= 1 && gd.body.deal.quoteLines.length === 1, "get_b2b_deal", gd.body);

  // footfall, member lead, review, delivery
  const ff = await call("record_footfall", { showroomKey: "thamel", visitorsTotal: 4, source: "walk_in", inquiries: [{ freeTextProduct: "brass bowl", inquiryType: "inquired" }] });
  check(!ff.isError && ff.body.entry?.id, "record_footfall", ff.body);
  const ml = await prisma.memberLead.create({ data: { name: "Smoke Member", whatsapp: "9800000002", source: "smoke" } });
  const promoted = await call("promote_member_lead", { id: ml.id });
  check(!promoted.isError && promoted.body.lead?.id, "promote_member_lead", promoted.body);
  check((await call("promote_member_lead", { id: ml.id })).body.statusCode === 409, "a second promotion is refused (409)");
  const review = await call("create_review", { productId: variation.productId, source: "whatsapp", rating: 5, title: "Smoke", body: "Smoke testimonial", authorName: "Smoke" });
  // The cache-tag bump needs Next's request store, so outside Next it throws after the row is saved.
  const saved = await prisma.review.findFirst({ where: { productId: variation.productId, authorName: "Smoke" } });
  check(saved?.isApproved === true && saved.source === "whatsapp" && saved.approvedBy === "mcp:smoke", "create_review saves an approved whatsapp review (the revalidateTag error is expected outside Next)", review.body);
  const missing = await call("record_delivery_event", { orderId: "does-not-exist", event: "packed" });
  check(missing.isError && missing.body.statusCode === 404, "record_delivery_event reports a missing order (404)", missing.body);
  const stamp = Date.now();
  const customer = await prisma.customer.create({ data: { email: `smoke-${stamp}@example.test`, passwordHash: "x", name: "Smoke Customer" } });
  const order = await prisma.order.create({
    data: { number: `SMOKE-${stamp}`, customerId: customer.id, subtotal: 100, total: 100, status: "confirmed", deliveryName: "Smoke", deliveryPhone: "9800000003", deliveryAddress: "Smoke lane", deliveryZone: "thamel" },
  });
  const packed = await call("record_delivery_event", { orderId: order.id, event: "packed", note: "smoke" });
  const packedRow = await prisma.order.findUnique({ where: { id: order.id } });
  check(!packed.isError && packed.body.event?.id && packedRow?.packedByStaffId === staff.id, "record_delivery_event appends a packed event attributed to the staff member", packed.body);
  const dlog = await call("list_delivery_log", { orderId: order.id });
  check(!dlog.isError && dlog.body.events?.length === 1, "list_delivery_log shows it", dlog.body);
  const log = await call("list_content_log");
  check(!log.isError, "list_content_log", log.body);

  // refusals
  const noStaff = await (await connect("no-such-admin", "owner", "ghost@x.co"))("create_sale", { channel: "online", lines: [{ productId: variation.productId, qty: 1 }] });
  check(noStaff.isError && noStaff.body.statusCode === 409, "a token whose admin has no staff record gets the 409", noStaff.body);
  const viewer = await (await connect(staff.adminUserId, "viewer", null))("list_customers");
  check(viewer.isError && viewer.body.statusCode === 403, "a viewer token cannot read customers (403)", viewer.body);

  const logs = await prisma.adminLog.count({ where: { actor: "mcp:smoke", createdAt: { gte: startedAt } } });
  check(logs >= 15, `audit log has the writes as actor mcp:smoke (${logs} rows)`);

  console.log(failures ? `\n${failures} FAILED` : "\nall passed");
  await prisma.$disconnect();
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error("SMOKE ERROR", e);
  process.exit(1);
});

export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";

export async function GET(req: Request) {
  const g = await requireRole("staff");
  if (!g.ok) return g.response;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const leads = await prisma.memberLead.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
  });

  // Additive: which CRM lead (if any) each sign-up was promoted to. Promotion
  // stamps "member-lead:<id>" in the CRM lead's notes (lib/crm promoteMemberLead).
  const promoted = await prisma.crmLead.findMany({
    where: { notes: { contains: "member-lead:" } },
    select: { id: true, notes: true },
  });
  const crmByMember = new Map<string, string>();
  for (const c of promoted) {
    const m = c.notes?.match(/member-lead:([A-Za-z0-9]+)/);
    if (m) crmByMember.set(m[1], c.id);
  }

  return NextResponse.json({
    message: "ok",
    leads: leads.map((l) => ({ ...l, crmLeadId: crmByMember.get(l.id) ?? null })),
  });
}

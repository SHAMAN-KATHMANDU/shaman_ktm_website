export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";
import { ShowroomSchema } from "@/lib/validation/schemas";
import { parseJson, bumpTags } from "@/lib/api/server/respond";
import { CACHE_TAGS } from "@/lib/api/server/tags";
import { logAction } from "@/lib/audit";
import { ONLINE_POOL_KEY } from "@/lib/stock/constants";

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const { key } = await ctx.params;
  if (key === ONLINE_POOL_KEY) {
    return NextResponse.json(
      { message: "The Online inventory pool is managed by the stock ledger." },
      { status: 404 },
    );
  }
  const parsed = await parseJson(req, ShowroomSchema);
  if (!parsed.ok) return parsed.response;
  const d = parsed.data;
  const row = await prisma.showroom.update({
    where: { key },
    data: {
      key: d.key,
      name: d.name,
      nameNe: d.nameNe ?? null,
      address: d.address,
      addressNe: d.addressNe ?? null,
      whatsapp: d.whatsapp,
      mapEmbedUrl: d.mapEmbedUrl ?? null,
      position: d.position,
      ...(d.active !== undefined && { active: d.active }),
    },
  });
  logAction({
    actor: g.session.email,
    action: "update",
    entity: "Showroom",
    entityId: row.key,
    summary: row.name,
  });
  bumpTags(CACHE_TAGS.showrooms);
  return NextResponse.json({ message: "ok", showroom: row });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ key: string }> },
) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const { key } = await ctx.params;
  if (key === ONLINE_POOL_KEY) {
    return NextResponse.json(
      { message: "The Online inventory pool cannot be deleted." },
      { status: 404 },
    );
  }
  await prisma.showroom.delete({ where: { key } });
  logAction({
    actor: g.session.email,
    action: "delete",
    entity: "Showroom",
    entityId: key,
  });
  bumpTags(CACHE_TAGS.showrooms);
  return NextResponse.json({ message: "ok" });
}

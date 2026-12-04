export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/guard";

// Additive: `offset`, `action` and `q` (actor, entity or summary contains) are
// optional; `total` is new in the response. Without them it answers as before.
export async function GET(req: Request) {
  const g = await requireRole("owner");
  if (!g.ok) return g.response;
  const { searchParams } = new URL(req.url);
  const take = Math.min(200, Number(searchParams.get("limit") ?? 50) || 50);
  const skip = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);
  const action = searchParams.get("action");
  const q = searchParams.get("q")?.trim();
  const where = {
    ...(action ? { action } : {}),
    ...(q
      ? {
          OR: [
            { actor: { contains: q, mode: "insensitive" as const } },
            { entity: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.adminLog.findMany({ where, orderBy: { createdAt: "desc" }, take, skip }),
    prisma.adminLog.count({ where }),
  ]);
  return NextResponse.json({ message: "ok", entries: rows, total });
}

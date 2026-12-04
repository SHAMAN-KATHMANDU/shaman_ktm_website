export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { requireRole } from "@/lib/auth/guard";
import { findActingStaff } from "@/lib/staff";

export async function GET() {
  // Same check as every other admin route, so a deleted account is logged out
  // here too instead of being reported as "staff". viewer is the lowest rung.
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;
  const s = await getSession();
  // The linked staff record (additive, 2026-12): forms prefill the outlet and
  // "sold by" from it. null when no staff record is linked to this login.
  const staff = await findActingStaff(g.session.userId);
  // Role is included so the admin shell can filter nav groups client-side
  // (server-side enforcement stays in requireRole on every route).
  return NextResponse.json({
    message: "ok",
    user: { email: g.session.email, name: s.name, role: g.role },
    staff: staff
      ? {
          id: staff.id,
          name: staff.name,
          defaultShowroomKey: staff.defaultShowroomKey,
          active: staff.active,
        }
      : null,
  });
}

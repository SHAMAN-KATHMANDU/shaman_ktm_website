export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/guard";
import { parseJson } from "@/lib/api/server/respond";
import {
  BrandVoiceSchema,
  getBrandVoice,
  saveBrandVoice,
} from "@/lib/cms/brand-voice";

export async function GET() {
  const g = await requireRole("viewer");
  if (!g.ok) return g.response;
  return NextResponse.json({ message: "ok", brandVoice: await getBrandVoice() });
}

export async function PUT(req: Request) {
  const g = await requireRole("editor");
  if (!g.ok) return g.response;
  const parsed = await parseJson(req, BrandVoiceSchema);
  if (!parsed.ok) return parsed.response;
  const brandVoice = await saveBrandVoice(parsed.data.markdown, g.session.email);
  return NextResponse.json({ message: "ok", brandVoice });
}

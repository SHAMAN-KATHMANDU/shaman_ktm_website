import type { z } from "zod";
import type { ShowroomSchema } from "@/lib/validation/schemas";
import { definedOnly } from "./defined-only";

const PAGE_FIELDS = [
  "hours",
  "hoursNe",
  "openingHours",
  "latitude",
  "longitude",
  "mapUrl",
  "directions",
  "directionsNe",
  "imageUrl",
] as const;

/**
 * The Prisma data for a showroom create/update, shared by the admin API and the
 * MCP tools. The page fields added by the SEO audit (2026-12) are left as they
 * are when omitted, so a client that predates them never wipes them.
 */
export function showroomData(d: z.infer<typeof ShowroomSchema>) {
  return {
    key: d.key,
    name: d.name,
    nameNe: d.nameNe ?? null,
    address: d.address,
    addressNe: d.addressNe ?? null,
    whatsapp: d.whatsapp,
    mapEmbedUrl: d.mapEmbedUrl ?? null,
    position: d.position,
    ...(d.active !== undefined && { active: d.active }),
    ...definedOnly(d, PAGE_FIELDS),
  };
}

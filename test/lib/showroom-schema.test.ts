import { describe, expect, it } from "vitest";
import { ShowroomSchema } from "@/lib/validation/schemas";

const base = { key: "thamel", name: "Thamel", address: "Thamel", whatsapp: "9779800000000" };

describe("ShowroomSchema active", () => {
  it("leaves active out when omitted, so an update keeps the stored value", () => {
    expect(ShowroomSchema.parse(base)).not.toHaveProperty("active");
  });

  it("accepts true and false", () => {
    expect(ShowroomSchema.parse({ ...base, active: false }).active).toBe(false);
    expect(ShowroomSchema.parse({ ...base, active: true }).active).toBe(true);
  });

  it("rejects a non-boolean", () => {
    expect(ShowroomSchema.safeParse({ ...base, active: "no" }).success).toBe(false);
  });
});

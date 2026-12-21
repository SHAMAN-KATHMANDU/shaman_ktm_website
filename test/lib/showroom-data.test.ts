// SEO audit 2026-12: showroom page fields reach the database through one helper,
// and a client that predates them (omits them) never wipes them.
import { describe, expect, it } from "vitest";
import { showroomData } from "@/lib/cms/showrooms";
import { ShowroomSchema } from "@/lib/validation/schemas";

const base = { key: "thamel", name: "Thamel", address: "Sherbhawan, Thamel, Kathmandu 44600", whatsapp: "9779820151135" };

describe("showroomData", () => {
  it("leaves the page fields out when the payload omits them", () => {
    const d = showroomData(ShowroomSchema.parse(base));
    expect("hours" in d).toBe(false);
    expect("latitude" in d).toBe(false);
  });
  it("writes the page fields it is given, and clears with null or an empty string", () => {
    const d = showroomData(
      ShowroomSchema.parse({ ...base, hours: "Daily 10:00 to 19:00", openingHours: "Mo-Su 10:00-19:00", latitude: 27.71, longitude: 85.31, directions: "" }),
    );
    expect(d).toMatchObject({ hours: "Daily 10:00 to 19:00", openingHours: "Mo-Su 10:00-19:00", latitude: 27.71, longitude: 85.31, directions: null });
  });
  it("rejects hours that are not in schema.org form and coordinates outside Nepal", () => {
    expect(ShowroomSchema.safeParse({ ...base, openingHours: "10am to 7pm" }).success).toBe(false);
    expect(ShowroomSchema.safeParse({ ...base, latitude: 51.5 }).success).toBe(false);
  });
});

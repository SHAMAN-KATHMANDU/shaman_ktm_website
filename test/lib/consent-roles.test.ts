// D-101: an AI connection gets the rights of the approver's admin role, so the
// approval screen offers only the approver's own role and below.

import { describe, expect, it } from "vitest";
import { consentRolesFor, defaultConsentRole } from "@/lib/oauth/consent-roles";

describe("consent role choice", () => {
  it("offers the approver's own role and below, lowest first", () => {
    expect(consentRolesFor("owner")).toEqual(["viewer", "staff", "editor", "owner"]);
    expect(consentRolesFor("editor")).toEqual(["viewer", "staff", "editor"]);
    expect(consentRolesFor("staff")).toEqual(["viewer", "staff"]);
    expect(consentRolesFor("viewer")).toEqual(["viewer"]);
  });

  it("fails closed for an unknown or missing role", () => {
    expect(consentRolesFor(undefined)).toEqual(["viewer"]);
    expect(consentRolesFor("root")).toEqual(["viewer"]);
  });

  it("preselects the approver's own role but never above editor", () => {
    expect(defaultConsentRole("owner")).toBe("editor");
    expect(defaultConsentRole("editor")).toBe("editor");
    expect(defaultConsentRole("staff")).toBe("staff");
    expect(defaultConsentRole("viewer")).toBe("viewer");
    expect(defaultConsentRole(undefined)).toBe("viewer");
  });
});

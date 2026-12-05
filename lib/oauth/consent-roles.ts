// Which roles an approver may give an AI connection (D-101): their own role and
// below, never above. Dependency-free so the consent screen and its test share it.

import { ROLE_RANK, type AdminRole } from "@/lib/auth/roles";

const LOW_TO_HIGH: AdminRole[] = ["viewer", "staff", "editor", "owner"];

/** The roles the approver may choose, lowest first. An unknown role gets viewer only. */
export function consentRolesFor(own: string | undefined): AdminRole[] {
  const rank = ROLE_RANK[own as AdminRole] ?? ROLE_RANK.viewer;
  return LOW_TO_HIGH.filter((r) => ROLE_RANK[r] <= rank);
}

/** Preselected: the approver's own role, but never above editor (owner must pick owner on purpose). */
export function defaultConsentRole(own: string | undefined): AdminRole {
  const allowed = consentRolesFor(own);
  const cap = allowed.filter((r) => ROLE_RANK[r] <= ROLE_RANK.editor);
  return cap[cap.length - 1] ?? "viewer";
}

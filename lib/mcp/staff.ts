// The staff member behind an MCP write. A token acts as the admin who created
// or approved it (McpContext.adminUserId), and that admin's Staff row is who
// the record is attributed to, exactly as the HTTP routes do with the session.

import { CmsError } from "@/lib/cms/errors";
import { requireActingStaff } from "@/lib/staff";
import type { McpContext } from "./auth";

export async function requireMcpStaff(ctx: McpContext) {
  if (!ctx.adminUserId) {
    // A legacy token has no creator, so there is nobody to attribute to.
    throw new CmsError(
      "This connection is not linked to an admin account, so a record cannot be attributed to a staff member. Reconnect it (OAuth) or create a new token while signed in as the staff member.",
      { statusCode: 409, referenceKind: "staffId" },
    );
  }
  return requireActingStaff(ctx.adminUserId, ctx.adminEmail ?? ctx.tokenName);
}

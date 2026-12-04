// Staff and above: approve or reject an MCP client's OAuth 2.1 connection
// request (D-101: an AI connection gets the rights of the approver's own role,
// so the screen offers only that role and below). The API (requireRole owner on
// this branch) opens to staff when the MCP role work (rebuild/wp-13-mcp-access)
// is deployed; until then it answers 403 and the screen says so.
//
// Not in the nav (it is reached by a 302 from /api/oauth/authorize). The page
// gate is staff because the screen is for them; the API stays the real gate.

import { RoleGate } from "@/components/sysuser/role-gate";
import OAuthConsentClient from "./oauth-consent-client";

export default function OAuthConsentPage() {
  return (
    <RoleGate min="staff" title="AI connection request">
      <OAuthConsentClient />
    </RoleGate>
  );
}

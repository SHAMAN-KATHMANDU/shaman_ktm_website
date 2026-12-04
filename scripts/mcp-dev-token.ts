// Dev helper: mint an MCP token directly in the DB (bypasses the admin UI).
// Run: pnpm tsx scripts/mcp-dev-token.ts [name] [role] [adminEmail]
// With adminEmail the token acts as that admin (writes are attributed to their
// staff record); without it the token is a legacy one and write tools refuse.

import { prisma } from "../lib/db";
import { generateMcpToken } from "../lib/mcp/auth";

async function main() {
  const name = process.argv[2] ?? "dev-cli";
  const role = process.argv[3] ?? "owner";
  const email = process.argv[4];
  const admin = email
    ? await prisma.adminUser.findUniqueOrThrow({ where: { email }, select: { id: true } })
    : null;
  const { token, tokenHash } = generateMcpToken();
  await prisma.mcpToken.create({
    data: { name, tokenHash, role, createdBy: "dev-script", createdByUserId: admin?.id },
  });
  console.log(token);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

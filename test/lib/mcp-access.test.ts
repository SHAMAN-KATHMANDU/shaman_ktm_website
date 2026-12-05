// WP-13 access plumbing: the staff role can approve an AI connection (capped at
// its own role), the verified token carries the admin it acts as, and the
// server instructions no longer say stock is never written.

import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  guardRole: { current: "staff" as string },
  approveConsent: vi.fn<(...a: unknown[]) => Promise<Record<string, unknown>>>(async () => ({ redirectTo: "https://client/cb?code=x", clientName: "Claude" })),
  tokenRow: { current: null as Record<string, unknown> | null },
  admin: { current: { role: "staff", email: "sita@x.co" } as Record<string, unknown> | null },
}));

vi.mock("@/lib/db", () => ({
  prisma: {
    mcpToken: { findUnique: async () => h.tokenRow.current, update: async () => ({}) },
    adminUser: { findUnique: async () => h.admin.current },
  },
}));
vi.mock("@/lib/audit", () => ({ logAction: () => {} }));
vi.mock("@/lib/oauth/rate-limit", () => ({ rateLimit: () => true }));
vi.mock("@/lib/oauth/grants", () => ({
  approveConsent: h.approveConsent,
  denyConsent: vi.fn(),
  getConsentRequest: vi.fn(),
}));
vi.mock("@/lib/auth/guard", () => ({
  requireRole: async (min: string) => {
    const rank: Record<string, number> = { viewer: 1, staff: 2, editor: 3, owner: 4 };
    return rank[h.guardRole.current] >= rank[min]
      ? { ok: true, session: { userId: "u1", email: "sita@x.co" }, role: h.guardRole.current }
      : { ok: false, response: new Response(null, { status: 403 }) };
  },
}));

import { verifyMcpToken } from "@/lib/mcp/auth";
import { createMcpServer } from "@/lib/mcp/server";

const post = async (body: unknown) => {
  const { POST } = await import("@/app/api/sysuser/oauth-consent/[requestId]/route");
  return POST(new Request("http://x", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ requestId: "r1" }),
  });
};

beforeEach(() => {
  h.approveConsent.mockClear();
  h.guardRole.current = "staff";
});

describe("OAuth consent route", () => {
  it("lets a staff admin approve, and grants the staff role", async () => {
    const res = await post({ approved: true, role: "staff" });
    expect(res.status).toBe(200);
    expect(h.approveConsent.mock.calls[0][0]).toMatchObject({ role: "staff", adminUserId: "u1" });
  });

  it("never grants more than the approver holds", async () => {
    await post({ approved: true, role: "owner" });
    expect(h.approveConsent.mock.calls[0][0]).toMatchObject({ role: "staff" });
    h.guardRole.current = "editor";
    await post({ approved: true, role: "editor" });
    expect(h.approveConsent.mock.calls[1][0]).toMatchObject({ role: "editor" });
  });

  it("still refuses a viewer", async () => {
    h.guardRole.current = "viewer";
    expect((await post({ approved: true, role: "viewer" })).status).toBe(403);
    expect(h.approveConsent).not.toHaveBeenCalled();
  });
});

describe("verifyMcpToken", () => {
  it("carries the admin the token acts as", async () => {
    h.tokenRow.current = { id: "t1", name: "claude", role: "editor", createdByUserId: "u1", revokedAt: null, expiresAt: null };
    const ctx = await verifyMcpToken("smk_mcp_x");
    expect(ctx).toMatchObject({ role: "staff", adminUserId: "u1", adminEmail: "sita@x.co", actor: "mcp:claude" });
  });

  it("a legacy token has no admin", async () => {
    h.tokenRow.current = { id: "t2", name: "old", role: "viewer", createdByUserId: null, revokedAt: null, expiresAt: null };
    expect(await verifyMcpToken("smk_mcp_y")).toMatchObject({ role: "viewer", adminUserId: null, adminEmail: null });
  });
});

describe("server instructions", () => {
  it("explain the staff-attributed writes and drop the old statements", () => {
    const server = createMcpServer({ tokenId: "t", tokenName: "t", role: "viewer", actor: "mcp:t" }) as unknown as {
      server: { _instructions?: string };
    };
    const text = server.server._instructions ?? "";
    expect(text).not.toContain("never written through MCP");
    expect(text).not.toContain("viewer-role");
    expect(text).not.toContain("read-only vault contract");
    expect(text).toContain("Writes are recorded against a staff member");
    expect(text).toContain("confirm_sale");
    expect(text).toContain("void_sale appends a reversing sale");
    expect(text).toContain("no tools for auth, tokens or users");
  });
});

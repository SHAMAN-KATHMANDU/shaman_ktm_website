"use client";

// AI connections. Clients connect via the OAuth 2.1 flow (they register
// themselves, then land on /sysuser/oauth-consent for approval); there is no
// manual token provisioning here. This page shows the endpoint to paste into a
// client plus every connection, revocable by the owner. The route keeps its
// /sysuser/mcp-tokens path; connections are McpToken rows underneath.

import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Lock, Pencil, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { confirm } from "@/components/ui/confirm";
import { prompt as askPrompt } from "@/components/ui/prompt";
import { useMe } from "@/components/sysuser/use-me";
import { readApiError } from "@/components/sysuser/people-api";

interface Token {
  id: string;
  name: string;
  role: "owner" | "editor" | "viewer";
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  oauthFamilyId: string | null;
  /** Set when the token was minted by the OAuth flow (remote connectors). */
  oauthClient: {
    id: string;
    clientId: string;
    clientName: string | null;
    /** Admin-set nickname; wins over the self-reported clientName. */
    label: string | null;
  } | null;
}

/** A live OAuth refresh family: the connection itself, even when idle. */
interface Grant {
  familyId: string;
  grantRole: string;
  createdAt: string;
  user: { email: string };
  client: NonNullable<Token["oauthClient"]>;
}

interface Conn {
  key: string;
  name: string;
  shortId: string | null;
  role: string;
  status: "active" | "idle" | "revoked" | "expired";
  detail: string;
  lastUsed: string | null;
  rename?: () => void;
  revoke?: () => void;
}

const formatDate = (s: string | null) =>
  s ? new Date(s).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";
const isExpired = (s: string | null) => !!s && new Date(s) < new Date();
// Every claude.ai connector reports the same client_name, so a short slice of
// its unique client_id keeps two connections distinct.
const shortId = (clientId: string) => clientId.replace(/^smk_oc_/, "").slice(0, 6);

export default function AiConnectionsPage() {
  const toast = useToast();
  const me = useMe();
  const isOwner = me?.user?.role === "owner";
  const [tokens, setTokens] = useState<Token[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [mcpUrl, setMcpUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/sysuser/mcp-tokens");
      if (!res.ok) throw new Error((await readApiError(res, "")).message || `Request failed (${res.status})`);
      const j = await res.json();
      if (id !== reqId.current) return;
      setTokens(j.tokens ?? []);
      setGrants(j.grants ?? []);
    } catch (e) {
      if (id === reqId.current) setLoadError(e instanceof Error && e.message ? e.message : "Check your connection and try again.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMcpUrl(`${window.location.origin}/api/mcp`);
    void reload();
  }, [reload]);

  const connectionName = (t: Token) =>
    t.oauthClient ? (t.oauthClient.label ?? t.oauthClient.clientName ?? t.name) : t.name;

  const call = async (url: string, init: RequestInit, fallback: string) => {
    try {
      const res = await fetch(url, init);
      if (!res.ok) {
        toast.error(fallback, (await readApiError(res, "")).message || undefined);
        return false;
      }
      return true;
    } catch {
      toast.error(fallback, "Could not reach the server.");
      return false;
    }
  };

  const revoke = async (t: Token) => {
    const ok = await confirm({
      title: `Revoke "${connectionName(t)}"?`,
      description:
        "This client loses access immediately, including its ability to refresh, and must be approved again from scratch. Other connections are unaffected.",
      variant: "danger",
      confirmLabel: "Revoke",
    });
    if (!ok) return;
    const done = await call(
      `/api/sysuser/mcp-tokens/${t.id}`,
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ revoke: true }) },
      "Revoke failed",
    );
    if (done) {
      toast.success("Connection revoked");
      reload();
    }
  };

  // An idle connection has no live access token row to revoke, so revoke the
  // whole client registration instead.
  const revokeClient = async (g: Grant) => {
    const ok = await confirm({
      title: `Revoke "${g.client.label ?? g.client.clientName ?? "connection"}"?`,
      description: "Every grant this client holds is revoked and it must register and be approved again.",
      variant: "danger",
      confirmLabel: "Revoke",
    });
    if (!ok) return;
    if (await call(`/api/sysuser/oauth-clients/${g.client.id}`, { method: "DELETE" }, "Revoke failed")) {
      toast.success("Connection revoked");
      reload();
    }
  };

  const rename = async (t: Token) => {
    if (!t.oauthClient) return;
    const next = await askPrompt({
      title: "Rename connection",
      description: "A nickname just for this list, e.g. “Roshan’s Claude” or “Work laptop”. Leave blank to use the app’s own name.",
      label: "Nickname",
      placeholder: t.oauthClient.clientName ?? "Claude",
      initial: t.oauthClient.label ?? "",
      confirmLabel: "Save",
    });
    if (next === null) return;
    if (
      await call(
        `/api/sysuser/oauth-clients/${t.oauthClient.id}`,
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label: next }) },
        "Rename failed",
      )
    ) {
      toast.success("Renamed");
      reload();
    }
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(mcpUrl);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy", "Select the address and copy it by hand.");
    }
  };

  // Dead OAuth access tokens rotate hourly and are noise; revoked or expired
  // legacy ones stay for history.
  const liveTokens = tokens.filter((t) => !(t.oauthClient && (t.revokedAt || isExpired(t.expiresAt))));
  const idleGrants = grants.filter((g) => !liveTokens.some((t) => t.oauthFamilyId === g.familyId));

  const conns: Conn[] = [
    ...liveTokens.map((t): Conn => {
      const revoked = !!t.revokedAt;
      const expired = isExpired(t.expiresAt);
      return {
        key: t.id,
        name: connectionName(t),
        shortId: t.oauthClient ? shortId(t.oauthClient.clientId) : null,
        role: t.role,
        status: revoked ? "revoked" : expired ? "expired" : "active",
        detail: `${t.oauthClient ? "OAuth" : "Legacy token"} · ${t.oauthClient ? "approved" : "created"} ${formatDate(t.createdAt)} by ${t.createdBy}${
          t.expiresAt && !t.oauthClient ? ` · expires ${formatDate(t.expiresAt)}` : ""
        }`,
        lastUsed: t.lastUsedAt,
        rename: t.oauthClient && !revoked ? () => rename(t) : undefined,
        revoke: !revoked ? () => revoke(t) : undefined,
      };
    }),
    ...idleGrants.map(
      (g): Conn => ({
        key: g.familyId,
        name: g.client.label ?? g.client.clientName ?? "OAuth client",
        shortId: shortId(g.client.clientId),
        role: g.grantRole,
        status: "idle",
        detail: `OAuth · approved by ${g.user.email} · idle, no live access token`,
        lastUsed: null,
        revoke: () => revokeClient(g),
      }),
    ),
  ].sort((a, b) => Number(a.status === "revoked" || a.status === "expired") - Number(b.status === "revoked" || b.status === "expired"));

  const columns: Column<Conn>[] = [
    {
      key: "name",
      header: "Connection",
      mobile: "title",
      render: (c) => (
        <div>
          <div className="flex items-center gap-2 font-medium">
            {c.name}
            {c.shortId && <code className="bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-soft">{c.shortId}</code>}
          </div>
          <div className="text-xs text-ink-soft">{c.detail}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      mobile: "badge",
      render: (c) =>
        c.status === "revoked" || c.status === "expired" ? (
          <Badge tone={c.status === "revoked" ? "danger" : "muted"}>{c.status}</Badge>
        ) : (
          <Badge tone="muted">{c.role}</Badge>
        ),
    },
    {
      key: "used",
      header: "Last used",
      render: (c) => (c.lastUsed ? formatDate(c.lastUsed) : <span className="text-xs text-ink-soft">never</span>),
    },
    ...(isOwner
      ? [
          {
            key: "actions",
            header: "Actions",
            mobile: "meta",
            align: "right",
            width: "12rem",
            // Visible buttons, not a menu: an open menu inside a phone card was covered by the next card.
            render: (c: Conn) => (
              <div className="flex flex-wrap justify-end gap-2">
                {c.rename && (
                  <Button size="sm" variant="secondary" icon={<Pencil size={14} />} onClick={c.rename}>
                    Rename
                  </Button>
                )}
                {c.revoke && (
                  <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={c.revoke}>
                    Revoke
                  </Button>
                )}
              </div>
            ),
          } satisfies Column<Conn>,
        ]
      : []),
  ];

  const body = () => {
    if (loadError) return <ErrorState title="Could not load connections" description={loadError} onRetry={reload} />;
    if (loading) return <SkeletonRows label="Loading connections" />;
    if (conns.length === 0)
      return (
        <EmptyState
          icon={<Lock size={20} />}
          title="No connections yet"
          description="Add the address above as a connector in your AI app. Approved connections appear here."
        />
      );
    return <DataTable label="AI connections" columns={columns} rows={conns} rowKey={(c) => c.key} />;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="AI connections" />

      <Card>
        <div className="space-y-2 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Address to add in your AI app</div>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all border border-line bg-bone px-3 py-2 font-mono text-xs">{mcpUrl || "…"}</code>
            <Button variant="secondary" icon={<Copy size={14} />} onClick={copyUrl} disabled={!mcpUrl}>
              Copy
            </Button>
          </div>
          <p className="text-xs text-ink-soft">
            claude.ai: Settings → Connectors → Add custom connector. Claude Code:{" "}
            <code className="font-mono">claude mcp add --transport http shaman {mcpUrl || "<url>"}</code>. You sign in here and
            approve it with a role.
          </p>
        </div>
      </Card>

      {body()}
    </div>
  );
}

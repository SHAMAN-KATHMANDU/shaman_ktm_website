"use client";

// AI connection approval. Reached via a 302 from /api/oauth/authorize (behind
// the sysuser login like every (authed) page). Approving mints a single-use
// code and sends the browser back to the connector's redirect_uri.

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";
import { RadioGroup } from "@/components/ui/radio-group";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useMe } from "@/components/sysuser/use-me";
import type { AdminRole } from "@/lib/auth/roles";
import { consentRolesFor, defaultConsentRole } from "@/lib/oauth/consent-roles";

interface ConsentDetails {
  clientName: string;
  redirectHost: string;
  scope: string;
  expiresAt: string;
  actingAs: string;
}

const ROLES: { value: AdminRole; label: string; description: string }[] = [
  { value: "viewer", label: "Viewer", description: "Read only. Can look things up, changes nothing." },
  { value: "staff", label: "Staff", description: "Can record sales, orders, stock moves, leads and walk-ins. Cannot change products, pages or settings." },
  { value: "editor", label: "Editor", description: "Can add and change content and day-to-day records. Cannot manage logins or AI connections." },
  { value: "owner", label: "Owner", description: "Full access, including logins and AI connections." },
];

// Until the server change for D-101 is deployed, only the owner may approve.
const OWNER_ONLY_MESSAGE = "Only the owner can approve AI connections on this version. Ask the owner to approve it.";

function ConsentInner() {
  const params = useSearchParams();
  const requestId = params.get("request_id");

  const [details, setDetails] = useState<ConsentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const me = useMe();
  const myRole = me?.user?.role;
  // The choice is limited to the approver's own role and below; null = not chosen yet.
  const [chosen, setChosen] = useState<AdminRole | null>(null);
  const roles = consentRolesFor(myRole);
  const role = chosen && roles.includes(chosen) ? chosen : defaultConsentRole(myRole);
  const [forbidden, setForbidden] = useState(false);
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [done, setDone] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!requestId) {
      setError("Missing request_id. Start the connection again from your AI client.");
      return;
    }
    let cancelled = false;
    setError(null);
    fetch(`/api/sysuser/oauth-consent/${requestId}`)
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        if (!res.ok) {
          const j = (await res.json().catch(() => null)) as {
            message?: string;
          } | null;
          setError(
            j?.message ??
              "This request is no longer valid. Start the connection again from your AI client.",
          );
          return;
        }
        setDetails((await res.json()) as ConsentDetails);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load the request. Check your connection and try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [requestId, attempt]);

  const decide = useCallback(
    async (approved: boolean) => {
      setBusy(approved ? "approve" : "deny");
      setDecisionError(null);
      try {
        const res = await fetch(`/api/sysuser/oauth-consent/${requestId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approved, role }),
        });
        if (res.status === 403) {
          setDecisionError(OWNER_ONLY_MESSAGE);
          return;
        }
        if (!res.ok) {
          const j = (await res.json().catch(() => null)) as {
            message?: string;
          } | null;
          setDecisionError(
            res.status === 400 && role === "staff"
              ? "The server did not accept the Staff role. This version may not support it yet; choose another role."
              : (j?.message ?? "The decision was not saved. Try again."),
          );
          return;
        }
        const { redirectTo } = (await res.json()) as { redirectTo: string };
        setDone(true);
        window.location.href = redirectTo;
      } catch {
        setDecisionError("Network error. The decision was not saved. Try again.");
      } finally {
        setBusy(null);
      }
    },
    [requestId, role],
  );

  const header = (
    <PageHeader
      title="AI connection request"
      back={{ href: "/sysuser/mcp-tokens", label: "AI connections" }}
    />
  );

  if (forbidden) {
    return (
      <div className="mx-auto max-w-lg">
        {header}
        <ErrorState
          title="Owner approval needed"
          description={OWNER_ONLY_MESSAGE}
          action={
            <ButtonLink href="/sysuser/mcp-tokens" variant="secondary">
              Open AI connections
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg">
        {header}
        <ErrorState
          title="Cannot show this request"
          description={error}
          onRetry={requestId ? () => setAttempt((n) => n + 1) : undefined}
          action={
            <ButtonLink href="/sysuser/mcp-tokens" variant="secondary">
              Open AI connections
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (!details || !me) {
    return (
      <div className="mx-auto max-w-lg">
        {header}
        <SkeletonRows rows={4} label="Loading the request" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      {header}
      <Card>
        <div className="space-y-5">
          <p className="text-sm text-ink">
            <span className="break-all font-medium">{details.clientName}</span> is asking
            to connect to the Shaman Kathmandu CMS as an AI connection.
          </p>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-ink-soft">Returns to</dt>
            <dd><code className="break-all text-xs">{details.redirectHost}</code></dd>
            <dt className="text-ink-soft">Scope</dt>
            <dd><code className="break-all text-xs">{details.scope}</code></dd>
            <dt className="text-ink-soft">Approving as</dt>
            <dd className="break-all">{details.actingAs}</dd>
          </dl>

          <div role="group" aria-labelledby="consent-role" className="space-y-1.5">
            <div id="consent-role" className="text-xs font-medium text-ink-soft">
              What can it do?
            </div>
            {/* RadioGroup's card grid is 2 columns on phones; one column fits the descriptions. */}
            <div className="[&>[role=radiogroup]]:grid-cols-1">
              <RadioGroup
                variant="card"
                cols={1}
                value={role}
                onChange={setChosen}
                options={ROLES.filter((r) => roles.includes(r.value))}
              />
            </div>
            <p className="text-xs text-ink-soft">
              Selected: {ROLES.find((r) => r.value === role)?.label}. A connection can never do more than you can. You can revoke it any time under AI connections.
            </p>
          </div>

          {decisionError && (
            <Banner tone="error" title="Decision not saved">{decisionError}</Banner>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              disabled={!!busy || done}
              loading={busy === "deny"}
              onClick={() => decide(false)}
            >
              Deny
            </Button>
            <Button
              variant="primary"
              icon={<Lock size={12} />}
              loading={busy === "approve"}
              disabled={done || busy === "deny"}
              onClick={() => decide(true)}
            >
              {done ? "Redirecting…" : "Approve"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function OAuthConsentClient() {
  return (
    <Suspense fallback={<SkeletonRows rows={4} label="Loading" />}>
      <ConsentInner />
    </Suspense>
  );
}

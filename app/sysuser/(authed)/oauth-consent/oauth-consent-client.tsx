"use client";

// AI connection approval. Reached via a 302 from /api/oauth/authorize (behind
// the sysuser login like every (authed) page). Approving mints a single-use
// code and sends the browser back to the connector's redirect_uri.

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { PageHeader } from "@/components/ui/page-header";
import { RadioGroup } from "@/components/ui/radio-group";
import { SkeletonRows } from "@/components/ui/skeleton";

interface ConsentDetails {
  clientName: string;
  redirectHost: string;
  scope: string;
  expiresAt: string;
  actingAs: string;
}

type Role = "owner" | "editor" | "viewer";

const ROLES: { value: Role; label: string; description: string }[] = [
  { value: "viewer", label: "Viewer", description: "Read only. Can look things up, changes nothing." },
  { value: "editor", label: "Editor", description: "Can add and change content and day-to-day records. Cannot manage logins or AI connections." },
  { value: "owner", label: "Owner", description: "Full access, including logins and AI connections." },
];

function ConsentInner() {
  const params = useSearchParams();
  const requestId = params.get("request_id");

  const [details, setDetails] = useState<ConsentDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<Role>("editor");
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
        if (!res.ok) {
          const j = (await res.json().catch(() => null)) as {
            message?: string;
          } | null;
          setDecisionError(j?.message ?? "The decision was not saved. Try again.");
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

  if (error) {
    return (
      <div className="mx-auto max-w-lg">
        {header}
        <ErrorState
          title="Cannot show this request"
          description={error}
          onRetry={requestId ? () => setAttempt((n) => n + 1) : undefined}
          action={
            <Link
              href="/sysuser/mcp-tokens"
              className="inline-flex h-9 items-center border border-line bg-bone px-4 text-sm text-ink hover:border-ink pointer-coarse:h-11"
            >
              Open AI connections
            </Link>
          }
        />
      </div>
    );
  }

  if (!details) {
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
            <div id="consent-role" className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">
              What can it do?
            </div>
            {/* RadioGroup's card grid is 2 columns on phones; one column fits the descriptions. */}
            <div className="[&>[role=radiogroup]]:grid-cols-1">
              <RadioGroup
                variant="card"
                cols={1}
                value={role}
                onChange={setRole}
                options={ROLES}
              />
            </div>
            <p className="text-xs text-ink-soft">
              Editor is selected unless you change it. You can revoke the connection any time under AI connections.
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

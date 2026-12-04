"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Column } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useToast } from "@/components/ui/toast";
import { useScrollRestore } from "@/components/ui/use-list-state";
import { RowSwitch } from "@/components/sysuser/row-switch";
import { readApiError } from "@/components/sysuser/web-form-errors";

// Practitioners: who leads each service (e.g. a sound healer). Each one shows
// on the page of every service linked to them. The profile form is its own
// page (practitioners/[id]); this list only shows them and flips Published.

interface Row {
  id: string;
  name: string;
  nameNe: string | null;
  role: string | null;
  roleNe: string | null;
  bio: string;
  bioNe: string | null;
  training: string | null;
  trainingNe: string | null;
  photoUrl: string | null;
  published: boolean;
  position: number;
  services: { slug: string; name: string }[];
}

// Every save sends the whole practitioner: the route replaces all fields and
// the service links, so a partial body would clear them.
const toPayload = (r: Row, published: boolean) => ({
  name: r.name,
  nameNe: r.nameNe,
  role: r.role ?? "",
  roleNe: r.roleNe,
  bio: r.bio,
  bioNe: r.bioNe,
  training: r.training ?? "",
  trainingNe: r.trainingNe,
  photoUrl: r.photoUrl ?? "",
  published,
  position: r.position,
  serviceSlugs: r.services.map((s) => s.slug),
});

export default function PractitionersPage() {
  return (
    <Suspense>
      <Practitioners />
    </Suspense>
  );
}

function Practitioners() {
  const toast = useToast();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/practitioners");
      if (!res.ok) throw new Error(String(res.status));
      const j = (await res.json()) as { practitioners?: Row[] };
      setRows(j.practitioners ?? []);
    } catch {
      setFailed(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useScrollRestore(!loading);

  // Published on the row applies at once; failure puts the switch back.
  const setPublished = async (r: Row, published: boolean) => {
    setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, published } : x)));
    const res = await fetch(`/api/sysuser/practitioners/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(r, published)),
    });
    if (!res.ok) {
      setRows((cur) => cur.map((x) => (x.id === r.id ? { ...x, published: r.published } : x)));
      toast.error(`Could not update ${r.name}`, (await readApiError(res, "Try again.")).message);
      return;
    }
    toast.success(published ? `${r.name} is on the website` : `${r.name} is hidden`);
  };

  const columns: Column<Row>[] = [
    {
      key: "name",
      header: "Name",
      mobile: "title",
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.photoUrl} alt="" className="h-10 w-10 shrink-0 object-cover" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-surface text-ink-soft">
              <UserRound size={16} />
            </span>
          )}
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink">{r.name}</span>
            {r.role && <span className="block truncate text-xs font-normal text-ink-soft">{r.role}</span>}
          </span>
        </div>
      ),
    },
    {
      key: "services",
      header: "Leads",
      render: (r) => (r.services.length ? r.services.map((s) => s.name).join(", ") : "No service yet"),
    },
    {
      key: "ne",
      header: "Nepali",
      mobile: "hide",
      render: (r) => (r.nameNe ? <Badge tone="success">Done</Badge> : <Badge tone="muted">Missing</Badge>),
    },
    {
      key: "published",
      header: "On website",
      mobile: "badge",
      render: (r) => (
        <RowSwitch
          checked={r.published}
          text={r.published ? "Published" : "Hidden"}
          onChange={(v) => void setPublished(r, v)}
        />
      ),
    },
  ];

  const newHref = "/sysuser/practitioners/new";

  return (
    <div>
      <PageHeader
        title="Practitioners"
        description="Who leads each service. A practitioner shows on the page of every service they are linked to."
        actions={
          rows.length > 0 && (
            <Button onClick={() => router.push(newHref)} icon={<Plus size={14} />}>
              New practitioner
            </Button>
          )
        }
      />

      {failed ? (
        <ErrorState title="Could not load practitioners" onRetry={() => void load()} />
      ) : (
        <DataTable
          label="Practitioners"
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          rowHref={(r) => `/sysuser/practitioners/${r.id}`}
          loading={loading}
          empty={
            <EmptyState
              icon={<UserRound size={20} />}
              title="No practitioners yet"
              description="Add the people who lead your sessions: a photo, a short bio and their training."
              action={
                <Button onClick={() => router.push(newHref)} icon={<Plus size={14} />}>
                  New practitioner
                </Button>
              }
            />
          }
        />
      )}
    </div>
  );
}

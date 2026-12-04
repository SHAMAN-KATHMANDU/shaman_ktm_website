"use client";

// New deal, and move a deal to any stage (with a note and, on a win, the sale
// that closed it). One-tap moves live on the deal card; this is the long way.

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Field, TextInput, Textarea } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { formatNpr } from "@/lib/format";
import { apiErrorMessage } from "@/components/sysuser/api-error";

export const OPEN_STAGES = ["contacted", "meeting_set", "samples_sent", "quoted", "negotiating", "deferred"] as const;
export const ALL_STAGES = [...OPEN_STAGES, "won", "lost"] as const;
export const CLOSED_STAGES = ["won", "lost"];
export const stageLabel = (s: string) => {
  const t = s.replace(/_/g, " ");
  return t[0].toUpperCase() + t.slice(1);
};

export function NewDealDrawer({
  accountId,
  onClose,
  onSaved,
}: {
  accountId: string;
  onClose: () => void;
  onSaved: (dealId: string, name: string) => void;
}) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSubmitted(true);
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    const res = await fetch("/api/sysuser/b2b/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ b2bAccountId: accountId, dealName: name.trim(), notes: notes.trim() || null }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      setError(await apiErrorMessage(res, "The deal was not created. Check your connection and try again."));
      return;
    }
    const j = await res.json().catch(() => null);
    onSaved(j?.deal?.id ?? "", name.trim());
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onClose()}
      title="New deal"
      description="Opens at Contacted and takes this account's tier."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            Open deal
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <Banner tone="error" title="The deal was not created">
            {error}
          </Banner>
        )}
        <Field label="Deal name" required error={submitted && !name.trim() ? "Give the deal a name." : null}>
          <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Shrawan bulk order" autoFocus />
        </Field>
        <Field label="Notes">
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
    </Drawer>
  );
}

export interface MovableDeal {
  id: string;
  dealName: string;
  stage: string;
}

export function MoveDealDrawer({
  deal,
  initialStage,
  sales,
  onClose,
  onSaved,
}: {
  deal: MovableDeal;
  /** Where the move starts: "won" from Mark won, the previous stage when reopening. */
  initialStage: string;
  sales: { id: string; saleNo: string; status: string; totalAmount: number; dateBs: string }[];
  onClose: () => void;
  onSaved: (toStage: string) => void;
}) {
  const toast = useToast();
  const reopening = CLOSED_STAGES.includes(deal.stage);
  const [toStage, setToStage] = useState(initialStage);
  const [saleId, setSaleId] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stages = reopening ? OPEN_STAGES : ALL_STAGES.filter((s) => s !== deal.stage);
  // Voided and draft sales cannot close a deal.
  const closable = sales.filter((s) => s.status === "confirmed");

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/sysuser/b2b/deals/${deal.id}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toStage,
        note: note.trim() || null,
        reopen: reopening,
        ...(toStage === "won" && saleId ? { linkedSaleId: saleId } : {}),
      }),
    }).catch(() => null);
    setSaving(false);
    if (!res || !res.ok) {
      setError(await apiErrorMessage(res, "The deal was not moved. Check your connection and try again."));
      return;
    }
    toast.success(`${deal.dealName} is now ${stageLabel(toStage).toLowerCase()}`);
    onSaved(toStage);
  };

  return (
    <Drawer
      open
      onOpenChange={(o) => !o && onClose()}
      title={reopening ? `Reopen ${deal.dealName}` : `Move ${deal.dealName}`}
      description={
        reopening
          ? `This deal is ${stageLabel(deal.stage).toLowerCase()}. Reopening is recorded as its own dated entry.`
          : "The move is dated and attributed to you in the deal's history."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            {reopening ? "Reopen deal" : "Move deal"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <Banner tone="error" title="The deal was not moved">
            {error}
          </Banner>
        )}
        <Field label="New stage" required>
          <Select
            value={toStage}
            onChange={setToStage}
            options={stages.map((s) => ({ value: s, label: stageLabel(s) }))}
          />
        </Field>
        {toStage === "won" && (
          <Field label="Closing sale" hint="Links the won deal to the revenue it produced. Only this account's confirmed sales are listed.">
            <Select
              value={saleId}
              onChange={setSaleId}
              options={[
                { value: "", label: "Not invoiced yet" },
                ...closable.map((s) => ({
                  value: s.id,
                  label: `${s.saleNo} · ${formatNpr(s.totalAmount)} · ${s.dateBs}`,
                })),
              ]}
            />
          </Field>
        )}
        <Field label="Note" hint="Why it moved. Shows in the deal's history.">
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Drawer>
  );
}

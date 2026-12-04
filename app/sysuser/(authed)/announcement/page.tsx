"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FieldGrid } from "@/components/ui/section";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Banner } from "@/components/ui/banner";
import { ColorPicker } from "@/components/ui/color-picker";
import { ErrorState } from "@/components/ui/error-state";
import { SkeletonRows } from "@/components/ui/skeleton";
import { StickySaveBar } from "@/components/ui/sticky-save-bar";
import { useToast } from "@/components/ui/toast";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { LinkDestinationPicker } from "@/components/sysuser/link-destination-picker";
import { useUnsavedGuard } from "@/components/sysuser/use-unsaved-guard";
import { readApiError } from "@/components/sysuser/web-form-errors";

// What the form edits. `enabled` is not part of it: the Live switch in the
// header applies at once, so it never rides along with unsaved typing.
interface Draft {
  message: string;
  messageNe: string | null;
  href: string;
  bgColor: string;
  fgColor: string;
  dismissable: boolean;
}
type Saved = Draft & { enabled: boolean };

const DEFAULTS: Saved = {
  enabled: false,
  message: "",
  messageNe: null,
  href: "",
  bgColor: "#7e6939",
  fgColor: "#faf9f3",
  dismissable: true,
};

const draftOf = (s: Saved): Draft => ({
  message: s.message,
  messageNe: s.messageNe,
  href: s.href,
  bgColor: s.bgColor,
  fgColor: s.fgColor,
  dismissable: s.dismissable,
});

const body = (s: Saved) => ({ ...s, href: s.href || null, messageNe: s.messageNe || null });

export default function AnnouncementPage() {
  const toast = useToast();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [draft, setDraft] = useState<Draft>(DEFAULTS);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageError, setMessageError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/sysuser/announcement");
      if (!res.ok) throw new Error(String(res.status));
      const a = ((await res.json()) as { announcement: Partial<Saved> | null }).announcement ?? {};
      const next: Saved = {
        enabled: a.enabled ?? DEFAULTS.enabled,
        message: a.message ?? "",
        messageNe: a.messageNe ?? null,
        href: a.href ?? "",
        bgColor: a.bgColor ?? DEFAULTS.bgColor,
        fgColor: a.fgColor ?? DEFAULTS.fgColor,
        dismissable: a.dismissable ?? DEFAULTS.dismissable,
      };
      setSaved(next);
      setDraft(draftOf(next));
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const savedDraft = draftOf(saved ?? DEFAULTS);
  const dirty = !!saved && JSON.stringify(draft) !== JSON.stringify(savedDraft);
  useUnsavedGuard(dirty);

  if (failed) {
    return (
      <div>
        <PageHeader title="Announcement bar" />
        <ErrorState title="Could not load the announcement bar" onRetry={() => void load()} />
      </div>
    );
  }
  if (!saved) {
    return (
      <div>
        <PageHeader title="Announcement bar" />
        <SkeletonRows rows={4} label="Loading announcement bar" />
      </div>
    );
  }

  const patch = (p: Partial<Draft>) => setDraft({ ...draft, ...p });

  const send = async (next: Saved) => {
    const res = await fetch("/api/sysuser/announcement", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body(next)),
    });
    if (res.ok) setSaved(next);
    return res;
  };

  const save = async () => {
    setError(null);
    setMessageError(null);
    if (saved.enabled && !draft.message.trim()) {
      setMessageError("The bar is live, so it needs a message. Turn it off first or type one.");
      return;
    }
    setSaving(true);
    const res = await send({ ...draft, enabled: saved.enabled });
    setSaving(false);
    if (!res.ok) {
      setError((await readApiError(res, "Could not save the announcement bar")).message);
      return;
    }
    toast.success("Announcement bar saved");
  };

  const setLive = async (on: boolean) => {
    if (on && !saved.message.trim()) {
      toast.error("Add a message first", "Type one below and save, then turn the bar on.");
      return;
    }
    setSwitching(true);
    const res = await send({ ...saved, enabled: on });
    setSwitching(false);
    if (!res.ok) {
      toast.error("Could not change the bar", (await readApiError(res, "Try again.")).message);
      return;
    }
    toast.success(on ? "Announcement bar is live" : "Announcement bar is off");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Announcement bar"
        description="The strip across the top of every public page."
        actions={
          <Switch
            checked={saved.enabled}
            disabled={switching}
            onChange={(v) => void setLive(v)}
            label={saved.enabled ? "Live" : "Off"}
          />
        }
      />

      <div className="space-y-6">
        {error && <Banner tone="error" title={error} />}

        <Card title="Preview">
          {draft.message ? (
            <div
              className="flex items-center justify-center gap-2 px-4 py-2 text-sm"
              style={{ background: draft.bgColor, color: draft.fgColor }}
            >
              <span>{draft.message}</span>
              {draft.href && <span className="font-medium underline">→</span>}
              {draft.dismissable && <span aria-hidden>×</span>}
            </div>
          ) : (
            <div className="border border-dashed border-line bg-bone p-3 text-center text-xs text-ink-soft">
              Type a message to see the preview
            </div>
          )}
        </Card>

        <Card title="Content">
          <div className="space-y-4">
            <div>
              <BilingualField
                label="Message"
                required
                enValue={draft.message}
                neValue={draft.messageNe}
                onEnChange={(v) => patch({ message: v })}
                onNeChange={(v) => patch({ messageNe: v })}
                placeholder="e.g. Free showroom pickup this weekend."
              />
              {messageError && <p className="mt-1 text-xs text-rakta" role="alert">{messageError}</p>}
            </div>
            <Field label="Link" hint="Optional. Where the message takes the visitor when tapped.">
              <div className="flex items-stretch gap-2">
                <div className="min-w-0 flex-1">
                  <LinkDestinationPicker
                    value={{ label: "", href: draft.href }}
                    onChange={(l) => patch({ href: l.href })}
                    triggerLabel="Pick…"
                    hideLabel
                  />
                </div>
                {draft.href && (
                  <Button variant="secondary" onClick={() => patch({ href: "" })}>
                    Clear
                  </Button>
                )}
              </div>
            </Field>
          </div>
        </Card>

        <Card title="Look and behaviour">
          <div className="space-y-4">
            <FieldGrid cols={2}>
              <Field label="Background">
                <ColorPicker value={draft.bgColor} onChange={(v) => patch({ bgColor: v })} />
              </Field>
              <Field label="Text colour">
                <ColorPicker value={draft.fgColor} onChange={(v) => patch({ fgColor: v })} />
              </Field>
            </FieldGrid>
            <Checkbox
              checked={draft.dismissable}
              onChange={(v) => patch({ dismissable: v })}
              label="Visitors can close it"
              description="A × appears, and the bar stays hidden for that visitor."
            />
          </div>
        </Card>
      </div>

      <div className="mt-6">
        <StickySaveBar
          visible={dirty}
          saving={saving}
          onSave={() => void save()}
          onDiscard={() => {
            setDraft(savedDraft);
            setMessageError(null);
            setError(null);
          }}
        />
      </div>
    </div>
  );
}

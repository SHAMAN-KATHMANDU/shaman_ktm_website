"use client";

import { useState } from "react";
import { Button } from "./button";
import { confirm } from "./confirm";

export interface StatusAction<T extends string> {
  /** The status this button moves the record to. */
  to: T;
  /** The verb staff read, e.g. "Mark shipped". */
  label: string;
  /** Destructive moves (cancel, void, reject) are red and ask first. */
  danger?: boolean;
  /** Required for danger moves: names the record, e.g. "Cancel order SK-0042?" */
  confirmTitle?: string;
  confirmDescription?: string;
  /** The handler asks itself (e.g. prompt() for a reason that also names the record). */
  skipConfirm?: boolean;
}

// Rulebook: status changes are one tap. Show only the valid next states, the
// most likely one as the primary button. Destructive moves confirm first.
export function StatusActions<T extends string>({
  actions,
  onChange,
  disabled,
  size = "md",
  primary = true,
}: {
  actions: StatusAction<T>[];
  onChange: (to: T) => Promise<void> | void;
  disabled?: boolean;
  size?: "sm" | "md";
  /** false when the screen already has its one primary action elsewhere. */
  primary?: boolean;
}) {
  const [busy, setBusy] = useState<T | null>(null);
  if (actions.length === 0) return null;
  const firstSafe = actions.find((a) => !a.danger)?.to;

  const run = async (a: StatusAction<T>) => {
    if (a.danger && !a.skipConfirm) {
      const ok = await confirm({
        title: a.confirmTitle ?? `${a.label}?`,
        description: a.confirmDescription,
        confirmLabel: a.label,
        cancelLabel: "Keep as is",
        variant: "danger",
      });
      if (!ok) return;
    }
    setBusy(a.to);
    try {
      await onChange(a.to);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((a) => (
        <Button
          key={a.to}
          size={size}
          variant={a.danger ? "danger" : primary && a.to === firstSafe ? "primary" : "secondary"}
          loading={busy === a.to}
          disabled={disabled || (busy !== null && busy !== a.to)}
          onClick={() => run(a)}
        >
          {a.label}
        </Button>
      ))}
    </div>
  );
}

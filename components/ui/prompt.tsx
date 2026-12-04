"use client";

// Imperative prompt() replacement: const value = await prompt({ title, label }).
// Returns the entered value (string) or null if cancelled.

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "./dialog";

export interface PromptOptions {
  title: string;
  description?: string;
  label?: string;
  placeholder?: string;
  initial?: string;
  confirmLabel?: string;
  validate?: (value: string) => string | null;
}

interface PendingPrompt extends PromptOptions {
  resolve: (value: string | null) => void;
}

let setPendingExternal: ((p: PendingPrompt | null) => void) | null = null;

export function prompt(opts: PromptOptions): Promise<string | null> {
  return new Promise((resolve) => {
    if (!setPendingExternal) {
      const v = window.prompt(opts.title, opts.initial ?? "");
      resolve(v);
      return;
    }
    setPendingExternal({ ...opts, resolve });
  });
}

export function PromptRoot() {
  const [pending, setPending] = useState<PendingPrompt | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    setPendingExternal = (p) => {
      setPending(p);
      setValue(p?.initial ?? "");
      setError(null);
      requestAnimationFrame(() => inputRef.current?.focus());
    };
    return () => {
      setPendingExternal = null;
    };
  }, []);

  if (!mounted) return null;

  const close = (v: string | null) => {
    if (pending) pending.resolve(v);
    setPending(null);
  };

  const submit = () => {
    if (!pending) return;
    const trimmed = value.trim();
    if (pending.validate) {
      const err = pending.validate(trimmed);
      if (err) {
        setError(err);
        return;
      }
    }
    close(trimmed);
  };

  return createPortal(
    <Dialog
      open={!!pending}
      onOpenChange={(next) => {
        if (!next) close(null);
      }}
      title={pending?.title}
      description={pending?.description}
      size="sm"
      footer={
        <>
          <button
            onClick={() => close(null)}
            className="border border-line px-4 py-2 text-sm text-ink hover:bg-cream"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            className="bg-metal-ink px-4 py-2 text-sm font-medium text-bone hover:brightness-95"
          >
            {pending?.confirmLabel ?? "OK"}
          </button>
        </>
      }
    >
      {pending && (
        <div className="space-y-2">
          {pending.label && (
            <label className="block text-sm font-medium text-ink">{pending.label}</label>
          )}
          <input
            ref={inputRef}
            value={value}
            placeholder={pending.placeholder}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                // Without this the Enter keyup re-clicks the button that
                // opened the prompt once focus returns to it.
                e.preventDefault();
                submit();
              }
            }}
            className="w-full border border-line bg-bone px-3 py-2 text-sm text-ink focus:border-metal focus:outline-none"
          />
          {error && (
            <div className="text-xs text-rakta">{error}</div>
          )}
        </div>
      )}
    </Dialog>,
    document.body,
  );
}

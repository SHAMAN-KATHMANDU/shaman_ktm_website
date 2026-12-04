"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link2, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Field, TextInput } from "@/components/ui/field";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { IconButton } from "@/components/ui/icon-button";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { SkeletonRows } from "@/components/ui/skeleton";

export interface PickerLink {
  label: string;
  href: string;
  external?: boolean;
}

interface NavTarget {
  label: string;
  href: string;
  hint?: string;
}

type TargetsResponse = {
  message: string;
  targets: Record<string, NavTarget[]>;
};

const KIND_ORDER: { key: string; label: string }[] = [
  { key: "sections", label: "Sections" },
  { key: "pages", label: "Pages" },
  { key: "products", label: "Products" },
  { key: "categories", label: "Categories" },
  { key: "collections", label: "Collections" },
  { key: "services", label: "Energy services" },
  { key: "stories", label: "Stories" },
  { key: "elements", label: "Nature" },
  { key: "bundles", label: "Bundles" },
];

let cachedTargets: Record<string, NavTarget[]> | null = null;
let inflight: Promise<Record<string, NavTarget[]>> | null = null;

async function loadTargets(): Promise<Record<string, NavTarget[]>> {
  if (cachedTargets) return cachedTargets;
  if (inflight) return inflight;
  inflight = fetch("/api/sysuser/nav-targets", { credentials: "same-origin" })
    .then(async (r) => {
      if (!r.ok) throw new Error(`nav-targets ${r.status}`);
      const json = (await r.json()) as TargetsResponse;
      cachedTargets = json.targets ?? {};
      return cachedTargets;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function LinkDestinationPicker({
  value,
  onChange,
  triggerLabel = "Change…",
  className = "",
  defaultKind,
  hideLabel = false,
  hideExternal = false,
  onClear,
}: {
  value: PickerLink;
  onChange: (next: PickerLink) => void;
  triggerLabel?: string;
  className?: string;
  defaultKind?: string;
  hideLabel?: boolean;
  /** Destinations that cannot open in a new tab (no "Opens in new tab" choice). */
  hideExternal?: boolean;
  /** When given, a destination can be emptied (shows a Clear button). */
  onClear?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex min-h-9 min-w-0 flex-1 items-center gap-2 border border-line bg-bone px-2.5 py-1.5 text-left text-sm hover:border-metal pointer-coarse:min-h-11 ${className}`}
        title="Pick a destination"
      >
        <Link2 size={12} className="opacity-60" />
        <span className="flex-1 truncate font-mono text-xs">
          {value.href || (
            <span className="text-ink-soft">No destination — pick one</span>
          )}
        </span>
        {value.external && (
          <span className="bg-cream px-1.5 py-0.5 text-[10px] uppercase tracking-wider opacity-70">
            ext
          </span>
        )}
        <span className="text-[10px] uppercase tracking-wider opacity-60">
          {triggerLabel}
        </span>
      </button>
      {open && (
        <PickerDialog
          value={value}
          onChange={(next) => {
            onChange(next);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
          defaultKind={defaultKind}
          hideLabel={hideLabel}
          hideExternal={hideExternal}
        />
      )}
      {onClear && value.href && (
        <IconButton icon={<X size={14} />} label="Clear destination" onClick={onClear} />
      )}
    </div>
  );
}

function PickerDialog({
  value,
  onChange,
  onClose,
  defaultKind,
  hideLabel,
  hideExternal,
}: {
  value: PickerLink;
  onChange: (next: PickerLink) => void;
  onClose: () => void;
  defaultKind?: string;
  hideLabel?: boolean;
  hideExternal?: boolean;
}) {
  // Open on the kind the current value belongs to; a value that is in no list is a custom URL.
  const kindOf = (t: Record<string, NavTarget[]> | null) => {
    if (!value.href || !t) return null;
    const hit = KIND_ORDER.find(({ key }) => t[key]?.some((x) => x.href === value.href));
    return hit?.key ?? "__custom";
  };
  const [activeKind, setActiveKind] = useState<string>(
    kindOf(cachedTargets) ?? defaultKind ?? "sections",
  );
  const settled = useRef(kindOf(cachedTargets) !== null || !value.href);
  const [targets, setTargets] = useState<Record<string, NavTarget[]> | null>(
    cachedTargets,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [customLabel, setCustomLabel] = useState(value.label);
  const [customHref, setCustomHref] = useState(value.href);
  const [customExternal, setCustomExternal] = useState(!!value.external);

  useEffect(() => {
    let cancelled = false;
    if (!targets) {
      loadTargets()
        .then((t) => {
          if (!cancelled) setTargets(t);
        })
        .catch((e) => {
          if (!cancelled) setLoadError(String(e?.message ?? e));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [targets, attempt]);

  // Targets arrive after the dialog opens on a cold cache: jump to the right kind once, unless the person already chose one.
  useEffect(() => {
    if (!targets || settled.current) return;
    settled.current = true;
    const k = kindOf(targets);
    if (k) setActiveKind(k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets]);

  const q = search.toLowerCase().trim();
  // Typing searches every kind at once; the kind shows next to each result.
  const items = useMemo<(NavTarget & { kind?: string })[]>(() => {
    const match = (it: NavTarget) =>
      it.label.toLowerCase().includes(q) ||
      it.href.toLowerCase().includes(q) ||
      (it.hint?.toLowerCase().includes(q) ?? false);
    if (!q) return targets?.[activeKind] ?? [];
    return KIND_ORDER.flatMap(({ key, label }) =>
      (targets?.[key] ?? []).filter(match).map((it) => ({ ...it, kind: label })),
    );
  }, [targets, activeKind, q]);

  const pick = (t: NavTarget) => {
    onChange({
      label: value.label?.trim() ? value.label : t.label,
      href: t.href,
      external: value.external,
    });
  };

  const saveCustom = () => {
    const href = customHref.trim();
    if (!href) return;
    onChange({
      label: customLabel.trim() || href,
      href,
      external: customExternal || undefined,
    });
  };

  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title="Choose link destination"
      description="Pick an existing page or section, or enter a custom URL."
      size="lg"
    >
      <div className="flex flex-col gap-3 sm:h-[28rem] sm:flex-row">
        <div className="sm:hidden">
          <Select
            aria-label="Kind of destination"
            value={activeKind}
            onChange={(k) => {
              settled.current = true;
              setActiveKind(k);
              setSearch("");
            }}
            options={[
              ...KIND_ORDER.map(({ key, label }) => ({
                value: key,
                label: targets ? `${label} (${targets[key]?.length ?? 0})` : label,
              })),
              { value: "__custom", label: "Custom URL" },
            ]}
          />
        </div>
        <aside className="hidden w-44 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-line pr-2 sm:flex">
          {KIND_ORDER.map(({ key, label }) => {
            const count = targets?.[key]?.length ?? 0;
            const active = key === activeKind;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  settled.current = true;
                  setActiveKind(key);
                  setSearch("");
                }}
                className={`flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs ${
                  active ? "bg-metal-ink text-bone" : "hover:bg-cream"
                }`}
              >
                <span>{label}</span>
                {targets && (
                  <span className={`text-[10px] ${active ? "opacity-80" : "text-ink-soft"}`}>{count}</span>
                )}
              </button>
            );
          })}
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            onClick={() => {
              settled.current = true;
              setActiveKind("__custom");
            }}
            className={`px-2 py-1.5 text-left text-xs ${
              activeKind === "__custom" ? "bg-metal-ink text-bone" : "hover:bg-cream"
            }`}
          >
            Custom URL
          </button>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          {activeKind === "__custom" ? (
            <div className="space-y-3">
              {!hideLabel && (
                <Field label="Link label">
                  <TextInput
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="e.g. Follow on Instagram"
                  />
                </Field>
              )}
              <Field label="URL" hint="Use https:// for external links; mailto: and tel: work too.">
                <TextInput
                  value={customHref}
                  onChange={(e) => setCustomHref(e.target.value)}
                  placeholder="https://… or /custom-path"
                />
              </Field>
              {!hideExternal && (
                <Checkbox
                  checked={customExternal}
                  onChange={setCustomExternal}
                  label="Opens in a new tab"
                />
              )}
              <div className="pt-2">
                <Button onClick={saveCustom} disabled={!customHref.trim()}>
                  Use this URL
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-2">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  autoFocus
                  placeholder="Search all destinations…"
                />
              </div>
              <div className="max-h-[50vh] flex-1 overflow-y-auto border border-line sm:max-h-none">
                {loadError ? (
                  <ErrorState
                    title="Could not load destinations"
                    description={loadError}
                    onRetry={() => {
                      setLoadError(null);
                      setAttempt((n) => n + 1);
                    }}
                  />
                ) : !targets ? (
                  <SkeletonRows rows={6} label="Loading destinations" />
                ) : items.length === 0 ? (
                  <EmptyState
                    title={search ? "No matches" : "Nothing here yet"}
                    description={
                      search
                        ? "Try a different search."
                        : "Create content in the matching admin section, then come back."
                    }
                  />
                ) : (
                  <ul className="divide-y divide-line">
                    {items.map((it) => {
                      const isActive = it.href === value.href;
                      return (
                        <li key={`${it.kind ?? ""}${it.href}`}>
                          <button
                            type="button"
                            onClick={() => pick(it)}
                            className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-cream pointer-coarse:min-h-11 ${
                              isActive ? "bg-cream" : ""
                            }`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-ink">{it.label}</span>
                              <span className="block truncate font-mono text-[11px] text-ink-soft">
                                {it.kind ? `${it.kind} · ` : ""}
                                {it.href}
                              </span>
                            </span>
                            {isActive && (
                              <span className="bg-metal-ink px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-bone">
                                current
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </Dialog>
  );
}

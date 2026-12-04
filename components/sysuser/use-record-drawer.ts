"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { confirm } from "@/components/ui/confirm";

// A list whose records edit in a Drawer: ?edit=<id> opens one, ?new=1 opens a
// blank form. The drawer therefore has a real link (middle-click, keyboard,
// shared URL) and Back closes it. The form is held here until saved or closed.
export function useRecordDrawer<T, F>({
  rows,
  idOf,
  toForm,
  blank,
}: {
  rows: T[];
  idOf: (row: T) => string;
  toForm: (row: T) => F;
  blank: () => F;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const editId = params.get("edit");
  const isNew = params.get("new") === "1";
  const openKey = isNew ? "\0new" : editId;
  const record = !isNew && editId ? rows.find((r) => idOf(r) === editId) : undefined;
  const base = isNew ? blank() : record ? toForm(record) : null;
  const [draft, setDraft] = useState<{ key: string; form: F } | null>(null);
  // Drawer portals into document.body, which the server render lacks: open only after mount (avoids hydration error #418 on ?new=1 / ?edit=).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const form = mounted && openKey && base ? (draft?.key === openKey ? draft.form : base) : null;
  const dirty = !!form && JSON.stringify(form) !== JSON.stringify(base);

  const href = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    next.delete("edit");
    next.delete("new");
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const closeNow = () => {
    setDraft(null);
    router.replace(href({}), { scroll: false });
  };

  return {
    open: !!form,
    isNew,
    record,
    form,
    dirty,
    setForm: (f: F) => {
      if (openKey) setDraft({ key: openKey, form: f });
    },
    editHref: (r: T) => href({ edit: idOf(r) }),
    openNew: () => router.push(href({ new: "1" }), { scroll: false }),
    closeNow,
    /** Close from the X, the backdrop or Cancel: asks first when there is unsaved input. */
    close: async () => {
      if (dirty) {
        const ok = await confirm({
          title: "Discard your changes?",
          description: "What you typed here has not been saved.",
          confirmLabel: "Discard",
          cancelLabel: "Keep editing",
          variant: "danger",
        });
        if (!ok) return;
      }
      closeNow();
    },
  };
}

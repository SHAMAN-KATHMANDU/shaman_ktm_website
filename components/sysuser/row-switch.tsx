"use client";

import { Switch } from "@/components/ui/switch";

// On/off inside a list row that saves at once. The label wraps the switch so
// the whole "toggle + word" is the target, and it grows to 44 px on touch
// screens (the bare small switch is 20 px tall).
export function RowSwitch({
  checked,
  onChange,
  text,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  text: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink pointer-coarse:min-h-11 pointer-coarse:min-w-24">
      <Switch size="sm" checked={checked} onChange={onChange} />
      {text}
    </label>
  );
}

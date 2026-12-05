"use client";

// Details block of a product (D-75, D-97, D-105): Material and Care in English
// and Nepali, and Finish as one of six. Mounted in the product editor; saves
// through the existing product API (the server keeps a field the editor does
// not send, and clears one sent as null).

import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { BilingualField } from "@/components/sysuser/bilingual-field";
import { FINISHES, isFinish, type Finish } from "@/lib/product-details";

export interface DetailsState {
  material: string;
  materialNe: string | null;
  care: string;
  careNe: string | null;
  finish: Finish | null;
}

export const emptyDetails = (): DetailsState => ({
  material: "",
  materialNe: null,
  care: "",
  careNe: null,
  finish: null,
});

export const detailsFromApi = (p: Partial<Record<keyof DetailsState, string | null>>): DetailsState => ({
  material: p.material ?? "",
  materialNe: p.materialNe ?? null,
  care: p.care ?? "",
  careNe: p.careNe ?? null,
  finish: isFinish(p.finish) ? p.finish : null,
});

export const detailsToPayload = (d: DetailsState = emptyDetails()) => ({
  material: d.material.trim() || null,
  materialNe: d.materialNe?.trim() || null,
  care: d.care.trim() || null,
  careNe: d.careNe?.trim() || null,
  finish: d.finish,
});

const FINISH_OPTIONS = [
  { value: "", label: "— None —" },
  ...FINISHES.map((f) => ({ value: f, label: f[0].toUpperCase() + f.slice(1) })),
];

export function ProductDetailsFields({
  value,
  onChange,
}: {
  value?: DetailsState;
  onChange: (next: DetailsState) => void;
}) {
  const v0 = value ?? emptyDetails();
  const set = (patch: Partial<DetailsState>) => onChange({ ...v0, ...patch });
  return (
    <Card
      title="Details"
      description="Shown as the details list on the product page, next to the dimensions and elements. Fill only what is known. Material also drives By material browsing."
    >
      <div className="space-y-6">
        <BilingualField
          label="Material"
          enValue={v0.material}
          neValue={v0.materialNe}
          onEnChange={(v) => set({ material: v })}
          onNeChange={(v) => set({ materialNe: v })}
          placeholder="e.g. Solid saur wood"
        />
        <BilingualField
          label="Care"
          enValue={v0.care}
          neValue={v0.careNe}
          onEnChange={(v) => set({ care: v })}
          onNeChange={(v) => set({ careNe: v })}
          multiline
          placeholder="Two or three practical sentences for this material"
        />
        <Field label="Finish" hint="One of six. Choose None to clear it.">
          <Select
            value={v0.finish ?? ""}
            onChange={(v) => set({ finish: isFinish(v) ? v : null })}
            options={FINISH_OPTIONS}
          />
        </Field>
      </div>
    </Card>
  );
}

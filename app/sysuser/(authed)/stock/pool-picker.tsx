"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";

export interface Pool {
  key: string;
  name: string;
  type?: string;
}

// One shape for choosing a stock pool or an outlet: every option visible while
// there are 2 to 5 of them (rulebook), a searchable Select if the shop ever
// grows past that.
export function PoolPicker({
  value,
  onChange,
  pools,
  label,
  allLabel,
}: {
  value: string;
  onChange: (key: string) => void;
  pools: Pool[];
  label: string;
  /** Adds a leading "All" option whose value is "" (filters only). */
  allLabel?: string;
}) {
  const options = [
    ...(allLabel ? [{ value: "", label: allLabel }] : []),
    ...pools.map((p) => ({ value: p.key, label: p.name })),
  ];
  if (options.length > 5) {
    return <Select value={value} onChange={onChange} options={options} aria-label={label} />;
  }
  return (
    <SegmentedControl
      aria-label={label}
      value={value}
      onChange={onChange}
      options={options}
    />
  );
}

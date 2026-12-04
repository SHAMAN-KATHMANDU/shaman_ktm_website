"use client";

export function MoneyInput({
  value,
  onChange,
  currency = "NPR",
  placeholder = "0",
  disabled,
  id,
  "aria-label": ariaLabel,
}: {
  value: number | null;
  onChange: (next: number | null) => void;
  currency?: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  "aria-label"?: string;
}) {
  return (
    <div className="flex h-9 w-full overflow-hidden border border-line bg-bone focus-within:border-metal pointer-coarse:h-11">
      <span className="flex items-center border-r border-line bg-surface px-3 text-xs font-medium uppercase tracking-wider text-ink-soft">
        {currency}
      </span>
      <input
        id={id}
        aria-label={ariaLabel}
        type="text"
        // Whole rupees only, so the plain number pad.
        inputMode="numeric"
        value={value === null ? "" : value.toLocaleString("en-US")}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9.]/g, "");
          if (raw === "") {
            onChange(null);
            return;
          }
          const n = Number(raw);
          if (Number.isFinite(n)) onChange(Math.round(n));
        }}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-right text-sm tabular-nums text-ink focus:outline-none disabled:opacity-50 pointer-coarse:text-base"
      />
    </div>
  );
}

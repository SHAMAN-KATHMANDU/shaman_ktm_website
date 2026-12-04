import { ReactNode } from "react";

// The one toolbar above every list: search first, then the frequent filters
// inline (never hidden in a menu), then the result count and "Clear filters".
export function ListToolbar({
  search,
  filters,
  count,
  onClear,
  end,
}: {
  search?: ReactNode;
  filters?: ReactNode;
  /** e.g. "24 orders" */
  count?: ReactNode;
  /** Shown only when a filter or search is active. */
  onClear?: (() => void) | null;
  end?: ReactNode;
}) {
  return (
    <div className="mb-4 space-y-3">
      {(search || end) && (
        <div className="flex flex-wrap items-center gap-2">
          {search && <div className="min-w-[14rem] flex-1">{search}</div>}
          {end && <div className="flex flex-wrap items-center gap-2">{end}</div>}
        </div>
      )}
      {filters && <div className="flex flex-wrap items-end gap-3">{filters}</div>}
      {(count || onClear) && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
          {count && <span aria-live="polite">{count}</span>}
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="text-metal-text underline-offset-2 hover:underline pointer-coarse:py-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// A labelled inline filter (label above, control below), sized for toolbars.
export function FilterField({
  label,
  children,
  wide,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "min-w-[14rem]" : "min-w-[10rem]"} role="group" aria-label={label}>
      <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft">
        {label}
      </div>
      {children}
    </div>
  );
}

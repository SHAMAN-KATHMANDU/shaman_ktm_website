"use client";

import { ArrowDown, ArrowUp } from "lucide-react";

export function moveBy<T>(arr: T[], index: number, dir: -1 | 1): T[] {
  const j = index + dir;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[index], next[j]] = [next[j]!, next[index]!];
  return next;
}

/**
 * Moves one row of a list that is already in display order and gives every
 * row of the WHOLE list a clean position 0..n-1. Swapping the two stored
 * position values does nothing when rows share a position (new rows default
 * to 0), so a reorder always renumbers. `changed` is only the rows whose
 * stored position differs, so a move saves two rows, not the whole list.
 */
export function moveAndRenumber<T extends { position: number }>(
  ordered: T[],
  index: number,
  dir: -1 | 1,
): { next: T[]; changed: T[] } {
  const moved = moveBy(ordered, index, dir);
  const next = moved.map((r, i) => (r.position === i ? r : { ...r, position: i }));
  const changed = next.filter((r) => !ordered.includes(r));
  return { next, changed };
}

export function ReorderControls({
  onMoveUp,
  onMoveDown,
  disableUp,
  disableDown,
  dense,
}: {
  onMoveUp: () => void;
  onMoveDown: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
  dense?: boolean;
}) {
  const btn =
    "flex items-center justify-center border border-line text-ink disabled:opacity-30 hover:enabled:bg-surface";
  const size = dense
    ? "h-7 w-7 pointer-coarse:h-11 pointer-coarse:w-11"
    : "h-8 w-8 pointer-coarse:h-11 pointer-coarse:w-11";
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={`${btn} ${size}`}
        onClick={onMoveUp}
        disabled={disableUp}
        aria-label="Move up"
      >
        <ArrowUp size={14} />
      </button>
      <button
        type="button"
        className={`${btn} ${size}`}
        onClick={onMoveDown}
        disabled={disableDown}
        aria-label="Move down"
      >
        <ArrowDown size={14} />
      </button>
    </div>
  );
}

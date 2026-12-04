"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { SkeletonRows } from "./skeleton";

export interface Column<T> {
  key: string;
  header: string;
  width?: string;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  /**
   * How the column shows on phones, where the table becomes a card list:
   * "title" (one per table, defaults to the first column), "badge" (beside the
   * title), "meta" (a "label: value" line, the default) or "hide".
   */
  mobile?: "title" | "badge" | "meta" | "hide";
  /** Header becomes a sort button when the table has onSortChange. */
  sortable?: boolean;
}

export type SortState = { key: string; dir: "asc" | "desc" };

const INTERACTIVE = "a,button,input,select,textarea,label,[role=button],[role=switch],[role=combobox]";

// Rulebook: lists are a table on tablet/desktop and a card list on phones
// (key fields first, the whole card opens the record), never a sideways-
// scrolling table on a phone.
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  rowHref,
  onRowClick,
  selectable,
  selected,
  onSelectChange,
  empty,
  loading,
  sort,
  onSortChange,
  label,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** The record's page. Clicking anywhere on the row/card opens it. */
  rowHref?: (row: T) => string;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  selected?: Set<string>;
  onSelectChange?: (next: Set<string>) => void;
  empty?: ReactNode;
  loading?: boolean;
  sort?: SortState | null;
  onSortChange?: (next: SortState) => void;
  /** Accessible name for the table, e.g. "Orders". */
  label?: string;
}) {
  const router = useRouter();
  const allChecked =
    selectable && selected ? rows.length > 0 && rows.every((r) => selected.has(rowKey(r))) : false;

  const toggleAll = () => {
    if (!selected || !onSelectChange) return;
    onSelectChange(allChecked ? new Set() : new Set(rows.map(rowKey)));
  };

  const toggleOne = (id: string) => {
    if (!selected || !onSelectChange) return;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectChange(next);
  };

  if (loading && rows.length === 0) return <SkeletonRows label={label ? `Loading ${label.toLowerCase()}` : "Loading"} />;

  if (rows.length === 0 && empty) {
    return <>{empty}</>;
  }

  const clickable = !!(rowHref || onRowClick);
  const open = (r: T) => {
    if (rowHref) router.push(rowHref(r));
    else onRowClick?.(r);
  };
  const onRowActivate = (e: React.MouseEvent, r: T) => {
    if ((e.target as Element).closest(INTERACTIVE)) return;
    open(r);
  };

  const titleCol =
    columns.find((c) => c.mobile === "title") ?? columns.find((c) => c.mobile !== "hide") ?? columns[0];
  const badgeCols = columns.filter((c) => c !== titleCol && c.mobile === "badge");
  const metaCols = columns.filter(
    (c) => c !== titleCol && (c.mobile === undefined || c.mobile === "meta"),
  );

  return (
    <div aria-busy={loading || undefined}>
      {/* Phone: card list */}
      <ul data-panel className="divide-y divide-line border border-line bg-bone sm:hidden" aria-label={label}>
        {rows.map((r) => {
          const id = rowKey(r);
          const title = titleCol.render(r);
          return (
            <li key={id} className={`relative flex gap-3 p-3 ${clickable ? "active:bg-cream" : ""}`}>
              {selectable && (
                <input
                  type="checkbox"
                  aria-label="Select row"
                  checked={selected?.has(id) ?? false}
                  onChange={() => toggleOne(id)}
                  className="relative z-10 mt-0.5 h-5 w-5 shrink-0 accent-metal-deep"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 text-sm font-medium text-ink">
                    {rowHref ? (
                      <Link href={rowHref(r)} className="block after:absolute after:inset-0 after:content-['']">
                        {title}
                      </Link>
                    ) : onRowClick ? (
                      <button
                        type="button"
                        onClick={() => onRowClick(r)}
                        className="block text-left after:absolute after:inset-0 after:content-['']"
                      >
                        {title}
                      </button>
                    ) : (
                      title
                    )}
                  </div>
                  {badgeCols.length > 0 && (
                    <div className="flex shrink-0 flex-wrap justify-end gap-1 [&_:is(a,button,input,select,textarea,[role=switch])]:relative [&_:is(a,button,input,select,textarea,[role=switch])]:z-10">
                      {badgeCols.map((c) => (
                        <span key={c.key}>{c.render(r)}</span>
                      ))}
                    </div>
                  )}
                </div>
                {metaCols.length > 0 && (
                  <dl className="mt-1 space-y-0.5 text-xs text-ink-soft">
                    {metaCols.map((c) => (
                      <div key={c.key} className="flex gap-1.5">
                        <dt className="shrink-0">{c.header}:</dt>
                        <dd className="min-w-0 text-ink [&_:is(a,button,input,select,textarea,[role=switch])]:relative [&_:is(a,button,input,select,textarea,[role=switch])]:z-10">{c.render(r)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {/* Tablet and desktop: table */}
      <div data-panel className="hidden overflow-x-auto border border-line bg-bone sm:block">
        <table className="w-full text-sm" aria-label={label}>
          <thead className="border-b border-line bg-bone text-left text-xs font-medium text-ink-soft">
            <tr>
              {selectable && (
                <th className="w-10 p-3">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allChecked}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-metal-deep pointer-coarse:h-5 pointer-coarse:w-5"
                  />
                </th>
              )}
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    className="px-3 py-2 font-medium"
                    style={{ width: c.width, textAlign: c.align ?? "left" }}
                    aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {c.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSortChange({
                            key: c.key,
                            dir: active && sort!.dir === "asc" ? "desc" : "asc",
                          })
                        }
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        {c.header}
                        {active &&
                          (sort!.dir === "asc" ? <ArrowUp size={10} /> : <ArrowDown size={10} />)}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const id = rowKey(r);
              return (
                <tr
                  key={id}
                  onClick={clickable ? (e) => onRowActivate(e, r) : undefined}
                  className={`border-t border-line transition ${
                    clickable ? "cursor-pointer hover:bg-cream" : ""
                  }`}
                >
                  {selectable && (
                    <td className="p-3">
                      <input
                        type="checkbox"
                        aria-label="Select row"
                        checked={selected?.has(id) ?? false}
                        onChange={() => toggleOne(id)}
                        className="h-4 w-4 accent-metal-deep pointer-coarse:h-5 pointer-coarse:w-5"
                      />
                    </td>
                  )}
                  {columns.map((c, ci) => (
                    <td key={c.key} className="p-3" style={{ textAlign: c.align ?? "left" }}>
                      {ci === 0 && rowHref ? (
                        // Keyboard and middle-click reach the record through this link.
                        <Link href={rowHref(r)} className="block focus-visible:outline-2 focus-visible:outline-metal">
                          {c.render(r)}
                        </Link>
                      ) : (
                        c.render(r)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

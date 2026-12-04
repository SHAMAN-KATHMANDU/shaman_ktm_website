"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { moveBy } from "@/components/sysuser/reorder-row";

export interface CurationItem {
  id: string;
  label: string;
  hint?: string;
}

export function CurationPicker({
  items,
  selectedIds,
  onChange,
  searchPlaceholder = "Search…",
  pageSize: initialPageSize = 10,
}: {
  items: CurationItem[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
  searchPlaceholder?: string;
  pageSize?: number;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        (it.hint?.toLowerCase().includes(q) ?? false) ||
        it.id.toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const effectivePage = Math.min(page, totalPages);

  const paged = useMemo(
    () =>
      filtered.slice(
        (effectivePage - 1) * pageSize,
        effectivePage * pageSize,
      ),
    [filtered, effectivePage, pageSize],
  );

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id],
    );
  };

  const moveSelected = (id: string, dir: -1 | 1) => {
    const idx = selectedIds.indexOf(id);
    if (idx < 0) return;
    onChange(moveBy(selectedIds, idx, dir));
  };

  return (
    <div className="space-y-3">
      {selectedIds.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Picked, in the order shown</div>
          {selectedIds.map((id, i) => {
            const name = byId.get(id)?.label ?? id;
            return (
              <div key={id} className="flex items-center gap-2 border border-metal/50 bg-metal-tint p-2 text-sm">
                <span className="w-5 shrink-0 text-xs text-ink-soft">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{name}</span>
                <IconButton
                  icon={<ArrowUp size={14} />}
                  label={`Move ${name} up`}
                  disabled={i === 0}
                  onClick={() => moveSelected(id, -1)}
                />
                <IconButton
                  icon={<ArrowDown size={14} />}
                  label={`Move ${name} down`}
                  disabled={i === selectedIds.length - 1}
                  onClick={() => moveSelected(id, 1)}
                />
                <IconButton icon={<X size={14} />} label={`Remove ${name}`} onClick={() => toggle(id)} />
              </div>
            );
          })}
        </div>
      )}
      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder={searchPlaceholder}
      />

      {filtered.length === 0 ? (
        <EmptyState title="No matches" description="Try a different search." />
      ) : (
        <>
          <div className="max-h-[min(50vh,420px)] space-y-1 overflow-y-auto">
            {paged.map((it) => {
              const checked = selectedIds.includes(it.id);
              return (
                <div
                  key={it.id}
                  className={`flex items-center gap-2 border p-2 text-sm transition ${
                    checked
                      ? "border-metal/50 bg-metal-tint"
                      : "border-line bg-bone"
                  }`}
                >
                  <Checkbox checked={checked} onChange={() => toggle(it.id)} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{it.label}</div>
                    {it.hint ? (
                      <div className="truncate font-mono text-[10px] text-ink-soft">
                        {it.hint}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            page={effectivePage}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
          <div className="text-xs text-ink-soft">
            {selectedIds.length} selected · {filtered.length} match
          </div>
        </>
      )}
    </div>
  );
}

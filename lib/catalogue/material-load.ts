// The pure part of scripts/load-material-values.ts (R5 material values, M-1 to
// M-8): given the proposed Material text per slug and what the database holds,
// decide what to write. No database, no files, so it is unit tested
// (test/lib/material-load.test.ts).

export interface ProposedMaterial {
  slug: string;
  material: string;
  materialNe: string;
}

export interface ExistingMaterial {
  material: string | null;
  materialNe: string | null;
}

export type MaterialAction =
  | { slug: string; kind: "set"; data: { material: string; materialNe: string | null } }
  /** Already holds the proposed values: running again changes nothing. */
  | { slug: string; kind: "same" }
  /** Holds something else; left alone unless `overwrite`. */
  | { slug: string; kind: "conflict"; current: ExistingMaterial }
  | { slug: string; kind: "missing" }
  /** The proposal has no Material text for this piece. */
  | { slug: string; kind: "empty" };

const norm = (v: string | null | undefined) => (v ?? "").trim();

export function planMaterialLoad(
  rows: readonly ProposedMaterial[],
  existing: ReadonlyMap<string, ExistingMaterial>,
  opts: { overwrite?: boolean } = {},
): MaterialAction[] {
  return rows.map((r): MaterialAction => {
    const material = norm(r.material);
    if (!material) return { slug: r.slug, kind: "empty" };
    const cur = existing.get(r.slug);
    if (!cur) return { slug: r.slug, kind: "missing" };
    const materialNe = norm(r.materialNe);
    const sameMaterial = norm(cur.material) === material;
    const sameNe = norm(cur.materialNe) === materialNe;
    if (sameMaterial && sameNe) return { slug: r.slug, kind: "same" };
    const otherMaterial = norm(cur.material) !== "" && !sameMaterial;
    const otherNe = norm(cur.materialNe) !== "" && !sameNe;
    if ((otherMaterial || otherNe) && !opts.overwrite) return { slug: r.slug, kind: "conflict", current: cur };
    return { slug: r.slug, kind: "set", data: { material, materialNe: materialNe || null } };
  });
}

/** Counts by kind, for the summary line. */
export function summarise(actions: readonly MaterialAction[]): Record<MaterialAction["kind"], number> {
  const out = { set: 0, same: 0, conflict: 0, missing: 0, empty: 0 };
  for (const a of actions) out[a.kind]++;
  return out;
}

/** True when a Postgres connection URL points at this machine. */
export function isLocalDatabaseUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
  } catch {
    return false;
  }
}

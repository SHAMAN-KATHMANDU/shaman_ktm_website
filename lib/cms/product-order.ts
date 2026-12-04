// The owner's manual shop order (decision D-96): Product.position, ascending,
// ties by name. Called by BOTH PUT /api/sysuser/products/order and the MCP tool
// reorder_products, so the two surfaces cannot drift.

import { prisma } from "@/lib/db";
import { CmsError } from "./errors";

export const MAX_ORDER_IDS = 1000;

/**
 * The new positions for `ids`, which are given in their new order.
 *
 * The position values these products already hold are re-dealt, smallest first,
 * so arranging one category never moves a product that is not in `ids`.
 *
 * shortcut: when the held values are not all different (new products default to
 * position 0, so a fresh catalogue holds nothing else), they cannot carry an
 * order, so the ids get consecutive positions from the smallest held value. That
 * can tie with a product outside `ids`; ties fall back to name. Upgrade to a
 * gapped scheme only if that ever matters.
 */
export function dealPositions(held: number[], ids: string[]): { id: string; position: number }[] {
  const sorted = [...held].sort((a, b) => a - b);
  const distinct = new Set(sorted).size === sorted.length;
  const start = sorted[0] ?? 0;
  return ids.map((id, i) => ({ id, position: distinct ? sorted[i]! : start + i }));
}

/** Validates, then writes the new order in one transaction. `moved` counts the rows whose stored position changed. */
export async function reorderProducts(ids: string[]): Promise<{ total: number; moved: number }> {
  if (ids.length === 0) throw new CmsError("Pass at least one product id.");
  if (ids.length > MAX_ORDER_IDS) throw new CmsError(`Pass at most ${MAX_ORDER_IDS} product ids at a time.`);
  if (new Set(ids).size !== ids.length) throw new CmsError("Each product id may appear only once.");

  return prisma.$transaction(
    async (tx) => {
      const rows = await tx.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, position: true, updatedAt: true },
      });
      const byId = new Map(rows.map((r) => [r.id, r]));
      const unknown = ids.filter((id) => !byId.has(id));
      if (unknown.length > 0) {
        throw new CmsError(`Unknown product id(s): ${unknown.join(", ")}`);
      }
      const next = dealPositions(
        rows.map((r) => r.position),
        ids,
      );
      const changed = next.filter((n) => byId.get(n.id)!.position !== n.position);
      // updatedAt is written back as it was: re-arranging is not an edit of the product.
      await Promise.all(
        changed.map((n) =>
          tx.product.update({
            where: { id: n.id },
            data: { position: n.position, updatedAt: byId.get(n.id)!.updatedAt },
          }),
        ),
      );
      return { total: ids.length, moved: changed.length };
    },
    { timeout: 30_000 },
  );
}

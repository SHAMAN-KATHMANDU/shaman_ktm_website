// Loads the owner-approved Material values (M-1 to M-8, 5 Dec 2026) from
// docs/rebuild/WP-08-materials.json onto Product.material and Product.materialNe, by slug.
//
//   pnpm exec tsx scripts/load-material-values.ts                dry run: prints what would change
//   pnpm exec tsx scripts/load-material-values.ts --apply        writes
//   pnpm exec tsx scripts/load-material-values.ts --apply --overwrite
//
// Dry run is the default and writes nothing. Idempotent: a piece that already
// holds the proposed values is "same" and is not touched, so a second run changes
// nothing. A piece whose material (or Nepali twin) is already set to something
// else is a "conflict" and is left alone unless --overwrite is given.
// Writing to a database that is not on this machine needs --allow-remote, so a
// stray DATABASE_URL cannot send this to the live site by accident. It does not
// bump the storefront caches; they refresh within 60 seconds, or on any product save.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../lib/db";
import {
  isLocalDatabaseUrl,
  planMaterialLoad,
  summarise,
  type ExistingMaterial,
  type ProposedMaterial,
} from "../lib/catalogue/material-load";

const args = new Set(process.argv.slice(2));
const apply = args.has("--apply");
const overwrite = args.has("--overwrite");
const fileArg = process.argv.slice(2).find((a) => a.startsWith("--file="));
const file = fileArg ? fileArg.slice(7) : join(process.cwd(), "docs", "rebuild", "WP-08-materials.json");

async function main() {
  if (apply && !isLocalDatabaseUrl(process.env.DATABASE_URL) && !args.has("--allow-remote")) {
    throw new Error("Refusing to write: DATABASE_URL is not on this machine. Pass --allow-remote if that is intended.");
  }
  const rows = JSON.parse(readFileSync(file, "utf8")) as ProposedMaterial[];
  const found = await prisma.product.findMany({
    where: { slug: { in: rows.map((r) => r.slug) } },
    select: { slug: true, material: true, materialNe: true },
  });
  const existing = new Map<string, ExistingMaterial>(
    found.map((p) => [p.slug, { material: p.material, materialNe: p.materialNe }]),
  );
  const actions = planMaterialLoad(rows, existing, { overwrite });
  const sum = summarise(actions);

  console.log(`${apply ? "APPLY" : "DRY RUN"}${overwrite ? " (overwrite)" : ""}: ${rows.length} proposed rows from ${file}`);
  console.log(`  to set ${sum.set}, already the same ${sum.same}, conflicts ${sum.conflict}, slug not found ${sum.missing}, no material text ${sum.empty}`);
  for (const a of actions) {
    if (a.kind === "conflict") console.log(`  CONFLICT ${a.slug}: holds "${a.current.material ?? ""}" / "${a.current.materialNe ?? ""}" (left alone; --overwrite replaces it)`);
    if (a.kind === "missing") console.log(`  MISSING  ${a.slug}: no product with this slug`);
  }
  const sets = actions.flatMap((a) => (a.kind === "set" ? [a] : []));
  if (!apply) {
    for (const a of sets.slice(0, 12)) console.log(`  would set ${a.slug}: "${a.data.material}" / "${a.data.materialNe ?? ""}"`);
    if (sets.length > 12) console.log(`  ... and ${sets.length - 12} more`);
    console.log("Nothing was written. Run again with --apply to write.");
    return;
  }
  for (let i = 0; i < sets.length; i += 50) {
    await prisma.$transaction(
      sets.slice(i, i + 50).map((a) => prisma.product.update({ where: { slug: a.slug }, data: a.data })),
    );
  }
  console.log(`Wrote ${sets.length} products.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

// The pure part of scripts/load-material-values.ts.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isLocalDatabaseUrl, planMaterialLoad, summarise, type ExistingMaterial } from "@/lib/catalogue/material-load";

const row = (slug: string, material: string, materialNe = "नेपाली") => ({ slug, material, materialNe });
const db = (entries: Record<string, ExistingMaterial>) => new Map(Object.entries(entries));
const none: ExistingMaterial = { material: null, materialNe: null };

describe("planMaterialLoad", () => {
  it("sets a piece that has no material yet, both languages", () => {
    const [a] = planMaterialLoad([row("a", "Saur wood", "साउर काठ")], db({ a: none }));
    expect(a).toEqual({ slug: "a", kind: "set", data: { material: "Saur wood", materialNe: "साउर काठ" } });
  });

  it("is idempotent: a piece that already holds the values is 'same', and a second run sets nothing", () => {
    const rows = [row("a", "Brass"), row("b", "Cotton")];
    const first = planMaterialLoad(rows, db({ a: none, b: none }));
    expect(summarise(first).set).toBe(2);
    const afterWrite = db(Object.fromEntries(first.flatMap((x) => (x.kind === "set" ? [[x.slug, x.data]] : []))));
    const second = planMaterialLoad(rows, afterWrite);
    expect(summarise(second)).toEqual({ set: 0, same: 2, conflict: 0, missing: 0, empty: 0 });
  });

  it("ignores surrounding spaces when it compares", () => {
    expect(planMaterialLoad([row("a", " Brass ")], db({ a: { material: "Brass", materialNe: "नेपाली" } }))[0].kind).toBe("same");
  });

  it("leaves a piece alone whose material is already something else, unless overwrite", () => {
    const cur = { material: "Bronze", materialNe: null };
    const [kept] = planMaterialLoad([row("a", "Brass")], db({ a: cur }));
    expect(kept).toEqual({ slug: "a", kind: "conflict", current: cur });
    const [over] = planMaterialLoad([row("a", "Brass")], db({ a: cur }), { overwrite: true });
    expect(over.kind).toBe("set");
  });

  it("treats a different Nepali twin on a matching material as a conflict too", () => {
    const [a] = planMaterialLoad([row("a", "Brass", "पित्तल")], db({ a: { material: "Brass", materialNe: "कांसा" } }));
    expect(a.kind).toBe("conflict");
  });

  it("fills a missing Nepali twin on a matching material without a conflict", () => {
    const [a] = planMaterialLoad([row("a", "Brass", "पित्तल")], db({ a: { material: "Brass", materialNe: null } }));
    expect(a).toEqual({ slug: "a", kind: "set", data: { material: "Brass", materialNe: "पित्तल" } });
  });

  it("reports an unknown slug and an empty proposal, and writes nothing for them", () => {
    const r = planMaterialLoad([row("ghost", "Brass"), row("a", "")], db({ a: none }));
    expect(r.map((x) => x.kind)).toEqual(["missing", "empty"]);
  });

  it("runs on the real proposal file: every filled row plans to set on an empty database", () => {
    const rows = JSON.parse(readFileSync("docs/rebuild/WP-08-materials.json", "utf8"));
    const existing = db(Object.fromEntries(rows.map((r: { slug: string }) => [r.slug, none])));
    const s = summarise(planMaterialLoad(rows, existing));
    expect(s.set + s.empty).toBe(rows.length);
    expect(s.set).toBe(347);
    expect(s.empty).toBe(4);
  });
});

describe("isLocalDatabaseUrl", () => {
  it("accepts this machine and nothing else", () => {
    expect(isLocalDatabaseUrl("postgresql://u@localhost:55441/db")).toBe(true);
    expect(isLocalDatabaseUrl("postgresql://u@127.0.0.1/db")).toBe(true);
    expect(isLocalDatabaseUrl("postgresql://u@db.example.com/db")).toBe(false);
    expect(isLocalDatabaseUrl("postgresql://u@db:5432/db")).toBe(false);
    expect(isLocalDatabaseUrl(undefined)).toBe(false);
    expect(isLocalDatabaseUrl("not a url")).toBe(false);
  });
});

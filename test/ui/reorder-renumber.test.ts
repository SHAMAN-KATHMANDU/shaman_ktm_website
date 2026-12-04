import { describe, expect, it } from "vitest";
import { moveAndRenumber } from "@/components/sysuser/reorder-row";

describe("moveAndRenumber", () => {
  it("renumbers rows that all share position 0 and moves the chosen one", () => {
    const rows = ["a", "b", "c"].map((id) => ({ id, position: 0 }));
    const { next, changed } = moveAndRenumber(rows, 2, -1);
    expect(next.map((r) => [r.id, r.position])).toEqual([["a", 0], ["c", 1], ["b", 2]]);
    // a keeps 0 and is not re-saved
    expect(changed.map((r) => r.id).sort()).toEqual(["b", "c"]);
  });

  it("fixes gaps and duplicates in a list that is already ordered", () => {
    const rows = [
      { id: "a", position: 3 },
      { id: "b", position: 3 },
      { id: "c", position: 9 },
    ];
    const { next } = moveAndRenumber(rows, 0, 1);
    expect(next.map((r) => [r.id, r.position])).toEqual([["b", 0], ["a", 1], ["c", 2]]);
  });

  it("does nothing at the ends", () => {
    const rows = [{ id: "a", position: 0 }, { id: "b", position: 1 }];
    expect(moveAndRenumber(rows, 0, -1).changed).toEqual([]);
    expect(moveAndRenumber(rows, 1, 1).changed).toEqual([]);
  });
});

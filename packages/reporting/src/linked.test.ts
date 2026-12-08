// Plan 019, unit G2c: the shared helper for the linked-piece item reads no
// simulation, frame or claim of its own: rows of any host and companion (here
// invented names) make the item, on the idea's page only, for an idea with
// entries on both sides.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { LINKED_PIECE_DESCRIPTOR, linkedPieceDrafts, type LinkedPieceRow } from "./linked";

const entries = [
  { seq: 1, at: 1, rung: "p1", kind: "saved" },
  { seq: 2, at: 2, rung: "p1", kind: "saved" },
  { seq: 3, at: 3, rung: "p1", kind: "thinking", box: "think" },
  { seq: 4, at: 4, rung: "p1", kind: "attachment" },
  { seq: 5, at: 5, rung: "p1", kind: "attachment" },
] as unknown as EvidenceEntry[];
const row: LinkedPieceRow = { source: "idea", seq: 3, mechanism: "M-1", effect: "E-1", mechanismSim: "companion-y", effectSim: "host-x", mechanismSeqs: [1, 4], effectSeqs: [2, 5] };

describe("linkedPieceDrafts (shared, any pairing)", () => {
  it("an idea row with both sides: one draft resting on the idea and both sides, act the latest entry", () => {
    expect(linkedPieceDrafts(entries, [row], { page: "p1" })).toEqual([
      {
        descriptor: LINKED_PIECE_DESCRIPTOR,
        seqs: [3, 1, 4, 2, 5],
        act: 5,
        key: "M-1>E-1",
        facets: { mechanism: ["M-1"], effect: ["E-1"], sims: ["companion-y", "host-x"] },
      },
    ]);
  });

  it("no draft for a side with no entry, a card row, another page, or an entry the record lacks", () => {
    expect(linkedPieceDrafts(entries, [{ ...row, mechanismSeqs: [] }], { page: "p1" })).toEqual([]);
    expect(linkedPieceDrafts(entries, [{ ...row, effectSeqs: [] }], { page: "p1" })).toEqual([]);
    expect(linkedPieceDrafts(entries, [{ ...row, source: "card" }], { page: "p1" })).toEqual([]);
    expect(linkedPieceDrafts(entries, [row], { page: "p2" })).toEqual([]);
    expect(linkedPieceDrafts(entries, [{ ...row, effectSeqs: [2, 9] }], { page: "p1" })).toEqual([]);
    expect(linkedPieceDrafts(entries, [{ ...row, seq: 1 }], { page: "p1" })).toEqual([]);
  });
});

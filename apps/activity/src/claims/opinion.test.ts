// Plan 012, unit G15: the claims map files an `opinion` answer to a claim's
// own statement under `stated`, with no cited runs, and changes nothing else
// about the claim. (Node environment: the synthetic record reads fixture files.)
import { WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { wildfireSynthetic } from "./fixtures.testkit";
import { deriveClaimStates } from "./state";

describe("an opinion answer in the claims map (plan 012, G15)", () => {
  it("the claims map files it under `stated` with no cited runs", () => {
    const base = [...wildfireSynthetic()];
    const p1 = base.find((e) => e.kind === "statement" && e.response === null && e.statementId === "ST-W-001")!;
    const last = base.at(-1)!;
    const added = { seq: last.seq + 1, at: last.at + 1, rung: last.rung, kind: "statement", statementId: "ST-W-001", posedSeq: p1.seq, response: "opinion", assistance: "prompted-content", supportSeq: null } as unknown as EvidenceEntry;
    const before = deriveClaimStates(base, WILDFIRE_CLAIM_MAP)!.claims.find((c) => c.id === "ST-W-001")!;
    const after = deriveClaimStates([...base, added], WILDFIRE_CLAIM_MAP)!.claims.find((c) => c.id === "ST-W-001")!;
    const pieces = (h: unknown): unknown[] => (h as { pieces: unknown[] }).pieces;
    expect(pieces(after.stated)).toEqual([...pieces(before.stated), { page: last.rung ?? "", seq: added.seq, posedSeq: p1.seq, response: "opinion", citedRuns: [], assistance: "prompted-content", supportSeq: null }]);
    // Nothing else about the claim changes.
    expect({ ...after, stated: null }).toEqual({ ...before, stated: null });
  });
});

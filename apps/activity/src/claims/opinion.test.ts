// Plan 012, unit G15b (the owner's ruling 10 of 2026-12-04: "The claim
// shouldn't count as observed"): an `opinion` answer to a claim's own
// statement is not a `stated` piece; it is named in one limit of the `stated`
// heading, with its seqs; the claim does not become observed by it; and
// nothing else about the claim changes. (Replaces G15's test, which pinned the
// opinion answer as a `stated` piece.) Node environment: the synthetic record
// reads fixture files.
import { WILDFIRE_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { wildfireSynthetic } from "./fixtures.testkit";
import { claimObserved } from "./reach";
import { deriveClaimStates } from "./state";

const opinionTo = (base: readonly EvidenceEntry[], id: string, k = 1): EvidenceEntry[] => {
  const p = base.find((e) => e.kind === "statement" && e.response === null && e.statementId === id)!;
  const last = base.at(-1)!;
  return Array.from({ length: k }, (_, i) => ({ seq: last.seq + 1 + i, at: last.at + 1 + i, rung: last.rung, kind: "statement", statementId: id, posedSeq: p.seq, response: "opinion", assistance: "prompted-content", supportSeq: null }) as unknown as EvidenceEntry);
};
const pieces = (h: unknown): unknown[] => (h as { pieces: unknown[] }).pieces;
const limits = (h: unknown): unknown[] => (h as { limits: unknown[] }).limits;

describe("an opinion answer in the claims map (plan 012, G15b: the owner's ruling 10)", () => {
  it("is no `stated` piece; one limit names its seqs; nothing else about the claim changes", () => {
    const base = [...wildfireSynthetic()];
    const added = opinionTo(base, "ST-W-001", 2);
    const before = deriveClaimStates(base, WILDFIRE_CLAIM_MAP)!.claims.find((c) => c.id === "ST-W-001")!;
    const after = deriveClaimStates([...base, ...added], WILDFIRE_CLAIM_MAP)!.claims.find((c) => c.id === "ST-W-001")!;
    expect(pieces(after.stated)).toEqual(pieces(before.stated));
    expect(limits(before.stated)).toEqual([]);
    expect(limits(after.stated)).toEqual([
      {
        what: "opinion answers",
        reason: "Answers \"Can't test -- this statement is an opinion.\" to this statement (response opinion) stay in the record at these seqs and are not listed as pieces: by the owner's ruling 10 of 2026-12-04 they do not make the claim observed.",
        seqs: added.map((e) => e.seq),
      },
    ]);
    expect({ ...after, stated: null }).toEqual({ ...before, stated: null });
  });

  it("does not make a claim observed: a posed claim with no other evidence stays not observed", () => {
    const base = [...wildfireSynthetic()];
    const states = deriveClaimStates(base, WILDFIRE_CLAIM_MAP)!;
    const target = states.claims.find((c) => !claimObserved(c));
    expect(target, "the synthetic record has a claim not yet observed").toBeDefined();
    const last = base.at(-1)!;
    const posing = { seq: last.seq + 1, at: last.at + 1, rung: last.rung, kind: "statement", statementId: target!.id, presenter: "activity", words: "w", response: null, supportSeq: null } as unknown as EvidenceEntry;
    const withPosing = [...base, posing];
    const after = deriveClaimStates([...withPosing, ...opinionTo(withPosing, target!.id)], WILDFIRE_CLAIM_MAP)!.claims.find((c) => c.id === target!.id)!;
    expect(claimObserved(after)).toBe(false);
    expect(pieces(after.stated)).toEqual([]);
    expect(limits(after.stated)).toHaveLength(1);
  });
});

// Plan 020, unit WF5 (docs/completion/020-WF5.md, "The inspector fix"): engine/facts/saved.ts `wordingSeqOf` follows a
// claim card's form-only version ("Make this a Claim", "Still investigating") as evidence/saved.ts `wordingOf` does
// (plan 020 CL1). The bug unit WF4 measured (docs/completion/020-WF4.md, "A bug"; transcript M2b, "BUG CHECK"): after
// "Make this a Claim" the inspector's current idea showed `hasEvidenceFor: false` while the card showed the attached run.
// Only the inspector reads this fold (features/inspector/model.ts); no row, word or record is affected.
import { describe, expect, it } from "vitest";
import { claimEvidence } from "../../evidence/claims";
import { wordingOf } from "../../evidence/saved";
import { M2B, SCENARIOS, upTo } from "../wf5.testkit";
import { deriveSavedFacts, wordingSeqOf } from "./saved";

describe("WF5: the inspector's saved-runs facts follow a claim card's form-only versions", () => {
  it("after Make this a Claim, the current idea has the attached run as evidence for it, as the card shows", () => {
    const entries = upTo(M2B(), "make this a claim");
    expect(claimEvidence(entries, "claim-1").items.map((i) => i.stance)).toEqual(["supports"]);
    const current = deriveSavedFacts(entries).current!;
    expect(current.hasEvidenceFor).toBe(true);
    expect(current.hasEvidenceAgainst).toBe(false);
    // The wording is the card's first version: "Still investigating" and "Make this a Claim" changed only its form.
    expect(current.wording).toBe(entries.find((e) => e.kind === "thinking")!.seq);
  });

  it("wordingSeqOf equals evidence/saved.ts wordingOf for every thinking version of every WF5 scenario record", () => {
    let n = 0;
    for (const make of SCENARIOS) {
      const { entries } = make();
      for (const e of entries) {
        if (e.kind !== "thinking") continue;
        expect(wordingSeqOf(entries, e.seq), `seq ${e.seq}`).toBe(wordingOf(entries, e.seq));
        n++;
      }
    }
    expect(n).toBeGreaterThan(15);
  });
});

// Plan 023, unit EC7 (section 8, EC7 "Done when"; section 7): the facts member on the adapter the curriculum's tests
// use (curricula/evolution-readiness/attached.ts, D14), and the "er-fold" reading set's branches in claims/.
//  - the member passes `engineFreeFacts` and `simParts` (curricula/parts.ts) on attached.ts's adapter;
//  - the registry's own adapter names them since unit EC9 (before it: no facts, no starter vocabulary);
//  - CLAIMS_READINGS["er-fold"] exists, page-scoped, with no facts member (as the Lab's);
//  - claims/runs.ts `erPage` reads each closed run of a page with the fold's settings as its global values;
//    claims/experiences.ts and claims/state.ts take their "er-fold" branches (tested through `erPage` and the fold here:
//    they reach a record only through a curriculum whose claims member names "er-fold", which unit EC5 writes).
import { describe, expect, it } from "vitest";
import { CLAIMS_READINGS } from "../../../claims/curriculum";
import { erPage } from "../../../claims/runs";
import { erAttachedAdapter } from "../../../curricula/evolution-readiness/attached";
import { erStreamFiles, erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { engineFreeFacts, simParts } from "../../../curricula/parts";
import { SIMS } from "../../index";
import { erCurriculumMembers } from "../curriculum-members";
import { ER_STARTER_VOCABULARY } from "../starter-vocabulary";
import { erFacts } from "./index";
import { ER_SETTING_IDS } from "./settings";

describe("the facts member on attached.ts's adapter (plan 023 D14, unit EC7)", () => {
  it("curriculum-members.ts names the facts member and the starter vocabulary; attached.ts spreads them", () => {
    // Plan 023, unit EC9 (BG12; was `toEqual({ facts: erFacts, starterVocabulary: ER_STARTER_VOCABULARY })`): EC9 adds
    // `curriculum` and `scripts`; the two members of EC7 are unchanged.
    expect(erCurriculumMembers.facts).toBe(erFacts);
    expect(erCurriculumMembers.starterVocabulary).toBe(ER_STARTER_VOCABULARY);
    expect(Object.keys(erCurriculumMembers).sort()).toEqual(["curriculum", "facts", "scripts", "starterVocabulary"]);
    expect(erAttachedAdapter.facts).toBe(erFacts);
    expect(erAttachedAdapter.starterVocabulary).toBe(ER_STARTER_VOCABULARY);
  });

  it("passes simParts and engineFreeFacts", () => {
    const parts = simParts(erAttachedAdapter);
    expect(parts.facts).toBe(erFacts);
    expect(parts.starterVocabulary).toBe(ER_STARTER_VOCABULARY);
    expect(engineFreeFacts(erAttachedAdapter)).toEqual({ facts: erFacts, missing: null, why: null });
  });

  // Plan 023, unit EC9 (BG12; was "the registry's adapter does not name them until unit EC9 (D14)", asserting both
  // `toBeUndefined()`): section 6.3 edit 1 spreads them into the registry's adapter.
  it("the registry's adapter names them since unit EC9 (D14)", () => {
    expect(SIMS["evolution-readiness"]!.facts).toBe(erFacts);
    expect(SIMS["evolution-readiness"]!.starterVocabulary).toBe(ER_STARTER_VOCABULARY);
  });
});

describe('the "er-fold" reading set (plan 023 D6, unit EC7)', () => {
  it("exists, page-scoped, no zones, nothing fixed per page, no facts member", () => {
    expect(CLAIMS_READINGS["er-fold"]).toEqual({ zones: false, fixedPerPage: [], facts: null, pageScoped: true });
  });

  it("erPage: each closed run of a page, with the fold's settings as global values and the carried-to places", () => {
    for (const f of erStreamFiles()) {
      const entries = erStreamRecord(f.text, f.page, f.states);
      const runs = erPage(f.page, entries, new Map(entries.map((e) => [e.seq, e])));
      expect(runs.length, f.file).toBeGreaterThanOrEqual(1);
      for (const r of runs) {
        expect([...r.global.keys()]).toEqual([...ER_SETTING_IDS]);
        expect(r.ref.page).toBe(f.page);
        expect(r.ref.endedSeq).toBeGreaterThan(r.ref.startedSeq);
      }
    }
    const a2p7 = erStreamFiles().find((f) => f.file === "a2p7-six-young-two-wilted.jsonl")!;
    const entries = erStreamRecord(a2p7.text, a2p7.page);
    const [run] = erPage("a2p7", entries, new Map(entries.map((e) => [e.seq, e])));
    expect(run!.places.get("place")).toEqual(["[330,360]", "[330,60]"]);
    expect(run!.global.get("place")).toBe(2);
  });
});

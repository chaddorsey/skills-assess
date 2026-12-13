// Plan 030, unit U1 (docs/plans/2026-12-10-030-intro-triads-investigation.md B7, U1 "Done when": "capability table
// lists `introTriads` for every curriculum as absent"). K18 `introTriads` is a curriculum member (contracts
// CURRICULUM_MEMBERS, checked by curricula/parts.ts like every member). The capability table (capabilities.ts) has no
// row that reads it: no feature mounts for it at U1, and its pinned tables (capabilities.test.ts) are unchanged. So
// "the capability table lists it as absent" is read here as the members' own table, `curriculumParts`, which every
// capability row is decided from: for every curriculum, the member is absent (null), as `capabilitiesOf`'s `member()`
// would name it ("curriculum.introTriads"). The choice is recorded in docs/completion/030-U1-U8.md.
import { describe, expect, it } from "vitest";
import { CURRICULUM_MEMBERS, INTRO_TRIADS } from "@hazbot/contracts";
import { CURRICULA } from "./registry";
import { curriculumParts } from "./parts";
import { SIMS } from "../sims/index";

describe("plan 030 U1: K18 introTriads, a curriculum member", () => {
  it("is the last of CURRICULUM_MEMBERS", () => {
    expect(CURRICULUM_MEMBERS.at(-1)).toBe("introTriads");
  });

  // Plan 030, unit U11 (named edit of this unit's own test; was: absent on every curriculum, INTRO_TRIADS empty): flood's
  // curriculum holds the member. Plan 030 round 2 (named edit; was: its rows IF-1, IF-2, IF-3, all PROPOSED): the three
  // are WITHDRAWN in the authored file (docs/completion/030-R2.md), so the generated table, and flood's member, are empty.
  // Plan 030 round 3 (named edit; was: empty): the owner's R2-Q1 ("lift ... propose this row") gives IF-4, PROPOSED
  // (docs/completion/030-R3.md Q1).
  // Plan 030 round 4 (named edit; was: [IF-4]): IF-4 is WITHDRAWN (the owner: "still a pretty weak triad"); round 4's
  // IF-5 to IF-8, PROPOSED (docs/completion/030-R4.md Part 3).
  // Plan 030, "Owner's answers on round 4" (named edit; was: PROPOSED): IF-5 to IF-8 are APPROVED.
  it("is absent on every curriculum but flood's, whose member is present and holds round 4's IF-5 to IF-8 (APPROVED)", () => {
    const present = CURRICULA.filter((c) => curriculumParts(c)!.introTriads !== null).map((c) => c.id);
    // Plan 030 EP (named edit; was ["geo-flood-678"]): Evolution Readiness holds IE-1 to IE-3, CANDIDATE.
    // Plan 030 WP (named edit; was without wildfire): wildfire holds IW-6 (APPROVED, a2p3 only).
    expect(present).toEqual(["wildfire-830", "geo-flood-678", "evolution-readiness-000"]);
    const flood = CURRICULA.find((c) => c.id === "geo-flood-678")!;
    expect(flood.introTriads!.map((r) => [r.id, r.status, r.pages])).toEqual([["IF-5", "APPROVED", ["a1p7"]], ["IF-6", "APPROVED", ["a1p7"]], ["IF-7", "APPROVED", ["a1p7"]], ["IF-8", "APPROVED", ["a2p1"]]]);
    expect(INTRO_TRIADS.map((r) => r.id)).toEqual(["IF-5", "IF-6", "IF-7", "IF-8", "IE-1", "IE-2", "IE-3", "IW-6"]);
    const wildfire = CURRICULA.find((c) => c.id === "wildfire-830")!;
    expect(wildfire.introTriads!.map((r) => [r.id, r.status, r.pages])).toEqual([["IW-6", "APPROVED", ["a2p3"]]]);
  });

  it("every simulation's curriculum lists it as absent but flood's", () => {
    const absent = Object.values(SIMS)
      .filter((a) => a.curriculum !== undefined)
      .map((a) => [a.key, curriculumParts(a.curriculum, a)!.introTriads === null ? "curriculum.introTriads" : "present"]);
    expect(Object.fromEntries(absent)).toEqual({
      // Plan 030 WP (named edit; was "curriculum.introTriads").
      "wildfire-model": "present",
      "flooding-model": "present",
      "connected-bio-spaces": "curriculum.introTriads",
      lab: "curriculum.introTriads",
      // Plan 030 EP (named edit; was "curriculum.introTriads").
      "evolution-readiness": "present",
    });
  });
});

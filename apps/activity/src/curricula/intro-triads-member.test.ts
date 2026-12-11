// Plan 029, unit U1 (docs/plans/2026-12-10-029-intro-triads-investigation.md B7, U1 "Done when": "capability table
// lists `introTriads` for every curriculum as absent"). K18 `introTriads` is a curriculum member (contracts
// CURRICULUM_MEMBERS, checked by curricula/parts.ts like every member). The capability table (capabilities.ts) has no
// row that reads it: no feature mounts for it at U1, and its pinned tables (capabilities.test.ts) are unchanged. So
// "the capability table lists it as absent" is read here as the members' own table, `curriculumParts`, which every
// capability row is decided from: for every curriculum, the member is absent (null), as `capabilitiesOf`'s `member()`
// would name it ("curriculum.introTriads"). The choice is recorded in docs/completion/029-U1-U8.md.
import { describe, expect, it } from "vitest";
import { CURRICULUM_MEMBERS, INTRO_TRIADS } from "@hazbot/contracts";
import { CURRICULA } from "./registry";
import { curriculumParts } from "./parts";
import { SIMS } from "../sims/index";

describe("plan 029 U1: K18 introTriads, a curriculum member", () => {
  it("is the last of CURRICULUM_MEMBERS", () => {
    expect(CURRICULUM_MEMBERS.at(-1)).toBe("introTriads");
  });

  it("is absent on every curriculum", () => {
    const present = CURRICULA.filter((c) => curriculumParts(c)!.introTriads !== null).map((c) => c.id);
    expect(present).toEqual([]);
    expect(INTRO_TRIADS).toEqual([]);
  });

  it("every simulation's curriculum lists it as absent", () => {
    const absent = Object.values(SIMS)
      .filter((a) => a.curriculum !== undefined)
      .map((a) => [a.key, curriculumParts(a.curriculum, a)!.introTriads === null ? "curriculum.introTriads" : "present"]);
    expect(Object.fromEntries(absent)).toEqual({
      "wildfire-model": "curriculum.introTriads",
      "flooding-model": "curriculum.introTriads",
      "connected-bio-spaces": "curriculum.introTriads",
      lab: "curriculum.introTriads",
      "evolution-readiness": "curriculum.introTriads",
    });
  });
});

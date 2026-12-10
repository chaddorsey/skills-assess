// Plan 023, unit EC7 (S9; section 8, EC7 "Done when"): the starter vocabulary lists, as variables, exactly the setting
// ids facts/settings.ts exports (each tied to itself), and as outcomes exactly the outcome ids facts/verdicts.ts and
// facts/state-read.ts export.
import { FRAME_DIRECTIONS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { isStarterVocabulary } from "../../curricula/parts";
import { ER_SETTING_IDS } from "./facts/settings";
import { ER_STATE_OUTCOMES } from "./facts/state-read";
import { ER_VERDICT_OUTCOMES } from "./facts/verdicts";
import { ER_STARTER_VOCABULARY } from "./starter-vocabulary";

describe("the Evolution Readiness starter vocabulary (plan 023, unit EC7)", () => {
  it("variables: exactly the fold's setting ids, in its order, each its own setting", () => {
    expect(ER_STARTER_VOCABULARY.variables.map((v) => v.id)).toEqual([...ER_SETTING_IDS]);
    expect(ER_STARTER_VOCABULARY.variables.every((v) => v.setting === v.id)).toBe(true);
  });

  it("outcomes: exactly the outcome ids of the verdicts and of the state", () => {
    expect([...ER_STARTER_VOCABULARY.outcomes].sort()).toEqual([...new Set([...ER_VERDICT_OUTCOMES, ...ER_STATE_OUTCOMES])].sort());
    expect(new Set(ER_STARTER_VOCABULARY.outcomes).size).toBe(ER_STARTER_VOCABULARY.outcomes.length);
  });

  it("directions are wildfire's, and the whole passes the member's shape check", () => {
    expect(ER_STARTER_VOCABULARY.directions).toBe(FRAME_DIRECTIONS);
    expect(isStarterVocabulary(ER_STARTER_VOCABULARY)).toBe(true);
  });
});

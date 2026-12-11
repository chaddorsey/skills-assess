// Plan 019, unit A6: flood's facts member and wildfire's starter vocabulary name the functions and lists that were
// already there, unchanged; the features and the claims machinery read them through the member.
import { FRAME_DIRECTIONS, FRAME_OUTCOMES, FRAME_VARIABLES } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { factsOf } from "../claims/curriculum";
import { floodRunOpen } from "../features/flood-statement";
import { floodFacts } from "../sims/flooding-model/facts/index";
import { floodConsultedEvents } from "../sims/flooding-model/facts/consulted";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { deriveLiveReads } from "../sims/flooding-model/facts/seen-enough";
import { floodPausedPastPeak } from "../sims/flooding-model/paused-past-peak";
import { SIMS } from "../sims/index";
import { erFacts } from "../sims/evolution-readiness/facts/index"; // Plan 023, unit EC7 (named edit; no old line)
import { ER_STARTER_VOCABULARY } from "../sims/evolution-readiness/starter-vocabulary"; // Plan 023, unit EC7 (named edit; no old line)
import { erAttachedAdapter } from "./evolution-readiness/attached"; // Plan 023, unit EC7 (named edit; no old line)
import { simParts } from "./parts";

describe("the facts member (S8) and the starter vocabulary (S9)", () => {
  it("flood's adapter names flood's facts member, whose functions are flood's own", () => {
    expect(SIMS["flooding-model"]!.facts).toBe(floodFacts);
    expect(floodFacts.fold).toBe(deriveFloodFacts);
    expect(floodFacts.runOpen).toBe(floodRunOpen);
    expect(floodFacts.pausedPastPeak).toBe(floodPausedPastPeak);
    expect(floodFacts.seenEnough.liveReads).toBe(deriveLiveReads);
    expect(floodFacts.consulted).toBe(floodConsultedEvents);
  });

  it("flood and the Lab (since L4) have a facts member; wildfire, flood (since F1) and the Lab (since L4) a starter vocabulary; every adapter passes the members' checks", () => {
    const has = (m: "facts" | "starterVocabulary") => Object.keys(SIMS).filter((k) => SIMS[k]![m] !== undefined);
    // Plan 016, unit L4 (named by the orchestrator after L4's bail-out, 2026-12-07) (was: ["flooding-model"]).
    // Plan 019, unit F2b (named in F2's amendment; was ["flooding-model", "lab"]): wildfire's facts member.
    // Plan 023, unit EC9 (named edit, plan 023 section 7; was ["wildfire-model", "flooding-model", "lab"] for both):
    // section 6.3 edit 1 gives the Evolution Readiness adapter its facts member and starter vocabulary.
    expect(has("facts")).toEqual(["wildfire-model", "flooding-model", "evolution-readiness", "lab"]);
    // Plan 019 unit F1: changed by F1's named change, flood's starterVocabulary (plan 019 section 5, F1, Files:
    // "sims/flooding-model/adapter.ts (starterVocabulary ...)"; docs/completion/019-F1.md) (was: ["wildfire-model"]).
    // Plan 016, unit L4 (named by the orchestrator, 2026-12-07) (was: ["wildfire-model", "flooding-model"]).
    expect(has("starterVocabulary")).toEqual(["wildfire-model", "flooding-model", "evolution-readiness", "lab"]);
    for (const a of Object.values(SIMS)) expect(() => simParts(a)).not.toThrow();
  });

  // Plan 020, "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11, verbatim)" (unit
  // WF7, named edit; was "wraps the thinking frame's lists, unchanged", with the variables equal to FRAME_VARIABLES and
  // the outcomes `toBe(FRAME_OUTCOMES)`): the sheet's D-3 B leaves out wind direction and intensity.
  it("wildfire's starter vocabulary wraps the thinking frame's lists, less wind direction and intensity (WF7, D-3 B)", () => {
    const v = SIMS["wildfire-model"]!.starterVocabulary!;
    expect(v.variables.map((x) => x.id)).toEqual(FRAME_VARIABLES.filter((x) => x !== "wind-direction"));
    expect(v.variables.every((x) => x.setting === x.id)).toBe(true);
    expect(v.outcomes).toEqual(FRAME_OUTCOMES.filter((x) => x !== "intensity"));
    expect(v.directions).toBe(FRAME_DIRECTIONS);
  });

  it("the claims machinery's reading sets read with the same member: flood's, and none for wildfire or an unknown key", () => {
    expect(factsOf("flooding-model")).toBe(floodFacts);
    expect(factsOf("wildfire-model")).toBeNull();
    expect(factsOf("nope")).toBeNull();
  });

  // Plan 023, unit EC7 (named edit, plan 023 section 7; no old value: a test added). Evolution Readiness's facts member
  // and starter vocabulary are on the adapter the curriculum's tests use (curricula/evolution-readiness/attached.ts,
  // D14) and pass the members' checks; the registry's adapter names them only from unit EC9, so the lists above are
  // unchanged; no curriculum names its claims reading set until unit EC5, so `factsOf` is null for its key.
  it("Evolution Readiness: the attached adapter's facts member and starter vocabulary pass the checks; the registry's lists are unchanged until EC9", () => {
    expect(erAttachedAdapter.facts).toBe(erFacts);
    expect(erAttachedAdapter.starterVocabulary).toBe(ER_STARTER_VOCABULARY);
    expect(() => simParts(erAttachedAdapter)).not.toThrow();
    // Plan 023, unit EC9 (named edit; was `SIMS["evolution-readiness"]!.facts).toBeUndefined()`): the registry's
    // adapter names it since EC9. `factsOf` stays null: the "er-fold" reading set has no facts member (EC7).
    expect(SIMS["evolution-readiness"]!.facts).toBe(erFacts);
    expect(factsOf("evolution-readiness")).toBeNull();
  });
});

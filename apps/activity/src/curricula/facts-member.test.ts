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
    expect(has("facts")).toEqual(["wildfire-model", "flooding-model", "lab"]);
    // Plan 019 unit F1: changed by F1's named change, flood's starterVocabulary (plan 019 section 5, F1, Files:
    // "sims/flooding-model/adapter.ts (starterVocabulary ...)"; docs/completion/019-F1.md) (was: ["wildfire-model"]).
    // Plan 016, unit L4 (named by the orchestrator, 2026-12-07) (was: ["wildfire-model", "flooding-model"]).
    expect(has("starterVocabulary")).toEqual(["wildfire-model", "flooding-model", "lab"]);
    for (const a of Object.values(SIMS)) expect(() => simParts(a)).not.toThrow();
  });

  it("wildfire's starter vocabulary wraps the thinking frame's lists, unchanged", () => {
    const v = SIMS["wildfire-model"]!.starterVocabulary!;
    expect(v.variables.map((x) => x.id)).toEqual([...FRAME_VARIABLES]);
    expect(v.variables.every((x) => x.setting === x.id)).toBe(true);
    expect(v.outcomes).toBe(FRAME_OUTCOMES);
    expect(v.directions).toBe(FRAME_DIRECTIONS);
  });

  it("the claims machinery's reading sets read with the same member: flood's, and none for wildfire or an unknown key", () => {
    expect(factsOf("flooding-model")).toBe(floodFacts);
    expect(factsOf("wildfire-model")).toBeNull();
    expect(factsOf("nope")).toBeNull();
  });
});

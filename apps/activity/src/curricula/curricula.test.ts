// Plan 019, unit A2: the keyed tables that moved onto curriculum members agree with what they replaced.
//  - contracts' OPENINGS stays exported (contracts may not import the app's curricula, K4); each simulation's opening is
//    its curriculum's, and OPENINGS lists exactly those;
//  - the page order "Next page" follows is the wildfire curriculum's, Concord's own;
//  - the defaults profile (configuration, keyed by simulation; plan 019 section 4 item 1) names only known simulations;
//  - the Lab model names flood's curriculum, which reaches none of its pages.
import { describe, expect, it } from "vitest";
import { OPENINGS, WILDFIRE_AFFORDANCES, FLOOD_AFFORDANCES } from "@hazbot/contracts";
import { SIMS } from "../sims/index";
import { DEFAULTS_PROFILE } from "../defaults";
import { curriculumFor, curriculumOf } from "./index";
import { statementCurriculum } from "../features/statement-mount";

describe("the curricula against the tables they replaced", () => {
  it("OPENINGS lists exactly the openings of the curricula that reach each simulation", () => {
    const fromCurricula = Object.fromEntries(Object.entries(SIMS).flatMap(([key, a]) => (curriculumFor(a)?.opening ? [[key, curriculumFor(a)!.opening]] : [])));
    expect(fromCurricula).toEqual(OPENINGS);
    for (const key of Object.keys(OPENINGS)) expect(curriculumOf(key)!.opening).toBe(OPENINGS[key]);
  });

  it("the affordance tables are the curricula's", () => {
    expect(curriculumOf("wildfire-model")!.claims!.affordances).toBe(WILDFIRE_AFFORDANCES);
    expect(curriculumOf("flooding-model")!.claims!.affordances).toBe(FLOOD_AFFORDANCES);
    expect(curriculumOf("connected-bio-spaces")!.claims).toBeUndefined();
  });

  it("only wildfire's curriculum has a page order, Concord's a2p3, a2p4, a2p5", () => {
    expect(curriculumOf("wildfire-model")!.pageOrder).toEqual(["a2p3", "a2p4", "a2p5"]);
    for (const key of ["flooding-model", "connected-bio-spaces"]) expect(curriculumOf(key)!.pageOrder).toBeUndefined();
  });

  it("the Lab model's curriculum (flood's) reaches none of its pages; an unknown key has none", () => {
    expect(SIMS["lab"]!.curriculum!.id).toBe("geo-flood-678");
    expect(curriculumOf("lab")).toBeNull();
    expect(curriculumOf("nope")).toBeNull();
  });

  // Plan 019, unit A4: the statements=1 card's rule, by members (a key alone resolves through the registry).
  it("the statements=1 card can mount on flood only: wildfire has an engine; Connected Bio and the Lab model no statements for their pages", () => {
    expect(Object.fromEntries(Object.keys(SIMS).map((k) => [k, statementCurriculum({ key: k })?.id ?? null]))).toEqual({
      "wildfire-model": null,
      "flooding-model": "geo-flood-678",
      "connected-bio-spaces": null,
      lab: null,
    });
  });

  it("every simulation the defaults profile names is in the registry", () => {
    for (const key of Object.keys(DEFAULTS_PROFILE)) expect(Object.keys(SIMS)).toContain(key);
  });
});

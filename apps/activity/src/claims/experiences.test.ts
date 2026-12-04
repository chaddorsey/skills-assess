// Plan 012, unit G7: each experience the record can show has a test on a
// fixture (literal pieces: page, seqs, run, detail, assistance); every other
// experience is listed as not observable with its reason and what would make it
// detectable. The fixtures are ./load.testkit.ts's (committed files).
import {
  FLOOD_CLAIM_MAP,
  WILDFIRE_CLAIM_MAP,
  type ClaimMapSim,
  type ExperienceFact,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { EXPERIENCE_READER_IDS, WOULD_BE_DETECTABLE_BY, deriveExperiences } from "./experiences";
import { loadedFixtures } from "./load.testkit";

const mapOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP);
function fact(fixture: string, id: string): ExperienceFact {
  const f = loadedFixtures().find((x) => x.name === fixture)!;
  const x = deriveExperiences(f.entries(), mapOf(f.sim))!;
  return [...x.experiences, ...x.skills].find((e) => e.id === id)!;
}
// [page, seqs, run, detail, assistance] per piece.
function pieces(fixture: string, id: string): unknown[] {
  const e = fact(fixture, id);
  if (!e.observable) throw new Error(`${id} is not observable: ${e.reason}`);
  return e.pieces.map((p) => [p.page, p.seqs, p.run, p.detail, p.assistance]);
}

const W = "claims-wildfire-synthetic";
const F = "claims-flood-synthetic";

describe("wildfire: each detectable experience on a fixture", () => {
  it("EXP-W-ran: every completed run of every page", () => {
    expect(pieces(W, "EXP-W-ran")).toEqual([
      ["a2p3", [19, 20], 1, [], "unaided"],
      ["a2p3", [28, 29], 2, [], "unaided"],
      ["a2p3", [32, 33], 3, [], "unaided"],
      ["a2p5", [45, 46], 1, [], "unaided"],
      ["a4p4", [58, 61], 1, [], "unaided"],
      ["a4p4", [64, 67], 2, [], "unaided"],
      ["a4p4", [70, 71], 3, [], "unaided"],
      ["a4p4", [74, 77], 4, [], "unaided"],
    ]);
  });
  it("EXP-W-predicted-before-run: the framed version saved before the first run (and none in a record that never framed one)", () => {
    expect(pieces("wildfire-engine-fair-test-drought", "EXP-W-predicted-before-run")).toEqual([["a2p3", [3], null, [], "unaided"]]);
    expect(pieces("wildfire-engine-ran-defaults", "EXP-W-predicted-before-run")).toEqual([]);
  });
  it("EXP-W-compared-zones: a run whose zones differ, with the settings", () => {
    expect(pieces("wildfire-engine-confounded", "EXP-W-compared-zones")).toEqual([["a2p3", [13, 14], 1, ["vegetation", "drought"], "unaided"]]);
  });
  it("EXP-W-compared-runs: a run that differs from the one before it", () => {
    expect(pieces("wildfire-engine-explore-then-control", "EXP-W-compared-runs")).toEqual([
      ["a2p3", [18, 19], 2, ["drought", "wind-speed", "wind-direction", "vegetation"], "unaided"],
      ["a2p3", [30, 31], 3, ["drought", "wind-speed", "vegetation"], "unaided"],
      ["a2p3", [40, 41], 4, ["drought"], "unaided"],
    ]);
  });
  it("EXP-W-fair-test: one setting changed, between zones or from the previous run, on any page", () => {
    expect(pieces("wildfire-engine-explore-then-control", "EXP-W-fair-test")).toEqual([
      ["a2p3", [30, 31], 3, ["drought", "between zones"], "unaided"],
      ["a2p3", [40, 41], 4, ["drought", "between zones"], "unaided"],
      ["a2p3", [40, 41], 4, ["drought", "from the previous run"], "unaided"],
    ]);
    expect(pieces("wildfire-engine-confounded", "EXP-W-fair-test")).toEqual([]);
  });
  it("EXP-W-repeated-setup", () => {
    expect(pieces("wildfire-engine-repeat-x3", "EXP-W-repeated-setup")).toEqual([
      ["a2p3", [14, 15], 2, [], "unaided"],
      ["a2p3", [18, 19], 3, [], "unaided"],
    ]);
  });
  it("EXP-W-opened-graph: after a run, saying who opened it, with that entry's assistance", () => {
    expect(pieces("wildfire-engine-revised-after-run", "EXP-W-opened-graph")).toEqual([["a2p3", [14, 16], 1, ["opened by student"], "cued"]]);
    expect(pieces("wildfire-engine-fair-test-drought", "EXP-W-opened-graph")).toEqual([["a2p3", [14, 23], 1, ["opened by hazbot"], "revealed"]]);
  });
  it("EXP-W-changed-wind", () => {
    expect(pieces("wildfire-engine-explore-then-control", "EXP-W-changed-wind")).toEqual([
      ["a2p3", [15], null, ["speed"], "unaided"],
      ["a2p3", [16], null, ["direction"], "unaided"],
      ["a2p3", [28], null, ["speed"], "unaided"],
    ]);
  });
  it("EXP-W-used-fireline and EXP-W-used-helitack: each move, with the run it was made in", () => {
    expect(pieces(W, "EXP-W-used-fireline")).toEqual([
      ["a4p4", [59], 1, [], "unaided"],
      ["a4p4", [65], 2, [], "unaided"],
      ["a4p4", [75], 4, [], "unaided"],
    ]);
    expect(pieces(W, "EXP-W-used-helitack")).toEqual([
      ["a4p4", [60], 1, [], "unaided"],
      ["a4p4", [66], 2, [], "unaided"],
      ["a4p4", [76], 4, [], "unaided"],
    ]);
  });
  it("EXP-W-saw-town-reached: runs on a page with towns drawn; a town the page does not draw is left out", () => {
    expect(pieces(W, "EXP-W-saw-town-reached")).toEqual([
      ["a4p4", [58, 61], 1, ["Skyview"], "unaided"],
      ["a4p4", [64, 67], 2, ["Skyview"], "unaided"],
      ["a4p4", [70, 71], 3, ["Skyview"], "unaided"],
      ["a4p4", [74, 77], 4, ["Skyview"], "unaided"],
    ]);
  });
  it("EXP-W-answered-opening and EXP-W-sign-picked", () => {
    expect(pieces(W, "EXP-W-answered-opening")).toEqual([["a2p3", [4], null, [], "prompted-neutral"]]);
    expect(pieces(W, "EXP-W-sign-picked")).toEqual([["a2p3", [39], null, ["chick"], "unaided"]]);
  });
});

describe("flood: each detectable experience on a fixture", () => {
  it("EXP-F-ran", () => {
    expect(pieces("flood-facts-synthetic-a2p1-exact-repeat", "EXP-F-ran")).toEqual([
      ["a2p1", [3, 4], 1, [], "unaided"],
      ["a2p1", [6, 9], 2, [], "unaided"],
      ["a2p1", [13, 14], 3, [], "unaided"],
    ]);
  });
  it("EXP-F-changed-one-setting: per page, against the previous completed run", () => {
    expect(pieces(F, "EXP-F-changed-one-setting")).toEqual([
      ["a3p4", [10, 11], 2, ["starting-water-level"], "unaided"],
      ["a5p4", [21, 22], 2, ["rain-amount"], "unaided"],
      ["a4p5", [35, 38], 2, ["levees"], "unaided"],
      ["a4p5", [42, 43], 3, ["levees"], "unaided"],
    ]);
  });
  it("EXP-F-repeated-setup", () => {
    expect(pieces("flood-facts-synthetic-a2p1-exact-repeat", "EXP-F-repeated-setup")).toEqual([
      ["a2p1", [6, 9], 2, [], "unaided"],
      ["a2p1", [13, 14], 3, [], "unaided"],
    ]);
  });
  it("EXP-F-opened-graph, EXP-F-opened-gauge, EXP-F-opened-map-layer (each with the limit of what is on screen at load)", () => {
    expect(pieces("flood-facts-synthetic-a2p6-prescribed-water-levels", "EXP-F-opened-graph")).toEqual([["a2p6", [11], null, [], "unaided"]]);
    expect(pieces("flood-facts-synthetic-a2p6-prescribed-water-levels", "EXP-F-opened-gauge")).toEqual([
      ["a2p6", [6], null, ["gauge1"], "unaided"],
      ["a2p6", [7], null, ["gauge2"], "unaided"],
      ["a2p6", [17], null, ["gauge1"], "unaided"],
    ]);
    expect(pieces("flood-facts-synthetic-a2p6-prescribed-water-levels", "EXP-F-opened-map-layer")).toEqual([["a2p6", [12], null, ["topo"], "unaided"]]);
    for (const id of ["EXP-F-opened-graph", "EXP-F-opened-gauge", "EXP-F-opened-map-layer"]) {
      const e = fact(F, id);
      expect(e.observable && e.limits.length).toBe(1);
    }
  });
  it("EXP-F-moved-time-slider: the captured a1p7 record's two slider moves", () => {
    expect(pieces("flood-facts-captured-a1p7-two-runs", "EXP-F-moved-time-slider")).toEqual([
      ["a1p7", [9], null, [], "unaided"],
      ["a1p7", [10], null, [], "unaided"],
    ]);
  });
  it("EXP-F-placed-levee: a levee placed mid-run (run 2) and one placed between runs", () => {
    expect(pieces("flood-facts-synthetic-a4p5-levee-mid-run", "EXP-F-placed-levee")).toEqual([
      ["a4p5", [9], 2, [], "unaided"],
      ["a4p5", [14], null, [], "unaided"],
    ]);
  });
  it("EXP-F-answered-opening: an answer written before any page (page null)", () => {
    expect(pieces(F, "EXP-F-answered-opening")).toEqual([[null, [3], null, [], "prompted-neutral"]]);
  });
});

describe("the experiences the record cannot show", () => {
  const NOT = {
    "wildfire-model": ["EXP-W-saw-fire-cross-fireline", "EXP-W-saw-burn-index", "EXP-W-surprising-outcome", "SK-W-graph-slope"],
    "flooding-model": [
      "EXP-F-predicted-then-ran",
      "EXP-F-saw-flood-after-rain",
      "EXP-F-saw-other-bank-worse",
      "EXP-F-compared-given-picture",
      "EXP-F-met-flood-diamond",
      "EXP-F-saw-levees-not-keep-dry",
      "EXP-F-surprising-outcome",
    ],
  } as const;
  for (const sim of ["wildfire-model", "flooding-model"] as const) {
    it(`${sim}: exactly these, each with a reason and what would make it detectable, on every fixture`, () => {
      for (const f of loadedFixtures().filter((x) => x.sim === sim)) {
        const x = deriveExperiences(f.entries(), mapOf(sim))!;
        const not = [...x.experiences, ...x.skills].filter((e) => !e.observable);
        expect(not.map((e) => e.id)).toEqual(NOT[sim]);
        for (const e of not) {
          if (e.observable) continue;
          expect(e.reason.length).toBeGreaterThan(40);
          expect(e.wouldBeDetectableBy).toBe(WOULD_BE_DETECTABLE_BY[e.id]);
        }
      }
    });
  }
  it("every experience G4 marks `today` has a reader; every `never` has none; the one `after` (F7) is explained", () => {
    for (const m of [WILDFIRE_CLAIM_MAP, FLOOD_CLAIM_MAP]) {
      for (const e of [...m.experiences, ...m.skills]) {
        if (e.detectable === "today") expect(EXPERIENCE_READER_IDS, e.id).toContain(e.id);
        else expect(EXPERIENCE_READER_IDS, e.id).not.toContain(e.id);
      }
    }
    expect([...WILDFIRE_CLAIM_MAP.experiences, ...FLOOD_CLAIM_MAP.experiences].filter((e) => e.detectable === "after").map((e) => [e.id, e.after?.unit])).toEqual([
      ["EXP-F-saw-flood-after-rain", "F7"],
    ]);
    const f = fact(F, "EXP-F-saw-flood-after-rain");
    expect(f.observable).toBe(false);
    if (!f.observable) expect(f.reason).toMatch(/Plan 011 F7 is in this branch/);
  });
});

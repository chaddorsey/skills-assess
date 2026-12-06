// Plan 012, units G6 and G7: literal expected states for fixtures of both
// simulations. Checked three ways, on the pattern of engine/facts/fixtures.test.ts
// and flood's facts/fixtures.test.ts:
//  1. the two synthetic records on disk (fixtures/claims-map/*.jsonl) are
//     byte-identical to what ./fixtures.testkit.ts builds;
//  2. for every fixture of ./load.testkit.ts, the claim states and the
//     experiences equal the committed fixtures/claims-map/<name>.expected.json
//     exactly;
//  3. hand-written assertions on what the fixtures exist to show (one or more
//     per simulation), below and in experiences.test.ts.
// HAZBOT_WRITE_FIXTURES=1 rewrites (1) and (2) instead of checking them.
import { readFileSync, writeFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, WILDFIRE_CLAIM_MAP, type ClaimEvidenceState, type ClaimEvidenceStates, type ClaimMapSim } from "@hazbot/contracts";
import { beforeAll, describe, expect, it } from "vitest";
import { parseJsonl } from "../evidence/export";
import { deriveExperiences } from "./experiences";
import { SYNTHETIC, jsonlOfEntries } from "./fixtures.testkit";
import { CLAIMS_DIR, loadedFixtures } from "./load.testkit";
import { deriveClaimStates } from "./state";

const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";
const mapOf = (sim: ClaimMapSim) => (sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP);
const expectedOf = (name: string) => new URL(`${name}.expected.json`, CLAIMS_DIR);

describe("the synthetic records", () => {
  for (const [name, { build }] of Object.entries(SYNTHETIC)) {
    it(`${name}.jsonl on disk is exactly what the builder builds, and reads back through parseJsonl`, () => {
      const built = jsonlOfEntries(build());
      const file = new URL(`${name}.jsonl`, CLAIMS_DIR);
      if (WRITE) writeFileSync(file, built);
      expect(readFileSync(file, "utf8")).toBe(built);
      expect(parseJsonl(built).length).toBe(build().length);
    });
  }
});

describe("claim states and experiences equal the committed expected files", () => {
  const all = loadedFixtures();
  // 11 wildfire since the merge of saved-runs added engine/saved-and-attached.jsonl (docs/completion/MERGE-005-012.md).
  it("cover both simulations: 11 wildfire records, 8 flood records", () => {
    expect(all.filter((f) => f.sim === "wildfire-model")).toHaveLength(11);
    expect(all.filter((f) => f.sim === "flooding-model")).toHaveLength(8);
  });
  for (const f of all) {
    it(f.name, () => {
      const entries = f.entries();
      const got = { claims: deriveClaimStates(entries, mapOf(f.sim)), experiences: deriveExperiences(entries, mapOf(f.sim)) };
      const text = JSON.stringify(got, null, 2) + "\n";
      expect(JSON.parse(text)).toEqual(got);
      if (WRITE) writeFileSync(expectedOf(f.name), text);
      expect(readFileSync(expectedOf(f.name), "utf8")).toBe(text);
    });
  }
});

const fixture = (name: string) => loadedFixtures().find((f) => f.name === name)!;
const statesOf = (name: string): ClaimEvidenceStates => {
  const f = fixture(name);
  return deriveClaimStates(f.entries(), mapOf(f.sim))!;
};
const claim = (s: ClaimEvidenceStates, id: string): ClaimEvidenceState => s.claims.find((c) => c.id === id)!;

describe("hand-written: wildfire, the engine's fair test of drought on a2p3", () => {
  let s: ClaimEvidenceStates;
  beforeAll(() => {
    s = statesOf("wildfire-engine-fair-test-drought");
  });
  it("reads one page and lists one state per claim record, in the map's order", () => {
    expect(s.sim).toBe("wildfire-model");
    expect(s.pages).toEqual(["a2p3"]);
    expect(s.claims.map((c) => c.id)).toEqual(WILDFIRE_CLAIM_MAP.claims.map((c) => c.id));
  });
  it("ST-W-001: Mild against Medium drought IS one of its revealing comparisons (any two drought levels, the owner's ruling of 2026-12-03); its framed prediction is predicted", () => {
    const c = claim(s, "ST-W-001");
    // G3 (reveal-wildfire.json ST-W-001), amended 2026-12-03 (plan 012 G10b, the owner: "Go with your
    // recommendations on 1-6 above.", reading 3): compare [["No Drought"], ["Mild Drought"], ["Medium Drought"],
    // ["Severe Drought"]], anyTwo. Before: [["No Drought"], ["Mild Drought", "Medium Drought", "Severe Drought"]],
    // which put both of the engine's fair-test zones (Mild and Medium) in one group and gave no piece.
    expect(c.produced).toEqual({
      derivable: true,
      pieces: [
        {
          kind: "zones",
          via: null,
          run: { page: "a2p3", run: 1, startedSeq: 13, endedSeq: 14, assistance: "unaided", supportSeq: null },
          zones: [0, 1],
          differsOn: [{ id: "drought", from: "Mild Drought", to: "Medium Drought" }],
        },
      ],
      limits: [],
    });
    expect(c.predicted).toEqual({
      derivable: true,
      pieces: [{ source: "thinking-frame", page: "a2p3", seq: 3, box: "think", frame: { variable: "drought", outcome: "spread", direction: "increase" }, assistance: "unaided", supportSeq: null }],
      limits: [],
    });
    expect(c.stated).toEqual({ derivable: true, pieces: [], limits: [] });
  });
  it("a claim the model cannot show has no produced or consulted heading, with the reason", () => {
    const c = claim(s, "ST-W-038");
    expect(c.produced.derivable).toBe(false);
    expect(c.consulted.derivable).toBe(false);
    expect(c.predicted).toEqual({ derivable: true, pieces: [], limits: [] });
  });
});

describe("hand-written: wildfire, the synthetic record (a2p3, a2p5, a4p4)", () => {
  let s: ClaimEvidenceStates;
  beforeAll(() => {
    s = statesOf("claims-wildfire-synthetic");
  });
  it("ST-W-006: both pairs of a calm run and a 20 mph run are kept (a repeat is not merged into one piece)", () => {
    const c = claim(s, "ST-W-006");
    if (!c.produced.derivable) throw new Error("not derivable");
    expect(c.produced.pieces.map((p) => (p.kind === "runs" ? [p.runs[0].run, p.runs[1].run, p.zones, p.differsOn] : null))).toEqual([
      [1, 2, [0, 1], [{ id: "wind-speed", from: 0, to: 20 }]],
      [1, 3, [0, 1], [{ id: "wind-speed", from: 0, to: 20 }]],
    ]);
    expect(c.stated).toMatchObject({ derivable: true, pieces: [{ page: "a2p3", response: "agree", citedRuns: [1, 2], assistance: "prompted-content" }] });
    expect(c.predicted).toMatchObject({ derivable: true, pieces: [{ source: "thinking-frame", frame: { variable: "wind-speed", outcome: "burned-area" } }] });
  });
  it("ST-W-011 and its rivals: the spark at the top against the bottom of the mountain, in one run on a2p5; rivals via ST-W-011", () => {
    const own = claim(s, "ST-W-011");
    const rival = claim(s, "ST-W-003");
    if (!own.produced.derivable || !rival.produced.derivable) throw new Error("not derivable");
    expect(own.produced.pieces).toEqual([
      {
        kind: "zones",
        via: null,
        run: { page: "a2p5", run: 1, startedSeq: 45, endedSeq: 46, assistance: "unaided", supportSeq: null },
        zones: [0, 1],
        differsOn: [{ id: "spark-position", from: "top", to: "bottom" }],
      },
    ]);
    expect(rival.produced.pieces).toEqual([{ ...own.produced.pieces[0], via: "ST-W-011" }]);
    expect(rival.stated).toMatchObject({ derivable: true, pieces: [{ page: "a2p5", response: "disagree", citedRuns: [1], assistance: "unaided" }] });
  });
  it("the graph Hazbot opened on a2p5 is not consulted; the student's on a2p3 is", () => {
    const c = claim(s, "ST-W-011");
    expect(c.consulted).toMatchObject({ derivable: true, pieces: [{ page: "a2p3", display: "graph", seq: 23, followsRun: 1, assistance: "unaided" }] });
  });
  it("ST-W-041: fire line and drop both moved between two runs of one set-up; ST-W-039 within each run that used them; ST-W-036 not derivable", () => {
    const moved = claim(s, "ST-W-041");
    expect(moved.produced).toMatchObject({
      derivable: true,
      pieces: [
        {
          kind: "runs",
          runs: [{ page: "a4p4", run: 1 }, { page: "a4p4", run: 2 }],
          differsOn: [
            { id: "fireline-button", from: "used", to: "used at another place" },
            { id: "helitack-button", from: "used", to: "used at another place" },
          ],
        },
      ],
    });
    const within = claim(s, "ST-W-039");
    expect(within.produced.derivable && within.produced.pieces.map((p) => (p.kind === "within-run" ? [p.run.run, p.tools] : null))).toEqual([
      [1, ["fireline-button", "helitack-button"]],
      [2, ["fireline-button", "helitack-button"]],
      [4, ["fireline-button", "helitack-button"]],
    ]);
    const timing = claim(s, "ST-W-036");
    expect(timing.produced.derivable === false && timing.produced.reasons.map((r) => r.what)).toEqual([
      "fireline-button just-after-start",
      "fireline-button later-in-fire",
      "helitack-button just-after-start",
      "helitack-button later-in-fire",
    ]);
  });
  it("ST-W-044: Medium drought without and with both tools is one piece (its tool factor differs; drought held)", () => {
    expect(claim(s, "ST-W-044").produced).toMatchObject({
      derivable: true,
      pieces: [{ kind: "runs", runs: [{ run: 3 }, { run: 4 }], zones: [0, 1, 2], differsOn: [{ id: "fireline-button", from: "not used", to: "used" }, { id: "helitack-button", from: "not used", to: "used" }] }],
    });
  });
});

describe("hand-written: flood, the synthetic record (a3p4, a5p4, a4p5)", () => {
  let s: ClaimEvidenceStates;
  beforeAll(() => {
    s = statesOf("claims-flood-synthetic");
  });
  it("ST-F-027 (present against future): one separate-page piece per run, never a pair across pages", () => {
    const c = claim(s, "ST-F-027");
    if (!c.produced.derivable) throw new Error("not derivable");
    expect(c.produced.pieces.every((p) => p.kind === "separate-page-run")).toBe(true);
    expect(c.produced.pieces.map((p) => (p.kind === "separate-page-run" ? [p.run.page, p.run.run, p.values] : null))).toEqual([
      ["a3p4", 1, [{ id: "time-period", value: "present" }]],
      ["a5p4", 1, [{ id: "time-period", value: "future" }]],
      ["a4p5", 1, [{ id: "time-period", value: "present" }]],
      ["a4p5", 2, [{ id: "time-period", value: "present" }]],
      ["a4p5", 3, [{ id: "time-period", value: "present" }]],
    ]);
    // Plan 015 015-F1 (f5): each piece names its arm; both arms (present, future) are seen, so the pieces are listed.
    expect(c.produced.pieces.map((p) => (p.kind === "separate-page-run" ? p.arm : null))).toEqual(["present", "future", "present", "present", "present"]);
    expect(c.produced.limits.map((l) => l.what)).toEqual(["time period"]);
    expect(c.stated).toMatchObject({ derivable: true, pieces: [{ page: "a5p4", response: "agree", citedRuns: [1], assistance: "unaided" }] });
  });
  it("ST-F-019: no levee against a levee placed mid-run, and against one placed before Start; ST-F-021 the levee moved", () => {
    expect(claim(s, "ST-F-019").produced).toMatchObject({
      derivable: true,
      pieces: [
        { kind: "runs", runs: [{ page: "a4p5", run: 1 }, { page: "a4p5", run: 2 }], zones: [], differsOn: [{ id: "levees", from: "none", to: "placed" }] },
        { kind: "runs", runs: [{ page: "a4p5", run: 1 }, { page: "a4p5", run: 3 }], zones: [], differsOn: [{ id: "levees", from: "none", to: "placed" }] },
      ],
    });
    expect(claim(s, "ST-F-021").produced).toMatchObject({
      derivable: true,
      pieces: [{ kind: "runs", runs: [{ run: 2 }, { run: 3 }], differsOn: [{ id: "levees", from: "placed", to: "placed at another place" }] }],
    });
  });
  // Plan 015 015-F1 (f6, 2026-12-05): until then produced was not derivable ("levees placed on one bank"). The levee
  // run 2 places mid-run (0.39, 0.45) is segment 24 of the present map, on one bank (flood-levee-banks.ts); run 3's
  // (0.61, 0.52) is no segment's cell, so its bank is not known and it is named in a limit.
  it("ST-F-020 and ST-F-023 (levees on one bank): no levee against run 2's levee on one bank is a piece; run 3's levee is of no known bank", () => {
    for (const id of ["ST-F-020", "ST-F-023"]) {
      expect(claim(s, id).produced).toMatchObject({
        derivable: true,
        pieces: [{ kind: "runs", runs: [{ page: "a4p5", run: 1 }, { page: "a4p5", run: 2 }], differsOn: [{ id: "levees", from: "none", to: "placed on one bank" }] }],
        limits: [{ what: "levee bank not known", seqs: [42] }],
      });
    }
  });
  it("ST-F-014: the wonder is both predicted and stated; consulted lists the permeability layer with its limit", () => {
    const c = claim(s, "ST-F-014");
    expect(c.predicted).toMatchObject({ derivable: true, pieces: [{ source: "wonder", page: "a3p4", frame: null, assistance: "prompted-content" }] });
    expect(c.stated).toMatchObject({ derivable: true, pieces: [{ page: "a3p4", response: "wonder", citedRuns: [] }] });
    expect(c.consulted).toMatchObject({
      derivable: true,
      pieces: [{ page: "a3p4", display: "maps", which: "permeability", followsRun: 1 }, { page: "a5p4", display: "graph", which: null, followsRun: 1 }],
    });
  });
  it("ST-F-004 reads only the map: consulted is not derivable, never an empty list", () => {
    expect(claim(s, "ST-F-004").consulted).toMatchObject({ derivable: false, reasons: [{ what: "display map" }] });
  });
  it("the free-text thinking on a5p4 is named as a limit of predicted, with its seq", () => {
    const c = claim(s, "ST-F-001");
    expect(c.predicted.derivable && c.predicted.limits.map((l) => [l.what, l.seqs.length])).toEqual([["free text", 1]]);
  });
});

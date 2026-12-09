// Plan 012, unit G6: how G3's reveal conditions are read over runs
// (./reveal.ts), on small records built here through the app's own record.
import { FLOOD_CLAIM_MAP, FLOOD_LEVEE_BANKS, WILDFIRE_CLAIM_MAP, type ClaimEvidenceStates, type ClaimRunPiece, type ClaimMapSim, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { RESULTS, SPARK_A, SPARK_B, Session, endPayload, startPayload, type Zone } from "../../../../fixtures/wildfire-model/engine/generate";
import { SyntheticStream } from "../sims/flooding-model/facts-fixtures.testkit";
import { floodRecord } from "./fixtures.testkit";
import { loadedFixtures } from "./load.testkit";
import { deriveClaimStates } from "./state";

const produced = (s: ClaimEvidenceStates, id: string): readonly ClaimRunPiece[] => {
  const h = s.claims.find((c) => c.id === id)!.produced;
  if (!h.derivable) throw new Error(`${id}: not derivable`);
  return h.pieces;
};
const plains = (drought: string): Zone => ["Plains", "Shrub", drought];
const shrub3 = (drought: string): Zone[] => [
  ["Mountains", "Shrub", drought],
  ["Foothills", "Shrub", drought],
  ["Plains", "Shrub", drought],
];
const run = (s: Session, start: Parameters<typeof startPayload>[0], during: () => void = () => {}, zones = 2) => {
  s.ev("SimulationStarted", startPayload(start));
  during();
  s.ev("SimulationEnded", endPayload(Array.from({ length: zones }, () => RESULTS.FLAT_1)));
  s.ev("SimulationRestarted");
};
const SPARKS3 = [
  { x: 0.4, y: 0.5, zoneIdx: 0, tpi: [1, 1, 1] },
  { x: 0.42, y: 0.5, zoneIdx: 1, tpi: [1, 1, 1] },
  { x: 0.44, y: 0.5, zoneIdx: 2, tpi: [1, 1, 1] },
];
const line = (s: Session) => s.ev("FireLineAdded", { x1: 0.3, y1: 0.3, elevation1: 1, x2: 0.3, y2: 0.5, elevation2: 1 });
const lineAt = (s: Session, x: number) => s.ev("FireLineAdded", { x1: x, y1: 0.3, elevation1: 1, x2: x, y2: 0.5, elevation2: 1 });
const drop = (s: Session) => s.ev("Helitack", { x: 0.35, y: 0.4, elevation: 1 });
const pairs = (st: ClaimEvidenceStates, id: string) => produced(st, id).map((p) => (p.kind === "runs" ? [p.runs.map((r) => r.run), p.differsOn, p.via] : p.kind));

describe("a pair is listed only when it differs in exactly one factor of the design", () => {
  it("two runs that change wind AND drought together are no piece of ST-W-010's two-by-two, nor of ST-W-006 or ST-W-001", () => {
    const s = new Session("reveal-two-factors", "a2p3");
    run(s, { zones: [plains("No Drought"), plains("No Drought")], sparks: [SPARK_A, SPARK_B], mph: 0 });
    run(s, { zones: [plains("Mild Drought"), plains("Mild Drought")], sparks: [SPARK_A, SPARK_B], mph: 20 });
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    for (const id of ["ST-W-010", "ST-W-027", "ST-W-006", "ST-W-001"]) expect(produced(st, id), id).toEqual([]);
  });
  it("a third run that changes only the wind makes one piece of ST-W-010 (wind differs, drought held in its arm)", () => {
    const s = new Session("reveal-one-factor", "a2p3");
    run(s, { zones: [plains("Mild Drought"), plains("Mild Drought")], sparks: [SPARK_A, SPARK_B], mph: 0 });
    run(s, { zones: [plains("Mild Drought"), plains("Mild Drought")], sparks: [SPARK_A, SPARK_B], mph: 20 });
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    expect(produced(st, "ST-W-010").map((p) => (p.kind === "runs" ? [p.runs.map((r) => r.run), p.zones, p.differsOn] : p.kind))).toEqual([
      [[1, 2], [0, 1], [{ id: "wind-speed", from: 0, to: 20 }]],
    ]);
  });
});

describe("holds", () => {
  it("a hold with several values (ST-W-050: Medium or Severe drought) must be the same value in both runs", () => {
    const s = new Session("reveal-hold-values", "a4p4");
    const a4p4 = (drought: string, mph: number) => ({ zones: shrub3(drought), sparks: SPARKS3, mph, preset: "townsThreeZone" });
    run(s, a4p4("Medium Drought", 0), () => line(s), 3);
    run(s, a4p4("Medium Drought", 30), () => line(s), 3);
    run(s, a4p4("No Drought", 30), () => line(s), 3);
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    // 1-2: Medium both, wind 0 against 30: a piece. 1-3 and 2-3: drought not held at Medium or Severe.
    expect(produced(st, "ST-W-050").map((p) => (p.kind === "runs" ? p.runs.map((r) => r.run) : null))).toEqual([[1, 2]]);
  });
  it("a hold on a tool (ST-W-050: the fire line used) excludes a run without it", () => {
    const s = new Session("reveal-hold-tool", "a4p4");
    const a4p4 = (mph: number) => ({ zones: shrub3("Medium Drought"), sparks: SPARKS3, mph, preset: "townsThreeZone" });
    run(s, a4p4(0), () => line(s), 3);
    run(s, a4p4(30), () => {}, 3);
    expect(produced(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-050")).toEqual([]);
  });
  it("a run whose wind has no miles per hour (no scale factor) is named in a limit with its seq, not compared", () => {
    const s = new Session("reveal-no-mph", "a2p3");
    const start = startPayload({ zones: [plains("Mild Drought"), plains("Mild Drought")], sparks: [SPARK_A, SPARK_B], mph: 20 });
    const started = s.ev("SimulationStarted", { ...start, wind: { speed: 4, direction: 0 }, windScaleFactor: undefined });
    s.ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.FLAT_1]));
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    const h = st.claims.find((c) => c.id === "ST-W-006")!.produced;
    expect(h).toMatchObject({ derivable: true, pieces: [], limits: [{ what: "values not in the record", seqs: [started.seq] }] });
  });
});

describe("what is derivable, per claim", () => {
  const notDerivable = (sim: ClaimMapSim) => {
    const f = loadedFixtures().find((x) => x.sim === sim)!;
    const st = deriveClaimStates(f.entries(), sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP)!;
    return st.claims.flatMap((c) => (c.produced.derivable ? [] : [[c.id, c.produced.reasons.map((r) => r.what)]]));
  };
  it("wildfire: the two claims the model cannot show, and ST-W-036 (the time of a move is not in the record)", () => {
    expect(notDerivable("wildfire-model")).toEqual([
      ["ST-W-007", ["reveal"]],
      ["ST-W-036", ["fireline-button just-after-start", "fireline-button later-in-fire", "helitack-button just-after-start", "helitack-button later-in-fire"]],
      ["ST-W-038", ["reveal"]],
    ]);
  });
  // Plan 015 A2c (2026-12-05): + ST-F-035, ST-F-036 and ST-F-040, which G3 marks cannotShow (the owner's option 3:
  // runoff and the levee claim stateable and askable, not testable).
  // Plan 015 A2d (2026-12-05): - ST-F-040, held by the owner and taken out of the store; two remain.
  // Plan 015 015-F1 (2026-12-05, the owner's f6-levee-banks): ST-F-020 and ST-F-023 are derivable now that a table
  // gives each levee position's bank (packages/contracts/src/sims/flood-levee-banks.ts); until then they led this list
  // with the reason "levees placed on one bank".
  it("flood: the two claims not posed as testable (ST-F-020 and ST-F-023 derivable since 015-F1)", () => {
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ST-F-035 and ST-F-036 only): + ST-F-044, cannotShow
    // in the Flood Explorer (its reveal is the Lab's).
    expect(notDerivable("flooding-model")).toEqual([
      ["ST-F-035", ["reveal"]],
      ["ST-F-036", ["reveal"]],
      // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without it): + ST-F-043, cannotShow in the Flood Explorer.
      ["ST-F-043", ["reveal"]],
      ["ST-F-044", ["reveal"]],
    ]);
  });
  it("every misconception that points at its counterpart is evaluated with the counterpart's conditions, `via` naming it", () => {
    for (const m of [WILDFIRE_CLAIM_MAP, FLOOD_CLAIM_MAP]) {
      const f = loadedFixtures().find((x) => x.name === (m.sim === "wildfire-model" ? "claims-wildfire-synthetic" : "claims-flood-synthetic"))!;
      const st = deriveClaimStates(f.entries(), m)!;
      for (const c of m.claims) {
        if (c.reveal.kind !== "see-counterpart") continue;
        const own = st.claims.find((x) => x.id === c.id)!.produced;
        const other = st.claims.find((x) => x.id === (c.reveal.kind === "see-counterpart" ? c.reveal.counterpart : ""))!.produced;
        if (!own.derivable || !other.derivable) throw new Error(c.id);
        expect(own.pieces).toEqual(other.pieces.map((p) => ({ ...p, via: c.reveal.kind === "see-counterpart" ? c.reveal.counterpart : null })));
      }
    }
  });
  it("no piece of any fixture joins runs of two pages (the owner's ruling 3 on G3)", () => {
    for (const f of loadedFixtures()) {
      const st = deriveClaimStates(f.entries(), f.sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP)!;
      for (const c of st.claims) {
        if (!c.produced.derivable) continue;
        for (const p of c.produced.pieces) if (p.kind === "runs") expect(p.runs[0].page, `${f.name} ${c.id}`).toBe(p.runs[1].page);
      }
    }
  });
});

describe("a page the page table does not cover", () => {
  it("is named, its runs are not read, and every derivable produced and consulted heading says so", () => {
    const s = new Session("reveal-unknown-page", "a9p9");
    run(s, { zones: [plains("No Drought"), plains("Mild Drought")], sparks: [SPARK_A, SPARK_B] });
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    expect(st.pages).toEqual([]);
    expect(st.pagesNotInTable).toEqual(["a9p9"]);
    const c = st.claims.find((x) => x.id === "ST-W-001")!;
    expect(c.produced).toMatchObject({ derivable: true, pieces: [], limits: [{ what: "pages not in the page table" }] });
    expect(c.consulted.derivable && c.consulted.limits.map((l) => l.what)).toContain("pages not in the page table");
  });
});

// Plan 012 G10b: the owner's ruling of 2026-12-03 on G6's readings ("Go with your recommendations on 1-6 above.").
describe("either tool counts (reading 1: ST-W-041, ST-W-044, ST-W-045)", () => {
  const a4p4 = (mph = 20) => ({ zones: shrub3("Medium Drought"), sparks: SPARKS3, mph, preset: "townsThreeZone" });
  it("a fire-line-only run against a run without tools is a piece of ST-W-044 (and of ST-W-045 via it); so is a helitack-only run; a run that swaps one tool for the other is not", () => {
    const s = new Session("reveal-either-tool", "a4p4");
    run(s, a4p4(), () => {}, 3);
    run(s, a4p4(), () => line(s), 3);
    run(s, a4p4(), () => drop(s), 3);
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    // Before the ruling (together): no piece at all; only a run that used both tools was on the used side.
    expect(pairs(st, "ST-W-044")).toEqual([
      [[1, 2], [{ id: "fireline-button", from: "not used", to: "used" }], null],
      [[1, 3], [{ id: "helitack-button", from: "not used", to: "used" }], null],
    ]);
    expect(pairs(st, "ST-W-045")).toEqual([
      [[1, 2], [{ id: "fireline-button", from: "not used", to: "used" }], "ST-W-044"],
      [[1, 3], [{ id: "helitack-button", from: "not used", to: "used" }], "ST-W-044"],
    ]);
  });
  it("ST-W-041: two runs with only a fire line, at two places, are a piece; a run that adds a helitack drop is not paired with them", () => {
    const s = new Session("reveal-either-moved", "a4p4");
    run(s, a4p4(), () => lineAt(s, 0.3), 3);
    run(s, a4p4(), () => lineAt(s, 0.5), 3);
    run(s, a4p4(), () => (lineAt(s, 0.7), drop(s)), 3);
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    expect(pairs(st, "ST-W-041")).toEqual([[[1, 2], [{ id: "fireline-button", from: "used", to: "used at another place" }], null]]);
  });
});

describe("tools held for a claim that names none (reading 2; held the same since R2)", () => {
  it("ST-W-006: a calm run without tools and a windy run with a fire line are no piece; the same windy run without one is", () => {
    const s = new Session("reveal-tools-held", "a4p4");
    const a4p4 = (mph: number) => ({ zones: shrub3("Medium Drought"), sparks: SPARKS3, mph, preset: "townsThreeZone" });
    run(s, a4p4(0), () => {}, 3);
    run(s, a4p4(20), () => line(s), 3);
    run(s, a4p4(20), () => {}, 3);
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    // Before the ruling the tools were free, and 1-2 was a piece as well.
    expect(produced(st, "ST-W-006").map((p) => (p.kind === "runs" ? p.runs.map((r) => r.run) : null))).toEqual([[1, 3]]);
  });
});

// Plan 012 R2: the owner's ruling 6 of 2026-12-04, verbatim: "Pairs of runs using the same tool can count as
// evidence." On the narrowest reading, the claims that name no tool hold both tools the same: two runs pair when
// each tool was used in neither, or in both at exactly the same places; two zones of one run pair only when the run
// used no tool.
describe("pairs of runs using the same tool (R2, the owner's ruling 6)", () => {
  const a4p4 = (mph: number) => ({ zones: shrub3("Medium Drought"), sparks: SPARKS3, mph, preset: "townsThreeZone" });
  const runsOf = (st: ClaimEvidenceStates, id: string) => produced(st, id).map((p) => (p.kind === "runs" ? p.runs.map((r) => r.run) : null));
  it("ST-W-006: a calm and a windy run with the same fire line in both are a piece (dropped before R2)", () => {
    const s = new Session("reveal-same-tool", "a4p4");
    run(s, a4p4(0), () => line(s), 3);
    run(s, a4p4(20), () => line(s), 3);
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    expect(produced(st, "ST-W-006").map((p) => (p.kind === "runs" ? [p.runs.map((r) => r.run), p.differsOn] : null))).toEqual([[[1, 2], [{ id: "wind-speed", from: 0, to: 20 }]]]);
  });
  it("the same fire line and the same helitack drop in both runs: a piece", () => {
    const s = new Session("reveal-same-tools", "a4p4");
    run(s, a4p4(0), () => (line(s), drop(s)), 3);
    run(s, a4p4(20), () => (line(s), drop(s)), 3);
    expect(runsOf(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-006")).toEqual([[1, 2]]);
  });
  // Plan 012 R3 (the owner's ruling 11, "1) Same tool different places -- the
  // others not"): R2's "the fire line moved: no piece" is now a piece.
  it("R3: the same tool at different places in the two runs is a piece", () => {
    const s = new Session("reveal-tool-moved", "a4p4");
    run(s, a4p4(0), () => lineAt(s, 0.3), 3);
    run(s, a4p4(20), () => lineAt(s, 0.5), 3);
    expect(runsOf(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-006")).toEqual([[1, 2]]);
  });
  it("R3: a tool used in one run only is still no piece", () => {
    const s = new Session("reveal-tool-one-only", "a4p4");
    run(s, a4p4(0), () => lineAt(s, 0.3), 3);
    run(s, a4p4(20), () => {}, 3);
    run(s, a4p4(0), () => drop(s), 3); // 2-3: a helitack in run 3 only (1-3 differ in no factor)
    expect(runsOf(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-006")).toEqual([]);
  });
  it("R3: a fire line and a helitack drop against the fire line only is still no piece; nor a different tool in each", () => {
    const s = new Session("reveal-tool-set-differs", "a4p4");
    run(s, a4p4(0), () => (lineAt(s, 0.3), drop(s)), 3);
    run(s, a4p4(20), () => lineAt(s, 0.5), 3); // 1-2: the helitack in run 1 only
    run(s, a4p4(20), () => lineAt(s, 0.3), 3); // 1-3: the same, the line at the same place
    run(s, a4p4(0), () => drop(s), 3); // 2-4, 3-4: a fire line in one, a helitack in the other
    expect(runsOf(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-006")).toEqual([]);
  });
  it("two zones of one run that used a tool are still no piece (ST-W-001 zones, R2 and R3); the same zones in a run without one are", () => {
    const s = new Session("reveal-zones-tool", "a4p4");
    const zones = (d0: string, d1: string) => ({ zones: [plains(d0), plains(d1), plains(d1)], sparks: SPARKS3, mph: 0, preset: "townsThreeZone" });
    run(s, zones("Mild Drought", "Medium Drought"), () => line(s), 3);
    run(s, zones("Mild Drought", "Medium Drought"), () => {}, 3);
    const z = produced(deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!, "ST-W-001").filter((p) => p.kind === "zones").map((p) => (p.kind === "zones" ? [p.run.run, p.zones] : null));
    expect(z).toEqual([
      [2, [0, 1]],
      [2, [0, 2]],
    ]);
  });
});

describe("any two drought levels (reading 3: ST-W-001)", () => {
  it("two zones at Mild and Medium drought are a piece; at the same level they are not", () => {
    const s = new Session("reveal-any-two", "a2p3");
    run(s, { zones: [plains("Mild Drought"), plains("Medium Drought")], sparks: [SPARK_A, SPARK_B] });
    run(s, { zones: [plains("Medium Drought"), plains("Medium Drought")], sparks: [SPARK_A, SPARK_B] });
    const st = deriveClaimStates(s.entries(), WILDFIRE_CLAIM_MAP)!;
    expect(produced(st, "ST-W-001").map((p) => (p.kind === "zones" ? [p.run.run, p.differsOn] : p.kind === "runs" ? [p.runs.map((r) => r.run), p.zones, p.differsOn] : null))).toEqual([
      [1, [{ id: "drought", from: "Mild Drought", to: "Medium Drought" }]],
      [[1, 2], [0], [{ id: "drought", from: "Mild Drought", to: "Medium Drought" }]],
    ]);
  });
});

// Plan 015 015-F1, item f6 (the owner's answer f6-levee-banks of 2026-12-05, "Build a table of which bank each levee
// position is on."): "placed on one bank" is read from FLOOD_LEVEE_BANKS (scripts/flood-levee-banks.mjs).
describe("levees on one bank (015-F1, f6)", () => {
  const present = FLOOD_LEVEE_BANKS.find((m) => m.period === "present")!;
  // A levee as a run records it: [cellX / 300, cellY / 300, segmentIndex] of the segment's second cell.
  const at = (i: number) => {
    const s = present.segments[i]!;
    return [s.cellX / present.gridWidth, s.cellY / present.gridHeight, s.segmentIndex] as const;
  };
  it("the table holds 48 present-map segments (INVENTORY.md measured 48), each on one of the map's banks", () => {
    expect(present.segments.length).toBe(48);
    expect(present.segments.map((s) => s.segmentIndex)).toEqual(present.segments.map((_, i) => i));
    expect(present.segments[24]!.bank).toBe(present.segments[26]!.bank);
    expect(present.segments[24]!.bank).not.toBe(present.segments[40]!.bank);
  });
  it("ST-F-020 and ST-F-023: no levee against levees all on one bank is a piece; levees on two banks are not; a levee the table does not hold is named in a limit", () => {
    const r = floodRecord("reveal-levee-banks");
    r.setRung("a4p5");
    const storm = { rain: "heavy", storm: 3, water: "high", period: "present" } as const;
    const s = new SyntheticStream()
      .run(storm) // 1: no levee
      .run({ ...storm, levees: [at(24), at(26)] }) // 2: two levees, one bank
      .run({ ...storm, levees: [at(24), at(40)] }) // 3: two levees, two banks
      .run({ ...storm, levees: [[0.61, 0.52, 31]] }); // 4: no segment of the present map has this cell
    for (const e of s.events as StreamEvent[]) r.appendStreamEvent(e);
    const st = deriveClaimStates(r.entries(), FLOOD_CLAIM_MAP)!;
    for (const id of ["ST-F-020", "ST-F-023"]) {
      const h = st.claims.find((c) => c.id === id)!.produced;
      if (!h.derivable) throw new Error(`${id}: not derivable`);
      expect(h.pieces.map((p) => (p.kind === "runs" ? [p.runs.map((x) => x.run), p.differsOn] : p.kind)), id).toEqual([
        [[1, 2], [{ id: "levees", from: "none", to: "placed on one bank" }]],
      ]);
      const started4 = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted")[3]!.seq;
      expect(h.limits.find((l) => l.what === "levee bank not known")?.seqs, id).toEqual([started4]);
    }
    // ST-F-019 (none against placed) is unchanged: every run with a levee pairs with the run without.
    expect(produced(st, "ST-F-019").map((p) => (p.kind === "runs" ? p.runs.map((x) => x.run) : null))).toEqual([
      [1, 2],
      [1, 3],
      [1, 4],
    ]);
  });
});

// Plan 015 015-F1, item f5 (the owner's answer f5-period-claims of 2026-12-05, "Evidence for time-period claims says
// which arm it is; a claim needs both arms."): a separate-page piece names its arm, and a claim that compares time
// periods lists pieces only when its runs cover every arm.
describe("time-period claims need every arm (015-F1, f5)", () => {
  const storm = { rain: "heavy", storm: 3, water: "high" } as const;
  const record = (pages: readonly (readonly [string, string])[]) => {
    const r = floodRecord("reveal-period-arms");
    for (const [page, period] of pages) {
      r.setRung(page);
      for (const e of new SyntheticStream().run({ ...storm, period }).events as StreamEvent[]) r.appendStreamEvent(e);
    }
    return { r, st: deriveClaimStates(r.entries(), FLOOD_CLAIM_MAP)! };
  };
  const startedSeqs = (r: ReturnType<typeof floodRecord>) => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  it("one present run: no piece of ST-F-027 (present against future), ST-F-014 or ST-F-015; a limit names the run", () => {
    const { r, st } = record([["a3p4", "present"]]);
    for (const id of ["ST-F-014", "ST-F-015", "ST-F-027"]) {
      const h = st.claims.find((c) => c.id === id)!.produced;
      if (!h.derivable) throw new Error(id);
      expect(h.pieces, id).toEqual([]);
      expect(h.limits.find((l) => l.what === "time-period arms not all seen")?.seqs, id).toEqual(startedSeqs(r));
    }
  });
  it("a present and a future run: ST-F-027 lists both, each with its arm; ST-F-015 (three periods) still none", () => {
    const { st } = record([["a3p4", "present"], ["a5p4", "future"]]);
    expect(produced(st, "ST-F-027").map((p) => (p.kind === "separate-page-run" ? [p.run.page, p.arm] : null))).toEqual([
      ["a3p4", "present"],
      ["a5p4", "future"],
    ]);
    expect(produced(st, "ST-F-015")).toEqual([]);
    expect(produced(st, "ST-F-014")).toEqual([]);
  });
  it("past, present and future runs: ST-F-015 lists all three with their arms", () => {
    const { st } = record([["a1p7", "past"], ["a3p4", "present"], ["a5p4", "future"]]);
    expect(produced(st, "ST-F-015").map((p) => (p.kind === "separate-page-run" ? p.arm : null))).toEqual(["past", "present", "future"]);
  });
});

// Plan 020, unit PA4 (the owner's "4) check" of 2026-12-08, PA0 path audit finding 4): ST-F-015 holds rain, storm and
// water the same across its time periods; the hold is checked across the runs of the comparison, whatever page each
// run is on.
describe("PA4: `same` holds across pages (ST-F-015)", () => {
  type Storm = { readonly rain: string; readonly storm: number; readonly water: string };
  const HLH: Storm = { rain: "heavy", storm: 3, water: "high" };
  const record = (runs: readonly (readonly [string, string, Storm])[]) => {
    const r = floodRecord("reveal-same-across-pages");
    for (const [page, period, storm] of runs) {
      r.setRung(page);
      for (const e of new SyntheticStream().run({ ...storm, period } as Parameters<SyntheticStream["run"]>[0]).events as StreamEvent[]) r.appendStreamEvent(e);
    }
    const st = deriveClaimStates(r.entries(), FLOOD_CLAIM_MAP)!;
    const starts = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
    return { st, starts };
  };
  const limit = (st: ClaimEvidenceStates, id: string, what: string) => {
    const h = st.claims.find((c) => c.id === id)!.produced;
    if (!h.derivable) throw new Error(id);
    return h.limits.find((l) => l.what === what);
  };

  it("past, present and future runs with three different storms: no piece of ST-F-015; a limit names all three runs", () => {
    const { st, starts } = record([
      ["a2p6", "past", { rain: "heavy", storm: 3, water: "medium" }],
      ["a3p4", "present", HLH],
      ["a5p4", "future", { rain: "medium", storm: 3, water: "high" }],
    ]);
    expect(produced(st, "ST-F-015")).toEqual([]);
    expect(limit(st, "ST-F-015", "same holds across pages")?.seqs).toEqual(starts);
  });

  it("the same storm on all three maps: ST-F-015 lists all three, and no new limit", () => {
    const { st } = record([
      ["a1p7", "past", HLH],
      ["a3p4", "present", HLH],
      ["a5p4", "future", HLH],
    ]);
    expect(produced(st, "ST-F-015").map((p) => (p.kind === "separate-page-run" ? p.arm : null))).toEqual(["past", "present", "future"]);
    expect(limit(st, "ST-F-015", "same holds across pages")).toBeUndefined();
  });

  it("a matching set plus one odd run: the matching three are listed, the odd run is named in the limit", () => {
    const { st, starts } = record([
      ["a1p7", "past", HLH],
      ["a2p6", "past", { rain: "medium", storm: 3, water: "high" }],
      ["a3p4", "present", HLH],
      ["a5p4", "future", HLH],
    ]);
    expect(produced(st, "ST-F-015").map((p) => (p.kind === "separate-page-run" ? p.run.startedSeq : null))).toEqual([starts[0], starts[2], starts[3]]);
    expect(limit(st, "ST-F-015", "same holds across pages")?.seqs).toEqual([starts[1]]);
  });

  it("ST-F-014 (value holds, no `same`) is unchanged by the rule", () => {
    const { st } = record([
      ["a1p7", "past", HLH],
      ["a3p4", "present", HLH],
    ]);
    expect(produced(st, "ST-F-014")).toHaveLength(2);
    expect(limit(st, "ST-F-014", "same holds across pages")).toBeUndefined();
  });
});

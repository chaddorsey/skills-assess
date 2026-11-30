import type { EvidenceEntry, ThinkingFrame } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ZONE,
  endPayload,
  FIXTURES,
  MOUNTAIN_ZONE,
  RESULTS,
  RUNG_1,
  RUNG_3,
  Session,
  SPARK_A,
  SPARK_B,
  startPayload,
} from "../../../../../fixtures/wildfire-model/engine/generate";
import { deriveFacts } from "./index";

const { FLAT_1, FLAT_2, MEDIUM, NONE, WINDY, DRY_0, DRY_2 } = RESULTS;

describe("run boundaries", () => {
  it("a run started and restarted before it ended is abandoned, with its truncated outcome; the next one counts", () => {
    const s = new Session("restart", RUNG_1);
    s.sparks([SPARK_A, SPARK_B]);
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    const started = s.entries().at(-1)!.seq;
    const ended = s.ev("SimulationEnded", endPayload([FLAT_1, NONE], "SimulationRestarted")).seq;
    // The record itself appends an `abandoned` entry right after.
    expect(s.entries().at(-1)).toMatchObject({ kind: "abandoned", startedSeq: started });
    s.ev("SimulationRestarted");
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const f = deriveFacts(s.entries(), RUNG_1);
    expect(f.abandoned).toHaveLength(1);
    expect(f.abandoned[0]).toMatchObject({ startedSeq: started, endedSeq: ended, endedBy: "SimulationRestarted" });
    expect(f.abandoned[0]!.setup.codes).toEqual(["Ps1", "Ps1"]);
    expect(f.abandoned[0]!.outcome?.zones[0]?.burnedAcres).toBe(FLAT_1.acres);
    expect(f.runs).toHaveLength(1);
    expect(f.runs[0]!.run).toBe(1);
    expect(f.codes.level2).toBe("N");
  });

  it("Clear All with no SimulationEnded abandons by the event's name", () => {
    const s = new Session("clear", RUNG_1);
    s.ev("SimulationStarted", startPayload({}));
    s.ev("SimulationReloaded");
    expect(deriveFacts(s.entries(), RUNG_1).abandoned.map((a) => [a.endedBy, a.outcome])).toEqual([["SimulationReloaded", null]]);
  });

  it("a pause and resume is one run; a run still going is in progress", () => {
    const s = new Session("pause", RUNG_1);
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    s.ev("SimulationStopped", { outcome: endPayload([FLAT_1, FLAT_2]).outcome });
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    s.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    s.ev("SimulationStarted", startPayload({ sparks: [SPARK_A] }));
    const f = deriveFacts(s.entries(), RUNG_1);
    expect(f.runs).toHaveLength(1);
    expect(f.inProgress?.setup.sparks).toHaveLength(1);
    expect(f.inProgress?.startedSeq).toBe(s.entries().at(-1)!.seq);
  });
});

describe("three zones", () => {
  it("a page outside the table: no target, no starting state; zones compared across all three", () => {
    const s = new Session("three", "a3p2");
    const sparks = [
      { x: 0.15, y: 0.5, zoneIdx: 0 },
      { x: 0.5, y: 0.5, zoneIdx: 1 },
      { x: 0.85, y: 0.5, zoneIdx: 2 },
    ];
    const zones = [["Plains", "Grass", "Mild Drought"], ["Plains", "Shrub", "Mild Drought"], ["Plains", "Forest", "Mild Drought"]] as const;
    s.run({ zones, sparks, preset: "threeGreenZonePlains" }, [MEDIUM, FLAT_1, NONE]);
    const f = deriveFacts(s.entries(), "a3p2");
    const r = f.runs[0]!;
    expect(f.targetVariable).toBeNull();
    expect(r.setup.codes).toEqual(["Pg1", "Ps1", "Pf1"]);
    expect(r.setup.oneSparkPerZone).toBe(true);
    expect(r.zonesDifferOn).toEqual(["vegetation"]);
    expect(r.fairTest).toMatchObject({ target: null, fair: null, targetVaried: null });
    expect(r.atStartingState).toBeNull();
    // With no target, a single differing variable is "I".
    expect(r.level2.letter).toBe("I");
    expect([r.outcome.mostBurnedZone, r.outcome.fastestZone]).toEqual([0, 0]);
    expect(f.coverage.targetValuesAvailable).toBeNull();
    expect(f.coverage.allTargetValuesUsed).toBeNull();
  });
});

describe("who opened the graph", () => {
  it("a Hazbot-opened graph is Hazbot's, and the student has not opened it", () => {
    const s = new Session("hazbot-graph", RUNG_1);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const sup = s.support("notice", "graph-tab", 4);
    s.hazbotOpensGraph({ assistance: "revealed", supportSeq: sup.seq });
    const f = deriveFacts(s.entries(), RUNG_1);
    expect(f.view.graph.first.firstBy).toBe("hazbot");
    expect(f.view.graph.firstByStudentSeq).toBeNull();
    expect(f.view.graph.openedBy).toBe("hazbot");
    expect(f.runs[0]!.graphAfter.firstBy).toBe("hazbot");
  });
});

describe("pre-E0 entries", () => {
  // Before KE4 a stream-event entry had no actor, causeSeq, assistance or supportSeq.
  const strip = (es: readonly EvidenceEntry[]) =>
    es.map((e) => {
      if (e.kind !== "student-event") return e;
      const { actor: _a, causeSeq: _c, assistance: _s, supportSeq: _p, ...old } = e;
      return old as unknown as EvidenceEntry;
    });

  it("are read as the student's, unaided: facts equal those of the stamped record", () => {
    for (const name of ["repeat-x3", "explore-then-control", "confounded"]) {
      const es = FIXTURES[name]!();
      expect(deriveFacts(strip(es), RUNG_1)).toEqual(deriveFacts(es, RUNG_1));
    }
  });

  it("a stripped Hazbot-opened graph becomes the student's (nothing else could say otherwise)", () => {
    const f = deriveFacts(strip(FIXTURES["fair-test-drought"]!()), RUNG_1);
    expect(f.view.graph.first.firstBy).toBe("student");
  });
});

describe("one page at a time", () => {
  it("entries stamped with another rung are not read", () => {
    const s = new Session("two-pages", RUNG_1);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.ev("ChartTabShown");
    s.record.setRung(RUNG_3);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B], preset: "mountainTwoZoneFixedTerrain" }, [FLAT_1, FLAT_2]);
    const f3 = deriveFacts(s.entries(), RUNG_3);
    expect(f3.runs).toHaveLength(1);
    expect(f3.runs[0]!.atStartingState).toBe(true);
    expect(f3.view.graph.first.seen).toBe(false);
    expect(deriveFacts(s.entries(), RUNG_1).runs).toHaveLength(1);
    expect(deriveFacts(s.entries(), null).runs).toHaveLength(2);
  });
});

describe("the terrain page (rung 3)", () => {
  // Different places from SPARK_A/SPARK_B: on fixed terrain a place has one TPI.
  const top = { x: 0.3, y: 0.62, zoneIdx: 0, tpi: [800, 700, 650] };
  const bottom = { x: 0.7, y: 0.21, zoneIdx: 1, tpi: [-700, -650, -500] };
  it("a fair test of spark position is coded N by the researchers' letters; facts say fair", () => {
    const s = new Session("terrain", RUNG_3);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B], preset: "mountainTwoZoneFixedTerrain" }, [FLAT_1, FLAT_2]);
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [top, bottom], preset: "mountainTwoZoneFixedTerrain" }, [MEDIUM, FLAT_1]);
    const f = deriveFacts(s.entries(), RUNG_3);
    expect(f.targetVariable).toBe("spark-position");
    expect(f.runs.map((r) => r.fairTest.fair)).toEqual([false, true]);
    expect(f.runs.map((r) => r.level2.symbol).join("")).toBe("N*");
    expect(f.runs[1]!.differsFromPreviousOn).toEqual(["spark-position"]);
    expect(f.coverage).toMatchObject({ targetValuesUsed: ["bottom", "neither", "top"], allTargetValuesUsed: true, fairTestRuns: [2] });
    expect(f.codes.simGroup).toBe(1);
  });

  it("the frame 'higher spark, more spread' read within a top/bottom run", () => {
    const s = new Session("terrain-frame", RUNG_3);
    s.think("think", 1, null, "If I increase spark position, then spread will increase", { variable: "spark-position", outcome: "spread", direction: "increase" });
    s.run({ zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [top, bottom], preset: "mountainTwoZoneFixedTerrain" }, [FLAT_1, MEDIUM]);
    const b = deriveFacts(s.entries(), RUNG_3).thinking.think!.bearing!;
    // The top spark is in zone 0, which spread less than zone 1 (bottom).
    expect(b.within).toEqual({ alsoVaried: [], observed: "decrease", agrees: false, undetermined: null });
    expect(b.fromPrevious).toBeNull();
  });
});

describe("thinking and the last run", () => {
  const frame = (f: Partial<ThinkingFrame>): ThinkingFrame => ({ variable: "drought", outcome: "spread", direction: "increase", ...f });
  const twoRuns = (f: ThinkingFrame) => {
    const s = new Session("bearing", RUNG_1);
    s.think("think", 1, null, "t", f);
    s.run({ zones: [["Plains", "Shrub", "No Drought"], ["Plains", "Shrub", "No Drought"]], sparks: [SPARK_A, SPARK_B] }, [DRY_0, DRY_0]);
    s.run({ zones: [["Plains", "Shrub", "Medium Drought"], ["Plains", "Grass", "No Drought"]], sparks: [SPARK_A, SPARK_B], mph: 10, direction: 90 }, [DRY_2, WINDY]);
    return deriveFacts(s.entries(), RUNG_1).thinking.think!;
  };

  it("counts runs since the save and reads both comparisons, naming what else varied", () => {
    const t = twoRuns(frame({}));
    expect(t.completedRunsSince).toBe(2);
    expect(t.bearing).toEqual({
      run: 2,
      endedAfterSave: true,
      bears: true,
      within: { alsoVaried: ["vegetation"], observed: "decrease", agrees: false, undetermined: null },
      fromPrevious: { alsoVaried: ["wind-speed", "wind-direction", "vegetation"], observed: "increase", agrees: true, undetermined: null },
    });
  });

  it("intensity is not in the outcome; vegetation has no order", () => {
    expect(twoRuns(frame({ outcome: "intensity" })).bearing!.within).toMatchObject({ observed: null, agrees: null, undetermined: expect.stringMatching(/intensity/) });
    expect(twoRuns(frame({ variable: "vegetation" })).bearing!.within).toMatchObject({ observed: null, undetermined: expect.stringMatching(/no order/) });
  });

  it("wind speed is read between runs over the whole map", () => {
    const b = twoRuns(frame({ variable: "wind-speed", outcome: "burned-area" })).bearing!;
    expect(b.within).toBeNull();
    expect(b.fromPrevious).toMatchObject({ observed: "increase", agrees: true, alsoVaried: ["drought", "wind-direction", "vegetation"] });
  });

  it("stay-the-same only on exact equality; a frame the last run did not vary does not bear", () => {
    const s = new Session("same", RUNG_1);
    s.think("think", 1, null, "t", frame({ direction: "stay-the-same" }));
    s.run({ zones: [DEFAULT_ZONE, ["Plains", "Shrub", "Medium Drought"]], sparks: [SPARK_A] }, [NONE, NONE]);
    const t = deriveFacts(s.entries(), RUNG_1).thinking.think!;
    expect(t.bearing!.within).toMatchObject({ observed: "stay-the-same", agrees: true });
    const s2 = new Session("no-bear", RUNG_1);
    s2.think("maybe", 1, null, "t", frame({ variable: "terrain" }));
    s2.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    const m = deriveFacts(s2.entries(), RUNG_1).thinking;
    expect(m.think).toBeNull();
    expect(m.maybe!.bearing).toMatchObject({ bears: false, within: null, fromPrevious: null });
  });

  it("the latest version per box is the one read", () => {
    const s = new Session("versions", RUNG_1);
    const v1 = s.think("think", 1, null, "first", null);
    s.run({ sparks: [SPARK_A, SPARK_B] }, [FLAT_1, FLAT_2]);
    s.think("think", 2, v1.seq, "second", null);
    const t = deriveFacts(s.entries(), RUNG_1).thinking.think!;
    expect([t.version, t.text, t.completedRunsSince, t.bearing]).toEqual([2, "second", 0, null]);
  });
});

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Facts } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { FIXTURE_NAMES, FIXTURES, RUNG_1 } from "../../../../../fixtures/wildfire-model/engine/generate";
import { exportJsonl, parseJsonl } from "../../evidence/export";
import { deriveFacts } from "./index";

// The six named fixtures of plan Unit E3. Each is checked three ways:
//  1. the JSONL on disk is byte-identical to what the generator builds now;
//  2. deriveFacts over the JSONL equals the checked-in <name>.facts.json EXACTLY;
//  3. focused assertions on the facts each fixture exists to show, written by
//     hand so the expected JSON is not only a snapshot of itself.
// HAZBOT_WRITE_FIXTURES=1 rewrites (1) and (2) instead of checking them.

const DIR = new URL("../../../../../fixtures/wildfire-model/engine/", import.meta.url);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";

const jsonlOf = (name: string) => new URL(`${name}.jsonl`, DIR);
const expectedOf = (name: string) => new URL(`${name}.facts.json`, DIR);
const factsJson = (f: Facts) => JSON.stringify(f, null, 2) + "\n";

function load(name: string): Facts {
  return deriveFacts(parseJsonl(readFileSync(jsonlOf(name), "utf8")), RUNG_1);
}

describe("engine fixtures", () => {
  it("are the six the plan names", () => {
    expect(FIXTURE_NAMES).toEqual(["never-ran", "ran-defaults", "confounded", "fair-test-drought", "repeat-x3", "explore-then-control"]);
  });

  for (const name of FIXTURE_NAMES) {
    describe(name, () => {
      it("JSONL on disk is exactly what the generator builds", () => {
        const built = exportJsonl(FIXTURES[name]!());
        if (WRITE) writeFileSync(jsonlOf(name), built);
        expect(readFileSync(jsonlOf(name), "utf8")).toBe(built);
        // Round trip: what the record wrote, parse then export, is unchanged.
        expect(exportJsonl(parseJsonl(built))).toBe(built);
      });

      it("facts equal the checked-in expected object exactly", () => {
        const facts = load(name);
        if (WRITE) writeFileSync(expectedOf(name), factsJson(facts));
        expect(existsSync(expectedOf(name))).toBe(true);
        expect(facts).toEqual(JSON.parse(readFileSync(expectedOf(name), "utf8")));
        // Plain JSON data: the round trip changes nothing.
        expect(JSON.parse(JSON.stringify(facts))).toEqual(facts);
      });

      it("identical facts on two derivations", () => {
        expect(factsJson(load(name))).toBe(factsJson(load(name)));
      });
    });
  }
});

describe("what each fixture shows", () => {
  it("never-ran: no run of any kind; Setup opened once (two clicks) and cancelled; graph seen by the student", () => {
    const f = load("never-ran");
    expect(f.rung).toBe("a2p3");
    expect(f.targetVariable).toBe("drought");
    expect(f.runs).toEqual([]);
    expect(f.abandoned).toEqual([]);
    expect(f.inProgress).toBeNull();
    expect(f.codes).toEqual({ level2: "", level3: "", streaks: [], simGroup: 0, ecGroup: 0 });
    expect(f.view.setup).toEqual({ opened: 1, saved: 0, cancelled: 1, cancelledWithChanges: 0, open: false });
    expect(f.view.graph.first.firstBy).toBe("student");
    expect(f.view.graph.open).toBe(false);
    expect(f.thinking.think?.completedRunsSince).toBe(0);
    expect(f.thinking.think?.bearing).toBeNull();
    expect(f.thinking.maybe).toBeNull();
    expect(f.coverage.allTargetValuesUsed).toBe(false);
  });

  it("ran-defaults: one run, at the starting state, zones identical: N, not a fair test; elicitation answered", () => {
    const f = load("ran-defaults");
    expect(f.runs).toHaveLength(1);
    const r = f.runs[0]!;
    expect(r.setup.codes).toEqual(["Ps1", "Ps1"]);
    expect(r.atStartingState).toBe(true);
    expect(r.zonesDifferOn).toEqual([]);
    expect(r.fairTest).toEqual({ target: "drought", targetVaried: false, alsoVaried: [], fair: false, undetermined: null });
    expect(r.level2).toEqual({ letter: "N", marker: null, symbol: "N" });
    expect(r.differsFromPreviousOn).toBeNull();
    expect(f.codes).toMatchObject({ level2: "N", level3: "E", simGroup: 1, ecGroup: 1 });
    expect(f.coverage.runsAtStartingState).toEqual([1]);
    expect(f.coverage.targetValuesUsed).toEqual(["Mild Drought"]);
    expect(f.elicitations).toHaveLength(1);
    expect(f.elicitations[0]!.answeredSeq).toBeGreaterThan(f.elicitations[0]!.askedSeq);
    expect(r.graphAfter).toEqual({ seen: false, firstBy: null, firstSeq: null });
  });

  it("confounded: drought and vegetation differ; target varied but not fair; frame bears, with vegetation also varied", () => {
    const f = load("confounded");
    const r = f.runs[0]!;
    expect(r.setup.codes).toEqual(["Ps1", "Pg2"]);
    expect(r.zonesDifferOn).toEqual(["vegetation", "drought"]);
    expect(r.fairTest).toEqual({ target: "drought", targetVaried: true, alsoVaried: ["vegetation"], fair: false, undetermined: null });
    expect(r.level2.symbol).toBe("M");
    expect(f.coverage.confoundedRuns).toEqual([1]);
    expect(f.coverage.fairTestRuns).toEqual([]);
    const b = f.thinking.think!.bearing!;
    expect(b.bears).toBe(true);
    expect(b.endedAfterSave).toBe(true);
    expect(b.within).toEqual({ alsoVaried: ["vegetation"], observed: "increase", agrees: true, undetermined: null });
    expect(f.thinking.think!.completedRunsSince).toBe(1);
    expect(r.outcome.mostBurnedZone).toBe(1);
    expect(r.outcome.fastestZone).toBe(1);
  });

  it("fair-test-drought: O; fair; outcome agrees; Hazbot opened the graph at rung 4 after rungs 1–3 timed out", () => {
    const f = load("fair-test-drought");
    const r = f.runs[0]!;
    expect(r.setup.codes).toEqual(["Ps1", "Ps2"]);
    expect(r.fairTest.fair).toBe(true);
    expect(r.level2.symbol).toBe("O");
    expect(f.coverage.fairTestRuns).toEqual([1]);
    expect(f.coverage.targetValuesUsed).toEqual(["Mild Drought", "Medium Drought"]);
    expect(f.thinking.think!.bearing!.within).toEqual({ alsoVaried: [], observed: "increase", agrees: true, undetermined: null });
    expect(f.supports.map((s) => [s.ladderRung, s.outcome])).toEqual([
      [1, "timed-out"],
      [2, "timed-out"],
      [3, "timed-out"],
      [4, "taken"],
    ]);
    expect(f.view.graph.first.firstBy).toBe("hazbot");
    expect(f.view.graph.shownBy).toEqual({ student: 1, hazbot: 1, activity: 0 });
    expect(f.view.graph.firstByStudentSeq).toBeGreaterThan(f.view.graph.first.firstSeq!);
    expect(f.view.graph.openedBy).toBe("student");
    expect(r.graphAfter.firstBy).toBe("hazbot");
    expect(f.view.setup).toMatchObject({ opened: 1, saved: 1 });
  });

  it("repeat-x3: N==, three identical in a row; restarts after burn-out abandon nothing; one speed gesture", () => {
    const f = load("repeat-x3");
    expect(f.runs.map((r) => r.level2.symbol).join("")).toBe("N==");
    expect(f.runs.map((r) => r.identicalInARow)).toEqual([1, 2, 3]);
    expect(f.runs.map((r) => r.repeatOfPrevious)).toEqual([false, true, true]);
    expect(f.runs.map((r) => r.differsFromPreviousOn)).toEqual([null, [], []]);
    expect(f.abandoned).toEqual([]);
    expect(f.codes).toMatchObject({ level2: "N==", level3: "E", simGroup: 1, ecGroup: 1 });
    expect(f.codes.streaks).toEqual([{ kind: "E", runs: [1, 2, 3] }]);
    expect(f.view.speed).toEqual({ changes: 1, label: "2x", multiplier: 4 });
    expect(f.view.vegetationKey.open).toBe(true);
    expect(f.coverage.runsAtStartingState).toEqual([1, 2, 3]);
  });

  it("explore-then-control: NMO+, level 3 EC (explored first, then controlled): ecGroup 4", () => {
    const f = load("explore-then-control");
    expect(f.codes.level2).toBe("NMO+");
    expect(f.codes.level3).toBe("EC");
    expect(f.codes.streaks).toEqual([
      { kind: "E", runs: [1, 2] },
      { kind: "C", runs: [3, 4] },
    ]);
    expect(f.codes.simGroup).toBe(4);
    expect(f.codes.ecGroup).toBe(4);
    expect(f.runs.map((r) => r.differsFromPreviousOn)).toEqual([
      null,
      ["drought", "wind-speed", "wind-direction", "vegetation"],
      ["drought", "wind-speed", "vegetation"],
      ["drought"],
    ]);
    expect(f.runs[1]!.setup.wind).toEqual({ speed: 2, direction: 270, mph: 10 });
    expect(f.coverage.fairTestRuns).toEqual([3, 4]);
    expect(f.coverage.allTargetValuesUsed).toBe(true);
    // Saved after the last run: nothing has run since; the last run still bears on it.
    const t = f.thinking.think!;
    expect(t.completedRunsSince).toBe(0);
    expect(t.bearing).toMatchObject({ run: 4, endedAfterSave: false, bears: true });
    expect(t.bearing!.fromPrevious).toEqual({ alsoVaried: [], observed: "increase", agrees: true, undetermined: null });
    expect(f.runs[3]!.graphAfter.seen).toBe(true);
    expect(f.runs[2]!.graphAfter).toMatchObject({ seen: true, firstBy: "student" });
  });
});

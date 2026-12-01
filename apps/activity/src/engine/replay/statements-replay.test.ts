// Plan 007, unit T5: the offline replay (Unit E9's simulate) WITH the statement
// table, over invented runs of the replay file's kind (`t`, zone codes, a spark
// count per zone, wind; no student data). Replaying twice chooses the same
// statements at the same seqs; the choices are pinned. Without the table the
// result is what it always was (no `statements` key; simulate.test.ts and the
// gated replay.test.ts are unchanged).
import { describe, expect, it } from "vitest";
import type { ReplayRun } from "../facts/replay";
import { WILDFIRE_STATEMENT_POLICY } from "../policy/causal";
import { simulate, type Scenario } from "./simulate";

const run = (t: number, zones: [string, string], sparks: [number, number] = [1, 1]): ReplayRun => ({ t, zones, sparks, wind: ["0", "N"] });

// Invented students, each a kind of record the E9 replay holds.
const STUDENTS: Readonly<Record<string, readonly ReplayRun[]>> = {
  none: [],
  defaults: [run(10, ["Ps1", "Ps1"]), run(200, ["Ps1", "Ps1"])],
  fair: [run(10, ["Ps1", "Ps2"])],
  confounded: [run(10, ["Ps1", "Fg2"]), run(300, ["Ps1", "Ps2"])],
  twoSparks: [run(10, ["Ps1", "Ps2"], [2, 0])],
  repeat: [run(10, ["Ps1", "Ps2"]), run(100, ["Ps1", "Ps2"]), run(200, ["Ps1", "Ps2"])],
};
const SCENARIOS: readonly Scenario[] = ["unanswered", "third-option"];

const replayAll = () =>
  Object.fromEntries(Object.entries(STUDENTS).flatMap(([k, runs]) => SCENARIOS.map((sc) => [`${k}/${sc}`, simulate(runs, sc, WILDFIRE_STATEMENT_POLICY)])));

describe("the offline replay with the statement table (plan 007, T5)", () => {
  it("twice gives the same full output, byte for byte", () => {
    const a = replayAll();
    const b = replayAll();
    expect(b).toEqual(a);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });

  it("chooses these statements at these seqs (one per student: the replay is one page visit)", () => {
    const chosen = Object.fromEntries(
      Object.entries(replayAll()).map(([k, r]) => [k, (r.statements ?? []).map((s) => [s.statementId, s.intent, s.run, s.supportSeq, s.posedSeq, s.raised])]),
    );
    expect(chosen).toEqual({
      "none/unanswered": [],
      "none/third-option": [],
      "defaults/unanswered": [["ST-W-003", "rival", 1, 6, 7, false]],
      "defaults/third-option": [["ST-W-003", "rival", 1, 7, 8, false]],
      "fair/unanswered": [["ST-W-003", "rival", 1, 3, 4, false]],
      "fair/third-option": [["ST-W-003", "rival", 1, 3, 4, false]],
      // Zones differing on terrain, vegetation and drought. Changed by plan 007 amendment 18: this was
      // ST-W-005 (raised by the confounded-comparison shown-by item); ST-W-005 is a procedure statement, and
      // the replay holds no wish to test (no thinking box, no answers), so the non-procedure ST-W-003 is posed.
      "confounded/unanswered": [["ST-W-003", "rival", 1, 7, 8, false]],
      "confounded/third-option": [["ST-W-003", "rival", 1, 7, 8, false]],
      // Two sparks in zone 1: the spark-location statement, raised.
      "twoSparks/unanswered": [["ST-W-003", "rival", 1, 3, 4, true]],
      "twoSparks/third-option": [["ST-W-003", "rival", 1, 3, 4, true]],
      "repeat/unanswered": [["ST-W-003", "rival", 1, 3, 4, false]],
      "repeat/third-option": [["ST-W-003", "rival", 1, 3, 4, false]],
    });
  });

  it("a posing counts as one intervention, after the rows' own; the rows still act as before", () => {
    const r = replayAll();
    expect(r["confounded/unanswered"]!.fired.map((f) => [f.row, f.intent, f.run])).toEqual([
      [3, "compare", 1],
      [3, "reason", 1],
    ]);
    expect(r["confounded/unanswered"]!.interventions).toBe(2);
    expect(r["repeat/third-option"]!.fired.map((f) => [f.row, f.intent, f.run])).toEqual([
      [6, "elicit", 3],
      [6, "notice", 3],
    ]);
  });

  it("without the table: no `statements` key, and nothing posed", () => {
    for (const [, runs] of Object.entries(STUDENTS)) {
      for (const sc of SCENARIOS) {
        const r = simulate(runs, sc);
        expect("statements" in r).toBe(false);
      }
    }
    expect(simulate(STUDENTS.fair!, "unanswered")).toEqual({ runs: 1, simGroup: simulate(STUDENTS.fair!, "unanswered").simGroup, fired: [], interventions: 0, refusedForBudget: 0, exhaustedAtRun: null });
  });
});

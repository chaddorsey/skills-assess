// Plan 029 round 2 (docs/plans/2026-12-10-029-intro-triads-investigation.md "Owner's second direction";
// docs/completion/029-R2.md): the owner's round-2 answers as the scheduler reads them, on SYNTHETIC flood records
// (flood-situations.testkit.ts) with the real situations and scheduler (replayFloodScaffold). The rows here are
// FIXTURES (IntroTriadRow literals), not the authored table: the mechanism is tested apart from which rows the owner
// approves.
//  - Part 1, IF-budget "exempt" ("Let the intro triad through anyway"): the intro triad is not held back by the budget.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { INTRO_TRIAD_OVER_BUDGET } from "../../evidence/intro-sequence";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
// A fixture row on a1p7 holding ST-F-032 (shown by a one-day storm) as its true sign.
const ROW_A1: IntroTriadRow = { id: "IF-X1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] };
const INTRO: FloodScaffoldDriverOptions = { intro: { rows: [ROW_A1], pageOrder: ORDER } };
const outcomes = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions) =>
  replayFloodScaffold(es, o).decisions.map((d) => `${d.candidate.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const seqOf = (r: LiveRecord, name: string, nth = 0) => r.entries().filter((e) => e.kind === "student-event" && e.name === name)[nth]!.seq;
const save = (r: LiveRecord, startedSeq: number, page = "a1p7"): EvidenceEntry =>
  r.record.append({ kind: "saved", item: `run:r2:${startedSeq}`, itemKind: "run", sessionId: "r2", startedSeq, pausedSeq: null, page, pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);

// The owner's case (the IF-budget row): run 1 and run 2 each close and the student WAITS, so each run's card and nudge
// are delivered (four moves: the visit's cap, D4 maxVisitMoves 4; run 2's two moves and its one card too); then the
// student saves run 2 and waits again.
function ownersCase(): LiveRecord {
  const r = new LiveRecord("a1p7", "r2");
  r.start({ storm: 3 }).ev("TimeSliderChanged", { value: 10 });
  r.end(LONG);
  idle(r, 30_000);
  r.restart().start({ storm: 1 }).ev("TimeSliderChanged", { value: 10 });
  r.end(LONG);
  idle(r, 30_000);
  save(r, seqOf(r, "SimulationStarted", 1));
  // The student waits, then looks at the graph (an entry at which the scheduler decides what is due).
  idle(r, 30_000).tab("graph");
  return r;
}

describe("plan 029 round 2, Part 1: IF-budget exempt (the owner: \"Let the intro triad through anyway\")", () => {
  it("the constant is the owner's answer", () => {
    expect(INTRO_TRIAD_OVER_BUDGET).toBe(true);
  });

  it("with the visit's cap of moves reached (and run 2's moves and card used), the intro triad is delivered; the other answer (wait) holds it", () => {
    const r = ownersCase();
    const on = outcomes(r.entries(), INTRO);
    // Four moves before the save: both runs' cards and both nudges delivered.
    expect(on.filter((d) => / delivered$/.test(d) && !d.startsWith("R-intro-triad"))).toEqual(["R-card delivered", "R-intro-runs delivered", "R-card delivered", "R-intro-save delivered"]);
    expect(on.filter((d) => d.startsWith("R-intro-triad"))).toEqual(["R-intro-triad delivered"]);
    // The answer not chosen ("wait for the next visit"): the budget suppresses it, as before round 2.
    const off = outcomes(r.entries(), { ...INTRO, introTriadOverBudget: false });
    expect(off.filter((d) => d.startsWith("R-intro-triad"))).toEqual(["R-intro-triad suppressed: budget: the visit's cap of moves already reached"]);
  });
});

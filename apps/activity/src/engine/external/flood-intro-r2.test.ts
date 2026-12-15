// Plan 030 round 2 (docs/plans/2026-12-10-030-intro-triads-investigation.md "Owner's second direction";
// docs/completion/030-R2.md): the owner's round-2 answers as the scheduler reads them, on SYNTHETIC flood records
// (flood-situations.testkit.ts) with the real situations and scheduler (replayFloodScaffold). The rows here are
// FIXTURES (IntroTriadRow literals), not the authored table: the mechanism is tested apart from which rows the owner
// approves.
//  - Part 1, IF-budget "exempt" ("Let the intro triad through anyway"): the intro triad is not held back by the budget.
//  - Part 3, the scope (the owner: "it should return to our prior paradigm after the first couple pages"): only the
//    first INTRO_SCOPE_MODEL_PAGES (2) model pages of the page order; on page 3 and later, with intro=1, the scheduler's
//    output is IDENTICAL to intro off.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { INTRO_SCOPE_MODEL_PAGES, INTRO_TRIAD_OVER_BUDGET, introScopePages } from "../../evidence/intro-sequence";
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

describe("plan 030 round 2, Part 1: IF-budget exempt (the owner: \"Let the intro triad through anyway\")", () => {
  it("the constant is the owner's answer", () => {
    expect(INTRO_TRIAD_OVER_BUDGET).toBe(true);
  });

  // Plan 030 BR2 (named edit of this branch's own test; was: "with the visit's cap of moves reached (and run 2's moves
  // and card used) ...", expecting ["R-card delivered", "R-intro-runs delivered", "R-card delivered", "R-intro-save
  // delivered"] before the save and the triad held under the other answer): the owner's BR2 rule holds ordinary cards
  // while the intro sequence is live (flood-situations.ts INTRO_LIVE_HOLDS), so on this record no card takes a move
  // before the intro triad: two moves (the two nudges) are used, the visit's cap is not reached, and the intro triad is
  // delivered under either answer. The exemption itself stays the owner's constant (above); this record no longer
  // reaches it.
  // Plan 031 iteration 3, I3-F2 (named edit): the nudge after each run is now the save point (R-intro-save), never the
  // runs point; was R-intro-runs at the runs before the save. The budget reading is unchanged.
  it("BR2: with ordinary cards held while the intro sequence is live, only the two nudges take moves before the save; the intro triad is delivered under either answer", () => {
    const r = ownersCase();
    const on = outcomes(r.entries(), INTRO);
    expect(on.filter((d) => / delivered$/.test(d) && !d.startsWith("R-intro-triad"))).toEqual(["R-intro-save delivered", "R-intro-save delivered"]);
    expect(on.filter((d) => d.startsWith("R-card") || d.startsWith("R-prove") || d.startsWith("R-revisit") || d.startsWith("R-triad"))).toEqual([]);
    expect(on.filter((d) => d.startsWith("R-intro-triad"))).toEqual(["R-intro-triad delivered"]);
    const off = outcomes(r.entries(), { ...INTRO, introTriadOverBudget: false });
    expect(off.filter((d) => d.startsWith("R-intro-triad"))).toEqual(["R-intro-triad delivered"]);
  });
});

// Fixture rows for every activity, each offered on its pages, so that only the scope decides.
const ROW_A2: IntroTriadRow = { id: "IF-X2", curriculum: "geo-flood-678", activity: "a2", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a2p1", "a2p6"], truths: [false, false, true] };
const ROW_A3: IntroTriadRow = { id: "IF-X3", curriculum: "geo-flood-678", activity: "a3", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a3p4"], truths: [false, false, true] };
const ROW_A4: IntroTriadRow = { id: "IF-X4", curriculum: "geo-flood-678", activity: "a4", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a4p5"], truths: [false, false, true] };
const ALL: FloodScaffoldDriverOptions = { intro: { rows: [ROW_A1, ROW_A2, ROW_A3, ROW_A4], pageOrder: ORDER } };
// A visit to `page`: three runs (three-day, one-day, one-day), a save of run 2, quiet moments between.
function visit(page: string): LiveRecord {
  const r = new LiveRecord(page, "r2");
  r.start({ storm: 3 }).end(LONG);
  idle(r, 30_000).tab("graph");
  r.restart().start({ storm: 1 }).end(LONG);
  idle(r, 30_000).tab("graph");
  save(r, seqOf(r, "SimulationStarted", 1), page);
  idle(r, 30_000).tab("maps");
  r.restart().start({ storm: 1 }).end(LONG);
  idle(r, 30_000).tab("graph");
  return r;
}

describe("plan 030 round 2, Part 3: the intro scope (the first two model pages of the page order)", () => {
  it("the scope is the first INTRO_SCOPE_MODEL_PAGES = 2 pages of the list: flood a1p7, a2p1", () => {
    expect(INTRO_SCOPE_MODEL_PAGES).toBe(2);
    expect(introScopePages(ORDER)).toEqual(["a1p7", "a2p1"]);
  });

  it("in scope (a1p7, a2p1) the sequence fires", () => {
    for (const page of ["a1p7", "a2p1"]) {
      const rows = replayFloodScaffold(visit(page).entries(), ALL).decisions.filter((d) => d.candidate.row.startsWith("R-intro"));
      expect(rows.length, page).toBeGreaterThan(0);
    }
  });

  it("on page 3 and later, with intro=1, the scheduler's output (decisions, facts, candidates, pending) is identical to intro off; a row offered there is never posed", () => {
    for (const page of ["a2p6", "a3p4", "a4p5"]) {
      const es = visit(page).entries();
      expect(replayFloodScaffold(es, ALL), page).toEqual(replayFloodScaffold(es));
    }
    // Not vacuous: with a wider scope (round 1's "every activity's first model page" read as 4 pages) a3p4 would fire.
    const es = visit("a3p4").entries();
    const wider = replayFloodScaffold(es, { intro: { rows: [ROW_A3], pageOrder: ["a3p4", ...ORDER.filter((p) => p !== "a3p4")] } });
    expect(wider.decisions.some((d) => d.candidate.row.startsWith("R-intro"))).toBe(true);
  });
});

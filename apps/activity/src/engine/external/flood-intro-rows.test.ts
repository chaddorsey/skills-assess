// Plan 029, unit U7 (docs/plans/2026-12-10-029-intro-triads-investigation.md B7, U7 "Done when": "scheduler tests: after
// run 1 closes with no save, R-intro-runs is raised and dropped by a Start; after run 2 closes showing ST-F-032 and
// nothing saved, R-intro-save points at `page:save-run`; dropped by a `saved` entry; never raised without `intro=1`
// (E2/H2 harness output byte-identical)"). The harness half is the pins (docs/completion/029-U1-U8.md, gate table).
// SYNTHETIC flood records (flood-situations.testkit.ts), the real situations and scheduler (replayFloodScaffold).
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_INTRO_RUNS_ROW, FLOOD_INTRO_SAVE_ROW, FLOOD_INTRO_TRIAD_ROW, FLOOD_SITUATION_ROWS, type FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const IF1: IntroTriadRow = { id: "IF-1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-001", "ST-F-002", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [true, false, true] };
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const INTRO: FloodScaffoldDriverOptions = { intro: { rows: [IF1], pageOrder: ORDER } };
const cand = (c: FloodCandidate) => `${c.row} @${c.triggerSeq}${c.points.length ? ` ${c.points.join(",")}` : ""}`;
const intro = (cs: readonly FloodCandidate[]) => cs.filter((c) => c.row.startsWith("R-intro")).map(cand);
const decisions = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions = INTRO) =>
  replayFloodScaffold(es, o)
    .decisions.filter((d) => d.candidate.row.startsWith("R-intro"))
    .map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const seqOf = (r: LiveRecord, name: string, nth = 0) => r.entries().filter((e) => e.kind === "student-event" && e.name === name)[nth]!.seq;
const save = (r: LiveRecord, startedSeq: number): EvidenceEntry =>
  r.record.append({ kind: "saved", item: `run:u7:${startedSeq}`, itemKind: "run", sessionId: "u7", startedSeq, pausedSeq: null, page: "a1p7", pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);

// Run 1: a three-day storm (it shows ST-F-001 and ST-F-002, not ST-F-032: ST-F-032's G3 entry holds a short storm).
// Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): no longer so. Run 1 now also shows
// ST-F-032 (and ST-F-009) at C, hour 96 (flooded after its rain stopped); the cases below still hold, since the save point
// is raised only from run N - 1 = 2.
// Run 2: a one-day storm (it shows ST-F-032, condition C).
const run1 = (r: LiveRecord) => r.start({ storm: 3 }).end(LONG);
const run2 = (r: LiveRecord) => r.restart().start({ storm: 1 }).end(LONG);

describe("plan 029 U7: the rows are data apart from the table", () => {
  it("three rows, none in FLOOD_SITUATION_ROWS; the points are moves (priorities 6 and 5), the triad a card", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => r.id.startsWith("R-intro"))).toBe(false);
    expect([FLOOD_INTRO_RUNS_ROW, FLOOD_INTRO_SAVE_ROW, FLOOD_INTRO_TRIAD_ROW].map((r) => [r.id, r.card, r.priority, r.dropWhen])).toEqual([
      ["R-intro-runs", false, 6, "run-started"],
      ["R-intro-save", false, 5, "saved"],
      ["R-intro-triad", true, 2, null],
    ]);
  });
});

describe("plan 029 U7: R-intro-runs", () => {
  it("after run 1 closes with no save it is raised (a point at Start) and dropped by a Start", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    const close = seqOf(r, "SimulationEnded");
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([`R-intro-runs @${close} start-stop-button`]);
    // The student starts run 2 inside the quiet interval: dropped.
    r.restart().start({ storm: 1 });
    expect(decisions(r.entries())).toEqual([`R-intro-runs:${close} suppressed: did it unaided first (a run started)`]);
  });
});

describe("plan 029 U7: R-intro-save", () => {
  it("after run 2 closes showing ST-F-032, nothing saved: raised, pointing at page:save-run; delivered at the quiet moment when the budget allows", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    run2(r);
    const close2 = seqOf(r, "SimulationEnded", 1);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([`R-intro-runs @${seqOf(r, "SimulationEnded")} start-stop-button`, `R-intro-save @${close2} page:save-run`]);
    idle(r, 30_000).tab("graph");
    // Under B9 Q5b's default (the nudges are moves of the run's budget: INTRO_NUDGES_USE_MOVES), this run's card and
    // display point take its two moves, so the point is suppressed. MEASURED, recorded in docs/completion/029-U1-U8.md.
    expect(decisions(r.entries())).toEqual([`R-intro-runs:${seqOf(r, "SimulationEnded")} suppressed: did it unaided first (a run started)`, `R-intro-save:${close2} suppressed: budget: two moves already this run`]);
    // With the other answer to Q5b (the nudges outside the move budget), it is delivered at the quiet moment.
    expect(decisions(r.entries(), { ...INTRO, introNudgesUseMoves: false })).toContain(`R-intro-save:${close2} delivered`);
  });

  it("dropped by a saved entry for a run of the page (before it was delivered)", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    run2(r);
    const close2 = seqOf(r, "SimulationEnded", 1);
    save(r, seqOf(r, "SimulationStarted", 1));
    expect(decisions(r.entries())).toContain(`R-intro-save:${close2} suppressed: did it unaided first (a save)`);
  });

  it("not raised once the page has a save; nothing at all once an intro row was put up", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    save(r, seqOf(r, "SimulationStarted"));
    run2(r);
    // Only run 1's close (before the save) raised a point.
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates).filter((c) => !c.startsWith("R-intro-triad"))).toEqual([`R-intro-runs @${seqOf(r, "SimulationEnded")} start-stop-button`]);
    const shown = new LiveRecord("a1p7", "u7b");
    shown.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: IF1.signs.map((idea, i) => ({ sibling: ["chick", "crocodile", "rabbit"][i], idea, text: "t" })) } } as never);
    run1(shown);
    run2(shown);
    expect(intro(replayFloodScaffold(shown.entries(), INTRO).candidates)).toEqual([]);
  });

  it("N = 3: no supporting run by run 3 gives one more runs point at run 3, then the save point anyway after run 4", () => {
    // Two-day storms that show no sign of IF-1 (before plan 029 R3: LONG, showing ST-F-012, ST-F-013 and ST-F-042).
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): a two-day storm with LONG
    // (flooded at its rain-stop hour 72) now shows ST-F-032, a true sign of IF-1, at C, so runs 2 and 3 raised the save point
    // and the N = 3 fallback was no longer exercised. The runs now flood and drain before the rain stops (dry from hour 70):
    // no condition past the stop holds, so no seen-enough moment and no sign of IF-1. Was `.end(LONG)`.
    const drainedBeforeStop = curveSeries({ from: 10, peakHour: 40, until: 70, peak: 900 }, 337);
    const r = new LiveRecord("a1p7", "u7");
    for (let i = 0; i < 4; i++) {
      if (i > 0) r.restart();
      r.start({ storm: 2 }).end(drainedBeforeStop);
    }
    const closes = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([
      `R-intro-runs @${closes[0]} start-stop-button`,
      `R-intro-runs @${closes[1]} start-stop-button`,
      `R-intro-runs @${closes[2]} start-stop-button`,
      `R-intro-save @${closes[3]} page:save-run`,
    ]);
  });
});

describe("plan 029 U7: never raised without intro=1", () => {
  it("the same records with no intro option raise no intro row, and every other candidate and decision is as before", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    run2(r);
    save(r, seqOf(r, "SimulationStarted", 1));
    idle(r, 30_000).tab("graph");
    const off = replayFloodScaffold(r.entries());
    expect(off.candidates.some((c) => c.row.startsWith("R-intro"))).toBe(false);
    // With the option but no row on the page (a2p1 is not a1's anchor), nothing of it either.
    const elsewhere = new LiveRecord("a2p1", "u7c");
    run1(elsewhere);
    run2(elsewhere);
    expect(replayFloodScaffold(elsewhere.entries(), INTRO)).toEqual(replayFloodScaffold(elsewhere.entries()));
  });
});

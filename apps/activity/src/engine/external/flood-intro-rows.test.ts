// Plan 030, unit U7 (docs/plans/2026-12-10-030-intro-triads-investigation.md B7, U7 "Done when": "scheduler tests: after
// run 1 closes with no save, R-intro-runs is raised and dropped by a Start; after run 2 closes showing ST-F-032 and
// nothing saved, R-intro-save points at `page:save-run`; dropped by a `saved` entry; never raised without `intro=1`
// (E2/H2 harness output byte-identical)"). The harness half is the pins (docs/completion/030-U1-U8.md, gate table).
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
// Run 2: a one-day storm (it shows ST-F-032, condition C).
const run1 = (r: LiveRecord) => r.start({ storm: 3 }).end(LONG);
const run2 = (r: LiveRecord) => r.restart().start({ storm: 1 }).end(LONG);

describe("plan 030 U7: the rows are data apart from the table", () => {
  it("three rows, none in FLOOD_SITUATION_ROWS; the points are moves (priorities 6 and 5), the triad a card", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => r.id.startsWith("R-intro"))).toBe(false);
    expect([FLOOD_INTRO_RUNS_ROW, FLOOD_INTRO_SAVE_ROW, FLOOD_INTRO_TRIAD_ROW].map((r) => [r.id, r.card, r.priority, r.dropWhen])).toEqual([
      ["R-intro-runs", false, 6, "run-started"],
      ["R-intro-save", false, 5, "saved"],
      ["R-intro-triad", true, 2, null],
    ]);
  });
});

// Plan 031 iteration 3, I3-F2 (named edits in this block; docs/completion/031-F.md): R-intro-runs is never raised; the
// save point is raised at the FIRST close (whatever the run shows), at the stable anchor runs:save. Was: R-intro-runs
// after run 1 at Start; the save from run 2 only when the run showed a true sign; the run-4 fallback; page:save-run.
describe("plan 030 U7 / plan 031 I3-F2: no runs point; the save point from run 1", () => {
  it("I3-F2: after run 1 closes with no save, the save point (not the runs point) is raised at runs:save, and a Start drops it", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    const close = seqOf(r, "SimulationEnded");
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([`R-intro-save @${close} runs:save`]);
    r.restart().start({ storm: 1 });
    expect(decisions(r.entries())).toEqual([`R-intro-save:${close} suppressed: did it unaided first (a run started)`]);
  });
});

describe("plan 030 U7: R-intro-save", () => {
  it("I3-F2: run 1 and run 2 each raise the save point (nothing saved); run 2's is delivered at the quiet moment", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    run2(r);
    const close1 = seqOf(r, "SimulationEnded");
    const close2 = seqOf(r, "SimulationEnded", 1);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([`R-intro-save @${close1} runs:save`, `R-intro-save @${close2} runs:save`]);
    idle(r, 30_000).tab("graph");
    expect(decisions(r.entries())).toEqual([`R-intro-save:${close1} suppressed: did it unaided first (a run started)`, `R-intro-save:${close2} delivered`]);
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

  it("I3-F2: not raised once the page has a save (the triad is offered instead)", () => {
    const r = new LiveRecord("a1p7", "u7");
    run1(r);
    save(r, seqOf(r, "SimulationStarted"));
    run2(r);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates).filter((c) => !c.startsWith("R-intro-triad"))).toEqual([`R-intro-save @${seqOf(r, "SimulationEnded")} runs:save`]);
  });

  it("I3-F2: runs that show no sign of the row raise the save point all the same (no true-sign wait, no run-4 fallback)", () => {
    const r = new LiveRecord("a1p7", "u7");
    for (let i = 0; i < 2; i++) {
      if (i > 0) r.restart();
      r.start({ storm: 2 }).end(LONG);
    }
    const closes = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").map((e) => e.seq);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([`R-intro-save @${closes[0]} runs:save`, `R-intro-save @${closes[1]} runs:save`]);
  });

  it("I3-F2: at most two save points are delivered on a page (counted from the record's points at runs:save, and at the old page:save-run)", () => {
    const r = new LiveRecord("a1p7", "u7");
    const point = (id: string) => r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "pointAt", target: { kind: "anchor", id } } } as never);
    point("runs:save");
    point("page:save-run");
    run1(r);
    expect(intro(replayFloodScaffold(r.entries(), INTRO).candidates)).toEqual([]);
  });
});

describe("plan 030 U7: never raised without intro=1", () => {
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

// Plan 030 EP (docs/completion/030-EP.md): the owner's round-4 answer R4-card-over-signs = wait ("Yes: the ordinary card
// waits until the signs are cleared"; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json, the row as seen
// in docs/pedagogy/review/evo-round-4-2026-12-11/extra-sections.json). On SYNTHETIC flood records with the real
// situations and scheduler (replayFloodScaffold): an ordinary card due while the answered intro triad's signs are on the
// screen WAITS (pending, not decided), and is delivered once the record shows the family's leave.
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { introSignsUp } from "../../evidence/intro-sequence";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_SCAFFOLD_DEFAULTS } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const SIBS = ["chick", "crocodile", "rabbit"];
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const ROW: IntroTriadRow = { id: "IF-X1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] };
const INTRO: FloodScaffoldDriverOptions = { decisions: FLOOD_SCAFFOLD_DEFAULTS, intro: { rows: [ROW], pageOrder: ORDER } };
const starts = (r: LiveRecord) => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
const shown = (r: LiveRecord) => r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: ROW.signs.map((idea, i) => ({ idea, sibling: SIBS[i] })) } } as never);
const leave = (r: LiveRecord, siblings = SIBS) => r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "familyLeave", siblings } } as never);

// Two runs, a save of run 2, the intro triad put up and answered; then run 3 (`leaveAt`: where the family leaves).
function visit(leaveAt: "run3-start" | "never" | "after-run3"): { r: LiveRecord; run3: number } {
  const r = new LiveRecord("a1p7", "ep");
  r.start({ storm: 3 }).end(LONG);
  idle(r, 30_000);
  r.restart().start({ storm: 3 }).end(LONG);
  idle(r, 30_000);
  const run2 = starts(r)[1]!;
  r.record.append({ kind: "saved", item: `run:ep:${run2}`, itemKind: "run", sessionId: "ep", startedSeq: run2, pausedSeq: null, page: "a1p7", pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  idle(r, 30_000).tab("graph");
  shown(r);
  const s = r.record.append({ kind: "support", decisionKey: `intro:IF-X1:run:ep:${run2}`, target: "ST-F-032", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" } as never);
  const p = r.record.append({ kind: "statement", statementId: "ST-F-032", presenter: "activity", words: "w", response: null, supportSeq: s.seq } as never);
  r.record.append({ kind: "statement", statementId: "ST-F-032", posedSeq: p.seq, response: "agree", evidence: [{ kind: "run", run: 2 }], prediction: null, assistance: "prompted-content", supportSeq: s.seq } as never);
  idle(r, 5_000);
  r.restart().start({ storm: 3 });
  if (leaveAt === "run3-start") leave(r);
  r.end(LONG);
  const run3 = starts(r)[2]!;
  idle(r, 30_000).tab("maps");
  if (leaveAt === "after-run3") {
    leave(r);
    idle(r, 30_000).tab("graph");
  }
  return { r, run3 };
}
const run3Cards = (r: LiveRecord, run3: number) =>
  replayFloodScaffold(r.entries(), INTRO).decisions.filter((d) => /^R-(card|revisit|triad)$/.test(d.candidate.row) && d.candidate.triggerSeq > run3).map((d) => `${d.outcome}${d.why ? `: ${d.why}` : ""}`);

describe("plan 030 EP: R4-card-over-signs = wait", () => {
  it("introSignsUp: up after the intro showSigns; still up after a partial leave; cleared by the leave of every sibling, by a page change or a load", () => {
    const r = new LiveRecord("a1p7", "ep");
    const rows = [ROW];
    expect(introSignsUp(r.entries(), rows)).toBe(false);
    shown(r);
    expect(introSignsUp(r.entries(), rows)).toBe(true);
    leave(r, ["chick"]);
    expect(introSignsUp(r.entries(), rows)).toBe(true);
    leave(r, ["crocodile", "rabbit"]);
    expect(introSignsUp(r.entries(), rows)).toBe(false);
    shown(r);
    r.record.append({ kind: "rung", enteredRung: "a2p1" } as never);
    expect(introSignsUp(r.entries(), rows)).toBe(false);
    // A showing that is not an intro row's is not the intro triad's signs.
    r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: [{ idea: "ST-F-001", sibling: "chick" }] } } as never);
    expect(introSignsUp(r.entries(), rows)).toBe(false);
  });

  it("the family leaves at run 3's Start: run 3's card is delivered (as in BR4)", () => {
    const { r, run3 } = visit("run3-start");
    expect(run3Cards(r, run3)).toEqual(["delivered", "suppressed: budget: one card already this run"]);
  });

  it("the signs never cleared: run 3's card is NOT decided (it waits, pending)", () => {
    const { r, run3 } = visit("never");
    expect(run3Cards(r, run3)).toEqual([]);
    expect(replayFloodScaffold(r.entries(), INTRO).pending.some((c) => c.row === "R-card")).toBe(true);
  });

  it("the signs cleared after run 3: the waiting cards are decided only then (no longer pending)", () => {
    const { r, run3 } = visit("after-run3");
    const leftAt = r.entries().filter((e) => e.kind === "action-dispatched" && (e as { action: { type: string } }).action.type === "familyLeave").at(-1)!.at;
    const cards = replayFloodScaffold(r.entries(), INTRO).decisions.filter((d) => /^R-(card|revisit|triad)$/.test(d.candidate.row) && d.candidate.triggerSeq > run3);
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((d) => d.at >= leftAt)).toBe(true);
    expect(replayFloodScaffold(r.entries(), INTRO).pending.some((c) => c.row === "R-card")).toBe(false);
  });

  it("intro off: a showSigns in the record holds nothing", () => {
    const { r } = visit("never");
    const off = replayFloodScaffold(r.entries(), { decisions: FLOOD_SCAFFOLD_DEFAULTS }).decisions.filter((d) => d.candidate.row === "R-card");
    expect(off.length).toBeGreaterThan(0);
  });
});

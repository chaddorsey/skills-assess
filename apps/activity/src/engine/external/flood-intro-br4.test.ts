// Plan 030 BR4 (docs/completion/030-BR4.md): the owner's round-3 answer BR3-budget = "follow" ("Yes: intro moves do not
// count against the limit"; docs/pedagogy/review/answers-2026-12-11-evo-round-3/responses.json, the row as the owner saw
// it in docs/pedagogy/review/evo-round-3-2026-12-11/extra-sections.json). The runs nudge, the save nudge and the intro
// triad are outside the page visit's cap of moves (D4 maxVisitMoves 4), so an ordinary card may follow the answered
// intro triad on the same visit. On SYNTHETIC flood records (flood-situations.testkit.ts) with the real situations and
// scheduler (replayFloodScaffold); the intro row is a FIXTURE (as flood-intro-r2.test.ts's).
import type { EvidenceEntry, IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { INTRO_MOVES_USE_VISIT_CAP } from "../../evidence/intro-sequence";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_SCAFFOLD_DEFAULTS } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const SIBS = ["chick", "crocodile", "rabbit"];
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const ROW_A1: IntroTriadRow = { id: "IF-X1", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] };
// Flood's own D4 (per run, maxVisitMoves 4), as the page passes it.
const INTRO: FloodScaffoldDriverOptions = { decisions: FLOOD_SCAFFOLD_DEFAULTS, intro: { rows: [ROW_A1], pageOrder: ORDER } };
const outcomes = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions) =>
  replayFloodScaffold(es, o).decisions.map((d) => `${d.candidate.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const startSeqs = (r: LiveRecord) => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);

// a1p7: two unwatched Long runs (a display point takes a move), the student waiting after each (the runs point is
// delivered after each: with the fixture row the save point is not raised), a save of run 2, the intro triad at the quiet
// moment (its put-up as the presenter dispatches it); then the triad answered (its support as the presenter writes it),
// and a third unwatched run. Moves before run 3: display, runs, runs, intro triad = 4 = the visit's cap.
function visit(): { r: LiveRecord; run3: number } {
  const r = new LiveRecord("a1p7", "br4");
  r.start({ storm: 3 }).end(LONG);
  idle(r, 30_000);
  r.restart().start({ storm: 3 }).end(LONG);
  idle(r, 30_000);
  const run2 = startSeqs(r)[1]!;
  r.record.append({ kind: "saved", item: `run:br4:${run2}`, itemKind: "run", sessionId: "br4", startedSeq: run2, pausedSeq: null, page: "a1p7", pieces: ["picture"], reproducible: false, reason: "fixture", assistance: "unaided", supportSeq: null } as never);
  idle(r, 30_000).tab("graph");
  // The presenter's put-up (features/intro-sequence.ts): the row's three signs, in order.
  r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "showSigns", signs: ROW_A1.signs.map((idea, i) => ({ idea, sibling: SIBS[i] })) } } as never);
  const s = r.record.append({ kind: "support", decisionKey: `intro:IF-X1:run:br4:${run2}`, target: "ST-F-032", intent: "compare", ladderRung: 6, source: "rules", presenter: "sibling" } as never);
  const p = r.record.append({ kind: "statement", statementId: "ST-F-032", presenter: "activity", words: "w", response: null, supportSeq: s.seq } as never);
  r.record.append({ kind: "statement", statementId: "ST-F-032", posedSeq: p.seq, response: "agree", evidence: [{ kind: "run", run: 2 }], prediction: null, assistance: "prompted-content", supportSeq: s.seq } as never);
  idle(r, 5_000);
  // Plan 030 EP (R4-card-over-signs = wait): at run 3's Start the presenter sends the intro triad's siblings away
  // (features/intro-sequence.ts), so its signs are cleared before run 3's ordinary card is due.
  r.restart().start({ storm: 3 });
  r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "familyLeave", siblings: SIBS } } as never);
  r.end(LONG);
  const run3 = startSeqs(r)[2]!;
  idle(r, 30_000).tab("maps");
  return { r, run3 };
}

// Plan 031 iteration 3, I3-F2 (named edit): the nudge after each run is now the save point (R-intro-save), never the
// runs point; was R-intro-runs at the runs before the save. The budget reading is unchanged.
describe("plan 030 BR4: BR3-budget follow (intro moves are outside the visit's cap of moves)", () => {
  it("the constant is the owner's answer", () => {
    expect(INTRO_MOVES_USE_VISIT_CAP).toBe(false);
  });

  it("the record reaches the cap under the old rule: with introUsesVisitCap true, run 3's ordinary cards are suppressed by the visit's cap", () => {
    const { r } = visit();
    const old = outcomes(r.entries(), { ...INTRO, introUsesVisitCap: true });
    expect(old.filter((d) => d.startsWith("R-intro"))).toEqual(["R-intro-save delivered", "R-intro-save delivered", "R-intro-triad delivered"]);
    const cards = old.filter((d) => /^R-(card|revisit|triad) /.test(d));
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.every((d) => d.endsWith("budget: the visit's cap of moves already reached"))).toBe(true);
  });

  it("the owner's answer (default): the same record delivers run 3's first ordinary card on the same visit; nothing is held by the visit's cap", () => {
    const { r, run3 } = visit();
    const decided = replayFloodScaffold(r.entries(), INTRO).decisions;
    const now = decided.map((d) => `${d.candidate.row} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
    expect(now.filter((d) => d.startsWith("R-intro"))).toEqual(["R-intro-save delivered", "R-intro-save delivered", "R-intro-triad delivered"]);
    const run3Cards = decided.filter((d) => /^R-(card|revisit|triad)$/.test(d.candidate.row) && d.candidate.triggerSeq > run3);
    expect(run3Cards.map((d) => d.outcome)).toEqual(["delivered", "suppressed"]);
    expect(run3Cards[1]!.why).toBe("budget: one card already this run");
    expect(now.filter((d) => d.endsWith("budget: the visit's cap of moves already reached"))).toEqual([]);
  });

  it("only the visit cap's suppressions differ between the two rules (the run's own budget is unchanged)", () => {
    const { r } = visit();
    const a = outcomes(r.entries(), INTRO);
    const b = outcomes(r.entries(), { ...INTRO, introUsesVisitCap: true });
    const capped = (d: string) => d.endsWith("budget: the visit's cap of moves already reached");
    expect(b.filter((d) => !capped(d))).toEqual(a.filter((d) => d.startsWith("R-intro") || d.startsWith("R-display")));
    expect(a.filter((d) => !d.startsWith("R-intro") && !d.startsWith("R-display"))).toEqual(["R-card delivered", "R-card suppressed: budget: one card already this run", "R-suggest suppressed: budget: one card already this run"]);
  });

  it("intro off: the option changes nothing (no intro row is raised)", () => {
    const { r } = visit();
    expect(JSON.stringify(replayFloodScaffold(r.entries(), {}))).toBe(JSON.stringify(replayFloodScaffold(r.entries(), { introUsesVisitCap: true })));
  });
});

// Plan 030, Part C, units C-U3 and C-U5 (docs/plans/2026-12-10-030-intro-triads-investigation.md C3 units table):
//  C-U3 "scheduler test: answered + later seen-enough on a2p6 -> point at `page:test-this`; none on a1p7 or a4p5; pins
//        unchanged with the switch off" (the pins: docs/completion/030-C.md, gate table);
//  C-U5 "scheduler test on a4p5: a run with no held statement shown and no claim -> point at the words box".
// SYNTHETIC flood records (flood-situations.testkit.ts: unit F2's LiveRecord curves, not captured runs), the real
// situations and scheduler (replayFloodScaffold) with the arc option as features/engine.ts passes it with intro=1.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodCurriculum } from "../../curricula/geo-flood-678";
import { arcStagesOf } from "../../evidence/arc-stages";
import { planTestClaim, testFromIdsOf } from "../../evidence/claims";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW, FLOOD_SITUATION_ROWS, type FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, cited, curveSeries, idle, stance } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const DRY = curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337);
const ORDER = floodCurriculum.pageOrder!;
const ARC: FloodScaffoldDriverOptions = { arc: { pageOrder: ORDER, stages: arcStagesOf(floodCurriculum), testFromIds: testFromIdsOf(floodCurriculum.statements) } };
const cand = (c: FloodCandidate) => `${c.row}${c.claim ? `(${c.claim})` : ""} @${c.triggerSeq} ${c.points.join(",")}`;
const arcCands = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions = ARC) => replayFloodScaffold(es, o).candidates.filter((c) => c.row === "R-adapt" || c.row === "R-author").map(cand);
const arcDecisions = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions = ARC) =>
  replayFloodScaffold(es, o)
    .decisions.filter((d) => d.candidate.row === "R-adapt" || d.candidate.row === "R-author")
    .map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
// A run the student watches (an attention signal, so no display point takes its moves) and its natural end.
const run = (r: LiveRecord, series = LONG) => {
  if (r.entries().some((e) => e.kind === "student-event" && e.name === "SimulationStarted")) r.restart();
  r.start({ storm: 3 }).ev("TimeSliderChanged", { value: 10 });
  r.end(series);
  return r;
};
const runOrdinal = (r: LiveRecord) => r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded").length;
const adapt = (r: LiveRecord, from: string) => r.record.append(planTestClaim(r.entries(), { text: `My words about ${from}.`, from })!);
// The adapt moment: answered citing run 1, a later run shows it again, answered again (the card shows "Test this").
const adaptMoment = (page: string) => {
  const r = new LiveRecord(page, "arc");
  run(r);
  cited(r, "ST-F-001", "agree", [runOrdinal(r)]);
  run(r);
  const answer = cited(r, "ST-F-001", "agree", [runOrdinal(r)]);
  return { r, answer };
};

describe("plan 030 Part C: the arc's rows are data apart from the table", () => {
  it("two rows, neither in FLOOD_SITUATION_ROWS; wordless points (moves, not cards), priority 6, each with its own drop", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => r.id === "R-adapt" || r.id === "R-author")).toBe(false);
    expect([FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW].map((r) => [r.id, r.card, r.priority, r.dropWhen, r.move])).toEqual([
      ["R-adapt", false, 6, "adapted", "point:test-this"],
      ["R-author", false, 6, "authored", "point:words"],
    ]);
  });
});

describe("plan 030 C-U3: R-adapt (stage 2)", () => {
  it("answered + a later seen-enough on a2p6 -> a point at page:test-this, raised at the re-answer, delivered at the quiet moment", () => {
    const { r, answer } = adaptMoment("a2p6");
    expect(arcCands(r.entries())).toEqual([`R-adapt(ST-F-001) @${answer.seq} page:test-this`]);
    idle(r, 30_000).tab("graph");
    expect(arcDecisions(r.entries())).toEqual([`R-adapt:${answer.seq} delivered`]);
  });

  it("none on a1p7 (stage 1) or a4p5 (stage 3), the same record (a4p5 raises R-author at its first run instead: C-U5)", () => {
    for (const p of ["a1p7", "a4p5"]) expect(arcCands(adaptMoment(p).r.entries()).filter((c) => c.startsWith("R-adapt")), p).toEqual([]);
    expect(arcCands(adaptMoment("a1p7").r.entries())).toEqual([]);
  });

  it("not on the first answer (no later run has shown it yet), and not once the statement is adapted", () => {
    const r = new LiveRecord("a2p6", "arc");
    run(r);
    cited(r, "ST-F-001", "agree", [1]);
    expect(arcCands(r.entries())).toEqual([]);
    const { r: r2 } = adaptMoment("a3p4");
    expect(arcCands(r2.entries())).toHaveLength(1);
    const r3 = new LiveRecord("a2p6", "arc");
    run(r3);
    cited(r3, "ST-F-001", "agree", [1]);
    adapt(r3, "ST-F-001");
    run(r3);
    cited(r3, "ST-F-001", "agree", [2]);
    expect(arcCands(r3.entries())).toEqual([]);
  });

  it("dropped when the student adapts the statement first (unaided); never delivered while a run is open", () => {
    const { r, answer } = adaptMoment("a2p6");
    adapt(r, "ST-F-001");
    expect(arcDecisions(r.entries())).toEqual([`R-adapt:${answer.seq} suppressed: did it unaided first (adapted)`]);
    // A run started at once after the answer: the point waits for its close.
    const { r: r2, answer: a2 } = adaptMoment("a2p6");
    r2.restart().start({ storm: 3 });
    idle(r2, 60_000).ev("TimeSliderChanged", { value: 20 });
    expect(arcDecisions(r2.entries())).toEqual([]);
    r2.end(LONG);
    idle(r2, 30_000).tab("graph");
    expect(arcDecisions(r2.entries())).toEqual([`R-adapt:${a2.seq} delivered`]);
  });

  // Plan 030 BR4 (the owner's BR3-adapt-cmm "count"; docs/completion/030-BR4.md): the first answer may be a "Change my
  // mind" session's, recorded in PW1's shape (the counterclaim's support "R-prove:...", its posing, then ONE disagree
  // citing the session's runs). The jsdom walk on a2p6 is features/arc-a2p6-cmm.test.ts.
  it("BR4: a \"Change my mind\" answer (a disagree citing a run on a counterclaim's posing) counts as the first answer", () => {
    const r = new LiveRecord("a2p6", "arc");
    run(r);
    const s = r.record.append({ kind: "support", decisionKey: "R-prove:9:ST-F-001", target: "ST-F-001", intent: "rival", ladderRung: 6, source: "rules", presenter: "activity" } as never);
    const p = r.record.append({ kind: "statement", statementId: "ST-F-001", presenter: "activity", words: "w", response: null, supportSeq: s.seq } as never);
    r.record.append({ kind: "statement", statementId: "ST-F-001", posedSeq: p.seq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: s.seq } as never);
    run(r);
    const answer = cited(r, "ST-F-001", "agree", [runOrdinal(r)]);
    expect(arcCands(r.entries())).toEqual([`R-adapt(ST-F-001) @${answer.seq} page:test-this`]);
  });

  it("without the arc option (intro off), nothing of it, and the whole output is unchanged by the option on a stage-1 page", () => {
    const { r } = adaptMoment("a2p6");
    expect(arcCands(r.entries(), {})).toEqual([]);
    const one = adaptMoment("a1p7").r;
    idle(one, 30_000).tab("graph");
    expect(JSON.stringify(replayFloodScaffold(one.entries(), ARC))).toBe(JSON.stringify(replayFloodScaffold(one.entries(), {})));
  });
});

describe("plan 030 C-U5: R-author (stage 3)", () => {
  it("on a4p5: a run with no held statement shown and no claim on the page -> a point at the words box (page:words)", () => {
    const r = new LiveRecord("a4p5", "arc");
    run(r, DRY);
    const close = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded")[0]!.seq;
    expect(arcCands(r.entries())).toEqual([`R-author @${close} page:words`]);
    idle(r, 30_000).tab("graph");
    expect(arcDecisions(r.entries())).toEqual([`R-author:${close} delivered`]);
  });

  it("not when the run showed a statement the student holds; not once the student wrote on the page; dropped by a write", () => {
    const held = new LiveRecord("a4p5", "arc");
    run(held);
    cited(held, "ST-F-001", "agree", [1]);
    run(held);
    expect(arcCands(held.entries()).filter((c) => c.startsWith("R-author"))).toEqual([`R-author @${held.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded")[0]!.seq} page:words`]);
    const wrote = new LiveRecord("a4p5", "arc");
    run(wrote, DRY);
    const close = wrote.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded")[0]!.seq;
    wrote.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "Levees push water downstream.", because: "", frame: null, evidence: [], ideaSource: "student", kept: false } as never);
    expect(arcDecisions(wrote.entries())).toEqual([`R-author:${close} suppressed: did it unaided first (wrote)`]);
    run(wrote, DRY);
    expect(arcCands(wrote.entries())).toEqual([`R-author @${close} page:words`]);
  });

  it("none on a2p6 or a3p4 (stage 2) ... until two UNPROMPTED adaptations: then a3p4 behaves as stage 3 (the early trigger)", () => {
    const r = new LiveRecord("a3p4", "arc");
    stance(r, "ST-F-009", "disagree");
    stance(r, "ST-F-032", "agree");
    run(r, DRY);
    expect(arcCands(r.entries())).toEqual([]);
    // Two adaptations, written on another page (a2p6), with no point at "Test this" before them: unprompted.
    r.rung("a2p6");
    adapt(r, "ST-F-009");
    adapt(r, "ST-F-032");
    r.rung("a3p4");
    run(r, DRY);
    const close2 = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationEnded")[1]!.seq;
    expect(arcCands(r.entries())).toEqual([`R-author @${close2} page:words`]);
  });

  it("a PROMPTED adaptation (a point at page:test-this after its card's posing) does not count toward the early trigger", () => {
    const r = new LiveRecord("a3p4", "arc");
    stance(r, "ST-F-009", "disagree");
    r.record.append({ kind: "action-dispatched", source: "rules", action: { type: "pointAt", target: { kind: "anchor", id: "page:test-this" } } } as never);
    r.rung("a2p6");
    adapt(r, "ST-F-009");
    r.rung("a3p4");
    stance(r, "ST-F-032", "agree");
    r.rung("a2p6");
    adapt(r, "ST-F-032");
    r.rung("a3p4");
    run(r, DRY);
    expect(arcCands(r.entries())).toEqual([]);
  });
});

// Plan 030, Part C, units C-U3 and C-U5 (docs/plans/2026-12-10-030-intro-triads-investigation.md C3 units table):
//  C-U3 "scheduler test: answered + later seen-enough on a2p6 -> point at `page:test-this`; none on a1p7 or a4p5; pins
//        unchanged with the switch off" (the pins: docs/completion/030-C.md, gate table);
//  C-U5 "scheduler test on a4p5: a run with no held statement shown and no claim -> point at the words box".
// SYNTHETIC flood records (flood-situations.testkit.ts: unit F2's LiveRecord curves, not captured runs), the real
// situations and scheduler (replayFloodScaffold) with the arc option as features/engine.ts passes it with intro=1.
// Plan 031 unit M (M2, named edits; the owner, 2026-12-15: "Retire the nudge"; docs/completion/031-M.md): R-adapt is
// retired. The C-U3 cases that pinned it (raised at a re-answer on a2p6, none on a1p7/a4p5, not on a first answer or
// after an adaptation, dropped by an adaptation, the BR4 "Change my mind" answer counting) are replaced by ONE case: the
// record that raised it raises nothing now. The rows case reads R-author's row alone. The "PROMPTED adaptation" case
// stays: records made before M2 hold points at page:test-this, and they still read as prompted.
import type { EvidenceEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { floodCurriculum } from "../../curricula/geo-flood-678";
import { arcStagesOf } from "../../evidence/arc-stages";
import { planTestClaim } from "../../evidence/claims";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_AUTHOR_ROW, FLOOD_SITUATION_ROWS, type FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, cited, curveSeries, idle, stance } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const DRY = curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337);
const ORDER = floodCurriculum.pageOrder!;
const ARC: FloodScaffoldDriverOptions = { arc: { pageOrder: ORDER, stages: arcStagesOf(floodCurriculum) } };
const cand = (c: FloodCandidate) => `${c.row}${c.claim ? `(${c.claim})` : ""} @${c.triggerSeq} ${c.points.join(",")}`;
const arcCands = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions = ARC) => replayFloodScaffold(es, o).candidates.filter((c) => (c.row as string) === "R-adapt" || c.row === "R-author").map(cand);
const arcDecisions = (es: readonly EvidenceEntry[], o: FloodScaffoldDriverOptions = ARC) =>
  replayFloodScaffold(es, o)
    .decisions.filter((d) => (d.candidate.row as string) === "R-adapt" || d.candidate.row === "R-author")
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

describe("plan 030 Part C: the arc's row is data apart from the table", () => {
  it("R-author, not in FLOOD_SITUATION_ROWS; a wordless point (a move, not a card), priority 6, with its own drop; no R-adapt row (plan 031 M2)", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => (r.id as string) === "R-adapt" || r.id === "R-author")).toBe(false);
    expect([FLOOD_AUTHOR_ROW].map((r) => [r.id, r.card, r.priority, r.dropWhen, r.move])).toEqual([["R-author", false, 6, "authored", "point:words"]]);
  });
});

describe("plan 031 M2: R-adapt retired (was plan 030 C-U3, stage 2)", () => {
  it("answered + a later seen-enough + answered again on a2p6 (the record that raised R-adapt before M2) -> nothing raised or decided", () => {
    const { r } = adaptMoment("a2p6");
    expect(arcCands(r.entries())).toEqual([]);
    idle(r, 30_000).tab("graph");
    expect(arcDecisions(r.entries())).toEqual([]);
  });

  it("without the arc option (intro off) the whole output on a stage-1 page is unchanged by the option", () => {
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

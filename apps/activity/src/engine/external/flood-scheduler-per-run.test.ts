// Plan 020, unit PA1 (the owner, 2026-12-08, verbatim: "one card per run yes. … Let page claims go before repeats for
// 4."; docs/completion/020-PA1.md): flood's D4 budget counted per RUN (D4 `per: "run"`, flood's default), and the
// page's own claims before repeats in D5's priority order (option `claimOrder`, flood-situations.ts floodClaimOrder).
// SYNTHETIC entries and candidates (the scheduler alone, as flood-scheduler-resources.test.ts), plus one replay of a
// LiveRecord through the scaffold.
import { describe, expect, it } from "vitest";
import { FLOOD_LEVEE_BANKS, type EvidenceEntry } from "@hazbot/contracts";
import { createFloodScheduler, replayFloodScaffold, type FloodDecision } from "./flood-scheduler";
import { FLOOD_SCAFFOLD_DEFAULTS, floodClaimIsRepeat, floodClaimOrder, type FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import { WILDFIRE_SCAFFOLD_DEFAULTS } from "../../curricula/wildfire-830/situations";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf, stance } from "./flood-situations.testkit";

const Q = 20_000;
let seq = 0;
let PAGE = "a2p1";
const rung = (at: number): EvidenceEntry => ({ seq: ++seq, at, rung: PAGE, kind: "rung", enteredRung: PAGE, actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const ev = (at: number, name: string, actor = "student"): EvidenceEntry =>
  ({ seq: ++seq, at, rung: PAGE, kind: "student-event", name, data: {}, actor, assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const card = (claim: string, e: EvidenceEntry, row: "R-card" | "R-revisit" = "R-card"): FloodCandidate => ({
  row, situation: row === "R-card" ? "S7" : "S9b", folded: null, move: row === "R-card" ? "pose:flood-card" : "revisit-stance", claim, page: PAGE, triggerSeq: e.seq, at: e.at, card: true, check: "moment", moment: { claim }, points: [], signPair: false,
});
const display = (claim: string, e: EvidenceEntry): FloodCandidate => ({
  row: "R-display", situation: "S4", folded: null, move: "attend:hazbot", claim, page: PAGE, triggerSeq: e.seq, at: e.at, card: false, check: "moment", moment: { claim }, points: ["graph"], signPair: null,
});
const show = (ds: readonly FloodDecision[]) => ds.map((d) => `${d.candidate.row} ${d.candidate.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);

// A visit to PAGE entered at 0; `start` and `end` are a run's Start and its natural end (the triggers T1 fires).
function visit(decisions: Parameters<typeof createFloodScheduler>[0] = {}, opts: Parameters<typeof createFloodScheduler>[1] = {}) {
  seq = 0;
  const s = createFloodScheduler(decisions, opts);
  const r = rung(0);
  s.observe(r, [{ trigger: "page-entered", seq: r.seq, page: PAGE, visit: 1 }], [], []);
  const observe = (e: EvidenceEntry, fired: FloodTriggerFired[] = [], cs: FloodCandidate[] = []) => s.observe(e, fired, [], cs);
  const start = (at: number) => {
    const e = ev(at, "SimulationStarted");
    observe(e, [{ trigger: "run-started", seq: e.seq } as FloodTriggerFired]);
    return e;
  };
  const end = (at: number, cs: (e: EvidenceEntry) => FloodCandidate[]) => {
    const e = ev(at, "SimulationEnded", "system");
    observe(e, [{ trigger: "run-ended", seq: e.seq } as FloodTriggerFired], cs(e));
    return e;
  };
  return { s, observe, start, end };
}

describe("D4 per run (fix 1)", () => {
  it("flood's default is per run; wildfire and the Lab keep per visit", () => {
    expect(FLOOD_SCAFFOLD_DEFAULTS.d4).toEqual({ maxMoves: 2, maxCards: 1, quietMs: 20_000, promptsCount: false, per: "run", maxVisitMoves: 4 });
    expect(WILDFIRE_SCAFFOLD_DEFAULTS.d4.per).toBe("visit");
    expect(labFace.situations!.defaults.d4.per).toBe("visit");
    expect({ ...labFace.situations!.defaults, d4: { ...labFace.situations!.defaults.d4, per: "run" } }).toEqual(FLOOD_SCAFFOLD_DEFAULTS);
  });

  it("one card per run: two runs, each raising a card, deliver two cards; within a run the second card is suppressed", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-005", e), card("ST-F-008", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered", "R-card ST-F-008 suppressed: budget: one card already this run"]);
    start(130_000);
    const e2 = end(200_000, (e) => [card("ST-F-006", e)]);
    expect(show(s.deliver(e2.at + Q))).toEqual(["R-card ST-F-006 delivered"]);
  });

  it("per visit (the alternative, plan 018's rule): the second run's card is suppressed", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit({ d4: { per: "visit" } });
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered"]);
    start(130_000);
    const e2 = end(200_000, (e) => [card("ST-F-006", e)]);
    expect(show(s.deliver(e2.at + Q))).toEqual(["R-card ST-F-006 suppressed: budget: one card already this visit"]);
  });

  it("the budget starts again at a Start: two moves used in run 1, a third move in run 1 is over, the next run's is delivered; a resume is no Start", () => {
    PAGE = "a2p1";
    const { s, observe, start, end } = visit();
    // The stretch before the first Start is a budget of its own: a point delivered there does not count in run 1.
    const a = ev(1_000, "TimeSliderChanged");
    observe(a, [], [display("ST-F-009", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual(["R-display ST-F-009 delivered"]);
    start(30_000);
    const e1 = end(100_000, (e) => [card("ST-F-005", e), display("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered", "R-display ST-F-005 delivered"]);
    const b = ev(130_000, "TimeSliderChanged");
    observe(b, [], [display("ST-F-008", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual(["R-display ST-F-008 suppressed: budget: two moves already this run"]);
    // A pause and a resume (SimulationStarted with no run-started: T1 fires none for a resume) do not reset it.
    observe(ev(160_000, "SimulationStopped"));
    observe(ev(161_000, "SimulationStarted"));
    observe(ev(162_000, "SimulationStopped"));
    const c = ev(163_000, "TimeSliderChanged");
    observe(c, [], [display("ST-F-032", c)]);
    expect(show(s.deliver(c.at + Q))).toEqual(["R-display ST-F-032 suppressed: budget: two moves already this run"]);
    // Run 2's Start: a new budget.
    start(200_000);
    const e2 = end(280_000, (e) => [display("ST-F-006", e)]);
    expect(show(s.deliver(e2.at + Q))).toEqual(["R-display ST-F-006 delivered"]);
  });

  it("a re-entry starts a new visit (the stretch before its first Start says 'this visit')", () => {
    PAGE = "a2p1";
    const { s, observe, start, end } = visit();
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered"]);
    const r = rung(150_000);
    observe(r, [{ trigger: "page-left", seq: r.seq, page: PAGE } as FloodTriggerFired, { trigger: "page-entered", seq: r.seq, page: PAGE, visit: 2 } as FloodTriggerFired]);
    const a = ev(151_000, "TimeSliderChanged");
    observe(a, [], [card("ST-F-006", a), card("ST-F-008", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual(["R-card ST-F-006 delivered", "R-card ST-F-008 suppressed: budget: one card already this visit"]);
  });

  it("the quiet interval still holds within a run: a card waits 20 s after the last act, and a later act pushes it back", () => {
    PAGE = "a2p1";
    const { s, observe, start, end } = visit();
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered"]);
    start(130_000);
    const e2 = end(200_000, (e) => [card("ST-F-006", e)]);
    // The run's Start (130 s) was the last act: due at the end (200 s), past 130 + 20 s.
    expect(s.nextDue()).toBe(e2.at);
    const a = ev(205_000, "SidePanelTabChanged");
    observe(a);
    expect(s.nextDue()).toBe(a.at + Q);
    expect(show(s.deliver(a.at + Q - 1))).toEqual([]);
    expect(show(s.deliver(a.at + Q))).toEqual(["R-card ST-F-006 delivered"]);
  });

  it("no card during a run: a card raised by run 1 and still pending at run 2's Start waits out run 2 and competes for run 2's one card", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    start(10_000);
    end(100_000, (e) => [card("ST-F-005", e)]);
    // The student starts run 2 at once (within the quiet interval): the card is blocked while run 2 runs.
    start(105_000);
    expect(s.nextDue()).toBeNull();
    const e2 = end(200_000, (e) => [card("ST-F-006", e)]);
    expect(show(s.deliver(e2.at))).toEqual(["R-card ST-F-005 delivered", "R-card ST-F-006 suppressed: budget: one card already this run"]);
  });
});

describe("the page's own claims before repeats (fix 4)", () => {
  it("floodClaimOrder / floodClaimIsRepeat: own, repeat and not the page's, from the statements' pages and Concord's order", () => {
    expect(floodClaimIsRepeat("ST-F-042", "a1p7")).toBe(false);
    expect(floodClaimIsRepeat("ST-F-042", "a2p1")).toBe(true);
    expect(floodClaimIsRepeat("ST-F-042", "a5p2")).toBe(true);
    expect(floodClaimIsRepeat("ST-F-005", "a2p1")).toBe(false);
    expect(floodClaimIsRepeat("ST-F-001", "a2p1")).toBe(false);
    // Plan 020, unit PA3 (named edit; was ST-F-020 a repeat on a4p7, ST-F-015 a repeat on a5p4, ST-F-023 own on a4p7):
    // a4p7 and a5p4 are retired into a4p5 and a5p5, and the statements' pages name the survivor. ST-F-020 (a4p5, a4p7)
    // is now a4p5's alone, so own there; ST-F-015 (a3p4, a5p5) is a repeat on a5p5; ST-F-023 is own on a4p5; a retired
    // id is no statement's page, so nothing is the page's there.
    expect(floodClaimIsRepeat("ST-F-020", "a4p5")).toBe(false);
    expect(floodClaimIsRepeat("ST-F-015", "a5p5")).toBe(true);
    expect(floodClaimIsRepeat("ST-F-020", "a4p7")).toBe(false);
    expect([floodClaimOrder("ST-F-042", "a1p7"), floodClaimOrder("ST-F-005", "a2p1"), floodClaimOrder("ST-F-023", "a4p5"), floodClaimOrder("ST-F-020", "a4p5")]).toEqual([0, 0, 0, 0]);
    expect(floodClaimOrder("ST-F-023", "a4p7")).toBe(1);
    expect([floodClaimOrder("ST-F-042", "a2p1"), floodClaimOrder("ST-F-001", "a2p1"), floodClaimOrder("ST-F-999", "a2p1")]).toEqual([1, 1, 1]);
    // A page not in the activity order (the open page's views): no reordering.
    expect([floodClaimOrder("ST-F-042", "open:past"), floodClaimOrder("ST-F-001", "open:present")]).toEqual([0, 0]);
  });

  it("a2p1: a repeat (ST-F-042) raised first and an own claim (ST-F-005) due together: the own claim takes the card", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit({}, { claimOrder: floodClaimOrder });
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-042", e), card("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-005 delivered", "R-card ST-F-042 suppressed: budget: one card already this run"]);
  });

  it("own before repeat beats the row priority among cards (a revisit of a repeat after an own card); points are not reordered", () => {
    PAGE = "a5p2";
    const { s, start, end } = visit({}, { claimOrder: floodClaimOrder });
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-042", e, "R-revisit"), display("ST-F-042", e), card("ST-F-026", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual([
      "R-card ST-F-026 delivered",
      "R-revisit ST-F-042 suppressed: budget: one card already this run",
      "R-display ST-F-042 delivered",
    ]);
  });

  it("without claimOrder (wildfire's, the Lab's, and ownClaimsFirst: false) the order is as before: the row, then the order raised", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-042", e), card("ST-F-005", e)]);
    expect(show(s.deliver(e1.at + Q))).toEqual(["R-card ST-F-042 delivered", "R-card ST-F-005 suppressed: budget: one card already this run"]);
  });

  it("repeats and claims not of the page keep their order among themselves (a card the page refuses stays where it was)", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit({}, { claimOrder: floodClaimOrder });
    start(10_000);
    const e1 = end(100_000, (e) => [card("ST-F-001", e), card("ST-F-042", e)]);
    const refused: string[] = [];
    const out = s.deliver(e1.at + Q, (c) => (c.claim === "ST-F-001" ? (refused.push(c.claim), false) : true));
    expect(show(out)).toEqual(["R-card ST-F-001 refused", "R-card ST-F-042 delivered"]);
    expect(refused).toEqual(["ST-F-001"]);
  });
});

describe("the scaffold (createFloodScaffold's defaults: per run, own claims first)", () => {
  // a4p7, the PA0 audit's intended path (tools/audit/pa1-budget.audit.ts, the same modelled curve and levees): run 1
  // heavy / long / medium with no levees, run 2 the same with levees on the Retirement Village bank. Run 2's natural
  // end raises cards for ST-F-019 (a4p5 only: not a4p7's), ST-F-020 (a4p5, a4p7: a repeat), ST-F-023 (a4p7: own) and
  // ST-F-030 (a5p5: not a4p7's), in that order.
  // Plan 020, unit PA3 (named edit; was the record on a4p7): a4p7 is retired into a4p5, so a4p7's instruction runs
  // (heavy, long, medium; no levees, then levees on the other bank) are played on the combined page a4p5.
  const a4p7 = (): EvidenceEntry[] => {
    const r = new LiveRecord("a4p5", "pa1-scaffold");
    const map = FLOOD_LEVEE_BANKS.find((m) => m.period === "present")!;
    const bank1 = map.segments.filter((x) => x.bank !== map.segments[0]!.bank).slice(0, 3).map((x) => ({ x: x.cellX / map.gridWidth, y: x.cellY / map.gridHeight, segmentIndex: x.segmentIndex }));
    const series = curveSeries({ from: 64, peakHour: 95, until: 162, peak: 1393 }, 337);
    const clock = r as unknown as { t: number; course: (seq: number, s: unknown) => void };
    for (const levees of [[], bank1]) {
      r.ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "present", activeTimePeriod: "present", levees });
      const e = r.ev("SimulationEnded", { reason: "ByItself", outcome: { presetName: "present", activeTimePeriod: "present", timeInDays: 14, timeInHours: 336, floodAreaAcres: series.area[336] ?? 0, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: [] } });
      clock.course(e.seq, series);
      clock.t += 25_000;
      r.ev("SimulationRestarted");
      clock.t += 25_000;
      r.tab("graph");
    }
    return r.entries();
  };
  const runTwoCards = (x: ReturnType<typeof replayFloodScaffold>, es: readonly EvidenceEntry[]) => {
    const start2 = es.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted")[1]!.seq;
    return x.decisions.filter((d) => d.candidate.card && d.candidate.triggerSeq > start2).map((d) => `${d.candidate.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
  };

  // PA3 (named edit; was on a4p7, where ST-F-023 was own and ST-F-019, 020, 030 repeats, so ST-F-023 went first by
  // default): on the combined a4p5 all four are the page's own claims, so the default keeps the order raised, as
  // ownClaimsFirst: false does. Own-before-repeat itself is pinned on a2p1 and a5p2 above.
  it("replayFloodScaffold orders the page's own claim first by default; ownClaimsFirst: false keeps the order raised", () => {
    const es = a4p7();
    expect(runTwoCards(replayFloodScaffold(es), es)).toEqual([
      "ST-F-019 delivered",
      "ST-F-020 suppressed: budget: one card already this run",
      "ST-F-023 suppressed: budget: one card already this run",
      "ST-F-030 suppressed: budget: one card already this run",
    ]);
    expect(runTwoCards(replayFloodScaffold(es, { ownClaimsFirst: false }), es)).toEqual([
      "ST-F-019 delivered",
      "ST-F-020 suppressed: budget: one card already this run",
      "ST-F-023 suppressed: budget: one card already this run",
      "ST-F-030 suppressed: budget: one card already this run",
    ]);
  });

  it("per run, run 2 has its own card; per visit (the alternative) run 1's card spends it", () => {
    const es = a4p7();
    const delivered = (x: ReturnType<typeof replayFloodScaffold>) => x.decisions.filter((d) => d.candidate.card && d.outcome === "delivered").length;
    expect(delivered(replayFloodScaffold(es))).toBe(2);
    expect(delivered(replayFloodScaffold(es, { decisions: { d4: { per: "visit" } } }))).toBe(1);
  });
});

describe("the visit cap (D4 maxVisitMoves 4; the owner: \"3) yes -- per run and four\")", () => {
  it("at most 4 moves a visit, whatever the runs; a re-entry starts a new count", () => {
    PAGE = "a2p1";
    const { s, observe, start, end } = visit();
    const both = (n: number, at: number) => {
      start(at);
      const e = end(at + 60_000, (x) => [card(["ST-F-005", "ST-F-006", "ST-F-008"][n]!, x), display("ST-F-009", x)]);
      return show(s.deliver(e.at + Q));
    };
    expect(both(0, 10_000)).toEqual(["R-card ST-F-005 delivered", "R-display ST-F-009 delivered"]);
    expect(both(1, 100_000)).toEqual(["R-card ST-F-006 delivered", "R-display ST-F-009 delivered"]);
    expect(both(2, 200_000)).toEqual(["R-card ST-F-008 suppressed: budget: the visit's cap of moves already reached", "R-display ST-F-009 suppressed: budget: the visit's cap of moves already reached"]);
    const r = rung(400_000);
    observe(r, [{ trigger: "page-left", seq: r.seq, page: PAGE } as FloodTriggerFired, { trigger: "page-entered", seq: r.seq, page: PAGE, visit: 2 } as FloodTriggerFired]);
    expect(both(2, 410_000)).toEqual(["R-card ST-F-008 delivered", "R-display ST-F-009 delivered"]);
  });

  it("merged with PW1: a counterclaim (R-prove) is not under the cap: after four moves it is still delivered (its own maxProves)", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    const prove = (claim: string, e: EvidenceEntry): FloodCandidate => ({ ...display(claim, e), row: "R-prove", situation: "PW", move: "pose:counterclaim", points: [] }) as FloodCandidate;
    start(10_000);
    let e = end(70_000, (x) => [card("ST-F-005", x), display("ST-F-009", x)]);
    s.deliver(e.at + Q);
    start(100_000);
    e = end(160_000, (x) => [card("ST-F-006", x), display("ST-F-009", x), prove("ST-F-009", x)]);
    const out: string[] = [];
    for (let t = s.nextDue(); t !== null; t = s.nextDue()) out.push(...show(s.deliver(t)));
    expect(out).toEqual(["R-card ST-F-006 delivered", "R-display ST-F-009 delivered", "R-prove ST-F-009 delivered"]);
  });

  it("without maxVisitMoves (absent: no cap) the third run delivers", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit({ d4: { maxVisitMoves: Infinity } });
    for (const [i, at] of [10_000, 100_000, 200_000].entries()) {
      start(at);
      const e = end(at + 60_000, (x) => [card(["ST-F-005", "ST-F-006", "ST-F-008"][i]!, x), display("ST-F-009", x)]);
      expect(show(s.deliver(e.at + Q))).toEqual([`R-card ${["ST-F-005", "ST-F-006", "ST-F-008"][i]} delivered`, "R-display ST-F-009 delivered"]);
    }
  });
});

describe("the revisit spacing (the owner: \"1) yes\"; FloodSituationsOptions.revisitAfterRuns, default 1)", () => {
  // a2p1: an answer on ST-F-042; run 1 (Heavy, Long) paused past the peak, then Restart; run 2 the same, paused past
  // the peak. Each pause makes ST-F-042's moment.
  const record = (): EvidenceEntry[] => {
    const r = new LiveRecord("a2p1", "pa1-spacing");
    r.tab("graph");
    stance(r, "ST-F-042", "agree");
    r.start({ storm: 3 }).pause(101, HEAVY_LONG_SERIES);
    idle(r, 30_000);
    r.cut("restart", 101, prefixOf(HEAVY_LONG_SERIES, 102));
    idle(r, 30_000);
    r.start({ storm: 3 }).pause(101, HEAVY_LONG_SERIES);
    idle(r, 30_000).tab("maps");
    return r.entries();
  };
  const HEAVY_LONG_SERIES = curveSeries(HEAVY_LONG, 337);
  const starts = (es: readonly EvidenceEntry[]) => es.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted").map((e) => e.seq);
  const revisits = (x: ReturnType<typeof replayFloodScaffold>) => x.candidates.filter((c) => c.row === "R-revisit").map((c) => `${c.claim}@${c.triggerSeq}`);

  it("not at run 1 (the first run after the answer), but at run 2 (run 1 started and was cut after the answer)", () => {
    const es = record();
    const [, run2] = starts(es);
    const out = replayFloodScaffold(es);
    expect(revisits(out)).toHaveLength(1);
    expect(out.candidates.find((c) => c.row === "R-revisit")!.triggerSeq).toBeGreaterThan(run2!);
  });

  it("revisitAfterRuns 0 (plan 018's rule): the revisit comes at run 1", () => {
    const es = record();
    const [run1, run2] = starts(es);
    const out = replayFloodScaffold(es, { revisitAfterRuns: 0 });
    const first = out.candidates.find((c) => c.row === "R-revisit")!;
    expect(first.triggerSeq).toBeGreaterThan(run1!);
    expect(first.triggerSeq).toBeLessThan(run2!);
  });
});

describe("option (a): a counterclaim takes the R-card's place (the orchestrator's best guess, plan 020 on flood-engine)", () => {
  const prove = (claim: string, e: EvidenceEntry): FloodCandidate => ({ ...display(claim, e), row: "R-prove", situation: "PW", move: "pose:counterclaim", points: [] }) as FloodCandidate;
  it("after the run's close: the R-card is suppressed 'replaced by the counterclaim' and the counterclaim is the run's card", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    start(10_000);
    const e = end(70_000, (x) => [card("ST-F-005", x), card("ST-F-008", x), prove("ST-F-005", x)]);
    expect(show(s.deliver(e.at + Q))).toEqual(["R-card ST-F-005 suppressed: replaced by the counterclaim", "R-prove ST-F-005 delivered", "R-card ST-F-008 suppressed: budget: one card already this run"]);
    // It used the run's card: the next run's card is free.
    start(100_000);
    const e2 = end(160_000, (x) => [card("ST-F-006", x)]);
    expect(show(s.deliver(e2.at + Q))).toEqual(["R-card ST-F-006 delivered"]);
  });

  it("not while the run is open (a pause past the peak): the plain R-card goes, and PW1's rule drops the counterclaim", () => {
    PAGE = "a2p1";
    const { s, observe, start } = visit();
    start(10_000);
    const p = ev(60_000, "SimulationStopped");
    observe(p, [{ trigger: "paused-past-peak", seq: p.seq } as FloodTriggerFired], [card("ST-F-005", p), prove("ST-F-005", p)]);
    expect(show(s.deliver(p.at + Q))).toEqual(["R-card ST-F-005 delivered"]);
    const cut = ev(90_000, "SimulationEnded", "system");
    observe(cut, [{ trigger: "run-cut", seq: cut.seq, startedSeq: 2 } as unknown as FloodTriggerFired]);
    const out: string[] = [];
    for (let t = s.nextDue(); t !== null; t = s.nextDue()) out.push(...show(s.deliver(t)));
    expect(out).toEqual(["R-prove ST-F-005 suppressed: a card for the same claim this visit"]);
  });

  it("a counterclaim the page refuses leaves the R-card to go as before", () => {
    PAGE = "a2p1";
    const { s, start, end } = visit();
    start(10_000);
    const e = end(70_000, (x) => [card("ST-F-005", x), prove("ST-F-005", x)]);
    expect(show(s.deliver(e.at + Q, (c) => c.row !== "R-prove"))).toEqual(["R-prove ST-F-005 refused", "R-card ST-F-005 delivered"]);
  });
});

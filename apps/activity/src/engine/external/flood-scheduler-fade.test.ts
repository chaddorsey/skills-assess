// Plan 020, unit FD1 (docs/completion/020-FD1.md): the scheduler's fading rule (flood-scheduler.ts option `fade`). An
// R-card whose claim a starter the student holds covers is suppressed "the student's own claim covers it" and counted as
// the run's card; nothing else changes. SYNTHETIC entries and candidates (the scheduler alone, as
// flood-scheduler-per-run.test.ts), plus replays of a LiveRecord through the whole scaffold for switch-off identity.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, ThinkingStarter } from "@hazbot/contracts";
import { createFloodScheduler, replayFloodScaffold, type FloodDecision } from "./flood-scheduler";
import type { FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import { floodFadeCovers } from "../../claims/fade";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf } from "./flood-situations.testkit";

const Q = 20_000;
const PAGE = "a2p1";
let seq = 0;
const rung = (at: number): EvidenceEntry => ({ seq: ++seq, at, rung: PAGE, kind: "rung", enteredRung: PAGE, actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const ev = (at: number, name: string, actor = "student"): EvidenceEntry =>
  ({ seq: ++seq, at, rung: PAGE, kind: "student-event", name, data: {}, actor, assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const think = (at: number, starter: ThinkingStarter | null, claim: string | null = "claim-1", form: "think" | "claim" = "claim"): EvidenceEntry =>
  ({ seq: ++seq, at, rung: PAGE, kind: "thinking", box: "think", version: 1, previousSeq: null, text: "t", because: "", frame: null, evidence: [], ideaSource: "own", kept: false, assistance: "unaided", supportSeq: null, ...(starter ? { starter } : {}), ...(claim ? { claim, form } : {}) }) as unknown as EvidenceEntry;
const cand = (row: "R-card" | "R-revisit" | "R-triad" | "R-display" | "R-prove", claim: string, e: EvidenceEntry): FloodCandidate => ({
  row,
  situation: row === "R-card" ? "S7" : row === "R-revisit" ? "S9b" : row === "R-prove" ? "PW" : row === "R-display" ? "S4" : "S7",
  folded: null,
  move: row === "R-card" ? "pose:flood-card" : row === "R-revisit" ? "revisit-stance" : row === "R-prove" ? "pose:counterclaim" : row === "R-display" ? "attend:hazbot" : "pose:triad",
  claim,
  page: PAGE,
  triggerSeq: e.seq,
  at: e.at,
  card: row !== "R-display" && row !== "R-prove",
  check: "moment",
  moment: { claim },
  points: row === "R-display" ? ["graph"] : [],
  signPair: row === "R-card" ? false : null,
  ...(row === "R-triad" ? { triad: "TR-x" } : {}),
});
const show = (ds: readonly FloodDecision[]) => ds.map((d) => `${d.candidate.row} ${d.candidate.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);

const RAIN_UP: ThinkingStarter = { variable: "rain-amount", outcome: "flooded-area", direction: "increase" };
const RAIN_SAME: ThinkingStarter = { variable: "rain-amount", outcome: "flooded-area", direction: "stay-the-same" };

function visit(fade: boolean) {
  seq = 0;
  const s = createFloodScheduler({}, fade ? { fade: floodFadeCovers } : {});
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

// One scenario: the student holds `held` (written before run 1), run 1 raises an R-card for ST-F-026 and one for
// ST-F-008, run 2 one for ST-F-006.
function scenario(fade: boolean, held: ThinkingStarter | null): string[] {
  const { s, observe, start, end } = visit(fade);
  observe(think(1_000, held));
  start(10_000);
  const e1 = end(100_000, (e) => [cand("R-card", "ST-F-026", e), cand("R-card", "ST-F-008", e)]);
  const out = show(s.deliver(e1.at + Q));
  start(130_000);
  const e2 = end(200_000, (e) => [cand("R-card", "ST-F-006", e)]);
  return [...out, ...show(s.deliver(e2.at + Q))];
}

describe("FD1: the rule (option fade)", () => {
  it("a held starter that says what the card's claim says: the card is suppressed, and it is the run's card (nothing comes in its place)", () => {
    expect(scenario(true, RAIN_UP)).toEqual([
      "R-card ST-F-026 suppressed: the student's own claim covers it",
      "R-card ST-F-008 suppressed: budget: one card already this run",
      "R-card ST-F-006 delivered",
    ]);
  });

  it("switch off: the same record delivers the card", () => {
    expect(scenario(false, RAIN_UP)).toEqual(["R-card ST-F-026 delivered", "R-card ST-F-008 suppressed: budget: one card already this run", "R-card ST-F-006 delivered"]);
  });

  it("switch on, no covering starter (an opposite claim, no starter, or free text): identical to switch off", () => {
    const off = scenario(false, null);
    expect(scenario(true, RAIN_SAME)).toEqual(off);
    expect(scenario(true, null)).toEqual(off);
    expect(scenario(false, RAIN_SAME)).toEqual(off);
  });

  it("'I think' counts as 'I claim' does; and a page's single idea (no `claim`) counts too", () => {
    for (const [claim, form] of [["claim-1", "think"], [null, "claim"]] as const) {
      const { s, observe, start, end } = visit(true);
      observe(think(1_000, RAIN_UP, claim, form));
      start(10_000);
      const e = end(100_000, (x) => [cand("R-card", "ST-F-026", x)]);
      expect(show(s.deliver(e.at + Q))).toEqual(["R-card ST-F-026 suppressed: the student's own claim covers it"]);
    }
  });

  it("a claim written after the card was raised but before it falls due covers it; a later hand edit (starter dropped) uncovers it", () => {
    const { s, observe, start, end } = visit(true);
    start(10_000);
    const e1 = end(100_000, (x) => [cand("R-card", "ST-F-026", x)]);
    observe(think(105_000, RAIN_UP));
    expect(show(s.deliver(105_000 + Q))).toEqual(["R-card ST-F-026 suppressed: the student's own claim covers it"]);
    expect(e1.seq).toBeGreaterThan(0);
    observe(think(130_000, null));
    start(140_000);
    const e2 = end(200_000, (x) => [cand("R-card", "ST-F-026", x)]);
    expect(show(s.deliver(e2.at + Q))).toEqual(["R-card ST-F-026 delivered"]);
  });

  it("only R-card: a revisit, a triad and a point for the covered claim go as before", () => {
    for (const row of ["R-revisit", "R-triad", "R-display"] as const) {
      const on = visit(true);
      on.observe(think(1_000, RAIN_UP));
      on.start(10_000);
      const e = on.end(100_000, (x) => [cand(row, "ST-F-026", x)]);
      expect(show(on.s.deliver(e.at + Q))).toEqual([`${row} ST-F-026 delivered`]);
    }
  });

  it("only suppresses within the budget: a covered card the budget would suppress keeps the budget's reason", () => {
    const { s, observe, start, end } = visit(true);
    observe(think(1_000, RAIN_UP));
    start(10_000);
    const e = end(100_000, (x) => [cand("R-card", "ST-F-008", x), cand("R-card", "ST-F-026", x)]);
    // Own-first ordering is not given here (no claimOrder): raised order.
    expect(show(s.deliver(e.at + Q))).toEqual(["R-card ST-F-008 delivered", "R-card ST-F-026 suppressed: budget: one card already this run"]);
  });

  it("option (a) is decided first: a due counterclaim for the covered claim still takes the card's place", () => {
    const { s, observe, start, end } = visit(true);
    observe(think(1_000, { variable: "starting-water-level", outcome: "flooded-area", direction: "stay-the-same" }));
    start(10_000);
    const e = end(100_000, (x) => [cand("R-card", "ST-F-010", x), cand("R-prove", "ST-F-010", x)]);
    expect(show(s.deliver(e.at + Q))).toEqual(["R-card ST-F-010 suppressed: replaced by the counterclaim", "R-prove ST-F-010 delivered"]);
  });

  it("a carrier is never called for a covered card", () => {
    const { s, observe, start, end } = visit(true);
    observe(think(1_000, RAIN_UP));
    start(10_000);
    const e = end(100_000, (x) => [cand("R-card", "ST-F-026", x)]);
    const carried: string[] = [];
    s.deliver(e.at + Q, (c, k) => (carried.push(k), true));
    expect(carried).toEqual([]);
  });
});

// ---- The whole scaffold (T1, the situations, the scheduler) on a LiveRecord.
const LONG = curveSeries(HEAVY_LONG, 337);
// a1p7: one Heavy, 3-day run paused past the peak (moments for ST-F-001 and ST-F-042), cut, then a quiet minute.
function pairRun(idea: ThinkingStarter | null): EvidenceEntry[] {
  const r = new LiveRecord("a1p7", "fd1");
  r.tab("graph");
  if (idea !== null)
    r.record.append({ kind: "thinking", box: "think", version: 1, previousSeq: null, text: "t", because: "", frame: null, evidence: [], ideaSource: "own", kept: false, starter: idea, assistance: "unaided", supportSeq: null } as never);
  r.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
  idle(r, 3_000).cut("restart", 110, prefixOf(LONG, 104));
  idle(r, 60_000).tab("maps");
  return [...r.record.entries()];
}

describe("FD1: switch-off identity through the whole scaffold", () => {
  it("without a covering starter, fade on gives every candidate, fact and decision exactly as fade off", () => {
    for (const idea of [null, RAIN_UP, RAIN_SAME]) {
      const es = pairRun(idea);
      expect(JSON.stringify(replayFloodScaffold(es, { fade: floodFadeCovers }))).toBe(JSON.stringify(replayFloodScaffold(es)));
    }
  });

  it("with a covering starter, only the covered R-card's decision changes", () => {
    const es = pairRun(RAIN_UP);
    const off = replayFloodScaffold(es);
    const delivered = off.decisions.find((d) => d.candidate.row === "R-card" && d.outcome === "delivered")!;
    expect(delivered).toBeDefined();
    const claim = delivered.candidate.claim!;
    // A covers function that names the delivered card's claim for the held starter (the rule is the table's; here the
    // wiring is under test).
    const on = replayFloodScaffold(es, { fade: (s) => (s.variable === RAIN_UP.variable && s.direction === RAIN_UP.direction ? [claim] : []) });
    expect(on.candidates).toEqual(off.candidates);
    expect(on.facts).toEqual(off.facts);
    expect(on.decisions.length).toBe(off.decisions.length);
    const diff = on.decisions.flatMap((d, i) => (JSON.stringify(d) === JSON.stringify(off.decisions[i]) ? [] : [`${d.decisionKey} ${d.outcome}: ${d.why}`]));
    expect(diff).toEqual([`${delivered.decisionKey} suppressed: the student's own claim covers it`]);
  });
});

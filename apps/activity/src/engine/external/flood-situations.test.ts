// Plan 018, unit S1: the flood situations table (flood-situations.ts) and the
// scheduler (flood-scheduler.ts), on SYNTHETIC records (flood-situations.testkit.ts,
// on unit F2's LiveRecord: one second per entry, `idle` for the student doing
// nothing). One case per row and one per E2 misfire, each named after it; the
// owner's decisions D3 to D10 as options (defaults and alternatives); the
// quiet interval; purity and the boundaries (no words, never ST-F-040).
// M1 (the moment check) is in claims/pick-moment.test.ts, beside checkPick.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_RULE_MOVES, FLOOD_STATEMENTS, MOVES, type EvidenceEntry } from "@hazbot/contracts";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { SEEN_ENOUGH_FIXTURES } from "../../sims/flooding-model/seen-enough.testkit";
import { createFloodTriggerReader } from "./flood-triggers";
import { createFloodScheduler, replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import {
  FLOOD_NEVER_POSED,
  FLOOD_SCAFFOLD_DEFAULTS,
  FLOOD_SITUATION_ROWS,
  createFloodSituations,
  evidenceRequestAsked,
  floodPageClaims,
  floodScaffoldDecisions,
  pairCardClaim,
  type FloodCandidate,
} from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf, stance } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
// Plan 020, unit PA1: these cases are plan 018's rows, so they run with `revisitAfterRuns: 0` (plan 018's revisit: at
// the first moment after the answer). The default spacing (one other run between) is tested in
// flood-scheduler-per-run.test.ts. Was `replayFloodScaffold(entries, opts)`.
const run = (entries: readonly EvidenceEntry[], opts: FloodScaffoldDriverOptions = {}) => replayFloodScaffold(entries, { revisitAfterRuns: 0, ...opts });
const cand = (c: FloodCandidate) => `${c.row} ${c.claim ?? "-"} @${c.triggerSeq}${c.folded ? ` folded ${c.folded}` : ""}`;
const dec = (r: ReturnType<typeof run>) => r.decisions.map((d) => `${d.decisionKey} ${d.candidate.claim ?? "-"} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const delivered = (r: ReturnType<typeof run>) => r.decisions.filter((d) => d.outcome === "delivered").map((d) => d.decisionKey);

// a2p1: the graph showing on load; a disagree on ST-F-042 with no run (I1's uncited stance); one
// Heavy, 3-day run cut by Restart at hour 120 with the series kept to hour 110 (14 hours past the
// peak at 96, 10 stale); 30 s of nothing; the maps tab.
function cutPastPeak(response: "agree" | "disagree" = "disagree"): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "s1-cut-past-peak");
  r.tab("graph");
  stance(r, "ST-F-042", response);
  r.start({ storm: 3 }).cut("restart", 120, prefixOf(LONG, 111));
  idle(r, 30_000).tab("maps");
  return r.entries();
}

// a2p1: a Heavy, 3-day run paused at hour 101 (a pause read past the peak); then `after`.
function pausedPastPeak(after: (r: LiveRecord) => void): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "s1-paused");
  r.tab("graph");
  r.start({ storm: 3 }).pause(101, LONG);
  after(r);
  return r.entries();
}

// a2p1: a card answer on `claim` (agree, no run), then a Heavy, 3-day run cut by Reload at hour 85
// with the series kept to hour 79 (before the peak: no condition met); 30 s of nothing; a tab.
function cutBeforePeak(claims: readonly string[]): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "s1-cut-before-peak");
  r.tab("graph");
  for (const c of claims) stance(r, c, "agree");
  r.start({ storm: 3 }).cut("reload", 85, prefixOf(LONG, 80));
  idle(r, 30_000).tab("maps");
  return r.entries();
}

describe("the rows, one case each", () => {
  it("R-revisit: a seen-enough moment for a claim with an earlier stance brings it back (revisit-stance, at the moment)", () => {
    const r = run(cutPastPeak());
    const c = r.candidates.find((x) => x.row === "R-revisit")!;
    expect(cand(c)).toBe("R-revisit ST-F-042 @9 folded S9");
    expect([c.move, c.situation, c.card, c.check, c.moment]).toEqual(["revisit-stance", "S9b", true, "moment", { claim: "ST-F-042" }]);
    expect(delivered(r)).toContain("R-revisit:9");
  });

  it("R-card: a seen-enough moment with no stance poses the card (pose:flood-card, at the moment)", () => {
    const r = run(pausedPastPeak((x) => idle(x, 30_000).resume()));
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's pause read (hour 101) is
    // flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 are cards at the moment too; ST-F-001 still wins the card.
    expect(r.candidates.map(cand)).toEqual(["R-first-run - @3", "R-card ST-F-001 @6", "R-card ST-F-009 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6"]);
    expect(dec(r)).toEqual([
      "R-first-run:3 - suppressed: did it unaided first (a run started)",
      "R-card:6 ST-F-001 delivered",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032 (C at the Long run's
      // pause, hour 101, past the stop at 96) are refused by the card budget, as ST-F-042.
      "R-card:6 ST-F-009 suppressed: budget: one card already this run",
      "R-card:6 ST-F-032 suppressed: budget: one card already this run",
      // Plan 020, unit PA1 (per run). Was "R-card:6 ST-F-042 suppressed: budget: one card already this visit".
      "R-card:6 ST-F-042 suppressed: budget: one card already this run",
    ]);
  });

  it("R-suggest: a run cut with no moment for the claim of the last card answer suggests it (suggest-comparison)", () => {
    const r = run(cutBeforePeak(["ST-F-005"]));
    expect(r.candidates.map(cand)).toEqual(["R-first-run - @3", "R-slider - @7", "R-suggest ST-F-005 @7"]);
    const s = r.candidates.find((x) => x.row === "R-suggest")!;
    expect([s.move, s.check, s.card]).toEqual(["suggest-comparison", "reach", true]);
    expect(delivered(r)).toEqual(["R-suggest:7", "R-slider:7"]);
  });

  it("R-display: a moment with no attention signal points at the claim's display (attend:hazbot), and is dropped when the student looks first", () => {
    const r = run(cutPastPeak());
    const d = r.candidates.find((x) => x.row === "R-display")!;
    expect([cand(d), d.move, d.points, d.check]).toEqual(["R-display ST-F-001 @9", "attend:hazbot", ["map", "time-slider"], "moment"]);
    expect(delivered(r)).toContain("R-display:9");
    // The same record with the student moving the time slider within the quiet interval.
    const looked = new LiveRecord("a2p1", "s1-looked");
    looked.tab("graph");
    stance(looked, "ST-F-042", "disagree");
    looked.start({ storm: 3 }).cut("restart", 120, prefixOf(LONG, 111));
    looked.ev("TimeSliderChanged", { day: 4 });
    idle(looked, 30_000).tab("maps");
    expect(dec(run(looked.entries()))).toContain("R-display:9 ST-F-001 suppressed: did it unaided first (looked)");
  });

  it("R-slider: a run cut before condition A points at the time slider; so does a return to a page left with a run open, not past the peak", () => {
    const cut = run(cutBeforePeak([]));
    const s = cut.candidates.find((x) => x.row === "R-slider")!;
    expect([cand(s), s.move, s.points, s.claim]).toEqual(["R-slider - @5", "attend:hazbot", ["time-slider"], null]);
    expect(delivered(cut)).toEqual(["R-slider:5"]);
    const r = new LiveRecord("a2p1", "s1-left-open");
    r.tab("graph");
    r.start({ storm: 3 });
    r.rung("a2p6").rung("a2p1");
    idle(r, 30_000).tab("maps");
    const back = run(r.entries());
    expect(back.candidates.map(cand)).toEqual(["R-first-run - @3", "R-slider - @6"]);
    expect(delivered(back)).toEqual(["R-slider:6"]);
  });

  it("R-slider waits for the cut's own series: run-cut fires with no condition met, the series then meets A, so there is no S1 (plan 018, amendment (T1 and F3 reviews), item 3)", () => {
    const entries = cutPastPeak();
    const reader = createFloodTriggerReader({ scaffold: true });
    const cutFired = entries.flatMap((e) => reader.readAll(e)).find((f) => f.trigger === "run-cut");
    expect(cutFired).toMatchObject({ trigger: "run-cut", seq: 7, conditionsMet: [] });
    expect(run(entries).candidates.filter((c) => c.row === "R-slider")).toEqual([]);
  });

  it("R-first-run: no run yet at the student's first act offers a first run (offer-first-run, pointing at Start); dropped when the student starts one first", () => {
    const r = new LiveRecord("a2p1", "s1-first-run");
    r.tab("maps");
    idle(r, 30_000).tab("graph");
    const a = run(r.entries());
    const c = a.candidates[0]!;
    expect([cand(c), c.move, c.points]).toEqual(["R-first-run - @3", "offer-first-run", ["start-stop-button"]]);
    expect(delivered(a)).toEqual(["R-first-run:3"]);
    const b = new LiveRecord("a2p1", "s1-first-run-unaided");
    b.tab("maps").start({ storm: 3 });
    expect(dec(run(b.entries()))).toEqual(["R-first-run:3 - suppressed: did it unaided first (a run started)"]);
  });

  it("the table: six rows in priority order, each move in the moves table, S3, S5, S6, S8, S9 facts only", () => {
    expect(FLOOD_SITUATION_ROWS.map((r) => `${r.id} ${r.situation} ${r.move} ${r.priority}`)).toEqual([
      "R-revisit S9b revisit-stance 1",
      "R-card S7 pose:flood-card 2",
      "R-suggest S2 suggest-comparison 3",
      "R-display S4 attend:hazbot 4",
      "R-slider S1 attend:hazbot 5",
      "R-first-run P0 offer-first-run 6",
    ]);
    const table = [...MOVES, ...FLOOD_RULE_MOVES];
    for (const r of FLOOD_SITUATION_ROWS) expect(table.some((m) => m.id === r.move && m.where.some((w) => w.sim === "flooding-model")), r.id).toBe(true);
  });
});

describe("each E2 misfire, one case each", () => {
  it("M2: priority order (D5): at one moment the revisit is delivered before the card and the point; first come first served starves it", () => {
    const entries = cutPastPeak();
    expect(dec(run(entries)).slice(1)).toEqual([
      "R-revisit:9 ST-F-042 delivered",
      // Plan 020, unit PA1 (per run). Was "R-card:9 ST-F-001 suppressed: budget: one card already this visit".
      "R-card:9 ST-F-001 suppressed: budget: one card already this run",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's kept series (to hour 110)
      // is flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 are cards at the moment, suppressed by the card budget.
      "R-card:9 ST-F-009 suppressed: budget: one card already this run",
      "R-card:9 ST-F-032 suppressed: budget: one card already this run",
      "R-display:9 ST-F-001 delivered",
    ]);
    expect(dec(run(entries, { decisions: { d5: "first-come" } })).slice(1)).toEqual([
      "R-card:9 ST-F-001 delivered",
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009's and ST-F-032's cards, refused by the card budget.
      "R-card:9 ST-F-009 suppressed: budget: one card already this run",
      "R-card:9 ST-F-032 suppressed: budget: one card already this run",
      "R-display:9 ST-F-001 delivered",
      // Plan 020, unit PA1 (per run). Was "R-revisit:9 ST-F-042 suppressed: budget: two moves already this visit".
      "R-revisit:9 ST-F-042 suppressed: budget: two moves already this run",
    ]);
  });

  it("M3: the evidence request (D6) is asked only for a claim a run can bear on (ST-F-034 keeps it); 'always' asks it for every claim", () => {
    const cannot = FLOOD_CLAIM_MAP.claims.filter((c) => c.reveal.kind === "cannot-show").map((c) => c.id);
    expect(cannot.length).toBeGreaterThan(0);
    for (const c of cannot) expect(evidenceRequestAsked(c, "run-can-bear"), c).toBe(false);
    expect(evidenceRequestAsked("ST-F-034", "run-can-bear")).toBe(true);
    expect(evidenceRequestAsked("ST-F-001", "run-can-bear")).toBe(true);
    expect(evidenceRequestAsked("ST-F-002", "run-can-bear")).toBe(true);
    expect(evidenceRequestAsked("no-such-claim", "run-can-bear")).toBe(false);
    for (const c of cannot) expect(evidenceRequestAsked(c, "always")).toBe(true);
    // The same rule as unit I2's floodBearsOnRuns (features/flood-statement.ts), read here from its source.
    const src = readFileSync(new URL("../../features/flood-statement.ts", import.meta.url), "utf8");
    expect(src).toMatch(/reveal !== undefined && reveal\.kind !== "cannot-show"/);
  });

  it("M4: one card per pair: ST-F-001 and its counterpart ST-F-002 meet at one moment and give one card and no second point", () => {
    const r = run(pausedPastPeak((x) => idle(x, 30_000).resume()));
    const reader = createFloodTriggerReader({ scaffold: true });
    const moments = pausedPastPeak((x) => idle(x, 30_000).resume()).flatMap((e) => reader.readAll(e)).flatMap((f) => (f.trigger === "seen-enough" ? [f.moment.claim] : []));
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's pause read (hour 101) is
    // flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 have moments and cards beside ST-F-042.
    expect(moments).toEqual(["ST-F-001", "ST-F-002", "ST-F-009", "ST-F-032", "ST-F-042"]);
    expect(r.candidates.filter((c) => c.claim === "ST-F-002")).toEqual([]);
    expect(r.candidates.filter((c) => c.row === "R-card").map((c) => c.claim)).toEqual(["ST-F-001", "ST-F-009", "ST-F-032", "ST-F-042"]);
    const cut = run(cutPastPeak());
    expect(cut.candidates.filter((c) => c.row === "R-display").map((c) => c.claim)).toEqual(["ST-F-001"]);
    // D7's side: the knowledge side by default, the rival side as the alternative (neither is poseable on a2p1).
    expect(pairCardClaim("ST-F-002", "ST-F-001", "a2p1", "knowledge")).toBe("ST-F-001");
    expect(pairCardClaim("ST-F-002", "ST-F-001", "a2p1", "rival")).toBe("ST-F-002");
    const rival = run(pausedPastPeak((x) => idle(x, 30_000).resume()), { decisions: { d7: { side: "rival" } } });
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032's cards, as above.
    expect(rival.candidates.filter((c) => c.row === "R-card").map((c) => c.claim)).toEqual(["ST-F-002", "ST-F-009", "ST-F-032", "ST-F-042"]);
    // Both are poseable on a1p7 (FLOOD_STATEMENTS pages): the chosen side there, as D7 says.
    const pagesOf = (id: string) => (FLOOD_STATEMENTS as readonly { id: string; pages: readonly string[] }[]).find((s) => s.id === id)!.pages;
    expect([pagesOf("ST-F-001"), pagesOf("ST-F-002")]).toEqual([["a1p7"], ["a1p7"]]);
    expect(pairCardClaim("ST-F-002", "ST-F-001", "a1p7", "knowledge")).toBe("ST-F-001");
    expect(pairCardClaim("ST-F-001", "ST-F-002", "a1p7", "rival")).toBe("ST-F-002");
  });

  it("M4, D7's second half: the card records an approved sibling sign pair, and becomes pose:sibling-sign only where a sign can be posed", () => {
    const entries = pausedPastPeak((x) => idle(x, 30_000).resume());
    const card = run(entries).candidates.find((c) => c.claim === "ST-F-001")!;
    expect([card.move, card.signPair]).toEqual(["pose:flood-card", true]);
    const signs = run(entries, { signPoseable: () => true }).candidates.find((c) => c.claim === "ST-F-001")!;
    expect([signs.move, signs.signPair]).toEqual(["pose:sibling-sign", true]);
    const never = run(entries, { signPoseable: () => true, decisions: { d7: { signs: "never" } } }).candidates.find((c) => c.claim === "ST-F-001")!;
    expect(never.move).toBe("pose:flood-card");
    expect(run(entries).candidates.find((c) => c.claim === "ST-F-042")!.signPair).toBe(false);
  });

  it("M5: the display already showing counts as attention: no point at the graph while the graph shows; a point once the maps tab shows", () => {
    expect(run(cutPastPeak()).candidates.filter((c) => c.row === "R-display" && c.claim === "ST-F-042")).toEqual([]);
    const r = new LiveRecord("a2p1", "s1-maps-showing");
    r.tab("maps");
    stance(r, "ST-F-042", "disagree");
    r.start({ storm: 3 }).cut("restart", 120, prefixOf(LONG, 111));
    idle(r, 30_000).tab("graph");
    const points = run(r.entries()).candidates.filter((c) => c.row === "R-display").map((c) => `${c.claim} ${c.points.join("/")}`);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's kept series (to hour 110)
    // is flooded after the rain stopped at 96: ST-F-009 and ST-F-032 have moments with no stance, so their displays are pointed at.
    expect(points).toEqual(["ST-F-001 map/time-slider", "ST-F-009 graph/time-slider", "ST-F-032 graph/time-slider", "ST-F-042 graph"]);
  });

  it("M6: a card shows while the run is paused past the peak (D8); with the alternative it waits", () => {
    const entries = pausedPastPeak((x) => idle(x, 30_000).resume());
    const r = run(entries);
    const d = r.decisions.find((x) => x.decisionKey === "R-card:6")!;
    const pause = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    expect([d.outcome, d.at - pause.at]).toEqual(["delivered", 20_000]);
    const strict = run(entries, { decisions: { d8: { pausedPastPeak: false } } });
    expect(strict.decisions.filter((x) => x.candidate.card)).toEqual([]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's pause read (hour 101) is
    // flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 are cards waiting too.
    expect(strict.pending.map(cand)).toEqual(["R-card ST-F-001 @6", "R-card ST-F-009 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6"]);
  });

  it("M6: a card held by a running run when the student leaves is offered at the next entry (D8); with the alternative it is lost", () => {
    const entries = pausedPastPeak((x) => {
      x.resume().rung("a2p6").rung("a2p1").pause(110, LONG);
      idle(x, 30_000).tab("maps");
    });
    const r = run(entries);
    expect(dec(r).slice(1)).toEqual([
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's pause read (hour 101) is
      // flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 are held and then refused by the card budget, as ST-F-042.
      "R-card:6 ST-F-001 suppressed: held: offered at the next entry",
      "R-card:6 ST-F-009 suppressed: held: offered at the next entry",
      "R-card:6 ST-F-032 suppressed: held: offered at the next entry",
      "R-card:6 ST-F-042 suppressed: held: offered at the next entry",
      "R-card:6 ST-F-001 delivered",
      "R-card:6 ST-F-009 suppressed: budget: one card already this visit",
      "R-card:6 ST-F-032 suppressed: budget: one card already this visit",
      "R-card:6 ST-F-042 suppressed: budget: one card already this visit",
    ]);
    const lost = run(entries, { decisions: { d8: { heldToNextEntry: false } } });
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009's and ST-F-032's cards are lost too.
    expect(dec(lost).slice(1)).toEqual([
      "R-card:6 ST-F-001 suppressed: a run in progress until the student left",
      "R-card:6 ST-F-009 suppressed: a run in progress until the student left",
      "R-card:6 ST-F-032 suppressed: a run in progress until the student left",
      "R-card:6 ST-F-042 suppressed: a run in progress until the student left",
    ]);
  });

  it("M7: S9 folded into S9b: a contradicted earlier stance gives a revisit naming S9b, and S9 is kept as a recorded fact; S6 too is a fact only", () => {
    const r = run(cutPastPeak("disagree"));
    expect(r.candidates.some((c) => (c.situation as string) === "S9" || (c.situation as string) === "S6")).toBe(false);
    expect(r.candidates.filter((c) => c.row === "R-revisit").map((c) => `${c.situation} ${c.folded}`)).toEqual(["S9b S9"]);
    expect(r.facts.map((f) => `${f.fact} ${f.claim ?? "-"} @${f.seq}`)).toEqual(["S5 ST-F-042 @5", "S8 ST-F-042 @5", "S9 ST-F-042 @9"]);
    const agree = run(cutPastPeak("agree"));
    expect(agree.candidates.filter((c) => c.row === "R-revisit").map((c) => `${c.situation} ${c.folded}`)).toEqual(["S9b null"]);
    expect(agree.facts.some((f) => f.fact === "S9")).toBe(false);
  });

  it("M8: the first-run offer after the quiet interval (D9 'first-act'); 'returned-only' offers it only on a return", () => {
    const r = new LiveRecord("a2p1", "s1-m8");
    r.tab("maps");
    idle(r, 30_000).tab("graph");
    r.rung("a2p6").rung("a2p1").tab("maps");
    idle(r, 30_000).tab("graph");
    // As E2's harness: one offer per visit on which no run was started before the first act.
    const first = run(r.entries());
    expect(first.candidates.map(cand)).toEqual(["R-first-run - @3", "R-first-run - @7"]);
    expect(delivered(first)).toEqual(["R-first-run:3", "R-first-run:7"]);
    const returned = run(r.entries(), { decisions: { d9: "returned-only" } });
    expect(returned.candidates.map(cand)).toEqual(["R-first-run - @7"]);
    expect(delivered(returned)).toEqual(["R-first-run:7"]);
  });

  it("M9: S2 only for the claim of the last card answer, and only on a page that reveals it in full or as a separate piece (not in-part-only)", () => {
    expect(run(cutBeforePeak(["ST-F-026"])).candidates.filter((c) => c.row === "R-suggest")).toEqual([]);
    expect(run(cutBeforePeak(["ST-F-005", "ST-F-026"])).candidates.filter((c) => c.row === "R-suggest")).toEqual([]);
    expect(run(cutBeforePeak(["ST-F-026", "ST-F-005"])).candidates.filter((c) => c.row === "R-suggest").map((c) => c.claim)).toEqual(["ST-F-005"]);
    // A claim no Flood Explorer page reveals here is not a candidate's claim.
    expect(run(cutBeforePeak(["ST-F-034"])).candidates.filter((c) => c.row === "R-suggest")).toEqual([]);
    // The run showed enough for the claim: no S2.
    expect(run(cutPastPeak()).candidates.filter((c) => c.row === "R-suggest")).toEqual([]);
  });
});

describe("the scheduler: budget, quiet interval, held cards", () => {
  it("a moment inside the quiet interval is not refused: it waits, and a later act pushes it back again", () => {
    const entries = pausedPastPeak((x) => {
      idle(x, 10_000).tab("maps");
      idle(x, 30_000).resume();
    });
    const tab = entries.filter((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged").pop()!;
    const d = run(entries).decisions.find((x) => x.decisionKey === "R-card:6")!;
    expect([d.outcome, d.at - tab.at]).toEqual(["delivered", 20_000]);
  });

  it("D4: two moves a visit, one card; the alternative counts each stance against the budget", () => {
    const entries = cutBeforePeak(["ST-F-005"]);
    expect(delivered(run(entries))).toEqual(["R-suggest:7", "R-slider:7"]);
    // Plan 020, unit PA1: per "run" (flood's default) the stance given before the run's Start is in the stretch before
    // the run, and the Start begins a new budget, so the slider is delivered. Was (per visit, kept below):
    //   ["R-suggest:7 ST-F-005 delivered", "R-slider:7 - suppressed: budget: two moves already this visit"]
    const counted = run(entries, { decisions: { d4: { promptsCount: true } } });
    expect(dec(counted).slice(1)).toEqual(["R-suggest:7 ST-F-005 delivered", "R-slider:7 - delivered"]);
    const countedPerVisit = run(entries, { decisions: { d4: { promptsCount: true, per: "visit" } } });
    expect(dec(countedPerVisit).slice(1)).toEqual(["R-suggest:7 ST-F-005 delivered", "R-slider:7 - suppressed: budget: two moves already this visit"]);
  });

  it("a card waits while a run is running and is never delivered then", () => {
    const r = new LiveRecord("a2p1", "s1-running");
    r.tab("graph").start({ storm: 2 }).end(curveSeries({ from: 48, peakHour: 74, until: 150, peak: 900 }, 337));
    r.restart().start({ storm: 3 });
    idle(r, 60_000).tab("maps");
    const out = run(r.entries());
    // Unit CG2 (plan 020, 2026-12-09, CG1's best guess CG-11; docs/completion/020-CG2.md; was ["R-card ST-F-042 @6"]):
    // the first run (heavy, medium storm, medium water, past) meets ST-F-013's within-run hold, so it is a candidate too.
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the first run (Medium storm, rain stops at
    // hour 72) floods after the stop, so ST-F-009 and ST-F-032 are cards at its natural end too; all wait while the second runs.
    expect(out.candidates.filter((c) => c.card).map(cand)).toEqual(["R-card ST-F-009 @6", "R-card ST-F-013 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6"]);
    expect(out.decisions.filter((x) => x.candidate.card)).toEqual([]);
    // Unit CG2 (plan 020, 2026-12-09; was ["R-card ST-F-042 @6"]): both wait while the second run runs.
    expect(out.pending.map(cand)).toEqual(["R-card ST-F-009 @6", "R-card ST-F-013 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6"]);
  });

  it("every decision key is '<row>:<triggerSeq>' and every delivered move is one of the table's", () => {
    for (const entries of [cutPastPeak(), cutBeforePeak(["ST-F-005"]), pausedPastPeak((x) => idle(x, 30_000).resume())]) {
      for (const d of run(entries).decisions) {
        expect(d.decisionKey).toBe(`${d.candidate.row}:${d.candidate.triggerSeq}`);
        expect(FLOOD_SITUATION_ROWS.some((r) => r.id === d.candidate.row)).toBe(true);
      }
    }
  });
});

describe("the owner's decisions D3 to D10 are options", () => {
  it("defaults: the recommendations, D3 (a), D7 read as a rule with sibling signs preferred", () => {
    expect(FLOOD_SCAFFOLD_DEFAULTS).toEqual({
      d3: "moment",
      // Plan 020, unit PA1: per "run" and a visit cap of 4 (was absent: per visit, no cap).
      d4: { maxMoves: 2, maxCards: 1, quietMs: 20_000, promptsCount: false, per: "run", maxVisitMoves: 4 },
      d5: "priority",
      d6: "run-can-bear",
      d7: { side: "knowledge", signs: "preferred" },
      d8: { pausedPastPeak: true, heldToNextEntry: true },
      d9: "first-act",
      d10: "approved",
    });
    expect(floodScaffoldDecisions({ d8: { heldToNextEntry: false } }).d8).toEqual({ pausedPastPeak: true, heldToNextEntry: false });
  });

  it("D3 'reach': the moment rows' picks go to checkPick instead of the moment check", () => {
    const r = run(cutPastPeak(), { decisions: { d3: "reach" } });
    for (const c of r.candidates) expect(c.check, c.row).toBe("reach");
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's kept series (to hour 110)
    // is flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 add two R-card candidates (after ST-F-001's card and point).
    expect(run(cutPastPeak()).candidates.filter((c) => c.check === "moment").map((c) => c.row)).toEqual(["R-card", "R-display", "R-card", "R-card", "R-revisit"]);
  });

  it("D10 'withheld': R-revisit, R-suggest and R-first-run raise nothing", () => {
    const rows = (e: EvidenceEntry[], d10: "approved" | "withheld") => [...new Set(run(e, { decisions: { d10 } }).candidates.map((c) => c.row))].sort();
    expect(rows(cutPastPeak(), "withheld")).toEqual(["R-card", "R-display"]);
    expect(rows(cutBeforePeak(["ST-F-005"]), "withheld")).toEqual(["R-slider"]);
    expect(rows(cutBeforePeak(["ST-F-005"]), "approved")).toEqual(["R-first-run", "R-slider", "R-suggest"]);
  });
});

describe("purity and boundaries", () => {
  it("the same entries give the same candidates, facts and decisions twice", () => {
    for (const entries of [cutPastPeak(), cutBeforePeak(["ST-F-005"]), ...Object.values(SEEN_ENOUGH_FIXTURES).map((f) => f.build().entries())]) {
      expect(JSON.stringify(run(entries))).toBe(JSON.stringify(run(entries)));
    }
  });

  it("no clock, DOM or timer in either module, and no words: no say, no setPrompt, no move with words of its own", () => {
    for (const f of ["flood-situations.ts", "flood-scheduler.ts"]) {
      const code = readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
      expect(code, f).not.toMatch(/\b(Date|performance|window|document|setTimeout|setInterval|Math\.random)\b/);
      expect(code, f).not.toMatch(/\b(say|setPrompt)\b/);
    }
    const table = [...MOVES, ...FLOOD_RULE_MOVES];
    for (const r of FLOOD_SITUATION_ROWS) {
      const m = table.find((x) => x.id === r.move)!;
      expect(["none", "approved-table"], r.id).toContain(m.words);
      expect(m.actions.includes("say") || m.actions.includes("setPrompt"), r.id).toBe(false);
      expect(["gate", "operate", "edit"]).not.toContain(m.tier);
    }
  });

  it("ST-F-040 is never a candidate's claim, even when a moment names it", () => {
    expect(FLOOD_NEVER_POSED).toEqual(["ST-F-040"]);
    for (const p of ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"]) expect(floodPageClaims(p)).not.toContain("ST-F-040");
    const entries = pausedPastPeak((x) => idle(x, 30_000).resume());
    const forged: FloodScaffoldDriverOptions["seenEnough"] = (es, page) => {
      const s = buildFloodSnapshot(es, page, undefined, { tiers: true }).seenEnough!;
      return { ...s, moments: s.moments.map((m) => ({ ...m, claim: "ST-F-040" })) };
    };
    const r = run(entries, { seenEnough: forged });
    expect(r.candidates.filter((c) => c.claim === "ST-F-040")).toEqual([]);
  });

  it("the scheduler alone never delivers a candidate of another page", () => {
    const s = createFloodScheduler();
    s.add([{ row: "R-slider", situation: "S1", folded: null, move: "attend:hazbot", claim: null, page: "a2p1", triggerSeq: 1, at: 0, card: false, check: "reach", moment: null, points: [], signPair: null }]);
    expect(s.pending()).toEqual([]);
    expect(createFloodSituations().reoffer([], { seq: 1, at: 0, kind: "rung" } as unknown as EvidenceEntry)).toEqual([]);
  });
});

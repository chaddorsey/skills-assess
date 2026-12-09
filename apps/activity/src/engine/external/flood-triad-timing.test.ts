// Plan 018, unit SC1 (the plan's amendment "(triad timing; unit SC1: triad timing, G1-6, G1-13)"; the owner, verbatim:
// "yes, make both changes"; docs/completion/018-SC1.md): the scheduler's triad timing, on SYNTHETIC records
// (flood-situations.testkit.ts), through the offline replay (replayFloodScaffold):
//  - a triad is due at a pause past the peak exactly as a card is (D8 `pausedPastPeak`);
//  - a triad goes ahead of a plain card when both are due for the visit's one card (D5 "priority" and "first-come");
//  - at a leave while the run is playing again it is held as a card (D8);
//  - FT2's timing is kept behind the option `triadWaitsForClose`.
// The record is FT2's (flood-triad-rule.test.ts): a2p1, two runs differing in two settings, both cut early (P3), then a
// third paused past the peak at hour 101: moments for ST-F-009, ST-F-032 and ST-F-042 at the pause read (seq 14), and
// TR-F-05 raised in place of ST-F-032's R-card.
import { describe, expect, it } from "vitest";
import { type EvidenceEntry } from "@hazbot/contracts";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const run = (entries: readonly EvidenceEntry[], opts: FloodScaffoldDriverOptions = {}) => replayFloodScaffold(entries, opts);
const dec = (r: ReturnType<typeof run>) => r.decisions.map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const ALL = { triadPoseable: () => true } as const;

function confoundedThenPaused(after: (r: LiveRecord) => void = () => {}): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "sc1-p3");
  r.tab("graph");
  r.start({ rain: "heavy", storm: 3 }).cut("reload", 50);
  r.start({ rain: "light", storm: 1 }).cut("reload", 50);
  r.start({ rain: "light", storm: 1 }).pause(101, LONG);
  after(r);
  return r.entries();
}
const pauseOf = (es: readonly EvidenceEntry[]) => es.find((e) => e.kind === "student-event" && e.name === "SimulationStopped" && es.some((x) => x.kind === "time-course" && x.seq === e.seq + 1))!;

describe("SC1: a triad at a pause past the peak, ahead of a plain card", () => {
  it("at the pause, 20 s later, the triad takes the visit's one card; both R-cards are suppressed by the budget", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps"));
    const r = run(es, ALL);
    expect(dec(r)).toEqual([
      "R-first-run:3 suppressed: did it unaided first (a run started)",
      "R-slider:5 suppressed: did it unaided first (a run started)",
      "R-triad:14:TR-F-05 delivered",
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
    ]);
    const t = r.decisions.find((d) => d.candidate.row === "R-triad")!;
    expect(t.at).toBe(pauseOf(es).at + 20_000);
  });

  it("with room in the budget (maxCards 3, maxMoves 4) the triad goes first at the pause, then the two R-cards, all before the cut", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps"));
    const r = run(es, { ...ALL, decisions: { d4: { maxCards: 3, maxMoves: 4 } } });
    const cut = es.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.at > pauseOf(es).at)!;
    const cards = r.decisions.filter((d) => d.candidate.card);
    expect(cards.map((d) => `${d.decisionKey} ${d.candidate.claim} ${d.outcome}`)).toEqual(["R-triad:14:TR-F-05 ST-F-032 delivered", "R-card:14 ST-F-009 delivered", "R-card:14 ST-F-042 delivered"]);
    for (const d of cards) expect(d.at).toBeLessThan(cut.at);
  });

  it("D5 'first-come': the triad goes first among the candidates due at the same time", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).tab("maps"));
    const r = run(es, { ...ALL, decisions: { d5: "first-come" } });
    expect(dec(r).filter((d) => d.startsWith("R-triad") || d.startsWith("R-card"))).toEqual([
      "R-triad:14:TR-F-05 delivered",
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
    ]);
  });

  it("a resume inside the quiet interval blocks the triad again; a leave while the run plays holds it as a card (D8)", () => {
    const es = confoundedThenPaused((x) => {
      idle(x, 5_000).resume();
      idle(x, 30_000);
      x.rung("a2p2");
    });
    expect(dec(run(es, ALL))).toContain("R-triad:14:TR-F-05 suppressed: held: offered at the next entry");
  });

  it("a leave while still paused past the peak, before the quiet interval has passed: no quiet moment (not held: nothing blocked it)", () => {
    const es = confoundedThenPaused((x) => {
      idle(x, 5_000);
      x.rung("a2p2");
    });
    expect(dec(run(es, ALL))).toContain("R-triad:14:TR-F-05 suppressed: no quiet moment before the student left");
  });

  it("D8's alternative (pausedPastPeak false) blocks the triad for as long as the run is open, as it blocks a card", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps"));
    const r = run(es, { ...ALL, decisions: { d8: { pausedPastPeak: false, heldToNextEntry: true } } });
    const cut = es.find((e) => e.kind === "student-event" && e.name === "SimulationEnded" && e.at > pauseOf(es).at)!;
    const t = r.decisions.find((d) => d.candidate.row === "R-triad")!;
    expect([t.outcome, t.at >= cut.at + 20_000]).toEqual(["delivered", true]);
  });

  it("the option triadWaitsForClose keeps FT2's timing: the R-card goes at the pause, the triad waits for the cut and then takes no second card", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps"));
    expect(dec(run(es, { ...ALL, triadWaitsForClose: true }))).toEqual([
      "R-first-run:3 suppressed: did it unaided first (a run started)",
      "R-slider:5 suppressed: did it unaided first (a run started)",
      "R-card:14 delivered",
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
      "R-triad:14:TR-F-05 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
    ]);
  });

  it("without triads (no triadPoseable) the decisions are exactly as before: the first R-card raised takes the card", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).tab("maps"));
    expect(dec(run(es)).filter((d) => d.startsWith("R-card"))).toEqual(["R-card:14 delivered", "R-card:14 suppressed: budget: one card already this run", "R-card:14 suppressed: budget: one card already this run"]); // Plan 020, unit PA1 (per run): was "... already this visit"
  });
});

// Plan 020, unit PW1 ("Prove me wrong"; docs/completion/020-PW1.md): the counterclaims of the flood situations
// (flood-situations.ts floodCounterable, FLOOD_PROVE_ROW) and their scheduling (flood-scheduler.ts), on SYNTHETIC
// records (flood-situations.testkit.ts). One case per rule: the counterable set (never an "about" claim, never
// cannot-show); the trigger (a seen-enough moment for the claim or its counterpart; no stance; once per student); the
// budget (one per visit, not the card's, not a move); never during a run nor before a run's close; the collision with
// the R-card (the card first, the counterclaim at the next quiet gap; dropped when the card names it); and without the
// page's `provePoseable` every candidate and decision exactly as before.
import { describe, expect, it } from "vitest";
import { FLOOD_CLAIM_MAP, FLOOD_STATEMENTS, STATEMENT_CLAIM_KINDS, type EvidenceEntry } from "@hazbot/contracts";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_PROVE_ROW, FLOOD_SITUATION_ROWS, floodCounterable, floodCounterclaimsAt, floodCounterpart, rowOf, type FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf, stance } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const PROVE = { provePoseable: () => true } as const;
const run = (entries: readonly EvidenceEntry[], opts: FloodScaffoldDriverOptions = {}) => replayFloodScaffold(entries, opts);
const cand = (c: FloodCandidate) => `${c.row} ${c.claim ?? "-"} @${c.triggerSeq}`;
const dec = (r: ReturnType<typeof run>) => r.decisions.map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
// Plan 020, unit PA3 (named edit; was the nine pages): the seven pages served (a4p7 and a5p4 retired into a4p5, a5p5).
const PAGES = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];

// a2p1: a Heavy, 3-day run paused past the peak (moments for ST-F-001 and ST-F-042: R-card ST-F-042 delivered), cut;
// then a Heavy, 1-day run (one setting apart) paused at hour 101 (moments for ST-F-005, ST-F-008, ST-F-009, ST-F-032;
// counterclaims ST-F-005 and ST-F-009), then `after`.
// Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the 3-day run now also has
// moments for ST-F-009 and ST-F-032 (it floods after its rain stops, ST-F-042's C), so ST-F-009's counterclaim (and the
// cards of ST-F-009 and ST-F-032) are raised at run 1's moment (seq 6), not run 2's (seq 13): once per visit.
// `later`: 60 s with nothing done, then a look at the Maps tab (the replay decides what fell due before it).
const later = (r: LiveRecord): void => void idle(r, 60_000).tab("maps");
function twoRuns(after: (r: LiveRecord) => void = (r) => (idle(r, 3_000).cut("restart", 103, prefixOf(LONG, 101)), later(r))): LiveRecord {
  const r = new LiveRecord("a2p1", "pw1");
  r.tab("graph");
  r.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
  idle(r, 30_000).cut("restart", 110, prefixOf(LONG, 104));
  idle(r, 5_000).start({ rain: "heavy", storm: 1 }).pause(101, LONG);
  after(r);
  return r;
}

// a1p7: one Heavy, 3-day run paused past the peak (moments for ST-F-001, its counterpart ST-F-002's knowledge side, and
// ST-F-042), then `after`.
function pairRun(after: (r: LiveRecord) => void): LiveRecord {
  const r = new LiveRecord("a1p7", "pw1-pair");
  r.tab("graph");
  r.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
  after(r);
  return r;
}

describe("the counterable set", () => {
  it("per flood page: the misconception side of the counterpart pair and the triads' rival statements poseable there", () => {
    expect(Object.fromEntries(PAGES.map((p) => [p, floodCounterable(p)]))).toEqual({
      a1p7: ["ST-F-002", "ST-F-009"],
      a2p1: ["ST-F-005", "ST-F-006", "ST-F-009"],
      // Unit CG2 (plan 020, 2026-12-09, CG1's best guesses CG-02/04/12; docs/completion/020-CG2.md; was a2p6
      // ["ST-F-010"], a3p4 ["ST-F-015"], a5p2 ["ST-F-009"], a5p4 ["ST-F-015"]): the three new misconception claim
      // records with a counterpart join the pages that pose them: ST-F-012 (a2p6), ST-F-016 (a3p4, a5p4), ST-F-017
      // (a3p4, a5p2).
      a2p6: ["ST-F-010", "ST-F-012"],
      a3p4: ["ST-F-015", "ST-F-016", "ST-F-017"],
      // PA3 (named edit; was a4p7 ["ST-F-020"], a5p4 ["ST-F-015", "ST-F-016"], a5p5 ["ST-F-029"]): the retired pages'
      // sets join their survivors' (a4p7's was a4p5's already).
      a4p5: ["ST-F-020"],
      a5p2: ["ST-F-009", "ST-F-017"],
      a5p5: ["ST-F-015", "ST-F-016", "ST-F-029"],
    });
    expect(floodCounterpart("ST-F-002")).toBe("ST-F-001");
  });

  it("never an 'about' claim (outside-the-model among them), never a claim the model cannot show, never one of another page, never ST-F-040", () => {
    const all = new Set(PAGES.flatMap(floodCounterable));
    for (const id of all) {
      const kind = STATEMENT_CLAIM_KINDS[id]!;
      expect("claim" in kind, id).toBe(true);
      const rec = FLOOD_CLAIM_MAP.claims.find((c) => c.id === id)!;
      const own = rec.reveal.kind === "see-counterpart" ? FLOOD_CLAIM_MAP.claims.find((c) => c.id === (rec.reveal as { counterpart: string }).counterpart)!.reveal : rec.reveal;
      expect(own.kind, id).not.toBe("cannot-show");
    }
    const about = Object.entries(STATEMENT_CLAIM_KINDS).filter(([id, k]) => id.startsWith("ST-F-") && "about" in k).map(([id]) => id);
    expect(about.length).toBeGreaterThan(5);
    for (const id of [...about, "ST-F-035", "ST-F-036", "ST-F-043", "ST-F-044", "ST-F-040"]) expect(all.has(id), id).toBe(false);
    for (const p of PAGES) for (const id of floodCounterable(p)) expect(FLOOD_STATEMENTS.find((s) => s.id === id)!.pages, `${p} ${id}`).toContain(p);
    expect(floodCounterable("a2p2")).toEqual([]);
  });

  it("a moment makes due the counterclaim itself, or the one whose counterpart it names", () => {
    expect(floodCounterclaimsAt("ST-F-001", "a1p7")).toEqual(["ST-F-002"]);
    expect(floodCounterclaimsAt("ST-F-002", "a1p7")).toEqual(["ST-F-002"]);
    expect(floodCounterclaimsAt("ST-F-009", "a2p1")).toEqual(["ST-F-009"]);
    expect(floodCounterclaimsAt("ST-F-001", "a2p1")).toEqual([]);
    expect(floodCounterclaimsAt("ST-F-042", "a2p1")).toEqual([]);
  });

  it("the row: not in the situations table; its own priority after every row; never a card of the budget", () => {
    expect(FLOOD_SITUATION_ROWS.some((r) => r.id === "R-prove")).toBe(false);
    expect(rowOf("R-prove")).toBe(FLOOD_PROVE_ROW);
    expect([FLOOD_PROVE_ROW.situation, FLOOD_PROVE_ROW.move, FLOOD_PROVE_ROW.card, FLOOD_PROVE_ROW.priority, FLOOD_PROVE_ROW.check]).toEqual(["PW", "pose:counterclaim", false, 8, "moment"]);
  });
});

describe("the trigger and the budget", () => {
  it("raised at the moment group for each counterclaim with no stance; one delivered per visit, after the run's close and the quiet interval, not counted as the card or a move", () => {
    const r = twoRuns();
    const out = run(r.entries(), PROVE);
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ["R-prove ST-F-005 @13", "R-prove ST-F-009 @13"];
    // ST-F-009's counterclaim is now raised at run 1's moment (seq 6), and the candidates come in seq order.
    expect(out.candidates.filter((c) => c.row === "R-prove").map(cand)).toEqual(["R-prove ST-F-009 @6", "R-prove ST-F-005 @13"]);
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was the first R-prove candidate, which was ST-F-005's.
    const p = out.candidates.find((c) => c.row === "R-prove" && c.claim === "ST-F-005")!;
    expect([p.situation, p.card, p.check, p.moment, p.pair]).toEqual(["PW", false, "moment", { claim: "ST-F-005" }, ["ST-F-005"]]);
    expect(dec(out).filter((d) => d.startsWith("R-prove") || d.startsWith("R-card"))).toEqual([
      // Plan 020, unit PA1 (merged; option (a), the orchestrator's best guess): run 2 has its own card (D4 per run),
      // own-first puts a2p1's own ST-F-005 first, and its counterclaim takes the R-card's place ("replaced by the
      // counterclaim"), as the run's card; ST-F-009 then finds the visit's one counterclaim spent. Was (per visit):
      //   "R-card:6 delivered", "R-card:6 suppressed: budget: one card already this visit",
      //   "R-card:13 suppressed: budget: one card already this visit" (x4),
      //   "R-prove:13:ST-F-005 delivered", "R-prove:13:ST-F-009 suppressed: budget: one counterclaim already this visit".
      // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the cards of ST-F-009 and ST-F-032 move
      // from seq 13 to seq 6 (two more "R-card:6 suppressed", two fewer "R-card:13 suppressed"), and ST-F-009's
      // counterclaim is keyed at 6 ("R-prove:6:ST-F-009", was "R-prove:13:ST-F-009"); still pending at run 1's cut (run 2
      // starts within the quiet interval), it finds the visit's one counterclaim spent by ST-F-005, as before.
      "R-card:6 delivered",
      "R-card:6 suppressed: budget: one card already this run",
      "R-card:6 suppressed: budget: one card already this run",
      "R-card:6 suppressed: budget: one card already this run",
      "R-card:13 suppressed: replaced by the counterclaim",
      "R-prove:13:ST-F-005 delivered",
      "R-card:13 suppressed: budget: one card already this run",
      "R-prove:6:ST-F-009 suppressed: budget: one counterclaim already this visit",
    ]);
    expect(out.decisions.find((x) => x.why === "replaced by the counterclaim")!.candidate.claim).toBe("ST-F-005");
    // Never during the run (paused past the peak at hour 101): delivered at the latest of the cut and the quiet
    // interval after the last student act.
    const cut = r.entries().filter((e) => e.kind === "student-event" && e.name === "SimulationRestarted").at(-1)!;
    // Plan 020, unit PA1 (merged, option (a)): ST-F-005's counterclaim again, in the card's place, at the card's time
    // (the cut + 20 s), as before PA1.
    const d = out.decisions.find((x) => x.decisionKey === "R-prove:13:ST-F-005")!;
    expect(d.at).toBe(cut.at + 20_000);
  });

  it("never before the run's close: a pause past the peak, with no cut, leaves it pending; a leave then drops it (never held)", () => {
    const paused = twoRuns((r) => void idle(r, 60_000));
    expect(run(paused.entries(), PROVE).pending.map(cand)).toContain("R-prove ST-F-005 @13");
    const left = twoRuns((r) => void idle(r, 60_000).rung("a2p2"));
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009's counterclaim was "R-prove:13:ST-F-009",
    // listed second; raised at run 1's moment (seq 6) it now comes first, and is dropped the same way.
    expect(dec(run(left.entries(), PROVE)).filter((x) => x.startsWith("R-prove"))).toEqual([
      "R-prove:6:ST-F-009 suppressed: a run in progress until the student left",
      "R-prove:13:ST-F-005 suppressed: a run in progress until the student left",
    ]);
  });

  it("a stance on the counterclaim before the moment raises nothing for it; an answer after the moment drops it", () => {
    const before = new LiveRecord("a2p1", "pw1-stance");
    before.tab("graph");
    before.start({ rain: "heavy", storm: 3 }).pause(104, LONG);
    idle(before, 30_000).cut("restart", 110, prefixOf(LONG, 104));
    stance(before, "ST-F-005", "agree");
    idle(before, 5_000).start({ rain: "heavy", storm: 1 }).pause(101, LONG);
    idle(before, 3_000).cut("restart", 103, prefixOf(LONG, 101));
    later(before);
    const out = run(before.entries(), PROVE);
    expect(out.candidates.filter((c) => c.row === "R-prove").map((c) => c.claim)).toEqual(["ST-F-009"]);
    expect(dec(out)).toContain(`R-prove:${out.candidates.find((c) => c.row === "R-prove")!.triggerSeq}:ST-F-009 delivered`);

    const after = twoRuns((r) => {
      idle(r, 3_000).cut("restart", 103, prefixOf(LONG, 101));
      stance(r, "ST-F-005", "disagree");
      later(r);
    });
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was "R-prove:13:ST-F-009 delivered"; raised at run 1's moment (seq 6).
    expect(dec(run(after.entries(), PROVE)).filter((x) => x.startsWith("R-prove"))).toEqual(["R-prove:13:ST-F-005 suppressed: answered unaided first", "R-prove:6:ST-F-009 delivered"]);
  });

  it("once per student: a counterclaim the record shows was put in the card is not raised again", () => {
    const out = run(twoRuns().entries(), { ...PROVE, proveShown: () => new Set(["ST-F-005"]) });
    expect(out.candidates.filter((c) => c.row === "R-prove").map((c) => c.claim)).toEqual(["ST-F-009"]);
  });

  it("the budget is its own: maxProves 2 delivers both", () => {
    const out = run(twoRuns().entries(), { ...PROVE, maxProves: 2 });
    // Plan 020, unit PA1 (merged, option (a)): as before PA1 (ST-F-005 now in run 2's card place, ST-F-009 one quiet gap
    // later); per visit too.
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009's counterclaim is keyed at run 1's moment
    // ("R-prove:6:ST-F-009", was "R-prove:13:ST-F-009"). Per run, ST-F-005 still goes first in run 2's card place.
    expect(dec(out).filter((x) => x.startsWith("R-prove"))).toEqual(["R-prove:13:ST-F-005 delivered", "R-prove:6:ST-F-009 delivered"]);
    const perVisit = run(twoRuns().entries(), { ...PROVE, maxProves: 2, decisions: { d4: { per: "visit" } } });
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): per visit, ST-F-009's counterclaim, raised earlier
    // (seq 6), is now delivered first (was ST-F-005 then ST-F-009).
    expect(dec(perVisit).filter((x) => x.startsWith("R-prove"))).toEqual(["R-prove:6:ST-F-009 delivered", "R-prove:13:ST-F-005 delivered"]);
  });
});

describe("the collision with the R-card", () => {
  it("a1p7, the pair ST-F-001 / ST-F-002: the R-card (knowledge side) goes first at the pause; the counterclaim waits for the cut and the next quiet gap after the card", () => {
    const r = pairRun((x) => (idle(x, 30_000).cut("restart", 110, prefixOf(LONG, 104)), later(x)));
    const out = run(r.entries(), PROVE);
    const g = out.candidates.filter((c) => c.triggerSeq === 6).map(cand);
    // // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the 3-day run now also has moments for ST-F-009 and
    // ST-F-032 (was without their cards and ST-F-009's counterclaim, which a1p7 can pose). ST-F-002's counterclaim is
    // still the one delivered; ST-F-009's finds the visit's one counterclaim spent.
    expect(g).toEqual(["R-card ST-F-001 @6", "R-card ST-F-009 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6", "R-prove ST-F-002 @6", "R-prove ST-F-009 @6"]);
    expect(out.candidates.find((c) => c.row === "R-prove")!.pair).toEqual(["ST-F-002", "ST-F-001"]);
    const card = out.decisions.find((d) => d.candidate.row === "R-card" && d.outcome === "delivered")!;
    const prove = out.decisions.find((d) => d.candidate.row === "R-prove")!;
    expect([card.candidate.claim, prove.outcome]).toEqual(["ST-F-001", "delivered"]);
    expect(prove.at).toBeGreaterThanOrEqual(card.at + 20_000);
  });

  it("when both are due at once (the run closed before the quiet interval ended), the card goes and the counterclaim is left pending, then delivered a quiet interval later", () => {
    const r = pairRun((x) => {
      idle(x, 2_000).cut("restart", 110, prefixOf(LONG, 104));
      later(x);
    });
    const out = run(r.entries(), PROVE);
    const card = out.decisions.find((d) => d.candidate.row === "R-card" && d.outcome === "delivered")!;
    const prove = out.decisions.find((d) => d.candidate.row === "R-prove")!;
    expect(prove.outcome).toBe("delivered");
    expect(prove.at).toBe(card.at + 20_000);
  });

  it("a card that names the counterclaim itself drops it (the claim was just put to the student)", () => {
    // a2p1 one run: ST-F-009's own R-card takes the visit's one card at the pause; its counterclaim is dropped.
    const r = new LiveRecord("a2p1", "pw1-same");
    r.tab("graph");
    r.start({ rain: "light", storm: 1 }).pause(101, LONG);
    idle(r, 30_000).cut("restart", 110, prefixOf(LONG, 104));
    later(r);
    const out = run(r.entries(), PROVE);
    const delivered = out.decisions.filter((d) => d.outcome === "delivered" && d.candidate.row === "R-card").map((d) => d.candidate.claim);
    const proves = out.decisions.filter((d) => d.candidate.row === "R-prove").map((d) => `${d.candidate.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
    expect(delivered).toHaveLength(1);
    expect(proves).toContain(`${delivered[0]} suppressed: a card for the same claim this visit`);
  });
});

describe("without the page's provePoseable (prove=1 off; the E2/H2 harness), nothing changes", () => {
  it("every candidate, decision and pending candidate equals the run with it, R-prove removed", () => {
    for (const r of [twoRuns(), pairRun((x) => (idle(x, 30_000).cut("restart", 110, prefixOf(LONG, 104)), later(x))), twoRuns((x) => void idle(x, 60_000).rung("a2p2"))]) {
      const off = run(r.entries());
      const on = run(r.entries(), PROVE);
      const drop = <T extends { readonly row?: string; readonly candidate?: FloodCandidate }>(xs: readonly T[]) => xs.filter((x) => (x.row ?? x.candidate?.row) !== "R-prove");
      expect(off.candidates.some((c) => c.row === "R-prove")).toBe(false);
      expect(JSON.stringify(drop(on.candidates))).toBe(JSON.stringify(off.candidates));
      // Plan 020, unit PA1 (merged, option (a)): an R-card whose place a counterclaim took is the only difference (it
      // is "delivered" without prove=1). Was: drop(on.decisions) equal to off.decisions as they are.
      const unreplace = (xs: readonly { readonly why: string | null; readonly outcome: string }[]) => xs.map((x) => (x.why === "replaced by the counterclaim" ? { ...x, outcome: "delivered", why: null } : x));
      expect(JSON.stringify(unreplace(drop(on.decisions)))).toBe(JSON.stringify(off.decisions));
      expect(JSON.stringify(drop(on.pending))).toBe(JSON.stringify(off.pending));
    }
  });
});

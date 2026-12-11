// Plan 018, unit FT2: the triad rule of the flood situations (flood-situations.ts FLOOD_TRIAD_ROW) and its scheduling
// (flood-scheduler.ts), on SYNTHETIC records (flood-situations.testkit.ts). One case per rule: T1 (a) in place of an
// R-card at P2 or P3; not at P1; precedence (no `triadPoseable`, or a triad that does not fit: the card); once per
// student; T1 (c) the route steps; T8 the budget (one card, quiet, never during a run, held at a leave).
import { describe, expect, it } from "vitest";
import { type EvidenceEntry } from "@hazbot/contracts";
import { buildFloodSnapshot } from "../../sims/flooding-model/facts/snapshot";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import { FLOOD_ROUTE_TRIADS, FLOOD_TRIAD_ROW, floodConditionsOf, floodTriadsShown, rowOf, type FloodCandidate, type FloodSituationFacts } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, prefixOf, stance } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
const run = (entries: readonly EvidenceEntry[], opts: FloodScaffoldDriverOptions = {}) => replayFloodScaffold(entries, opts);
const cand = (c: FloodCandidate) => `${c.row} ${c.claim ?? "-"}${c.triad ? ` ${c.triad}` : ""} @${c.triggerSeq}`;
const dec = (r: ReturnType<typeof run>) => r.decisions.map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);
const ALL = { triadPoseable: () => true } as const;

// a2p1: two runs differing in two settings (rain and storm), both cut early (P3: several settings moved together, no
// one-factor pair), then a third like the second, paused past the peak (hour 101): moments for ST-F-009, ST-F-032 and
// ST-F-042 at the pause read; then `after`.
function confoundedThenPaused(after: (r: LiveRecord) => void = () => {}): EvidenceEntry[] {
  const r = new LiveRecord("a2p1", "ft2-p3");
  r.tab("graph");
  r.start({ rain: "heavy", storm: 3 }).cut("reload", 50);
  r.start({ rain: "light", storm: 1 }).cut("reload", 50);
  r.start({ rain: "light", storm: 1 }).pause(101, LONG);
  after(r);
  return r.entries();
}

describe("T1 (a): a triad in place of the card", () => {
  it("at P3 before the moment, ST-F-032's R-card becomes R-triad TR-F-05 (its target), keeping the moment and its check; the other claims keep their cards", () => {
    const es = confoundedThenPaused();
    // The position the rule reads: P3 on the entries before the moment's entry, P5 after it.
    const at = (n: number) => buildFloodSnapshot(es.slice(0, n), "a2p1", undefined, { tiers: true, claimTiers: true }).claimTiers!.claims.find((c) => c.id === "ST-F-032")!.position.path;
    const pauseRead = es.findIndex((e) => e.kind === "time-course");
    expect([at(pauseRead), at(pauseRead + 1)]).toEqual(["P3", "P5"]);
    const r = run(es, ALL);
    expect(r.candidates.map(cand)).toEqual(["R-first-run - @3", "R-slider - @5", "R-card ST-F-009 @14", "R-triad ST-F-032 TR-F-05 @14", "R-card ST-F-042 @14"]);
    const t = r.candidates.find((c) => c.row === "R-triad")!;
    expect([t.move, t.situation, t.card, t.check, t.moment, t.signPair, rowOf("R-triad").priority]).toEqual(["pose:triad", "S7", true, "moment", { claim: "ST-F-032" }, null, 2]);
    // Without the page's triadPoseable (no triads=1, or no family): exactly the R-card, as before.
    expect(run(es).candidates.map(cand)).toEqual(["R-first-run - @3", "R-slider - @5", "R-card ST-F-009 @14", "R-card ST-F-032 @14", "R-card ST-F-042 @14"]);
  });

  it("precedence: a triad that does not fit the page (triadPoseable false for it: a family too small, a target not of the page) leaves the card", () => {
    const es = confoundedThenPaused();
    const r = run(es, { triadPoseable: (_p, t) => t !== "TR-F-05" });
    expect(r.candidates.map(cand)).toContain("R-card ST-F-032 @14");
    expect(r.candidates.some((c) => c.row === "R-triad")).toBe(false);
  });

  it("at P1 before the moment (one run, none past the peak until the moment) the cards stay", () => {
    const r = new LiveRecord("a2p1", "ft2-p1");
    r.tab("graph");
    r.start({ storm: 3 }).pause(101, LONG);
    const out = run(r.entries(), ALL);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the Long run's pause read (hour 101) is
    // flooded after the rain stopped at 96, so ST-F-009 and ST-F-032 have moments here too; at P1 ST-F-032 keeps its card
    // (no R-triad TR-F-05).
    expect(out.candidates.map(cand)).toEqual(["R-first-run - @3", "R-card ST-F-001 @6", "R-card ST-F-009 @6", "R-card ST-F-032 @6", "R-card ST-F-042 @6"]);
  });

  it("once per student: a record that already shows TR-F-05 put up (an action-dispatched showSigns with its three signs) gives the card", () => {
    const es = confoundedThenPaused();
    const shown = { kind: "action-dispatched", seq: 0, at: 0, rung: "a2p1", source: "rules", action: { type: "showSigns", presenter: "sibling", layout: "stagger", signs: [{ sibling: "chick", idea: "ST-F-032", text: "a" }, { sibling: "crocodile", idea: "ST-F-009", text: "b" }, { sibling: "rabbit", idea: "ST-F-026", text: "c" }] } } as unknown as EvidenceEntry;
    expect([...floodTriadsShown([shown])]).toEqual(["TR-F-05"]);
    const r = run(es, { ...ALL, triadsShown: () => new Set(["TR-F-05"]) });
    expect(r.candidates.map(cand)).toContain("R-card ST-F-032 @14");
  });
});

describe("one triad or card per claim per visit", () => {
  it("a later moment on the same visit raises neither another triad for ST-F-032 (TR-F-04 and others are not its) nor its card: the candidates are the triads-off run's with ST-F-032's card replaced", () => {
    const es = confoundedThenPaused((x) => {
      idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140));
      idle(x, 30_000);
      x.start({ rain: "light", storm: 1 }).pause(101, LONG);
      idle(x, 30_000).tab("maps");
    });
    const on = run(es, ALL).candidates.map(cand);
    const off = run(es).candidates.map(cand);
    expect(on).toEqual(off.map((c) => (c === "R-card ST-F-032 @14" ? "R-triad ST-F-032 TR-F-05 @14" : c)));
    expect(on.filter((c) => c.includes("ST-F-032"))).toEqual(["R-triad ST-F-032 TR-F-05 @14"]);
  });
});

// Plan 018 SC1: these three cases are FT2's timing, kept behind the scheduler's option `triadWaitsForClose` (the
// owner's "yes, make both changes" made a triad due at a pause past the peak as a card is, and ahead of a plain card:
// flood-triad-timing.test.ts). Each case gained the option and "(triadWaitsForClose)" in its title; no expected value
// changed.
const FT2_TIMING = { ...ALL, triadWaitsForClose: true } as const;
describe("T8: the budget", () => {
  it("(triadWaitsForClose) never during a run, not even paused past the peak: the card of another claim goes at the pause, the triad waits for the cut and then takes no second card", () => {
    const r = run(confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps")), FT2_TIMING);
    expect(dec(r)).toEqual([
      "R-first-run:3 suppressed: did it unaided first (a run started)",
      "R-slider:5 suppressed: did it unaided first (a run started)",
      "R-card:14 delivered",
      "R-card:14 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
      "R-triad:14:TR-F-05 suppressed: budget: one card already this run", // Plan 020, unit PA1 (per run): was "... already this visit"
    ]);
  });

  it("(triadWaitsForClose) with room in the budget (maxCards 3, maxMoves 4, as options) the two R-cards go at the pause and the triad is delivered after the run is cut and the quiet interval has passed", () => {
    const es = confoundedThenPaused((x) => idle(x, 30_000).resume().cut("restart", 150, prefixOf(LONG, 140)) && idle(x, 30_000).tab("maps"));
    const r = run(es, { ...FT2_TIMING, decisions: { d4: { maxCards: 3, maxMoves: 4 } } });
    const t = r.decisions.find((d) => d.candidate.row === "R-triad")!;
    const cut = es.find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    expect([t.decisionKey, t.outcome]).toEqual(["R-triad:14:TR-F-05", "delivered"]);
    expect(t.at).toBeGreaterThanOrEqual(cut.at + 20_000);
  });

  it("(triadWaitsForClose) a leave with the run still open holds the triad as a card (D8) and offers it at the next entry to the page", () => {
    const es = confoundedThenPaused((x) => {
      idle(x, 30_000);
      x.rung("a2p2");
    });
    const r = run(es, FT2_TIMING);
    expect(dec(r)).toContain("R-triad:14:TR-F-05 suppressed: held: offered at the next entry");
  });
});

// A facts function: the product's, with the attested tier of `claims` stubbed (a cited stance whose run exposed the
// claim is hard to build by hand; the route rule reads only `attested.length`).
const attestedFacts =
  (claims: readonly string[]) =>
  (entries: readonly EvidenceEntry[], page: string): FloodSituationFacts => {
    const s = buildFloodSnapshot(entries, page, undefined, { tiers: true, claimTiers: true });
    const on = entries.some((e) => e.kind === "statement" && e.response !== null);
    return {
      seenEnough: s.seenEnough!,
      claimTiers: { ...s.claimTiers!, claims: s.claimTiers!.claims.map((c) => (on && claims.includes(c.id) ? { ...c, attested: [{} as never] } : c)) },
    };
  };

describe("T1 (c): the route steps", () => {
  const stanceRecord = () => {
    const r = new LiveRecord("a2p1", "ft2-route");
    r.tab("graph");
    stance(r, "ST-F-042", "agree");
    idle(r, 30_000).tab("maps");
    return r.entries();
  };

  it("the conditions of an effect: condition claims sharing one of its causes", () => {
    expect([floodConditionsOf("ST-F-019"), floodConditionsOf("ST-F-026"), floodConditionsOf("ST-F-014"), floodConditionsOf("ST-F-001"), floodConditionsOf("ST-F-005")]).toEqual([
      ["ST-F-029"],
      ["ST-F-005"],
      ["ST-F-015", "ST-F-027"],
      [],
      [],
    ]);
    expect(FLOOD_ROUTE_TRIADS).toEqual(["TR-F-03", "TR-F-16"]);
    expect([FLOOD_TRIAD_ROW.id, FLOOD_TRIAD_ROW.move, FLOOD_TRIAD_ROW.card]).toEqual(["R-triad", "pose:triad", true]);
  });

  it("two factor claims attested, then TR-F-03 at the stance (situation route, checked by reach, on its target ST-F-008)", () => {
    const r = run(stanceRecord(), { ...ALL, facts: attestedFacts(["ST-F-019", "ST-F-026"]) });
    const t = r.candidates.filter((c) => c.row === "R-triad");
    expect(t.map((c) => [cand(c), c.situation, c.check, c.moment])).toEqual([["R-triad ST-F-008 TR-F-03 @5", "route", "reach", null]]);
  });

  it("TR-F-16 comes only once TR-F-03 has been shown; then the next route step is TR-F-16", () => {
    const r = run(stanceRecord(), { ...ALL, facts: attestedFacts(["ST-F-019", "ST-F-026"]), triadsShown: () => new Set(["TR-F-03"]) });
    expect(r.candidates.filter((c) => c.row === "R-triad").map(cand)).toEqual(["R-triad ST-F-028 TR-F-16 @5"]);
  });

  it("one effect attested (ST-F-019, levees), then the first triad holding its condition ST-F-029: TR-F-12", () => {
    const r = run(stanceRecord(), { ...ALL, facts: attestedFacts(["ST-F-019"]) });
    expect(r.candidates.filter((c) => c.row === "R-triad").map(cand)).toEqual(["R-triad ST-F-019 TR-F-12 @5"]);
  });

  it("nothing attested, or no triadPoseable: no route triad", () => {
    expect(run(stanceRecord(), ALL).candidates.some((c) => c.row === "R-triad")).toBe(false);
    expect(run(stanceRecord(), { facts: attestedFacts(["ST-F-019", "ST-F-026"]) }).candidates.some((c) => c.row === "R-triad")).toBe(false);
  });
});

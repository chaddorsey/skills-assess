// Plan 018, unit RC1 (the plan's "Amendment 2026-12-06 (resource cards: placement and budget; unit RC1)"): resource
// offers as candidates of the flood scheduler. A resource offer Hazbot ushers in is an engine move: it counts against
// maxMoves, waits out quietMs, never arrives during a run, has its own limit maxResources (default 1) and never takes
// maxCards; when a statement card and a resource offer are due at once, the card goes first. SYNTHETIC entries and
// candidates only (the scheduler alone, then the scaffold with a resource port); without the port nothing changes.
//
// Plan 018, unit RC2 (the owner's answer 2 of 2026-12-06): a resource offer no longer counts against maxMoves. The
// three RC1 tests that asserted the move limit now run under the option `resourcesUseMoves: true` (RC1's rule, kept as
// an option), their assertions unchanged; "the budget (RC2: resource offers do not count against maxMoves)" below
// asserts the default.
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { createFloodScheduler, createFloodScaffold, replayFloodScaffold, type FloodDecision, type FloodResourceOffers } from "./flood-scheduler";
import { FLOOD_RESOURCE_ROW, FLOOD_SITUATION_ROWS, rowOf, type FloodCandidate } from "./flood-situations";
import type { FloodTriggerFired } from "./flood-triggers";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, stance } from "./flood-situations.testkit";

const PAGE = "a2p6";
const Q = 20_000;
let seq = 0;
const rung = (at: number): EvidenceEntry => ({ seq: ++seq, at, rung: PAGE, kind: "rung", enteredRung: PAGE, actor: "system", assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const act = (at: number, name = "SidePanelTabChanged"): EvidenceEntry =>
  ({ seq: ++seq, at, rung: PAGE, kind: "student-event", name, data: { value: "gauge1" }, actor: "student", assistance: "unaided", supportSeq: null, causeSeq: null }) as unknown as EvidenceEntry;
const entered = (e: EvidenceEntry): FloodTriggerFired[] => [{ trigger: "page-entered", seq: e.seq, page: PAGE, visit: 1 }];
const resource = (offer: string, e: EvidenceEntry): FloodCandidate => ({
  row: "R-resource", situation: "P4", folded: null, move: "usher:resource", claim: null, page: PAGE, triggerSeq: e.seq, at: e.at, card: false, check: "reach", moment: null, points: [], signPair: null, resource: offer,
});
const card = (claim: string, e: EvidenceEntry): FloodCandidate => ({
  row: "R-card", situation: "S7", folded: null, move: "pose:flood-card", claim, page: PAGE, triggerSeq: e.seq, at: e.at, card: true, check: "moment", moment: { claim }, points: [], signPair: false,
});
const display = (claim: string, e: EvidenceEntry): FloodCandidate => ({
  row: "R-display", situation: "S4", folded: null, move: "attend:hazbot", claim, page: PAGE, triggerSeq: e.seq, at: e.at, card: false, check: "moment", moment: { claim }, points: ["graph"], signPair: null,
});
const show = (ds: readonly FloodDecision[]) => ds.map((d) => `${d.decisionKey} ${d.outcome}${d.why ? `: ${d.why}` : ""}`);

// A visit entered at 0 and one act at 1 s; the scheduler's candidates added at that act.
function visit(opts: Parameters<typeof createFloodScheduler>[1] = {}, decisions: Parameters<typeof createFloodScheduler>[0] = {}) {
  seq = 0;
  const s = createFloodScheduler(decisions, opts);
  const r = rung(0);
  s.observe(r, entered(r), [], []);
  const a = act(1_000);
  return { s, a, observe: (e: EvidenceEntry, fired: FloodTriggerFired[] = [], cs: FloodCandidate[] = []) => s.observe(e, fired, [], cs) };
}

describe("the resource row is not a row of the situations table", () => {
  it("R-resource: priority 7 (after every row), not a card, no drop rule; FLOOD_SITUATION_ROWS unchanged", () => {
    expect(rowOf("R-resource")).toBe(FLOOD_RESOURCE_ROW);
    expect(FLOOD_RESOURCE_ROW).toMatchObject({ id: "R-resource", card: false, priority: 7, dropWhen: null, newMove: false });
    expect(FLOOD_SITUATION_ROWS.map((r) => r.id)).toEqual(["R-revisit", "R-card", "R-suggest", "R-display", "R-slider", "R-first-run"]);
    expect(Math.max(...FLOOD_SITUATION_ROWS.map((r) => r.priority))).toBeLessThan(FLOOD_RESOURCE_ROW.priority);
  });
});

describe("the budget (RC1)", () => {
  it("waits out the quiet interval after the last act, like any move", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a)]);
    expect(s.nextDue()).toBe(a.at + Q);
    expect(show(s.deliver(a.at + Q - 1))).toEqual([]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-resource:${a.seq}:water-table delivered`]);
  });

  it("never takes maxCards: a resource offer delivered first leaves the visit's one card free", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-resource:${a.seq}:water-table delivered`]);
    const b = act(30_000, "TimeSliderChanged");
    observe(b, [], [card("ST-F-001", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual([`R-card:${b.seq} delivered`]);
  });

  it("with resourcesUseMoves (RC1's rule): counts against maxMoves: after a resource offer and a card, a third move is over the budget", () => {
    const { s, a, observe } = visit({ resourcesUseMoves: true });
    observe(a, [], [resource("water-table", a)]);
    s.deliver(a.at + Q);
    const b = act(30_000, "TimeSliderChanged");
    observe(b, [], [card("ST-F-001", b), display("ST-F-001", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual([`R-card:${b.seq} delivered`, `R-display:${b.seq} suppressed: budget: two moves already this visit`]);
  });

  it("a statement card due at the same time goes first (priority order), and the resource offer second", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a), card("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-resource:${a.seq}:water-table delivered`]);
  });

  it("with resourcesUseMoves (RC1's rule): with one move left, the card due at the same time takes it and the resource offer is suppressed", () => {
    const { s, a, observe } = visit({ resourcesUseMoves: true }, { d4: { maxMoves: 1 } });
    observe(a, [], [resource("water-table", a), card("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-resource:${a.seq}:water-table suppressed: budget: two moves already this visit`]);
  });

  it("with resourcesUseMoves (RC1's rule): in D5's first-come order too, a resource offer sorts after a card due at the same time", () => {
    const { s, a, observe } = visit({ resourcesUseMoves: true }, { d5: "first-come" });
    observe(a, [], [resource("water-table", a), card("ST-F-001", a), display("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-display:${a.seq} delivered`, `R-resource:${a.seq}:water-table suppressed: budget: two moves already this visit`]);
  });

  it("its own limit maxResources (default 1): a second offer in the visit is suppressed; an option allows two", () => {
    const one = visit();
    one.observe(one.a, [], [resource("water-table", one.a)]);
    one.s.deliver(one.a.at + Q);
    const b = act(30_000, "AddRemoveLeveeModeEnabled");
    one.observe(b, [], [resource("levees", b)]);
    expect(show(one.s.deliver(b.at + Q))).toEqual([`R-resource:${b.seq}:levees suppressed: budget: one resource offer already this visit`]);

    const two = visit({ maxResources: 2 });
    two.observe(two.a, [], [resource("water-table", two.a)]);
    two.s.deliver(two.a.at + Q);
    const c = act(30_000, "AddRemoveLeveeModeEnabled");
    two.observe(c, [], [resource("levees", c)]);
    expect(show(two.s.deliver(c.at + Q))).toEqual([`R-resource:${c.seq}:levees delivered`]);
  });

  it("a new visit starts the resource count again", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a)]);
    s.deliver(a.at + Q);
    const r2 = rung(40_000);
    s.observe(r2, [{ trigger: "page-left", seq: r2.seq, page: PAGE } as unknown as FloodTriggerFired, ...entered(r2)], [], []);
    const b = act(41_000);
    observe(b, [], [resource("water-table", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual([`R-resource:${b.seq}:water-table delivered`]);
  });

  it("never during a run: no due time while the run is running; due once it ends (and the quiet interval has passed)", () => {
    const { s, a, observe } = visit();
    observe(a, [{ trigger: "run-started", seq: a.seq } as unknown as FloodTriggerFired], [resource("water-table", a)]);
    expect(s.nextDue()).toBeNull();
    expect(show(s.deliver(a.at + 5 * Q))).toEqual([]);
    const end = act(200_000, "SimulationEnded");
    observe(end, [{ trigger: "run-ended", seq: end.seq } as unknown as FloodTriggerFired]);
    expect(s.nextDue()).toBe(end.at + Q);
    expect(show(s.deliver(end.at + Q))).toEqual([`R-resource:${a.seq}:water-table delivered`]);
  });

  it("at a leave during a run it is suppressed, never held to the next entry (a card would be)", () => {
    const { s, a, observe } = visit();
    observe(a, [{ trigger: "run-started", seq: a.seq } as unknown as FloodTriggerFired], [resource("water-table", a), card("ST-F-001", a)]);
    const r2 = rung(60_000);
    const out = s.observe(r2, [{ trigger: "page-left", seq: r2.seq, page: PAGE } as unknown as FloodTriggerFired, ...entered(r2)], [], []);
    expect(show(out.decisions)).toEqual([`R-resource:${a.seq}:water-table suppressed: a run in progress until the student left`, `R-card:${a.seq} suppressed: held: offered at the next entry`]);
    expect(out.reoffer.map((c) => c.row)).toEqual(["R-card"]);
  });

  it("refused by the page (nothing could be shown): no budget used, unless refusedUsesBudget", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a), resource("levees", a)]);
    expect(show(s.deliver(a.at + Q, (c) => c.resource !== "water-table"))).toEqual([`R-resource:${a.seq}:water-table refused`, `R-resource:${a.seq}:levees delivered`]);
    const t = visit({ refusedUsesBudget: true });
    t.observe(t.a, [], [resource("water-table", t.a), resource("levees", t.a)]);
    expect(show(t.s.deliver(t.a.at + Q, (c) => c.resource !== "water-table"))).toEqual([`R-resource:${t.a.seq}:water-table refused`, `R-resource:${t.a.seq}:levees suppressed: budget: one resource offer already this visit`]);
  });
});

describe("the budget (RC2: resource offers do not count against maxMoves)", () => {
  it("a resource offer delivered first uses none of the visit's moves: a card and a display point after it are both delivered", () => {
    const { s, a, observe } = visit();
    observe(a, [], [resource("water-table", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-resource:${a.seq}:water-table delivered`]);
    const b = act(30_000, "TimeSliderChanged");
    observe(b, [], [card("ST-F-001", b), display("ST-F-001", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual([`R-card:${b.seq} delivered`, `R-display:${b.seq} delivered`]);
  });

  it("after the visit's two moves a resource offer is still delivered (its own limit only)", () => {
    const { s, a, observe } = visit();
    observe(a, [], [card("ST-F-001", a), display("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-display:${a.seq} delivered`]);
    const b = act(30_000, "AddRemoveLeveeModeEnabled");
    observe(b, [], [resource("levees", b), display("ST-F-001", b)]);
    expect(show(s.deliver(b.at + Q))).toEqual([`R-display:${b.seq} suppressed: budget: two moves already this visit`, `R-resource:${b.seq}:levees delivered`]);
  });

  it("with one move: the card due at the same time goes first and the resource offer is delivered after it", () => {
    const { s, a, observe } = visit({}, { d4: { maxMoves: 1 } });
    observe(a, [], [resource("water-table", a), card("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-resource:${a.seq}:water-table delivered`]);
  });

  it("in D5's first-come order a resource offer still sorts after the moves due at the same time, and takes none of them", () => {
    const { s, a, observe } = visit({}, { d5: "first-come" });
    observe(a, [], [resource("water-table", a), card("ST-F-001", a), display("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q))).toEqual([`R-card:${a.seq} delivered`, `R-display:${a.seq} delivered`, `R-resource:${a.seq}:water-table delivered`]);
  });

  it("maxResources still limits it to one a visit, and a refused offer with refusedUsesBudget uses the resource limit but no move", () => {
    const { s, a, observe } = visit({ refusedUsesBudget: true });
    observe(a, [], [resource("water-table", a), resource("levees", a), card("ST-F-001", a), display("ST-F-001", a)]);
    expect(show(s.deliver(a.at + Q, (c) => c.resource !== "water-table"))).toEqual([
      `R-card:${a.seq} delivered`,
      `R-display:${a.seq} delivered`,
      `R-resource:${a.seq}:water-table refused`,
      `R-resource:${a.seq}:levees suppressed: budget: one resource offer already this visit`,
    ]);
  });

  it("the statement moves' decisions are the same with and without resource offers (one visit, every row)", () => {
    const run = (withResources: boolean) => {
      const { s, a, observe } = visit();
      const extra = (e: EvidenceEntry) => (withResources ? [resource("water-table", e)] : []);
      observe(a, [], [card("ST-F-001", a), ...extra(a)]);
      const out = [...s.deliver(a.at + Q)];
      const b = act(30_000, "TimeSliderChanged");
      observe(b, [], [display("ST-F-001", b), card("ST-F-002", b), ...extra(b)]);
      out.push(...s.deliver(b.at + Q));
      const c = act(60_000, "TimeSliderChanged");
      observe(c, [], [display("ST-F-002", c)]);
      out.push(...s.deliver(c.at + Q));
      return show(out.filter((d) => d.candidate.row !== "R-resource"));
    };
    expect(run(true)).toEqual(run(false));
    expect(run(false)).toEqual([
      "R-card:2 delivered",
      "R-card:3 suppressed: budget: one card already this visit",
      "R-display:3 delivered",
      "R-display:4 suppressed: budget: two moves already this visit",
    ]);
  });
});

// a2p6: a gauge tab (the water-table card's trigger), 25 s of nothing, a Heavy, 3-day run to its natural end, 25 s of
// nothing, an agree on ST-F-013.
function a2p6(): EvidenceEntry[] {
  const r = new LiveRecord(PAGE, "rc1-scaffold");
  r.ev("SidePanelTabChanged", { value: "gauge1" });
  idle(r, 25_000);
  r.start({ rainIntensity: "heavy", stormDuration: "long" } as never).end(curveSeries(HEAVY_LONG, 337));
  idle(r, 25_000);
  stance(r, "ST-F-013", "agree");
  return r.entries();
}

describe("the scaffold with the page's resource offers", () => {
  it("without the port (or with a port that offers nothing) every decision is the same as before", () => {
    const entries = a2p6();
    const before = replayFloodScaffold(entries);
    const silent: FloodResourceOffers = { observe: () => [] };
    const after = replayFloodScaffold(entries, { resources: silent });
    expect(show(after.decisions)).toEqual(show(before.decisions));
    expect(after.candidates).toEqual(before.candidates);
  });

  it("an offer the port reads at an entry becomes an R-resource candidate of the visit's page, keyed R-resource:<seq>:<offer>", () => {
    const entries = a2p6();
    const gauge = entries.find((e) => e.kind === "student-event" && e.name === "SidePanelTabChanged")!;
    const seen: number[] = [];
    const port: FloodResourceOffers = {
      observe(e) {
        seen.push(e.seq);
        return e.seq === gauge.seq ? ["water-table"] : [];
      },
    };
    const r = replayFloodScaffold(entries, { resources: port });
    // Shown every entry from the visit's first (the record's `session` entry comes before any page).
    expect(seen).toEqual(entries.filter((e) => e.kind !== "session").map((e) => e.seq));
    const res = r.candidates.filter((c) => c.row === "R-resource");
    expect(res).toEqual([{ ...rowCandidate(gauge), resource: "water-table" }]);
    const d = r.decisions.filter((x) => x.candidate.row === "R-resource");
    expect(show(d)).toEqual([`R-resource:${gauge.seq}:water-table delivered`]);
    expect(d[0]!.at).toBe(gauge.at + Q);
    // The page's first-run offer at the same act is due at the same time and goes first (priority 6 before 7).
    expect(r.decisions.filter((x) => x.at === gauge.at + Q).map((x) => x.candidate.row)).toEqual(["R-first-run", "R-resource"]);
  });

  it("createFloodScaffold passes the visit's page, read from T1's page-entered", () => {
    const s = createFloodScaffold({ resources: { observe: (e) => (e.kind === "student-event" ? ["levees"] : []) } });
    const entries = a2p6();
    // The session entry: no page yet, so no candidate; the rung: the page; then the gauge tab.
    expect(entries.slice(0, 3).map((e) => e.kind)).toEqual(["session", "rung", "student-event"]);
    expect(s.observe(entries[0]!).candidates).toEqual([]);
    s.observe(entries[1]!);
    const second = s.observe(entries[2]!);
    expect(second.candidates.filter((c) => c.row === "R-resource").map((c) => [c.page, c.resource, c.card])).toEqual([[PAGE, "levees", false]]);
  });
});

function rowCandidate(e: EvidenceEntry): FloodCandidate {
  return { row: "R-resource", situation: "P4", folded: null, move: "usher:resource", claim: null, page: PAGE, triggerSeq: e.seq, at: e.at, card: false, check: "reach", moment: null, points: [], signPair: null };
}

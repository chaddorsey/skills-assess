// @vitest-environment jsdom
// Plan 018, unit S2 (docs/completion/018-S2.md): the situations table drives the flood chooser, behind
// situations=1 (with claims=1, statements=1, facts=1, tiers=1). SYNTHETIC records (unit F2's LiveRecord: one
// second per entry; `idle` for the student doing nothing), the real flood card (mountFloodStatement), the real
// flood external and S1's scaffold, a gate that records what it is given, and a hand-run clock.
//  - the switch matrix and the refusals;
//  - THE SYNTHETIC EXPECTATION FOR flood-situations.spec.ts: a2p1, a Heavy, 3-day run paused past the peak:
//    20 s after the pause exactly one `support`, source `rules`, decisionKey `R-card:<the pause read's seq>`, for
//    ST-F-009 (plan 029 R3: was ST-F-042, before ST-F-009/032's short-storm hold was lifted); the card for ST-F-001 (its pair's card; its statement is not on a2p1) refused as one
//    `action-rejected` carrying its decisionKey; no action dispatched;
//  - a revisit posed by the rules carries its situation (R-revisit) in the support's decisionKey;
//  - a pointing move goes through the single gate as source `rules`, indicate tier only, and writes no support;
//  - a refused pick does not use the budget (and with `refusedUsesBudget` it does).
// D6 (S1's predicate against I2's floodBearsOnRuns) is in flood-situations-d6.test.ts (node environment).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACTION_SPECS, FLOOD_CLAIM_MAP, type ActionRequest } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { createFloodExternal } from "../engine/external/flood";
import { createFloodSituationsSource } from "../engine/external/flood-situations-source";
import { HEAVY_LONG, LiveRecord, curveSeries, idle, stance } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { revisitBasis } from "../sims/flooding-model/facts/snapshot";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { floodSituationsKnownSwitches, floodSituationsMissing, floodSituationsOn, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";

const LONG = curveSeries(HEAVY_LONG, 337);
const PAGE = "a2p1";
const ON = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = () => ({ sim: floodAdapter, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

// A gate that accepts everything and records it as the dispatcher does.
const gate = (record: EvidenceRecord) => {
  const requests: ActionRequest[] = [];
  const dispatcher = {
    dispatch(request: ActionRequest) {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
      const out = Promise.resolve({ ok: true as const, seq: e.seq });
      return { accepted: out, completed: out };
    },
  };
  return { requests, actions: { record, dispatcher } as unknown as Pick<Actions, "record" | "dispatcher"> };
};

// A hand-run clock: `schedule` keeps timers; `to(at)` moves the clock and fires what is due.
function clock() {
  let now = 0;
  let timers: { fn: () => void; due: number }[] = [];
  return {
    now: () => now,
    schedule(fn: () => void, ms: number) {
      const t = { fn, due: now + ms };
      timers.push(t);
      return () => {
        timers = timers.filter((x) => x !== t);
      };
    },
    to(at: number) {
      now = Math.max(now, at);
      for (;;) {
        const due = timers.filter((t) => t.due <= now).sort((a, b) => a.due - b.due)[0];
        if (!due) break;
        timers = timers.filter((x) => x !== due);
        due.fn();
      }
    },
  };
}

const lastAt = (r: LiveRecord) => r.entries().at(-1)!.at;

// The page: the real card (statements=1, opening=beside so a card may be posed before a completed run: plan 007
// amendment 19, as flood-ask.spec.ts and flood-revisit.spec.ts do), the real flood external with the situations'
// switches and D8, and the source on a hand-run clock.
function mount(r: LiveRecord, search: string, sourceOpts: { refusedUsesBudget?: boolean; scaffold?: { revisitAfterRuns?: number } } = {}) {
  const ctx = ctxFor();
  const card = mountFloodStatement(ctx, r.record, PAGE, search)!;
  const { actions, requests } = gate(r.record);
  const external = createFloodExternal({
    record: r.record,
    dispatch: (q) => actions.dispatcher.dispatch(q),
    page: PAGE,
    vocabulary: floodAdapter.vocabulary,
    switches: floodSituationsKnownSwitches(search),
    poser: {
      whyNot: (id, rules) => card.whyNot(id, rules),
      pose: (id, s, rules) => card.pose(id, s, rules),
      ...(card.revisit
        ? {
            revisitWhyNot: (id: string) => card.revisitWhyNot!(id, revisitBasis(r.entries(), id, PAGE, FLOOD_CLAIM_MAP)?.moment.startedSeq ?? null),
            revisit: (id: string, s: number) => card.revisit!(id, revisitBasis(r.entries(), id, PAGE, FLOOD_CLAIM_MAP)?.moment.startedSeq ?? null, s),
          }
        : {}),
    },
    rules: { pausedPastPeak: true },
  });
  const c = clock();
  c.to(lastAt(r));
  const source = createFloodSituationsSource({ record: r.record, external, schedule: c.schedule, now: c.now, ...sourceOpts });
  return { ctx, card, requests, source, c };
}

const stanceSeq = (r: LiveRecord): number => r.entries().find((e) => e.kind === "statement" && e.response !== null)!.seq;
const of = (r: LiveRecord, kind: string) => r.entries().filter((e) => e.kind === kind) as any[];

describe("the switches (situations=1)", () => {
  it("situations=1 is read only as 1; what it needs is listed", () => {
    expect(floodSituationsOn(ON)).toBe(true);
    expect(floodSituationsOn("?situations=0")).toBe(false);
    expect(floodSituationsMissing(ON)).toEqual([]);
    // Plan 020, unit PA2 (named edit; was ["claims=1", "statements=1", "facts=1", "tiers=1"] and ["tiers=1"] for the URLs
    // without facts or tiers): situations=1 implies facts=1 and tiers=1 unless the URL names them.
    expect(floodSituationsMissing("?situations=1")).toEqual(["claims=1", "statements=1"]);
    expect(floodSituationsMissing("?situations=1&claims=1&statements=1&facts=1")).toEqual([]);
    expect(floodSituationsMissing("?situations=1&claims=1&statements=1&facts=1&tiers=0")).toEqual(["tiers=1"]);
    expect(floodSituationsMissing("?situations=1&facts=0&tiers=")).toEqual(["claims=1", "statements=1", "facts=1", "tiers=1"]);
  });
  it("the situations' page knows statements=1 and family; no recorded file", () => {
    expect(floodSituationsKnownSwitches(ON)).toEqual({ "statements=1": true, family: false, "model=recorded": false });
  });
  const REFUSED: [string, string][] = [
    // Plan 020, unit PA2 (named edit; was the first URL refused for "claims=1, statements=1, facts=1, tiers=1" and the
    // second "...&facts=1" with no tiers): facts and tiers are implied by situations=1, so they are named off here.
    ["?sim=flooding-model&page=a2p1&situations=1&facts=0&tiers=0", "situations=1 is refused: it needs claims=1, statements=1, facts=1, tiers=1 as well"],
    ["?sim=flooding-model&page=a2p1&situations=1&claims=1&statements=1&facts=1&tiers=0", "situations=1 is refused: it needs tiers=1 as well"],
    [`${ON}&model=recorded:flood-demo-a2p1`, "situations=1 is refused with model=: the flood chooser takes one source, the situations table or a recorded file"],
  ];
  for (const [url, reason] of REFUSED) {
    it(`refused: ${url}`, () => {
      const ctx = ctxFor();
      const r = new LiveRecord(PAGE, "s2-refused");
      const card = url.includes("statements=1") ? mountFloodStatement(ctx, r.record, PAGE, url) : null;
      const { actions, requests } = gate(r.record);
      const before = r.entries().length;
      expect(mountFloodChooser(ctx, actions, PAGE, url, card)).toBeNull();
      expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toBe(reason);
      expect((ctx.debug as Record<string, unknown>).floodChooser).toBeUndefined();
      expect(r.entries().length).toBe(before);
      expect(requests).toEqual([]);
    });
  }
  it("refused without the card", () => {
    const ctx = ctxFor();
    const r = new LiveRecord(PAGE, "s2-no-card");
    expect(mountFloodChooser(ctx, gate(r.record).actions, PAGE, ON, null)).toBeNull();
    expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toBe("situations=1 is refused: the page has no flood card");
  });
  it("all on: mounted, with a debug handle naming the source", () => {
    const ctx = ctxFor();
    const r = new LiveRecord(PAGE, "s2-on");
    const card = mountFloodStatement(ctx, r.record, PAGE, ON);
    const c = mountFloodChooser(ctx, gate(r.record).actions, PAGE, ON, card)!;
    expect(c.status()).toEqual({ source: "situations", delivered: 0, refused: 0, suppressed: 0, pending: 0 });
    const debug = (ctx.debug as Record<string, any>).floodChooser;
    expect(Object.keys(debug).sort()).toEqual(["decisions", "snapshot", "status"]);
    expect(debug.decisions()).toEqual([]);
    expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toBeUndefined();
    c.dispose();
  });
});

describe("the synthetic expectation for flood-situations.spec.ts (a2p1, Heavy, 3 days, paused past the peak)", () => {
  function paused(search: string, opts: { refusedUsesBudget?: boolean } = {}) {
    const r = new LiveRecord(PAGE, "s2-paused");
    const m = mount(r, search, opts);
    r.start({ storm: 3 });
    m.c.to(lastAt(r));
    r.pause(101, LONG);
    m.c.to(lastAt(r));
    const pauseAt = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!.at;
    const read = r.entries().find((e) => e.kind === "time-course")!;
    return { r, ...m, pauseAt, read };
  }

  it("20 s after the pause: exactly one support, source rules, decisionKey R-card:<pause read>, for ST-F-009; ST-F-001's card refused as one action-rejected; nothing dispatched", () => {
    const { r, c, source, requests, pauseAt, read } = paused(`${ON}&opening=beside`);
    c.to(pauseAt + 19_999);
    expect(of(r, "support")).toEqual([]);
    c.to(pauseAt + 20_000);
    const key = `R-card:${read.seq}`;
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was intent "compare", target ST-F-042.
    // This Long (3-day) run is flooded at the rain-stop hour 96 (1405 acres), so ST-F-009 and ST-F-032 now share
    // ST-F-042's C moment at hour 96; ST-F-009 sorts first and takes the run's one card (its intent is "rival").
    expect(of(r, "support").map(({ seq: _s, at: _a, ...s }) => s)).toEqual([
      { rung: PAGE, kind: "support", intent: "rival", target: "ST-F-009", ladderRung: 6, source: "rules", presenter: "activity", decisionKey: key },
    ]);
    const rejected = of(r, "action-rejected");
    expect(rejected.map((e) => [e.source, e.action.decisionKey, e.action.proposal.pick, e.code, e.reason.split(":")[0]])).toEqual([
      ["rules", key, { claim: "ST-F-001", move: "pose:flood-card" }, "refused", "pick-not-available"],
    ]);
    const posed = of(r, "statement").filter((e) => e.response === null);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-042 (ST-F-009 now takes the card).
    expect(posed.map((e) => [e.statementId, e.supportSeq])).toEqual([["ST-F-009", of(r, "support")[0].seq]]);
    expect(requests).toEqual([]);
    expect(of(r, "action-dispatched")).toEqual([]);
    expect(source.decisions().map((d) => `${d.decisionKey} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)).toEqual([
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was `${key} ST-F-042 delivered` alone;
      // ST-F-009 (C at hour 96 of this Long run) is delivered, and ST-F-032 and ST-F-042 meet the run's one-card budget.
      `${key} ST-F-001 refused`,
      `${key} ST-F-009 delivered`,
      `${key} ST-F-032 suppressed: budget: one card already this run`,
      `${key} ST-F-042 suppressed: budget: one card already this run`,
    ]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was suppressed 0 (the two budget suppressions above).
    expect(source.status()).toEqual({ delivered: 1, refused: 1, suppressed: 2, pending: 0 });
  });

  // Plan 018 SC1, G1-6 (the owner: "yes"): this case asserted that amendment 11 refused ST-F-042's card ("no support,
  // two action-rejected", the second "statement-refused: no run has been completed yet (plan 007 amendment 11)"). With
  // situations=1 a run paused past the peak now lifts amendment 11, so the same record poses ST-F-042's card; amendment
  // 11 still stands without situations=1 (flood-first-run-pause.test.ts).
  it("(SC1, G1-6) without opening=beside, a run paused past the peak lifts plan 007 amendment 11 (no run completed): ST-F-009's card is posed; one action-rejected (ST-F-001, not of the page)", () => {
    const { r, c, pauseAt } = paused(ON);
    c.to(pauseAt + 20_000);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ["ST-F-042"]; ST-F-009 now has the same C moment
    // (hour 96, this Long run's rain-stop hour, flooded) and sorts first.
    expect(of(r, "support").map((s) => s.target)).toEqual(["ST-F-009"]);
    expect(of(r, "action-rejected").map((e) => [e.action.proposal.pick.claim, e.reason])).toEqual([["ST-F-001", expect.stringMatching(/^pick-not-available: /)]]);
  });

  it("with refusedUsesBudget the refused card spends the visit's one card: no support", () => {
    const { r, c, pauseAt, source } = paused(`${ON}&opening=beside`, { refusedUsesBudget: true });
    c.to(pauseAt + 20_000);
    expect(of(r, "support")).toEqual([]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): ST-F-009 and ST-F-032 (C at hour 96 of this Long run)
    // join ST-F-042 as candidates the spent budget suppresses; was ["ST-F-001 refused", "ST-F-042 suppressed: ..."].
    expect(source.decisions().map((d) => `${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)).toEqual([
      "ST-F-001 refused",
      "ST-F-009 suppressed: budget: one card already this run",
      "ST-F-032 suppressed: budget: one card already this run",
      "ST-F-042 suppressed: budget: one card already this run",
    ]); // Plan 020, unit PA1 (per run): was "... already this visit"
  });

  it("a student act inside the quiet interval pushes the card back (the scaffold's rule)", () => {
    const { r, c, pauseAt } = paused(`${ON}&opening=beside`);
    c.to(pauseAt + 10_000);
    idle(r, 9_000).tab("maps");
    const tabAt = lastAt(r);
    c.to(tabAt);
    c.to(pauseAt + 20_000);
    expect(of(r, "support")).toEqual([]);
    c.to(tabAt + 20_000);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ["ST-F-042"]; ST-F-009 (C at hour 96) now takes the card.
    expect(of(r, "support").map((s) => s.target)).toEqual(["ST-F-009"]);
  });

  it("the answer to the rules' card is that support's uptake (taken)", () => {
    const { r, c, pauseAt, card } = paused(`${ON}&opening=beside`);
    c.to(pauseAt + 20_000);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was "ST-F-042"; ST-F-009 (C at hour 96) now takes the card.
    expect(card.card.shown()?.statementId).toBe("ST-F-009");
    const q = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLInputElement;
    q("statement-wonder").click();
    for (const k of ["if", "then", "will", "because"]) q(`statement-frame-${k}`).value = "an invented blank";
    q("statement-save-prediction").click();
    const support = of(r, "support")[0];
    expect(of(r, "uptake").map(({ supportSeq, outcome }) => [supportSeq, outcome])).toEqual([[support.seq, "taken"]]);
  });
});

describe("the same, through mountFloodChooser (window.setTimeout and Date.now, faked)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("one support R-card:<pause read> for ST-F-009, 20 s after the pause; the inspector's status counts it", () => {
    const r = new LiveRecord(PAGE, "s2-mounted");
    const to = (at: number) => (Date.now() < at ? vi.advanceTimersByTime(at - Date.now()) : undefined);
    vi.setSystemTime(lastAt(r));
    const ctx = ctxFor();
    const url = `${ON}&opening=beside`;
    const card = mountFloodStatement(ctx, r.record, PAGE, url);
    const chooser = mountFloodChooser(ctx, gate(r.record).actions, PAGE, url, card)!;
    r.start({ storm: 3 });
    to(lastAt(r));
    r.pause(101, LONG);
    to(lastAt(r));
    const stop = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    const read = r.entries().find((e) => e.kind === "time-course")!;
    to(stop.at + 19_000);
    expect(of(r, "support")).toEqual([]);
    to(stop.at + 20_000);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was ST-F-042 and suppressed 0; ST-F-009 (C at hour 96 of
    // this Long run) takes the card, and ST-F-032 and ST-F-042 are suppressed by the run's one-card budget.
    expect(of(r, "support").map((s) => [s.target, s.source, s.decisionKey])).toEqual([["ST-F-009", "rules", `R-card:${read.seq}`]]);
    expect(chooser.status()).toEqual({ source: "situations", delivered: 1, refused: 1, suppressed: 2, pending: 0 });
    chooser.dispose();
  });
});

describe("a revisit posed by the rules carries its situation in decisionKey (row R-revisit)", () => {
  it("a stance on ST-F-042, then the run paused past the peak: the support's decisionKey is R-revisit:<pause read>", () => {
    const r = new LiveRecord(PAGE, "s2-revisit");
    // Plan 020, unit PA1: plan 018's revisit timing (revisitAfterRuns 0: the run right after the answer may bring it
    // back); the default spacing would hold this revisit until another run has started and ended. Was `mount(r, ...)`
    // without the scaffold option.
    const m = mount(r, `${ON}&opening=beside&revisit=1`, { scaffold: { revisitAfterRuns: 0 } });
    stance(r, "ST-F-042", "agree");
    m.c.to(lastAt(r));
    r.start({ storm: 3 });
    m.c.to(lastAt(r));
    r.pause(101, LONG);
    m.c.to(lastAt(r));
    const stop = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    const read = r.entries().find((e) => e.kind === "time-course")!;
    m.c.to(stop.at + 20_000);
    expect(of(r, "support").map((s) => [s.target, s.source, s.decisionKey])).toEqual([["ST-F-042", "rules", `R-revisit:${read.seq}`]]);
    // The revisit (priority 1) takes the visit's one card; ST-F-001's card is then suppressed by the budget, not refused.
    expect(of(r, "action-rejected")).toEqual([]);
    expect(m.source.decisions().map((d) => `${d.decisionKey} ${d.claim} ${d.outcome}${d.why ? `: ${d.why}` : ""}`)).toEqual([
      // The card answer was the visit's first act, with no run yet (P0); the Start then dropped it.
      `R-first-run:${stanceSeq(r)} null suppressed: did it unaided first (a run started)`,
      `R-revisit:${read.seq} ST-F-042 delivered`,
      `R-card:${read.seq} ST-F-001 suppressed: budget: one card already this run`, // Plan 020, unit PA1 (per run): was "... already this visit"
      // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): the two lines below are new: ST-F-009 and ST-F-032
      // (C at hour 96 of this Long run) are candidates too, and the revisit has spent the run's one card.
      `R-card:${read.seq} ST-F-009 suppressed: budget: one card already this run`,
      `R-card:${read.seq} ST-F-032 suppressed: budget: one card already this run`,
    ]);
  });
  it("without revisit=1 the revisit pick is refused by the page (one action-rejected), and the card goes to the next candidate", () => {
    const r = new LiveRecord(PAGE, "s2-revisit-off");
    // Plan 020, unit PA1: plan 018's revisit timing (revisitAfterRuns 0: the run right after the answer may bring it
    // back); the default spacing would hold this revisit until another run has started and ended. Was `mount(r, ...)`
    // without the scaffold option.
    const m = mount(r, `${ON}&opening=beside`, { scaffold: { revisitAfterRuns: 0 } });
    stance(r, "ST-F-042", "agree");
    m.c.to(lastAt(r));
    r.start({ storm: 3 });
    m.c.to(lastAt(r));
    r.pause(101, LONG);
    const stop = r.entries().find((e) => e.kind === "student-event" && e.name === "SimulationStopped")!;
    m.c.to(stop.at + 20_000);
    expect(of(r, "action-rejected").map((e) => [e.action.decisionKey.split(":")[0], e.reason])).toEqual([
      ["R-revisit", "statement-refused: the page cannot bring a claim back (revisit=1 is off)"],
      ["R-card", expect.stringMatching(/^pick-not-available: /)],
    ]);
    // Plan 029 R3 (the owner's R2-Q1: ST-F-009/032's short-storm hold lifted): was [] (no support: the only other
    // candidate, ST-F-042, already had a stance). ST-F-009 (C at hour 96 of this Long run) is now the next candidate.
    expect(of(r, "support").map((s) => [s.target, s.source, s.decisionKey.split(":")[0]])).toEqual([["ST-F-009", "rules", "R-card"]]);
  });
});

describe("a pointing move: through the single gate as source rules, indicate tier only, no support", () => {
  it("R-first-run: the first act with no run, 20 s of nothing: lookAt and pointAt at Start", () => {
    const r = new LiveRecord(PAGE, "s2-first-run");
    const m = mount(r, `${ON}&opening=beside`);
    r.ev("RainIntensityUpdated", { value: "heavy" });
    const act = lastAt(r);
    m.c.to(act + 20_000);
    expect(m.requests.map((q) => [q.source, q.action.type, ACTION_SPECS[q.action.type].tier, JSON.stringify((q.action as any).target)])).toEqual([
      ["rules", "lookAt", "indicate", '{"kind":"anchor","id":"start-stop-button"}'],
      ["rules", "pointAt", "indicate", '{"kind":"anchor","id":"start-stop-button"}'],
    ]);
    expect(of(r, "support")).toEqual([]);
    expect(m.source.decisions().map((d) => `${d.row} ${d.outcome}`)).toEqual(["R-first-run delivered"]);
  });
  it("dropped when the student starts the run first", () => {
    const r = new LiveRecord(PAGE, "s2-first-run-dropped");
    const m = mount(r, `${ON}&opening=beside`);
    r.ev("RainIntensityUpdated", { value: "heavy" });
    m.c.to(lastAt(r));
    r.start({ storm: 3 });
    m.c.to(lastAt(r) + 60_000);
    expect(m.requests).toEqual([]);
    expect(m.source.decisions().map((d) => `${d.row} ${d.outcome}: ${d.why}`)).toEqual(["R-first-run suppressed: did it unaided first (a run started)"]);
  });
});

describe("at mount, the record so far is replayed and nothing is carried out again", () => {
  it("a record that already passed the due time: decided as replayed, no new entry", () => {
    const r = new LiveRecord(PAGE, "s2-replay");
    r.ev("RainIntensityUpdated", { value: "heavy" });
    idle(r, 30_000).tab("maps");
    const before = r.entries().length;
    const m = mount(r, `${ON}&opening=beside`);
    expect(r.entries().length).toBe(before);
    expect(m.source.decisions().map((d) => `${d.row} ${d.outcome}`)).toEqual(["R-first-run replayed"]);
  });
});


describe("facts=1 and tiers=1 are read as flood-facts.ts reads them", () => {
  it("the same answer on each switch form", async () => {
    const { floodFactsOn, floodTiersOn } = await import("./flood-facts");
    // Plan 020, unit PA2 (named edit; was floodFactsOn(q) and floodTiersOn(q) on `q` alone): both readers are asked of the
    // same URL, which carries situations=1, now that situations=1 implies them.
    for (const q of ["?facts=1&tiers=1", "?facts=0&tiers=1", "?facts=1", "?tiers=true", ""]) {
      const url = `?situations=1&claims=1&statements=1&${q.slice(1)}`;
      const missing = floodSituationsMissing(url);
      expect([missing.includes("facts=1"), missing.includes("tiers=1")], q).toEqual([!floodFactsOn(url), !floodTiersOn(url)]);
    }
  });
});

describe("the inspector's header names the source (features/inspector/model.ts floodChooserNote)", () => {
  it("situations: the table and its counts; a recorded file: exactly as before", async () => {
    const { floodChooserNote } = await import("./inspector/model");
    expect(floodChooserNote({ source: "situations", delivered: 1, refused: 1, suppressed: 0, pending: 0 })).toBe(" · flood chooser: situations table (delivered 1, refused 1, suppressed 0, pending 0)");
    expect(floodChooserNote({ name: "flood-demo-a2p1", fired: 2, total: 4 })).toBe(" · flood chooser: replaying recorded proposals flood-demo-a2p1 (fired 2 of 4)");
  });
});

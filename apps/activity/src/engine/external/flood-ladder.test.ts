// Plan 018, unit L2: the flood external with the wordless flood ladder (option `ladder`, given by
// features/engine.ts only with flood-ladder=1), on SYNTHETIC records: plan 014's flood chooser record
// (fixtures/claims-map/flood-chooser-a2p1.jsonl) and unit F2's LiveRecord, with a gate that accepts everything and
// records it as the dispatcher does, and a hand-run clock.
//  - without `ladder`: no ladder, no assist hook, and a ladder pick is in no moves table (refused, one entry);
//  - a recorded proposer's pick (source model) and a rule's pick (source rules, with its decisionKey) start the
//    ladder; the help is stamped on the student's act (cued); Hazbot goes home after the episode;
//  - a malformed ladder intent and a ladder refusal are each ONE action-rejected (existing codes only);
//  - every pointing move rings: a pointing proposal's pointAt gets a pulse on its anchor, cleared later;
//  - the situations table's R-slider starts the ladder on the time slider, climbing to rung 3 (the walk).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, LADDER_WAIT_MS, type Action, type ActionRequest, type AssistanceStamp, type EvidenceEntry } from "@hazbot/contracts";
import { parseJsonl } from "../../evidence/export";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodAdapter } from "../../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import type { LadderSubject } from "../ladder/ports";
import { createFloodExternal, type FloodExternalOptions } from "./flood";
import { createFloodSituationsSource } from "./flood-situations-source";
import { HEAVY_LONG, LiveRecord, curveSeries, prefixOf } from "./flood-situations.testkit";

const FIXTURE = parseJsonl(readFileSync(new URL("../../../../../fixtures/claims-map/flood-chooser-a2p1.jsonl", import.meta.url), "utf8"));
const PAGE = "a2p1";

// A hand-run clock: `schedule` keeps timers; `to(at)` moves the clock and fires what is due.
function clock(start = 1796100100000) {
  let now = start;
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
const flush = () => new Promise<void>((r) => setImmediate(r));

// A gate that accepts everything and records it as the dispatcher does.
function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
    const out = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: out, completed: out };
  };
  return { requests, dispatch };
}

// The record of plan 014's synthetic A2P1 moment (its first `prefix` entries) with a bindable assist hook, and the
// flood external over it, with or without the ladder. `startAfterLoad` (plan 018, GF1): the fixture's entry
// `prefix` + 1 (its SimulationStarted when `prefix` is 3) arrives after this load, so the run is open now; a run
// stored before the load is abandoned by it (run-lifecycle.ts, owner's answer G1-15).
function world(prefix: number, o: { ladder?: boolean; switches?: FloodExternalOptions["switches"]; startAfterLoad?: boolean } = {}) {
  const c = clock();
  let hook: ((s: LadderSubject) => AssistanceStamp) | null = null;
  let bound = 0;
  const record = createRecord({
    store: createMemoryStore(FIXTURE.slice(0, prefix).map((e) => ({ ...e }))),
    now: c.now,
    sessionId: "l2-external",
    runLifecycle: floodRunLifecycle,
    assist: (s) => (hook ? hook(s) : { assistance: "unaided", supportSeq: null }),
  });
  if (o.startAfterLoad) {
    const e = FIXTURE[prefix]!;
    if (e.kind !== "student-event") throw new Error("startAfterLoad: not a student event");
    record.appendStreamEvent({ name: e.name, data: e.data, at: e.at });
  }
  const g = gate(record);
  const external = createFloodExternal({
    record,
    dispatch: g.dispatch,
    page: PAGE,
    vocabulary: floodAdapter.vocabulary,
    switches: o.switches ?? { "statements=1": false },
    ...(o.ladder
      ? {
          ladder: {
            now: c.now,
            schedule: c.schedule,
            bindAssist: (h: (s: LadderSubject) => AssistanceStamp) => {
              bound++;
              hook = h;
            },
          },
        }
      : {}),
  });
  const from = record.entries().length;
  const added = () => record.entries().slice(from);
  return {
    c,
    record,
    external,
    requests: g.requests,
    bound: () => bound,
    added,
    of: (kind: string) => added().filter((e) => e.kind === kind) as any[],
    student: (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: c.now() } as never)!,
  };
}

const STORM = { pick: { claim: "ST-F-008", move: "ladder:flood-storm-length" }, intent: { name: "notice", target: "flood-storm-length", rung: 1 } };
const pointsRing = (actions: readonly Action[]): string[] =>
  actions.flatMap((a, i) => (a.type === "pointAt" && a.target.kind === "anchor" && !actions.slice(i + 1).some((x) => x.type === "pulse" && x.anchor === (a.target as { id: string }).id) ? [`action ${i} ${a.target.id}`] : []));

describe("without the option `ladder` (flood-ladder=1 off) nothing of the ladder exists", () => {
  it("no ladder state, no assist hook bound, and a ladder pick is refused as a move no table holds (one action-rejected, no support)", async () => {
    const w = world(3);
    expect(w.external.ladder()).toBeNull();
    expect(w.bound()).toBe(0);
    const res = await w.external.propose(STORM);
    expect(res).toMatchObject({ ok: false, code: "pick-not-on-menu" });
    expect(w.of("action-rejected").map((e) => [e.source, e.code, e.reason.split(":")[0]])).toEqual([["model", "refused", "pick-not-on-menu"]]);
    expect(w.of("support")).toEqual([]);
    expect(w.requests).toEqual([]);
  });

  it("a pointing proposal is carried exactly as before: no pulse added", async () => {
    const w = world(3);
    const res = await w.external.propose({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "lookAt", target: { kind: "anchor", id: "rain-duration" } }, { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } }] });
    expect(res.ok).toBe(true);
    expect(w.requests.map((q) => q.action.type)).toEqual(["lookAt", "pointAt"]);
  });
});

describe("with the ladder: a recorded proposer's pick (source model)", () => {
  it("starts the flood ladder at rung 1; the student's StormDurationUpdated during rung 2 is stamped cued with the rung-2 support; Hazbot goes home after", async () => {
    const w = world(3, { ladder: true });
    expect(w.bound()).toBe(1);
    const res = await w.external.propose(STORM);
    expect(res).toMatchObject({ ok: true, form: "ladder", target: "flood-storm-length", episode: 1, rung: 1, pick: STORM.pick });
    await flush();
    w.c.to(w.c.now() + LADDER_WAIT_MS[1]);
    await flush();
    const supports = w.of("support");
    expect(supports.map((s) => [s.target, s.ladderRung, s.source, s.presenter, s.decisionKey])).toEqual([
      ["flood-storm-length", 1, "model", "hazbot", undefined],
      ["flood-storm-length", 2, "model", "hazbot", undefined],
    ]);
    const act = w.student("StormDurationUpdated", { value: "Long" });
    expect(act).toMatchObject({ actor: "student", assistance: "cued", supportSeq: supports[1].seq });
    await flush();
    expect(w.of("uptake").map((u) => [u.supportSeq, u.outcome])).toEqual([
      [supports[0].seq, "timed-out"],
      [supports[1].seq, "taken"],
    ]);
    expect(w.requests.map((q) => [q.source, q.action.type])).toEqual([
      ["model", "lookAt"],
      ["model", "pointAt"],
      ["model", "pulse"],
      ["model", "goHome"],
      ["model", "clearPulse"],
    ]);
    expect(w.requests.every((q) => ACTION_SPECS[q.action.type].tier === "indicate")).toBe(true);
    expect(w.external.ladder()).toMatchObject({ open: null, last: { outcome: "taken", highestRealised: 2 } });
  });

  const BAD: [string, unknown, string][] = [
    ["words", { ...STORM, words: "Look here" }, "invalid-intent"],
    ["rung 4", { ...STORM, intent: { ...STORM.intent, rung: 4 } }, "invalid-intent"],
    ["an unknown intent", { ...STORM, intent: { ...STORM.intent, name: "show" } }, "invalid-intent"],
    ["another target", { ...STORM, intent: { ...STORM.intent, target: "flood-graph" } }, "pick-mismatch"],
    ["actions instead of an intent", { pick: STORM.pick, actions: [{ type: "lookAt", target: { kind: "anchor", id: "rain-duration" } }] }, "pick-mismatch"],
    ["a claim whose menu has no storm-length row", { ...STORM, pick: { claim: "ST-F-001", move: "ladder:flood-storm-length" } }, "pick-not-on-menu"],
  ];
  for (const [what, input, code] of BAD) {
    it(`${what}: one action-rejected (${code}), no support, nothing dispatched`, async () => {
      const w = world(3, { ladder: true });
      const res = await w.external.propose(input);
      expect(res).toMatchObject({ ok: false });
      expect(w.of("action-rejected").map((e) => [e.source, e.reason.split(":")[0]])).toEqual([["model", code]]);
      expect(w.of("support")).toEqual([]);
      expect(w.requests).toEqual([]);
    });
  }

  it("a ladder refusal (an episode is open) is one action-rejected, code refused, reason `ladder episode-open: ...`", async () => {
    const w = world(3, { ladder: true });
    await w.external.propose(STORM);
    const res = await w.external.propose({ pick: { claim: "ST-F-008", move: "ladder:flood-graph" }, intent: { name: "notice", target: "flood-graph", rung: 1 } });
    expect(res).toMatchObject({ ok: false, stage: "ladder", code: "episode-open" });
    expect(w.of("action-rejected").map((e) => [e.source, e.code, e.reason.slice(0, 24)])).toEqual([["model", "refused", "ladder episode-open: epi"]]);
    expect(w.of("support")).toHaveLength(1);
  });

  it("during an open run a rung-3 start is refused run-in-progress (one action-rejected); after the natural end it climbs to the walk", async () => {
    const w = world(3, { ladder: true, startAfterLoad: true });
    const res = await w.external.propose({ ...STORM, intent: { ...STORM.intent, rung: 3 } });
    expect(res).toMatchObject({ ok: false, code: "run-in-progress" });
    expect(w.of("action-rejected").map((e) => e.reason.split(":")[0])).toEqual(["ladder run-in-progress"]);
    const w2 = world(5, { ladder: true });
    expect(await w2.external.propose({ ...STORM, intent: { ...STORM.intent, rung: 3 } })).toMatchObject({ ok: true, rung: 3 });
    expect(w2.requests.map((q) => q.action.type)).toEqual(["moveTo", "pointAt", "pulse"]);
  });

  it("a pointing proposal rings: a pulse on the pointed anchor is added, and cleared at the student's next act", async () => {
    const w = world(3, { ladder: true });
    const res = await w.external.propose({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "lookAt", target: { kind: "anchor", id: "rain-duration" } }, { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } }] });
    expect(res.ok).toBe(true);
    expect(w.requests.map((q) => q.action)).toEqual([
      { type: "lookAt", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pulse", anchor: "rain-duration" },
    ]);
    w.student("RainIntensityUpdated", { value: "Light" });
    expect(w.requests.map((q) => q.action.type).slice(3)).toEqual(["clearPulse"]);
    expect(pointsRing(w.requests.map((q) => q.action))).toEqual([]);
  });

  it("the ring is cleared LADDER_WAIT_MS[2] later when the student does nothing", async () => {
    const w = world(3, { ladder: true });
    await w.external.propose({ pick: { claim: "ST-F-008", move: "attend:hazbot" }, actions: [{ type: "pointAt", target: { kind: "anchor", id: "rain-duration" } }] });
    w.c.to(w.c.now() + LADDER_WAIT_MS[2] - 1);
    expect(w.requests.map((q) => q.action.type)).toEqual(["pointAt", "pulse"]);
    w.c.to(w.c.now() + 1);
    expect(w.requests.map((q) => q.action.type)).toEqual(["pointAt", "pulse", "clearPulse"]);
  });
});

describe("with the ladder: a rule's pick (source rules, the situations' path)", () => {
  it("carryRule starts the ladder with the decisionKey on every support", async () => {
    const w = world(5, { ladder: true, switches: { "statements=1": false, "model=recorded": false } });
    const res = w.external.carryRule({ pick: { claim: "ST-F-001", move: "ladder:flood-time-slider" }, intent: { name: "notice", target: "flood-time-slider", rung: 1 } }, { decisionKey: "R-slider:9", check: "reach", moment: null });
    expect(res).toMatchObject({ ok: true, form: "ladder", target: "flood-time-slider", rung: 1 });
    await flush();
    w.c.to(w.c.now() + LADDER_WAIT_MS[1]);
    await flush();
    expect(w.of("support").map((s) => [s.target, s.ladderRung, s.source, s.decisionKey])).toEqual([
      ["flood-time-slider", 1, "rules", "R-slider:9"],
      ["flood-time-slider", 2, "rules", "R-slider:9"],
    ]);
  });

  it("a rule's ladder refusal is one action-rejected carrying the decisionKey", () => {
    const w = world(3, { ladder: true, startAfterLoad: true });
    const res = w.external.carryRule({ pick: { claim: "ST-F-001", move: "ladder:flood-time-slider" }, intent: { name: "notice", target: "flood-time-slider", rung: 3 } }, { decisionKey: "R-slider:4", check: "reach", moment: null });
    expect(res).toMatchObject({ ok: false, code: "run-in-progress" });
    expect(w.of("action-rejected").map((e) => [e.source, e.code, e.action.decisionKey, e.reason.split(":")[0]])).toEqual([["rules", "refused", "R-slider:4", "ladder run-in-progress"]]);
  });

  it("offer-first-run's point at Start rings (lookAt, pointAt, pulse), the ring cleared later; nothing above indicate", () => {
    const w = world(3, { ladder: true });
    const res = w.external.carryRule(
      { pick: { claim: "ST-F-008", move: "offer-first-run" }, actions: [{ type: "lookAt", target: { kind: "anchor", id: "start-stop-button" } }, { type: "pointAt", target: { kind: "anchor", id: "start-stop-button" } }] },
      { decisionKey: "R-first-run:3", check: "reach", moment: null },
    );
    expect(res).toMatchObject({ ok: true, form: "actions", dispatched: 3 });
    expect(w.requests.map((q) => [q.source, q.action.type])).toEqual([
      ["rules", "lookAt"],
      ["rules", "pointAt"],
      ["rules", "pulse"],
    ]);
    w.c.to(w.c.now() + LADDER_WAIT_MS[2]);
    expect(w.requests.map((q) => q.action.type).at(-1)).toBe("clearPulse");
    expect(w.requests.every((q) => ACTION_SPECS[q.action.type].tier === "indicate")).toBe(true);
  });
});

describe("with the ladder: the situations table's R-slider starts the ladder on the time slider (createFloodSituationsSource, ladder: true)", () => {
  function mount(r: LiveRecord, ladder: boolean) {
    const c = clock(r.entries().at(-1)!.at);
    let hook: ((s: LadderSubject) => AssistanceStamp) | null = null;
    const g = gate(r.record);
    const external = createFloodExternal({
      record: r.record,
      dispatch: g.dispatch,
      page: PAGE,
      vocabulary: floodAdapter.vocabulary,
      switches: { "statements=1": true, family: false, "model=recorded": false },
      rules: { pausedPastPeak: true },
      ...(ladder ? { ladder: { now: c.now, schedule: c.schedule, bindAssist: (h: (s: LadderSubject) => AssistanceStamp) => void (hook = h) } } : {}),
    });
    const source = createFloodSituationsSource({ record: r.record, external, schedule: c.schedule, now: c.now, ...(ladder ? { ladder: true } : {}) });
    return { c, requests: g.requests, source, external, hook: () => hook };
  }
  const support = (r: LiveRecord) => r.entries().filter((e) => e.kind === "support") as any[];

  it("a run cut by Restart before the peak: 20 s later the ladder starts on flood-time-slider (R-slider), climbs to rung 3 (walk above the bar) and times out", async () => {
    const r = new LiveRecord(PAGE, "l2-r-slider");
    const m = mount(r, true);
    r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
    const cutAt = r.entries().at(-1)!.at;
    m.c.to(cutAt + 19_999);
    expect(support(r)).toEqual([]);
    m.c.to(cutAt + 20_000);
    await flush();
    const first = support(r);
    expect(first.map((s) => [s.target, s.ladderRung, s.source, String(s.decisionKey).split(":")[0]])).toEqual([["flood-time-slider", 1, "rules", "R-slider"]]);
    for (const ms of [LADDER_WAIT_MS[1], LADDER_WAIT_MS[2], LADDER_WAIT_MS[3]]) {
      m.c.to(m.c.now() + ms);
      await flush();
    }
    expect(support(r).map((s) => s.ladderRung)).toEqual([1, 2, 3]);
    expect(m.requests.map((q) => q.action)).toEqual([
      { type: "lookAt", target: { kind: "anchor", id: "time-slider" } },
      { type: "pointAt", target: { kind: "anchor", id: "time-slider" } },
      { type: "pulse", anchor: "time-slider" },
      { type: "moveTo", target: { kind: "anchor", id: "time-slider" } },
      { type: "pointAt", target: { kind: "anchor", id: "time-slider" } },
      { type: "pulse", anchor: "time-slider" },
      { type: "goHome" },
      { type: "clearPulse" },
    ]);
    const uptakes = r.entries().filter((e) => e.kind === "uptake") as any[];
    expect(uptakes.map((u) => [u.supportSeq, u.outcome])).toEqual(support(r).map((s) => [s.seq, "timed-out"]));
    expect(m.source.decisions().filter((d) => d.row === "R-slider").map((d) => [d.outcome, d.result])).toEqual([["delivered", { ok: true, supportSeq: first[0].seq }]]);
    expect(m.requests.every((q) => q.source === "rules" && ACTION_SPECS[q.action.type].tier === "indicate")).toBe(true);
  });

  it("without the ladder, the same R-slider is S2's lookAt and pointAt at the time slider, no support, no pulse", async () => {
    const r = new LiveRecord(PAGE, "l2-r-slider-off");
    const m = mount(r, false);
    r.start({ storm: 3 }).cut("restart", 10, prefixOf(curveSeries(HEAVY_LONG, 337), 8));
    m.c.to(r.entries().at(-1)!.at + 20_000);
    await flush();
    expect(m.requests.map((q) => [q.action.type, JSON.stringify((q.action as { target?: unknown }).target)])).toEqual([
      ["lookAt", '{"kind":"anchor","id":"time-slider"}'],
      ["pointAt", '{"kind":"anchor","id":"time-slider"}'],
    ]);
    expect(support(r)).toEqual([]);
    expect(m.external.ladder()).toBeNull();
  });
});

// The record helpers above never write words: every support written in this file has no `words`.
describe("no words", () => {
  it("no support written by the flood ladder carries words, and no say or setPrompt is ever dispatched", async () => {
    const w = world(5, { ladder: true });
    await w.external.propose({ ...STORM, intent: { ...STORM.intent, rung: 1 } });
    for (const ms of [LADDER_WAIT_MS[1], LADDER_WAIT_MS[2], LADDER_WAIT_MS[3]]) {
      w.c.to(w.c.now() + ms);
      await flush();
    }
    const entries: EvidenceEntry[] = w.added();
    expect(entries.filter((e) => e.kind === "support").every((e) => !("words" in e))).toBe(true);
    expect(w.requests.filter((q) => q.action.type === "say" || q.action.type === "setPrompt")).toEqual([]);
    expect(pointsRing(w.requests.map((q) => q.action))).toEqual([]);
  });
});

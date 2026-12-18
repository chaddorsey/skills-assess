// Plan 033, unit G5 (docs/completion/033-G5.md): the first delivery, with the REAL record, the REAL engine and its
// ladder, and a fake clock (the harness of engine/index.test.ts). The page here is Wildfire a2p3 in the pilot's scope:
// the engine's built-in policy is off, the stated purpose is drought, and one run contrasts drought between its zones.
//
//  - the gesture: one support at rung 2 (the owner, 2026-12-18; was rung 1) on the graph tab, wordless, by the ladder; 180 simulated seconds of inaction
//    later nothing has opened the graph, changed its range, pulsed, asked or told, and nothing else was started;
//  - one per visit: a second eligible run in the same visit delivers nothing;
//  - a new run before the settle time is up cancels (nothing is shown, nothing is reserved);
//  - the student opening the graph is journalled once as the student's act; a graph the system opened is not;
//  - no delivery unless the session's `delivery` is true (which only the server's config can make it);
//  - a native refusal releases the reservation; the off switch cancels the timer and ends only guidance's episode.
import { describe, expect, it } from "vitest";
import type { Action, ActionRequest, EvidenceEntry, GuidanceSession, JournalRow } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord, type AssistHook } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createEngine } from "../engine/index";
import type { LadderDispatchHandle, LadderDispatchOutcome } from "../engine/ladder/index";
import { mountGuidance } from "../features/guidance";
import { GUIDANCE_KEY_PREFIX, SETTLE_MS, nativeOf } from "./delivery";
import { PILOT_ALLOWANCE_PER_VISIT, pilotExclusivityProblem, pilotScope, resolveGuidance } from "./mode";

const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
const CONTRAST = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };
const SEARCH = "?page=a2p3&defaults=off&engine=causal&guidance=pilot&guidance-goal=causal:drought";
const flush = () => new Promise<void>((r) => setImmediate(r));

function fakeClock(start = 1_795_154_100_000) {
  let t = start;
  let nextId = 0;
  const timers: { id: number; at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    schedule(fn: () => void, ms: number) {
      const id = nextId++;
      timers.push({ id, at: t + ms, fn });
      return () => {
        const i = timers.findIndex((x) => x.id === id);
        if (i >= 0) timers.splice(i, 1);
      };
    },
    pendingTimers: () => timers.length,
    async advance(ms: number) {
      const end = t + ms;
      await flush();
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        t = next.at;
        next.fn();
        await flush();
      }
      t = end;
      await flush();
    },
  };
}

function world(o: { delivery?: boolean; arm?: "glance" | "wait"; givePorts?: boolean; healthy?: () => boolean } = {}) {
  const clock = fakeClock();
  let assist: AssistHook | null = null;
  const record = createRecord({ store: createMemoryStore(), now: clock.now, sessionId: "pilot-test", assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null } });
  record.setRung("a2p3");
  const requests: ActionRequest[] = [];
  const ev = (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: clock.now() });
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
    const p = Promise.resolve<LadderDispatchOutcome>({ ok: true, seq: e.seq });
    return { accepted: p, completed: p };
  };
  // The pilot's scope: the built-in policy is off (features/engine.ts reads pilotScope).
  const engine = createEngine({ record, dispatch, now: clock.now, schedule: clock.schedule, ui: { showQuestion: () => {}, hideQuestion: () => {}, showSentence: () => {}, hideSentence: () => {} }, places: { thinkingBox: { kind: "surface", id: "thinking" } }, policy: !pilotScope(SEARCH) });
  assist = (s) => engine.assist(s);
  const resolved = resolveGuidance(SEARCH);
  const delivery = o.delivery ?? true;
  const session: GuidanceSession = { ...resolved.session, condition: (o.arm ?? "glance") === "glance" ? "g5-glance" : "g5-wait", delivery: delivery && (o.arm ?? "glance") === "glance" };
  const debug: Record<string, unknown> = {};
  const handle = mountGuidance({
    record,
    sim: "wildfire-model",
    page: "a2p3",
    resolved: { ...resolved, session },
    debug,
    search: SEARCH,
    ...(o.givePorts === false ? {} : { delivery: { startBounded: (i, x) => engine.startBounded(i, x), cancelBounded: (k, r) => engine.cancelBounded(k, r), schedule: clock.schedule, now: clock.now } }),
    ...(o.healthy ? { healthy: o.healthy } : {}),
  });
  const of = <K extends EvidenceEntry["kind"]>(k: K) => record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  const run = async (ms = 60_000) => {
    for (const s of [SPARK_A, SPARK_B]) {
      ev("SparkButtonClicked");
      ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
    }
    ev("SimulationStarted", startPayload(CONTRAST));
    await clock.advance(ms);
    ev("SimulationEnded", endPayload([RESULTS.FLAT_1, RESULTS.MEDIUM]));
    await flush();
  };
  const rows = (): readonly JournalRow[] => handle.sink.rows();
  const types = (t: JournalRow["payload"]["type"]) => rows().filter((r) => r.payload.type === t);
  const status = () => (debug.guidance as { status(): { delivered: number; settling: boolean; released: string[]; reservations: number } }).status();
  return { clock, record, engine, requests, actions: (): Action[] => requests.map((r) => r.action), ev, of, run, rows, types, status, handle, session };
}

describe("the catalog's native realization", () => {
  it("the glance is the ladder's graph tab with a ceiling of 1; anything unknown, worded or for another simulation is not deliverable", () => {
    expect(nativeOf("glance-graph-tab", "wildfire-model")).toEqual({ target: "graph-tab", ceiling: 2 });
    expect(nativeOf("glance-graph-tab", "flooding-model")).toBeNull();
    expect(nativeOf("no-such-realization", "wildfire-model")).toBeNull();
    expect(PILOT_ALLOWANCE_PER_VISIT).toBe(1);
  });
});

describe("the pilot's scope", () => {
  it("is guidance=pilot only; the built-in policy is off in it and unchanged everywhere else", () => {
    expect(pilotScope(SEARCH)).toBe(true);
    for (const s of ["", "?guidance=local", "?guidance=shadow", "?guidance=off", "?engine=causal", "?guidance=pilotx"]) expect(pilotScope(s), s).toBe(false);
  });

  it("refuses delivery beside any switch the allowlist does not name (the defaults profile's count)", () => {
    expect(pilotExclusivityProblem(SEARCH)).toBeNull();
    expect(pilotExclusivityProblem(`${SEARCH}&inspect=1&owl=1`)).toBeNull();
    expect(pilotExclusivityProblem("?page=a2p3&guidance=pilot")).toMatch(/engine=causal/);
    expect(pilotExclusivityProblem(`${SEARCH}&tour=1&situations=1`)).toMatch(/situations, tour/);
    expect(pilotExclusivityProblem(`${SEARCH}&model=recorded:x`)).toMatch(/model/);
    expect(pilotExclusivityProblem(`${SEARCH}&anything-new=1`)).toMatch(/anything-new/);
  });
});

describe("the glance, delivered through the real ladder", () => {
  it("one rung-2 support on the graph tab after the settle time; 180 s of inaction later nothing has opened the graph or shown words", async () => {
    const w = world();
    await w.run();
    expect(w.status().settling).toBe(true);
    expect(w.of("support")).toEqual([]);
    await w.clock.advance(SETTLE_MS - 1);
    expect(w.of("support")).toEqual([]);
    await w.clock.advance(1);
    const supports = w.of("support");
    expect(supports).toHaveLength(1);
    expect(supports[0]).toMatchObject({ target: "graph-tab", ladderRung: 2, presenter: "hazbot", source: "rules" });
    expect(supports[0]!.decisionKey).toMatch(new RegExp(`^${GUIDANCE_KEY_PREFIX}`));
    expect(w.status()).toMatchObject({ delivered: 1, settling: false, released: [], reservations: 1 });

    await w.clock.advance(180_000);
    // The ladder never climbed: one support, at rung 2 (Hazbot goes to the tab, points, the tab pulses), and the
    // episode ended by itself.
    expect(w.of("support")).toHaveLength(1);
    expect(w.of("uptake")).toHaveLength(1);
    expect(w.of("uptake")[0]).toMatchObject({ outcome: "timed-out" });
    const done = w.actions().map((a) => a.type);
    for (const forbidden of ["openGraph", "setGraphRange", "highlight", "highlightGraph", "say", "setPrompt", "hold", "nextPage"]) expect(done, forbidden).not.toContain(forbidden);
    expect(done.every((t) => ["lookAt", "goHome", "moveTo", "stepTo", "emote", "pointAt", "pulse", "clearPulse"].includes(t)), done.join(",")).toBe(true);
    expect(done).toContain("pointAt");
    expect(w.of("elicitation")).toEqual([]);
    expect(w.record.entries().some((e) => e.kind === "student-event" && e.name === "ChartTabShown")).toBe(false);
    expect(w.clock.pendingTimers()).toBe(0);
    // The journal: one reservation, one delivery of the reviewed realization under the opportunity, closed "expired".
    expect(w.types("reservation").map((r) => r.payload)).toEqual([{ type: "reservation", held: true, reason: null }]);
    const delivery = w.types("delivery");
    expect(delivery).toHaveLength(1);
    expect(delivery[0]!.payload).toMatchObject({ realization: "glance-graph-tab", presenter: "hazbot", target: "graph-tab", render: "unknown", nativeSeq: supports[0]!.seq });
    expect(delivery[0]!.opportunityId).toBe(w.types("reservation")[0]!.opportunityId);
    expect(w.types("closure").map((r) => (r.payload as { cause: string }).cause)).toEqual(["expired"]);
    expect(w.rows().some((r) => r.opportunityId.startsWith("native-"))).toBe(false);
  });

  it("a second eligible run in the same visit delivers nothing: the visit's one allowance is spent", async () => {
    const w = world();
    await w.run();
    await w.clock.advance(SETTLE_MS + 60_000);
    expect(w.of("support")).toHaveLength(1);
    await w.run();
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toHaveLength(1);
    expect(w.status()).toMatchObject({ delivered: 1, reservations: 1 });
    const codes = w.types("decision").map((r) => (r.payload as { code: string }).code);
    expect(codes.filter((c) => c.startsWith("pick:"))).toEqual(["pick:glance-graph-tab"]);
    expect(codes.at(-1)).toBe("wait:budget");
  });

  it("a new run before the settle time is up cancels: nothing is shown and nothing is reserved", async () => {
    const w = world();
    await w.run();
    await w.clock.advance(SETTLE_MS - 200);
    w.ev("SimulationStarted", startPayload(CONTRAST));
    await w.clock.advance(5_000);
    expect(w.of("support")).toEqual([]);
    expect(w.types("reservation")).toEqual([]);
    expect(w.types("withdrawal").map((r) => (r.payload as { code: string }).code)).toEqual(["cancel:new-run"]);
    expect(w.status()).toMatchObject({ delivered: 0, settling: false });
    await w.clock.advance(180_000);
    expect(w.of("support")).toEqual([]);
  });

  it("the student opening the graph before the settle time is up: nothing is shown", async () => {
    const w = world();
    await w.run();
    w.ev("ChartTabShown");
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toEqual([]);
    expect(w.types("reservation")).toEqual([]);
    expect(w.types("withdrawal").map((r) => (r.payload as { code: string }).code)).toEqual(["cancel:student-acted"]);
  });

  it("the student opening the graph after the glance is journalled once, as the student's act, and closes the episode", async () => {
    const w = world();
    await w.run();
    await w.clock.advance(SETTLE_MS + 500);
    const opened = w.ev("ChartTabShown");
    await w.clock.advance(180_000);
    const learner = w.types("learner");
    expect(learner).toHaveLength(1);
    expect(learner[0]!.payload).toMatchObject({ actor: "student", relation: "on-target", seq: opened!.seq, what: "ChartTabShown" });
    expect(w.types("closure").map((r) => (r.payload as { cause: string }).cause)).toEqual(["student-acted"]);
    expect(w.of("uptake")[0]).toMatchObject({ outcome: "taken" });
    expect(w.actions().map((a) => a.type)).not.toContain("openGraph");
  });
});

describe("what never delivers", () => {
  it("a session whose delivery is false (no server permission): it plans, and shows nothing", async () => {
    const w = world({ delivery: false });
    await w.run();
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toEqual([]);
    expect(w.requests).toEqual([]);
    expect(w.types("reservation").map((r) => r.payload)).toEqual([{ type: "reservation", held: true, reason: "delivery-off-planned-only" }]);
    expect(w.status().delivered).toBe(0);
  });

  it("the wait arm: the same decision, nothing shown", async () => {
    const w = world({ arm: "wait" });
    await w.run();
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toEqual([]);
    expect(w.requests).toEqual([]);
  });

  it("a page that gave no bounded start (no engine): nothing shown, though the session may deliver", async () => {
    const w = world({ givePorts: false });
    await w.run();
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toEqual([]);
  });

  it("an unhealthy journal at the settle time: the decision is withdrawn and nothing is shown", async () => {
    const w = world({ healthy: () => false });
    await w.run();
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support")).toEqual([]);
    expect(w.types("reservation")).toEqual([]);
    expect(w.types("withdrawal").map((r) => (r.payload as { code: string }).code)).toEqual(["cancel:superseded"]);
  });
});

describe("refusal and the off switch", () => {
  it("another owner's support just before the settle time is up: the decision is withdrawn, nothing is shown beside it", async () => {
    const w = world();
    await w.run();
    expect(w.engine.startIntent({ name: "notice", target: "setup-button", rung: 1 }, { source: "script" })).toMatchObject({ ok: true });
    await w.clock.advance(SETTLE_MS + 180_000);
    expect(w.of("support").filter((s) => s.target === "graph-tab")).toEqual([]);
    expect(w.types("reservation")).toEqual([]);
    expect(w.types("withdrawal").map((r) => (r.payload as { code: string }).code)).toEqual(["cancel:superseded"]);
  });

  it("a native refusal releases the reservation (the allowance is given back) and is not retried for that state", async () => {
    // The ladder's own refusals (its page budget, its quiet interval) are produced by the ladder; here the port
    // answers with one, so the release is tested by itself.
    const clockRefusals: string[] = [];
    const w = world();
    const real = w.engine.startBounded.bind(w.engine);
    let refuse = true;
    w.engine.startBounded = (i, x) => {
      if (!refuse) return real(i, x);
      clockRefusals.push(x.decisionKey);
      return { ok: false, reason: "budget", detail: "6 interventions already on this page visit" };
    };
    await w.run();
    await w.clock.advance(SETTLE_MS);
    expect(clockRefusals).toHaveLength(1);
    expect(w.of("support")).toEqual([]);
    expect(w.types("reservation").map((r) => r.payload)).toEqual([
      { type: "reservation", held: true, reason: null },
      { type: "reservation", held: false, reason: "native-refused-budget" },
    ]);
    expect(w.status()).toMatchObject({ delivered: 0, released: ["native-refused-budget"] });
    await w.clock.advance(180_000);
    expect(clockRefusals).toHaveLength(1);
    // The allowance was given back: a NEW eligible run in the same visit may still be shown the glance.
    refuse = false;
    await w.run();
    await w.clock.advance(SETTLE_MS);
    expect(w.of("support")).toHaveLength(1);
    expect(w.status().delivered).toBe(1);
  });

  it("the off switch during the settle time cancels the timer; after a glance it ends only guidance's own episode", async () => {
    const a = world();
    await a.run();
    a.handle.dispose();
    await a.clock.advance(SETTLE_MS + 180_000);
    expect(a.of("support")).toEqual([]);

    const b = world();
    await b.run();
    await b.clock.advance(SETTLE_MS + 100);
    expect(b.of("support")).toHaveLength(1);
    b.handle.dispose();
    await flush();
    expect(b.of("uptake")).toHaveLength(1);
    expect(b.of("uptake")[0]).toMatchObject({ outcome: "superseded" });
    expect(b.engine.ladder().open).toBeNull();
    // Another owner's episode is never touched by the off switch.
    expect(b.engine.cancelBounded("guidance:someone-else", "x")).toBe(false);
  });
});

describe("the engine's bounded start", () => {
  it("refuses a rung above the ceiling, holdBack and elicit; startIntent is unchanged", () => {
    const w = world({ delivery: false });
    expect(w.engine.startBounded({ name: "notice", target: "graph-tab", rung: 2 }, { source: "rules", ceiling: 1, decisionKey: "guidance:t" })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(w.engine.startBounded({ name: "holdBack", target: "graph-tab", rung: 0 }, { source: "rules", ceiling: 1, decisionKey: "guidance:t" })).toMatchObject({ ok: false });
    expect(w.engine.startBounded({ name: "elicit", target: "graph-tab", rung: 1 }, { source: "rules", ceiling: 1, decisionKey: "guidance:t" })).toMatchObject({ ok: false });
    expect(w.of("support")).toEqual([]);
  });
});

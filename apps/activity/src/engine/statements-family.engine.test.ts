// @vitest-environment jsdom
// Plan 007, unit T6: with the family on the page, the engine's statement row
// poses through a SIBLING holding a sign with the approved words. The REAL
// record, facts, state, policy, ladder and statement card (mounted by
// `mountStatement`, as main.ts mounts it), the REAL dispatcher for the
// family's actions (validation, permissions, the family realisers and their
// queue) over a fake family, and a fake clock. Hazbot's own actions go to an
// always-accepting fake, as in T5's engine tests (statements.engine.test.ts),
// which this file does not change. The rules T5 tested still hold with the
// family; without the family nothing changes.
import {
  ACTION_SPECS,
  ENGINE_BUDGET,
  ENGINE_TIMING,
  WILDFIRE_STATEMENTS,
  WILDFIRE_SIGN_WORDINGS,
  WILDFIRE_TRIADS,
  type ActionRequest,
  type EvidenceEntry,
  type SiblingId,
  type StatementEntry,
  type StudentEventEntry,
  type SupportEntry,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOUNTAIN_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, type StartOptions } from "../../../../fixtures/wildfire-model/engine/generate";
import { createDispatcher, isFamilyAction, type FamilyOps, type FamilyPort } from "../actions/dispatcher";
import { createRecord, type AssistHook, type EvidenceRecord } from "../evidence/record";
import { recordSignPick } from "../evidence/sign-pick";
import { createMemoryStore, type EvidenceStore } from "../evidence/store";
import { triadsEngineUi } from "../features/engine";
import { mountStatement, type StatementPoser } from "../features/statement";
import { createEngine, type Engine, type EngineOptions } from "./index";
import type { LadderDispatchOutcome } from "./ladder/index";
import { WILDFIRE_STATEMENT_POLICY, decideTriad } from "./policy/causal";

const { FLAT_1, FLAT_2 } = RESULTS;
const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const MOUNTAINS = { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] };
const words = (id: string) => WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;
const SIBLINGS: readonly SiblingId[] = ["chick", "crocodile", "rabbit"];

// As statements.engine.test.ts: the base payload is T2's fixture's SimulationStarted.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const BASE = (
  readFileSync(path.join(ROOT, "fixtures/wildfire-model/evidence-statement.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as EvidenceEntry)
    .find((e) => e.kind === "student-event" && e.name === "SimulationStarted") as StudentEventEntry
).data as Record<string, unknown>;
function startPayload(o: StartOptions): Record<string, unknown> {
  const zones = o.zones ?? [];
  return {
    ...BASE,
    sparks: (o.sparks ?? []).map((s) => ({ ...s })),
    zonesCount: zones.length,
    zones: zones.map(([terrainType, vegetation, droughtLevel]) => ({ vegetation, terrainType, droughtLevel })),
    wind: { speed: Math.round((o.mph ?? 0) * 0.2 * 1e6) / 1e6, direction: o.direction ?? 0, scaleFactor: 0.2 },
  };
}

const flush = () => new Promise<void>((r) => setTimeout(r, 0));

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
type Clock = ReturnType<typeof fakeClock>;

// A family that does at once what it is asked (its entrances can be held, to
// let a run start in between), with every call written down.
function fakeFamily(ids: readonly SiblingId[] = SIBLINGS, failure: string | null = null) {
  const calls: string[] = [];
  const onStage = new Set<SiblingId>();
  const signs = new Set<SiblingId>();
  let holdEnter: (() => void)[] | null = null;
  const ops: FamilyOps = {
    onStage: (s) => onStage.has(s),
    holdsSign: (s) => signs.has(s),
    async enterSiblings(ss) {
      calls.push(`enter ${ss.join(",")}`);
      if (holdEnter) await new Promise<void>((r) => holdEnter!.push(r));
      ss.forEach((s) => onStage.add(s));
    },
    async leaveSiblings(ss) {
      calls.push(`leave ${ss.join(",")}`);
      ss.forEach((s) => onStage.delete(s));
    },
    async deliberateSigns() {
      calls.push("deliberate");
    },
    cancelDeliberation: () => {},
    async showSigns(ss, layout) {
      calls.push(`showSigns ${layout} ${ss.map((s) => `${s.sibling}=${s.idea}:${s.text}`).join(",")}`);
      signs.clear();
      ss.forEach((s) => signs.add(s.sibling));
    },
    async changeSign(s) {
      calls.push(`changeSign ${s.sibling}`);
    },
    async lowerSigns() {},
    async raiseSign() {},
    async react() {},
    lookAt: () => {},
    pointAt: () => {},
  };
  const ready = failure === null ? Promise.resolve(ops) : Promise.reject(new Error(failure));
  ready.catch(() => {});
  const port: FamilyPort = { ids, current: () => (failure === null ? ops : null), failure: () => failure, ready };
  return {
    port,
    calls,
    holdEntrances() {
      holdEnter = [];
    },
    releaseEntrances() {
      const waiting = holdEnter ?? [];
      holdEnter = null;
      waiting.forEach((r) => r());
    },
  };
}

interface World {
  store: EvidenceStore;
  record: EvidenceRecord;
  engine: Engine;
  poser: StatementPoser;
  region: HTMLElement;
  clock: Clock;
  family: ReturnType<typeof fakeFamily> | null;
  debug: Record<string, unknown>;
  // Every request the engine and the poser made, whichever dispatcher took it.
  requests: ActionRequest[];
  dispatch(request: ActionRequest): { accepted: Promise<LadderDispatchOutcome>; completed: Promise<LadderDispatchOutcome> };
  ev(name: string, data?: unknown): StudentEventEntry;
  of<K extends EvidenceEntry["kind"]>(k: K): Extract<EvidenceEntry, { kind: K }>[];
  posings(): StatementEntry[];
  ideaSupports(): SupportEntry[];
  pick(posing: StatementEntry): void;
}

// A page load as main.ts wires it, with the family (`family=` in the URL) or
// without. `extra` overrides engine options, as in T5's tests.
function load(
  page = "a2p5",
  o: {
    shared?: { store: EvidenceStore; clock: Clock };
    family?: boolean;
    siblings?: readonly SiblingId[];
    // The family failed to load (createFamilyPort reports it).
    failure?: string;
    // T5's engine ui, built exactly as statements.engine.test.ts builds it: no `statementPresenter`.
    t5ui?: boolean;
    // Plan 018 FT2 (changed in the open; the owner, 2026-12-06, "yes retire it"): wildfire's single sign is behind the
    // test switch `signs=1` now. This file tests that path, so the page's URL carries `signs=1` unless a case says
    // otherwise (`search`).
    search?: string;
    extra?: Partial<EngineOptions>;
  } = {},
): World {
  const clock = o.shared?.clock ?? fakeClock();
  const store = o.shared?.store ?? createMemoryStore();
  let assist: AssistHook | null = null;
  const record = createRecord({ store, now: clock.now, sessionId: "test", assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null } });
  record.setRung(page);
  document.body.replaceChildren();
  const region = document.createElement("div");
  document.body.append(region);
  const family = o.family === false ? null : fakeFamily(o.siblings ?? SIBLINGS, o.failure ?? null);
  const real = createDispatcher({
    record,
    stream: { subscribe: () => () => {} },
    context: family ? { family: family.port } : {},
    now: clock.now,
    timers: { set: (fn, ms) => clock.schedule(fn, ms), clear: (h) => (typeof h === "function" ? (h as () => void)() : undefined) },
  });
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    if (isFamilyAction(request.action)) return real.dispatch(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
    const p = Promise.resolve<LadderDispatchOutcome>({ ok: true, seq: e.seq });
    return { accepted: p, completed: p };
  };
  const debug: Record<string, unknown> = {};
  const poser = mountStatement(
    { surface: { thinking: region } as never, debug: debug as never },
    record,
    family ? { siblings: family.port.ids, dispatch } : undefined,
    o.search ?? "?engine=causal&family=1&signs=1",
  );
  const engine = createEngine({
    record,
    dispatch,
    now: clock.now,
    schedule: clock.schedule,
    ui: {
      showQuestion: () => {},
      hideQuestion: () => {},
      showSentence: () => {},
      hideSentence: () => {},
      ...(o.t5ui
        ? { poseStatement: (id: string, supportSeq: number) => poser.card.pose(id, supportSeq) !== null }
        : {
            // As features/engine.ts.
            poseStatement: (id: string, supportSeq: number) => poser.pose(id, supportSeq),
            statementPresenter: () => poser.presenter,
            ...triadsEngineUi(poser),
          }),
    },
    places: { thinkingBox: { kind: "surface", id: "thinking" } },
    statements: WILDFIRE_STATEMENT_POLICY,
    ...o.extra,
  });
  assist = (s) => engine.assist(s);
  const ev = (name: string, data: unknown = null) => record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry;
  const of = <K extends EvidenceEntry["kind"]>(k: K) => record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  const posings = () => of("statement").filter((e) => e.response === null);
  return {
    store,
    record,
    engine,
    poser,
    region,
    clock,
    family,
    debug,
    requests,
    dispatch,
    ev,
    of,
    posings,
    ideaSupports: () => of("support").filter((s) => s.target.startsWith("ST-")),
    // The student picks the sign the posing put up, as the family reports a pick.
    pick(posing) {
      if (posing.response !== null || posing.presenter !== "sibling") throw new Error("not a sibling's posing");
      recordSignPick(record, { sibling: posing.sibling, slot: SIBLINGS.indexOf(posing.sibling), idea: posing.statementId, text: posing.words, shownSeq: posing.shownSeq });
    },
  };
}

const sparks = (w: World) => {
  for (const s of [SPARK_A, SPARK_B]) {
    w.ev("SparkButtonClicked");
    w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
};
async function run(w: World, ms = 60_000, setup: StartOptions = MOUNTAINS) {
  w.ev("SimulationStarted", startPayload(setup));
  await w.clock.advance(ms);
  w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
}
async function untilPosed(w: World, n = 1, ms = 10 * 60_000) {
  for (let t = 0; t < ms && w.posings().length < n; t += 1_000) await w.clock.advance(1_000);
}
const firstEnd = (w: World) => w.of("student-event").find((e) => e.name === "SimulationEnded")!;
const signRequests = (w: World) => w.requests.filter((r) => ["showSigns", "changeSign", "familyDeliberate"].includes(r.action.type));
const q = <T extends HTMLElement>(w: World, id: string): T => w.region.querySelector<T>(`[data-testid="${id}"]`)!;
const card = (w: World) => w.poser.card.shown();

async function postedAfterFirstRun(page = "a2p5", o: Parameters<typeof load>[1] = {}) {
  const w = load(page, o);
  sparks(w);
  await w.clock.advance(1_000);
  await run(w);
  await untilPosed(w);
  return w;
}

// Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/statement-family.ts SIGNS_PARAM is an inert no-op), so the one-sign poser cannot be mounted from a page's URL; skipped, its code kept for a later removal.
describe.skip("with the family, a sibling poses the statement the policy chooses (plan 007, T6)", () => {
  it("support (presenter sibling) -> familyEnter -> showSigns with the approved words -> the posing naming the sibling and the sign's entry; all source rules", async () => {
    const w = await postedAfterFirstRun();
    const [support] = w.ideaSupports();
    const [posing] = w.posings();
    expect(support).toMatchObject({ kind: "support", intent: "rival", target: "ST-W-012", ladderRung: 6, presenter: "sibling", source: "rules", decisionKey: `statement:${w.of("rung")[0]!.seq}` });
    expect(support!.seq).toBeGreaterThan(firstEnd(w).seq);
    const dispatched = w.of("action-dispatched").filter((e) => e.seq > support!.seq);
    const [enter, show] = dispatched;
    expect(enter).toMatchObject({ source: "rules", action: { type: "familyEnter", siblings: ["chick"] } });
    expect(show).toMatchObject({
      source: "rules",
      action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: "ST-W-012", text: words("ST-W-012") }], layout: "stagger" },
    });
    // The posing, after the sign's entry, with the sibling and that entry's seq.
    expect(posing).toEqual({
      seq: show!.seq + 1,
      at: expect.any(Number),
      rung: "a2p5",
      kind: "statement",
      statementId: "ST-W-012",
      presenter: "sibling",
      sibling: "chick",
      words: words("ST-W-012"),
      response: null,
      supportSeq: support!.seq,
      shownSeq: show!.seq,
    });
    expect(w.family!.calls).toEqual(["enter chick", `showSigns stagger chick=ST-W-012:${words("ST-W-012")}`]);
    // The card is not shown until the sign is picked.
    expect(card(w)).toBeNull();
    // Every request on the statement's path is the engine's own (`rules`); none is a model's.
    expect(w.requests.filter((r) => isFamilyAction(r.action)).map((r) => r.source)).toEqual(["rules", "rules"]);
    expect(w.requests.filter((r) => r.source === "model")).toEqual([]);
  });

  it("the student's pick of the sign opens the card for THAT statement; the pick is no answer; the answer is tied to the posing and is the support's uptake", async () => {
    const w = await postedAfterFirstRun();
    const [posing] = w.posings();
    const [support] = w.ideaSupports();
    w.pick(posing!);
    const pick = w.of("sign-pick").at(-1)!;
    expect(pick).toMatchObject({ actor: "student", sibling: "chick", idea: "ST-W-012", shownSeq: (posing as { shownSeq: number }).shownSeq });
    expect(card(w)).toMatchObject({ statementId: "ST-W-012", posedSeq: posing!.seq, words: words("ST-W-012"), mode: "ask", answered: false });
    // A pick is not an answer: no statement answer, no idea item, and the support is still open.
    expect(w.of("statement").filter((e) => e.response !== null)).toEqual([]);
    expect(w.engine.state()!.ideas!["MC-W-gravity"]).toEqual({ status: "not-observed" });
    expect(w.of("uptake").filter((u) => u.supportSeq === support!.seq)).toEqual([]);
    // Wonder, exactly as on T3's card.
    q<HTMLButtonElement>(w, "statement-wonder").click();
    for (const k of ["if", "then", "will", "because"]) q<HTMLInputElement>(w, `statement-frame-${k}`).value = `${k} blank`;
    q<HTMLButtonElement>(w, "statement-save-prediction").click();
    const answer = w.of("statement").at(-1)!;
    expect(answer).toMatchObject({ response: "wonder", posedSeq: posing!.seq, assistance: "prompted-content", supportSeq: support!.seq });
    expect(w.of("uptake").filter((u) => u.supportSeq === support!.seq)).toMatchObject([{ outcome: "taken" }]);
  });

  it("amendment 11: nothing is posed, and no sign put up, before the session's first completed run", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(10 * 60_000);
    // A run started and abandoned is not a completed run.
    w.ev("SimulationStarted", startPayload(MOUNTAINS));
    await w.clock.advance(60_000);
    w.ev("SimulationReloaded");
    await w.clock.advance(10 * 60_000);
    expect(w.of("statement")).toEqual([]);
    expect(w.requests.filter((r) => isFamilyAction(r.action))).toEqual([]);
    expect(w.family!.calls).toEqual([]);
  });

  it("never during a run: nothing while a run is open; a run started while the sibling enters stops the sign and the posing", async () => {
    const w = load();
    sparks(w);
    w.ev("SimulationStarted", startPayload(MOUNTAINS));
    w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    // The first run ended; the student starts another at once, a long one.
    w.ev("SimulationStarted", startPayload(MOUNTAINS));
    await w.clock.advance(10 * 60_000);
    expect(signRequests(w)).toEqual([]);
    expect(w.of("statement")).toEqual([]);

    // Now: the run ends, the policy chooses, the sibling starts to enter, and
    // a run starts before it is on the stage.
    const x = load();
    sparks(x);
    x.family!.holdEntrances();
    await run(x);
    for (let t = 0; t < 10 * 60_000 && x.ideaSupports().length === 0; t += 1_000) await x.clock.advance(1_000);
    expect(x.ideaSupports()).toHaveLength(1);
    expect(x.family!.calls).toEqual(["enter chick"]);
    x.ev("SimulationStarted", startPayload(MOUNTAINS));
    x.family!.releaseEntrances();
    await x.clock.advance(60_000);
    expect(signRequests(x)).toEqual([]);
    expect(x.of("statement")).toEqual([]);
    expect(x.family!.calls).toEqual(["enter chick"]);
  });

  it("inside the budget: with the page's interventions spent no sign goes up", async () => {
    const w = load("a2p5", { extra: { ladder: { budget: { maxInterventionsPerPageVisit: 1 } } } });
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await w.clock.advance(10 * 60_000);
    expect(w.of("support").filter((s) => s.intent === "predict").length).toBeGreaterThan(0);
    expect(w.of("statement")).toEqual([]);
    expect(w.ideaSupports()).toEqual([]);
    expect(signRequests(w)).toEqual([]);
  });

  it("waits out the quiet interval after the episode before it", async () => {
    const w = await postedAfterFirstRun();
    const support = w.ideaSupports()[0]!;
    const ended = w.of("uptake").filter((u) => u.seq < support.seq).map((u) => u.at);
    expect(ended.length).toBeGreaterThan(0);
    expect(support.at - Math.max(...ended)).toBeGreaterThanOrEqual(QUIET);
  });

  it("statements stop at ask: one rung-6 support, no other rung on the idea, no words spoken or prompted", async () => {
    const w = await postedAfterFirstRun();
    await w.clock.advance(10 * 60_000);
    expect(w.ideaSupports().map((s) => s.ladderRung)).toEqual([6]);
    expect(w.requests.filter((r) => r.action.type === "say" || r.action.type === "setPrompt")).toEqual([]);
    expect(w.ideaSupports().every((s) => !("words" in s))).toBe(true);
  });

  it("at most one posing per page visit; the next visit sets the knowledge statement beside the rival, held by another sibling", async () => {
    const a = await postedAfterFirstRun();
    await a.clock.advance(5 * 60_000);
    await run(a);
    await a.clock.advance(10 * 60_000);
    expect(a.posings().map((p) => p.statementId)).toEqual(["ST-W-012"]);
    expect(signRequests(a)).toHaveLength(1);
    a.engine.dispose();

    // A reload: a new visit over the same record, with a fresh family.
    const b = load("a2p5", { shared: { store: a.store, clock: a.clock } });
    await untilPosed(b, 2);
    expect(b.posings().map((p) => [p.statementId, p.response === null && p.presenter === "sibling" ? p.sibling : null])).toEqual([
      ["ST-W-012", "chick"],
      ["ST-W-011", "crocodile"],
    ]);
    expect(b.ideaSupports().map((s) => [s.intent, s.target, s.presenter])).toEqual([
      ["rival", "ST-W-012", "sibling"],
      ["compare", "ST-W-011", "sibling"],
    ]);
    // One sign on this visit, the knowledge statement's only.
    expect(signRequests(b).map((r) => (r.action as { signs: unknown }).signs)).toEqual([[{ sibling: "crocodile", idea: "ST-W-011", text: words("ST-W-011") }]]);
  });

  it("amendment 18: a confounded set-up with no wish to test puts no procedure statement on a sign; a framed prediction later makes one eligible", async () => {
    const w = load("a2p3");
    sparks(w);
    await w.clock.advance(1_000);
    const confounded = { zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]] as const, sparks: [SPARK_A, SPARK_B] };
    await run(w, 60_000, confounded as unknown as StartOptions);
    await untilPosed(w, 1, 20 * 60_000);
    expect(w.posings().map((p) => p.statementId)).toEqual(["ST-W-003"]);
    // Plan 012 G13c: ST-W-003's card wording is first person; the sign and the posing carry its approved
    // sign wording (the real dispatcher and the record's validators accepted both).
    expect(signRequests(w).map((r) => (r.action as unknown as { signs: { text: string }[] }).signs[0]!.text)).toEqual(["Where the spark is put in a zone does not change how the fire spreads."]);
    expect(w.posings()[0]).toMatchObject({ presenter: "sibling", words: "Where the spark is put in a zone does not change how the fire spreads." });
    expect(words("ST-W-003")).toBe("Where I put the spark in a zone does not change how the fire spreads.");
    // ST-W-003 then ST-W-001 (its knowledge partner) on the next visit; after
    // that only procedure statements are left on a2p3.
    w.engine.dispose();
    const v2 = load("a2p3", { shared: { store: w.store, clock: w.clock } });
    await untilPosed(v2, 2, 20 * 60_000);
    expect(v2.posings().map((p) => p.statementId)).toEqual(["ST-W-003", "ST-W-001"]);
    v2.engine.dispose();
    const v3 = load("a2p3", { shared: { store: w.store, clock: w.clock } });
    await v3.clock.advance(20 * 60_000);
    // No signal on this visit: nothing posed, no sign.
    expect(v3.posings()).toHaveLength(2);
    expect(signRequests(v3)).toEqual([]);
    // A prediction saved in the thinking box with a frame: the procedure statement may be posed, on a sign.
    v3.record.append({
      kind: "thinking",
      box: "think",
      version: 1,
      previousSeq: null,
      text: "If I increase drought, then spread will increase",
      because: "",
      frame: { variable: "drought", outcome: "spread", direction: "increase" },
      evidence: [],
      ideaSource: "student",
      kept: false,
    });
    await untilPosed(v3, 3, 20 * 60_000);
    const third = v3.posings()[2]!;
    expect(third).toMatchObject({ statementId: "ST-W-002", presenter: "sibling" });
    expect(signRequests(v3).map((r) => (r.action as unknown as { signs: { idea: string }[] }).signs[0]!.idea)).toEqual(["ST-W-002"]);
  });

  it("nothing presses, covers or holds a simulation control: every dispatched action is of tier indicate, view, annotate or edit, and none is a hold or cover", async () => {
    const w = await postedAfterFirstRun();
    w.pick(w.posings()[0]!);
    await run(w);
    await w.clock.advance(10 * 60_000);
    const tiers = w.of("action-dispatched").map((e) => ACTION_SPECS[e.action.type].tier);
    expect(tiers).not.toContain("operate");
    expect(tiers).not.toContain("gate");
    expect(w.of("action-rejected")).toEqual([]);
    // The sign-word actions the statement path used are tier edit, from source rules only.
    expect(w.of("action-dispatched").filter((e) => e.action.type === "showSigns").map((e) => [e.source, ACTION_SPECS[e.action.type].tier])).toEqual([["rules", "edit"]]);
  });
});

describe("a model never puts words on a sign (plan 008, the owner's 1A)", () => {
  it("the same dispatcher refuses a model's showSigns; the engine refuses a model's start on a statement; nothing is posed", async () => {
    const w = load();
    const out = await w.dispatch({
      source: "model",
      action: { type: "showSigns", presenter: "sibling", signs: [{ sibling: "chick", idea: "ST-W-012", text: words("ST-W-012") }], layout: "stagger" },
    }).accepted;
    expect(out.ok).toBe(false);
    expect(w.of("action-rejected").at(-1)).toMatchObject({ source: "model", code: "not-permitted" });
    expect(w.family!.calls).toEqual([]);
    // An external proposer's start on an idea target (the statement's id) is refused by the engine.
    const started = w.engine.startIntent({ name: "rival", target: "ST-W-012" as never, rung: 6 }, { source: "model" });
    expect(started.ok).toBe(false);
    expect(w.of("support")).toEqual([]);
    expect(w.of("statement")).toEqual([]);
  });
});

describe("when the sign cannot go up, nothing is posed", () => {
  // Plan 020, unit PA2 (named edit): signs=1 is RETIRED (the owner's fix 5; features/statement-family.ts SIGNS_PARAM is an inert no-op), so the one-sign poser cannot be mounted from a page's URL; skipped, its code kept for a later removal.
  it.skip("the family failed to load: the entrance is refused (recorded); no sign, no posing, no card; the support times out", async () => {
    const w = load("a2p5", { failure: "no WebGL" });
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    for (let t = 0; t < 10 * 60_000 && w.ideaSupports().length === 0; t += 1_000) await w.clock.advance(1_000);
    await w.clock.advance(5 * 60_000);
    const [support] = w.ideaSupports();
    expect(support).toMatchObject({ target: "ST-W-012", presenter: "sibling" });
    expect(w.of("action-rejected")).toMatchObject([{ source: "rules", action: { type: "familyEnter", siblings: ["chick"] }, code: "refused", reason: "this page's family could not be loaded: no WebGL" }]);
    expect(signRequests(w)).toEqual([]);
    expect(w.of("statement")).toEqual([]);
    expect(card(w)).toBeNull();
    expect(w.of("uptake").filter((u) => u.supportSeq === support!.seq)).toMatchObject([{ outcome: "timed-out" }]);
  });

  it("a family with no known sibling (`family=` naming none) poses on the page's card instead", () => {
    const w = load("a2p5", { siblings: [] });
    expect(w.poser.presenter).toBe("activity");
  });
});

describe("without the family: exactly the page's card, as T5 built it", () => {
  it("the poser is the page's; the support and the posing are T5's; no family action; no poseByFamily on the debug handle", async () => {
    const w = await postedAfterFirstRun("a2p5", { family: false });
    expect(w.poser.presenter).toBe("activity");
    expect("poseByFamily" in (w.debug.statement as object)).toBe(false);
    const [support] = w.ideaSupports();
    const [posing] = w.posings();
    expect(support).toMatchObject({ presenter: "activity", ladderRung: 6, source: "rules" });
    expect(posing).toEqual({
      seq: support!.seq + 1,
      at: expect.any(Number),
      rung: "a2p5",
      kind: "statement",
      statementId: "ST-W-012",
      presenter: "activity",
      words: words("ST-W-012"),
      response: null,
      supportSeq: support!.seq,
    });
    expect(card(w)).toMatchObject({ statementId: "ST-W-012", posedSeq: posing!.seq });
    expect(w.requests.filter((r) => isFamilyAction(r.action))).toEqual([]);
  });

  it("an engine ui with no `statementPresenter` (T5's) writes the same record as one that says `activity`", async () => {
    const story = async (t5ui: boolean) => {
      const w = load("a2p5", { family: false, t5ui });
      sparks(w);
      await w.clock.advance(1_000);
      await run(w);
      await w.clock.advance(10 * 60_000);
      return w.record.entries();
    };
    const t5 = await story(true);
    const t6 = await story(false);
    expect(t5.some((e) => e.kind === "statement")).toBe(true);
    expect(t6).toEqual(t5);
  });
});


// Plan 018, unit FT2 (docs/completion/018-FT2.md; the owner, 2026-12-06: "yes retire it"; answers 2 and 7: a triad,
// else the interface's card).
describe("plan 018 FT2: wildfire's single sign retired (the family without signs=1)", () => {
  it("the statement row poses on the page's card: support presenter activity, the posing T5's, no family action", async () => {
    const w = await postedAfterFirstRun("a2p5", { search: "?engine=causal&family=1" });
    expect(w.poser.presenter).toBe("activity");
    expect("poseByFamily" in (w.debug.statement as object)).toBe(false);
    const [support] = w.ideaSupports();
    const [posing] = w.posings();
    expect(support).toMatchObject({ target: "ST-W-012", presenter: "activity", ladderRung: 6, source: "rules" });
    expect(posing).toMatchObject({ statementId: "ST-W-012", presenter: "activity", supportSeq: support!.seq });
    expect(card(w)).toMatchObject({ statementId: "ST-W-012", posedSeq: posing!.seq });
    expect(w.requests.filter((r) => isFamilyAction(r.action))).toEqual([]);
  });
});

describe("plan 018 FT2: the wildfire triad rule (engine/policy/causal.ts decideTriad, triads=1 with a family)", () => {
  const TRIADS = "?engine=causal&family=1&triads=1";
  it("decideTriad: the first unretired triad whose target is the decided statement, that fits and was not shown; else null (the card)", () => {
    const all = { fits: () => true, shown: new Set<string>() };
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, all)).toBe("TR-W-04");
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, { ...all, shown: new Set(["TR-W-04"]) })).toBe("TR-W-05");
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, { ...all, fits: (t) => t === "TR-W-20" })).toBe("TR-W-20");
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, { ...all, fits: () => false })).toBeNull();
    expect(decideTriad({ statementId: "ST-W-012" }, WILDFIRE_TRIADS, all)).toBeNull();
    // A retired triad never qualifies (TR-W-19 targets ST-W-011 and is retired).
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS.filter((t) => t.id === "TR-W-19"), all)).toBeNull();
  });

  async function twoVisits(search: string, siblings: readonly SiblingId[] = SIBLINGS) {
    const a = await postedAfterFirstRun("a2p5", { search, siblings });
    await a.clock.advance(5 * 60_000);
    a.engine.dispose();
    const b = load("a2p5", { shared: { store: a.store, clock: a.clock }, search, siblings });
    // Plan 020, WF2: the row waits for a run completed on this visit.
    await run(b);
    for (let t = 0; t < 10 * 60_000 && b.ideaSupports().length < 2; t += 1_000) await b.clock.advance(1_000);
    await b.clock.advance(1_000);
    return { a, b };
  }

  it("visit 1 decides ST-W-012 (no triad targets it): the card. Visit 2 decides ST-W-011: TR-W-04's three signs with the rule's support; the pick of ST-W-013 opens its card, the posing names the support; the answer takes it up", async () => {
    const { a, b } = await twoVisits(TRIADS);
    expect(a.posings()).toMatchObject([{ statementId: "ST-W-012", presenter: "activity" }]);
    const support = b.ideaSupports().at(-1)!;
    expect(support).toMatchObject({ intent: "compare", target: "ST-W-011", ladderRung: 6, source: "rules", presenter: "sibling", decisionKey: `statement:${b.of("rung").at(-1)!.seq}` });
    const show = b.requests.find((r) => r.action.type === "showSigns")!;
    expect(show).toEqual({
      source: "rules",
      action: {
        type: "showSigns",
        presenter: "sibling",
        layout: "stagger",
        signs: [
          { sibling: "chick", idea: "ST-W-011", text: WILDFIRE_SIGN_WORDINGS["ST-W-011"] ?? words("ST-W-011") },
          { sibling: "crocodile", idea: "ST-W-012", text: WILDFIRE_SIGN_WORDINGS["ST-W-012"] ?? words("ST-W-012") },
          { sibling: "rabbit", idea: "ST-W-013", text: WILDFIRE_SIGN_WORDINGS["ST-W-013"] ?? words("ST-W-013") },
        ],
      },
    });
    // Nothing posed on visit 2 until the pick.
    expect(b.posings().filter((p) => p.seq > support.seq)).toEqual([]);
    const shownSeq = b.of("action-dispatched").find((e) => e.action.type === "showSigns" && e.seq > support.seq)!.seq;
    recordSignPick(b.record, { sibling: "rabbit", slot: 2, idea: "ST-W-013", text: WILDFIRE_SIGN_WORDINGS["ST-W-013"] ?? words("ST-W-013"), shownSeq });
    const posing = b.posings().at(-1)!;
    expect(posing).toMatchObject({ statementId: "ST-W-013", presenter: "sibling", sibling: "rabbit", supportSeq: support.seq, shownSeq });
    expect(b.ideaSupports().filter((s) => s.seq > support.seq)).toEqual([]);
    expect(card(b)).toMatchObject({ statementId: "ST-W-013", posedSeq: posing.seq });
    q<HTMLButtonElement>(b, "statement-wonder").click();
    for (const k of ["if", "then", "will", "because"]) q<HTMLInputElement>(b, `statement-frame-${k}`).value = `${k} blank`;
    q<HTMLButtonElement>(b, "statement-save-prediction").click();
    expect(b.of("statement").at(-1)).toMatchObject({ response: "wonder", posedSeq: posing.seq, supportSeq: support.seq });
    expect(b.of("uptake").filter((u) => u.supportSeq === support.seq)).toMatchObject([{ outcome: "taken" }]);
    // Plan 031 unit N (N8; named edit): the pick sends every sibling of the showing away at once (ONE familyLeave of all three); was: lowerSigns of the other two.
    expect(b.requests.filter((r) => r.action.type === "familyLeave").at(-1)!.action).toEqual({ type: "familyLeave", siblings: ["chick", "crocodile", "rabbit"] });
    expect(b.requests.some((r) => r.action.type === "lowerSigns")).toBe(false);
  });

  it("a family of two: no three-sign triad fits, so ST-W-011 goes on the card (never fewer signs)", async () => {
    const { b } = await twoVisits(TRIADS, ["chick", "crocodile"]);
    expect(b.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([
      ["ST-W-012", "activity"],
      ["ST-W-011", "activity"],
    ]);
    expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([]);
  });

  it("without triads=1 the same two visits are two cards and no family action (the switch)", async () => {
    const { b } = await twoVisits("?engine=causal&family=1");
    expect(b.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([
      ["ST-W-012", "activity"],
      ["ST-W-011", "activity"],
    ]);
    expect(b.requests.filter((r) => isFamilyAction(r.action))).toEqual([]);
  });
});

// Plan 019, unit F4c, task 2 (a measurement, not a change; docs/completion/019-F4c.md "Triads with the table"): with
// `statementPosing: "external"` (what features/engine.ts sets with situations=1) the statement row, and with it FT2's
// triad rule (decideTriad is called only inside the row), is not consulted; and the outside chooser's path,
// `engine.startStatement` (propose.ts carryRule), takes no triad. So triads=1 with the table poses no triad.
describe("plan 019 F4c: triads=1 with statementPosing external (the situations table's coexistence)", () => {
  const TRIADS = "?engine=causal&family=1&triads=1";
  const EXTERNAL = { statementPosing: "external" } as const;

  it("the policy's row poses nothing in two visits (where FT2's case posts ST-W-012 on the card, then TR-W-04's three signs)", async () => {
    const a = load("a2p5", { search: TRIADS, extra: EXTERNAL });
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await a.clock.advance(10 * 60_000);
    a.engine.dispose();
    const b = load("a2p5", { shared: { store: a.store, clock: a.clock }, search: TRIADS, extra: EXTERNAL });
    await b.clock.advance(10 * 60_000);
    expect(b.posings()).toEqual([]);
    expect(b.ideaSupports()).toEqual([]);
    expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([]);
  });

  // The policy is off here (as with model=), so that no prompt or question of its own holds the start; the path
  // measured (engine.startStatement passes no triad to the start) is the same with the policy on.
  it("the outside chooser's path (engine.startStatement, as the table's carryRule calls it): ST-W-011 on visit 2 goes on the card, presenter activity, though TR-W-04 fits", async () => {
    const OFF = { policy: false } as const;
    const a = load("a2p5", { search: TRIADS, extra: OFF });
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await a.clock.advance(QUIET + 1_000);
    expect(a.engine.startStatement("ST-W-012", "rival", { source: "rules" })).toMatchObject({ ok: true });
    await a.clock.advance(5 * 60_000);
    a.engine.dispose();
    const b = load("a2p5", { shared: { store: a.store, clock: a.clock }, search: TRIADS, extra: OFF });
    // Plan 020, WF2: a start (as the row) waits for a run completed on this visit.
    await run(b);
    await b.clock.advance(QUIET + 1_000);
    // FT2's rule would choose TR-W-04 for ST-W-011 with this family (the case above with the policy posing).
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, { fits: () => true, shown: new Set() })).toBe("TR-W-04");
    expect(b.engine.startStatement("ST-W-011", "compare", { source: "rules" })).toMatchObject({ ok: true });
    await flush();
    expect(b.ideaSupports().at(-1)).toMatchObject({ target: "ST-W-011", presenter: "activity", source: "rules", ladderRung: 6 });
    expect(b.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([
      ["ST-W-012", "activity"],
      ["ST-W-011", "activity"],
    ]);
    expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([]);
  });
});

// Plan 019, unit F4d, item 2 (option B of docs/completion/019-F4c.md "Triads with the table"; docs/completion/019-F4d.md):
// with `statementPosing: "external"` (the policy on) and a triads UI, the public `engine.startStatement` with source
// `rules` (the table's carryRule path) applies FT2's triad rule: the chooser picks when and which statement, decideTriad
// picks a triad or the card. With "policy" or the option absent the public start is exactly as before (the card).
describe("plan 019 F4d: with statementPosing external and triads=1, an outside rule's start applies FT2's triad rule", () => {
  const TRIADS = "?engine=causal&family=1&triads=1";
  // As the table's hold does (F4c, F4d): a start refused with `until` (the policy's own question or prompt is open, or
  // its quiet interval runs) is made again at `until`.
  async function startWhenFree(w: World, id: string, intent: "rival" | "compare", source: "rules" | "model" = "rules") {
    let r = w.engine.startStatement(id, intent, { source });
    for (let i = 0; i < 5 && !r.ok && "until" in r && r.until !== undefined; i++) {
      await w.clock.advance(r.until - w.clock.now());
      r = w.engine.startStatement(id, intent, { source });
    }
    await flush();
    return r;
  }
  // Visit 1: ST-W-012 through the public start (no triad targets it: the card). Visit 2: ST-W-011 through it.
  async function outsideTwoVisits(extra: Partial<EngineOptions>, secondSource: "rules" | "model" = "rules") {
    const a = load("a2p5", { search: TRIADS, extra });
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await a.clock.advance(QUIET + 1_000);
    const first = await startWhenFree(a, "ST-W-012", "rival");
    await a.clock.advance(5 * 60_000);
    a.engine.dispose();
    const b = load("a2p5", { shared: { store: a.store, clock: a.clock }, search: TRIADS, extra });
    // Plan 020, WF2: a start (as the row) waits for a run completed on this visit.
    await run(b);
    await b.clock.advance(QUIET + 1_000);
    const second = await startWhenFree(b, "ST-W-011", "compare", secondSource);
    return { a, b, first, second };
  }

  it("external: ST-W-012 on the card (no triad targets it); ST-W-011 poses TR-W-04, the triad decideTriad picks, with the start's support (presenter sibling)", async () => {
    const { a, b, first, second } = await outsideTwoVisits({ statementPosing: "external" });
    expect(first).toMatchObject({ ok: true });
    expect(second).toMatchObject({ ok: true });
    // The policy posed nothing of its own (F4b): every idea support is one of the two starts.
    expect(a.ideaSupports().map((s) => [s.target, s.presenter, s.source])).toEqual([["ST-W-012", "activity", "rules"]]);
    expect(a.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([["ST-W-012", "activity"]]);
    expect(decideTriad({ statementId: "ST-W-011" }, WILDFIRE_TRIADS, { fits: () => true, shown: new Set() })).toBe("TR-W-04");
    const support = b.ideaSupports().at(-1)!;
    expect(support).toMatchObject({ intent: "compare", target: "ST-W-011", ladderRung: 6, source: "rules", presenter: "sibling" });
    // TR-W-04's three signs, as FT2's row poses them (same request as FT2's case above).
    expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([
      {
        source: "rules",
        action: {
          type: "showSigns",
          presenter: "sibling",
          layout: "stagger",
          signs: [
            { sibling: "chick", idea: "ST-W-011", text: WILDFIRE_SIGN_WORDINGS["ST-W-011"] ?? words("ST-W-011") },
            { sibling: "crocodile", idea: "ST-W-012", text: WILDFIRE_SIGN_WORDINGS["ST-W-012"] ?? words("ST-W-012") },
            { sibling: "rabbit", idea: "ST-W-013", text: WILDFIRE_SIGN_WORDINGS["ST-W-013"] ?? words("ST-W-013") },
          ],
        },
      },
    ]);
    // Nothing on the card until the pick; the pick of ST-W-013 opens its card naming the support.
    expect(b.posings().filter((p) => p.seq > support.seq)).toEqual([]);
    const shownSeq = b.of("action-dispatched").find((e) => e.action.type === "showSigns" && e.seq > support.seq)!.seq;
    recordSignPick(b.record, { sibling: "rabbit", slot: 2, idea: "ST-W-013", text: WILDFIRE_SIGN_WORDINGS["ST-W-013"] ?? words("ST-W-013"), shownSeq });
    expect(b.posings().at(-1)).toMatchObject({ statementId: "ST-W-013", presenter: "sibling", sibling: "rabbit", supportSeq: support.seq, shownSeq });
  });

  // Item 1 (F4d), the question card's form of `episode-open`: measured on this story, the policy asks a question after
  // the run; a start then is refused "a question card is open", with until = asked + the elicitation timeout + quiet.
  it("item 1: while the policy's question card is open, the refusal keeps its reason and detail and carries the question's end plus the quiet interval", async () => {
    const a = load("a2p5", { search: TRIADS, extra: { statementPosing: "external" } });
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await a.clock.advance(QUIET + 1_000);
    // Plan 020, WF1 (finding 2): row 2 no longer asks after the terrain page's intended first run (one spark in each
    // zone), so the question this item needs comes after a second run that is still not a fair test.
    expect(a.of("elicitation")).toEqual([]);
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await a.clock.advance(QUIET + 1_000);
    const asked = a.of("elicitation").find((e) => e.response === null)!;
    expect(asked).toBeDefined();
    expect(a.engine.status().openQuestion).toBe(asked.questionId);
    expect(a.engine.startStatement("ST-W-012", "rival", { source: "rules" })).toEqual({
      ok: false,
      reason: "episode-open",
      detail: "a question card is open",
      until: asked.at + ENGINE_TIMING.elicitTimeoutMs + QUIET,
    });
  });

  it("external: a model's start (source model) takes no triad: ST-W-011 on the card, presenter activity, no sign (plan 008, 1A)", async () => {
    const { b, second } = await outsideTwoVisits({ statementPosing: "external" }, "model");
    expect(second).toMatchObject({ ok: true });
    expect(b.ideaSupports().at(-1)).toMatchObject({ target: "ST-W-011", presenter: "activity", source: "model", ladderRung: 6 });
    expect(b.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([
      ["ST-W-012", "activity"],
      ["ST-W-011", "activity"],
    ]);
    expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([]);
  });

  it("\"policy\", absent, and external with the policy off: the public start is F4c's result (both on the card, presenter activity, no sign)", async () => {
    for (const extra of [{ policy: false, statementPosing: "policy" }, { policy: false }, { policy: false, statementPosing: "external" }] as const) {
      const { b, first, second } = await outsideTwoVisits(extra);
      expect(first).toMatchObject({ ok: true });
      expect(second).toMatchObject({ ok: true });
      expect(b.ideaSupports().at(-1)).toMatchObject({ target: "ST-W-011", presenter: "activity", source: "rules", ladderRung: 6 });
      expect(b.posings().map((p) => [p.statementId, (p as { presenter?: string }).presenter])).toEqual([
        ["ST-W-012", "activity"],
        ["ST-W-011", "activity"],
      ]);
      expect(b.requests.filter((r) => r.action.type === "showSigns")).toEqual([]);
    }
  });
});

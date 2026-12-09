// @vitest-environment jsdom
// Plan 007, unit T5: the statement row in the assembled engine — the REAL
// record, facts, state, policy and ladder, the REAL statement card (unit T3's
// `pose`), a fake dispatcher and a fake clock. The row poses through the ask
// rung's `support` and the card's `pose`; budget, quiet interval and runs bind
// it as they bind every episode. With no statement table nothing changes.
import {
  ENGINE_BUDGET,
  ENGINE_TIMING,
  WILDFIRE_STATEMENTS,
  type ActionRequest,
  type EvidenceEntry,
  type StatementEntry,
  type StudentEventEntry,
  type SupportEntry,
} from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOUNTAIN_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, type StartOptions } from "../../../../fixtures/wildfire-model/engine/generate";
import { createRecord, type AssistHook, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore, type EvidenceStore } from "../evidence/store";
import { createStatementCard, type StatementCard } from "../features/statement";
import schema from "./external/snapshot.schema.json";
import { createExternal } from "./external/propose";
import { checkSchema } from "./external/schema-check";
import { createEngine, type Engine, type EngineOptions } from "./index";
import type { LadderDispatchOutcome } from "./ladder/index";
import { WILDFIRE_STATEMENT_POLICY } from "./policy/causal";

const { FLAT_1, FLAT_2 } = RESULTS;
const QUIET = ENGINE_BUDGET.minQuietIntervalMs;
const DEBOUNCE = ENGINE_TIMING.debounceMs;
const MOUNTAINS = { zones: [MOUNTAIN_ZONE, MOUNTAIN_ZONE], sparks: [SPARK_A, SPARK_B] };
const words = (id: string) => WILDFIRE_STATEMENTS.find((s) => s.id === id)!.words;

// Under jsdom the fixture generator's startPayload cannot read its captured
// payload by URL, so the base payload is T2's fixture's SimulationStarted (read
// by path, as features/statement.test.ts does) with the zones, sparks and wind set.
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

interface World {
  store: EvidenceStore;
  record: EvidenceRecord;
  engine: Engine;
  card: StatementCard;
  region: HTMLElement;
  clock: ReturnType<typeof fakeClock>;
  requests: ActionRequest[];
  ev(name: string, data?: unknown): StudentEventEntry;
  of<K extends EvidenceEntry["kind"]>(k: K): Extract<EvidenceEntry, { kind: K }>[];
  posings(): StatementEntry[];
  ideaSupports(): SupportEntry[];
}

// A page load, as features/engine.ts wires it: the statement card in the
// thinking region and the engine posing through it. `statements: undefined`
// in `extra` gives the engine every existing caller builds (no table).
function load(page = "a2p5", shared?: { store: EvidenceStore; clock: ReturnType<typeof fakeClock> }, extra: Partial<EngineOptions> = {}): World {
  const clock = shared?.clock ?? fakeClock();
  const store = shared?.store ?? createMemoryStore();
  let assist: AssistHook | null = null;
  const record = createRecord({ store, now: clock.now, sessionId: "test", assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null } });
  record.setRung(page);
  document.body.replaceChildren();
  const region = document.createElement("div");
  document.body.append(region);
  const card = createStatementCard(region, record);
  const requests: ActionRequest[] = [];
  const dispatch = (request: ActionRequest) => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
    const p = Promise.resolve<LadderDispatchOutcome>({ ok: true, seq: e.seq });
    return { accepted: p, completed: p };
  };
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
      poseStatement: (id, supportSeq) => card.pose(id, supportSeq) !== null,
    },
    places: { thinkingBox: { kind: "surface", id: "thinking" } },
    statements: WILDFIRE_STATEMENT_POLICY,
    ...extra,
  });
  assist = (s) => engine.assist(s);
  const ev = (name: string, data: unknown = null) => record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry;
  const of = <K extends EvidenceEntry["kind"]>(k: K) => record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  return {
    store,
    record,
    engine,
    card,
    region,
    clock,
    requests,
    ev,
    of,
    posings: () => of("statement").filter((e) => e.response === null),
    ideaSupports: () => of("support").filter((s) => s.target.startsWith("ST-")),
  };
}

const sparks = (w: World) => {
  for (const s of [SPARK_A, SPARK_B]) {
    w.ev("SparkButtonClicked");
    w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
};
async function run(w: World, ms = 60_000) {
  w.ev("SimulationStarted", startPayload(MOUNTAINS));
  await w.clock.advance(ms);
  w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
}
// Advances one second at a time until a statement is posed (at most `ms`).
async function untilPosed(w: World, ms = 10 * 60_000) {
  for (let t = 0; t < ms && w.posings().length === 0; t += 1_000) await w.clock.advance(1_000);
}
const firstEnd = (w: World) => w.of("student-event").find((e) => e.name === "SimulationEnded")!;

describe("the statement row in the engine (plan 007, T5)", () => {
  it("poses after the first completed run, through a rung-6 support the posing and its answer both name; the answer is the support's uptake", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await untilPosed(w);
    const [posing] = w.posings();
    const [support] = w.ideaSupports();
    expect(support).toMatchObject({ kind: "support", intent: "rival", target: "ST-W-012", ladderRung: 6, presenter: "activity", source: "rules", decisionKey: `statement:${w.of("rung")[0]!.seq}` });
    expect("words" in support!).toBe(false);
    expect(posing).toMatchObject({ kind: "statement", statementId: "ST-W-012", presenter: "activity", words: words("ST-W-012"), response: null, supportSeq: support!.seq });
    expect(posing!.seq).toBe(support!.seq + 1);
    expect(support!.seq).toBeGreaterThan(firstEnd(w).seq);
    // The card shows it, and nothing was dispatched for it.
    expect(w.card.shown()).toMatchObject({ statementId: "ST-W-012", posedSeq: posing!.seq, words: words("ST-W-012") });
    expect(w.requests.filter((r) => r.action.type === "setPrompt" || r.action.type === "say")).toEqual([]);

    // The student wonders, on the card.
    w.region.querySelector<HTMLButtonElement>('[data-testid="statement-wonder"]')!.click();
    for (const k of ["if", "then", "will", "because"]) w.region.querySelector<HTMLInputElement>(`[data-testid="statement-frame-${k}"]`)!.value = `${k} blank`;
    w.region.querySelector<HTMLButtonElement>('[data-testid="statement-save-prediction"]')!.click();
    const answer = w.of("statement").at(-1)!;
    expect(answer).toMatchObject({ response: "wonder", posedSeq: posing!.seq, assistance: "prompted-content", supportSeq: support!.seq });
    expect(w.of("uptake").filter((u) => u.supportSeq === support!.seq)).toMatchObject([{ outcome: "taken" }]);
    expect(w.engine.ladder().open).toBeNull();
    // The idea state has the answer under the statement's node.
    expect(w.engine.state()!.ideas!["MC-W-gravity"]).toEqual({
      status: "observed",
      items: [{ seq: answer.seq, page: "a2p5", assistance: "prompted-content", kind: "response", polarity: "prediction", statementId: "ST-W-012" }],
    });
  });

  it("nothing is posed before the first completed run, nor while a run is open", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(10 * 60_000);
    expect(w.of("statement")).toEqual([]);
    // A long run: nothing while it is open.
    w.ev("SimulationStarted", startPayload(MOUNTAINS));
    await w.clock.advance(10 * 60_000);
    expect(w.of("statement")).toEqual([]);
    w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    await untilPosed(w);
    expect(w.posings().map((p) => p.statementId)).toEqual(["ST-W-012"]);
    // A run started after the posing: no second posing during it or after it.
    await run(w, 5 * 60_000);
    await w.clock.advance(10 * 60_000);
    expect(w.posings()).toHaveLength(1);
  });

  it("at most one per page visit; the next visit sets the knowledge statement beside the rival (compare)", async () => {
    const a = load();
    sparks(a);
    await a.clock.advance(1_000);
    await run(a);
    await untilPosed(a);
    await a.clock.advance(5 * 60_000);
    await run(a);
    await a.clock.advance(10 * 60_000);
    expect(a.posings().map((p) => p.statementId)).toEqual(["ST-W-012"]);
    a.engine.dispose();

    // The page entered again (a reload): a new visit over the same record.
    const b = load("a2p5", { store: a.store, clock: a.clock });
    // Plan 020, WF2: nothing at the entry; the row waits for a run completed on this visit.
    await b.clock.advance(10 * 60_000);
    expect(b.posings().map((p) => p.statementId)).toEqual(["ST-W-012"]);
    await run(b);
    await untilPosed({ ...b, posings: () => b.posings().slice(1) });
    expect(b.posings().map((p) => p.statementId)).toEqual(["ST-W-012", "ST-W-011"]);
    expect(b.ideaSupports().map((s) => [s.intent, s.target])).toEqual([
      ["rival", "ST-W-012"],
      ["compare", "ST-W-011"],
    ]);
    expect(b.posings()[1]!.supportSeq).toBe(b.ideaSupports()[1]!.seq);
  });

  it("waits out the quiet interval after the episode before it", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await untilPosed(w);
    const support = w.ideaSupports()[0]!;
    const ended = w.of("uptake").filter((u) => u.seq < support.seq).map((u) => u.at);
    expect(ended.length).toBeGreaterThan(0);
    expect(support.at - Math.max(...ended)).toBeGreaterThanOrEqual(QUIET);
  });

  it("inside the budget: with the page's interventions spent nothing is posed, and no refusal names an idea", async () => {
    const w = load("a2p5", undefined, { ladder: { budget: { maxInterventionsPerPageVisit: 1 } } });
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await w.clock.advance(10 * 60_000);
    expect(w.of("support").filter((s) => s.intent === "predict").length).toBeGreaterThan(0);
    expect(w.of("statement")).toEqual([]);
    expect(w.ideaSupports()).toEqual([]);
    expect(w.of("intent-refused").filter((e) => e.target.startsWith("ST-"))).toEqual([]);
  });

  it("an idea episode does not reach the external snapshot, which still meets its schema", async () => {
    const w = load();
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await untilPosed(w);
    expect(w.engine.ladder().open).toMatchObject({ target: "ST-W-012" });
    const ext = createExternal({ record: w.record, engine: w.engine, dispatch: () => ({ accepted: Promise.resolve({ ok: true, seq: 0 }), completed: Promise.resolve({ ok: true, seq: 0 }) }) as never, now: w.clock.now });
    const snap = ext.snapshot();
    expect(snap.openEpisode).toBeNull();
    expect(snap.recentDecisions.some((d) => (d.target ?? "").startsWith("ST-"))).toBe(false);
    expect(JSON.stringify(snap)).not.toContain("ST-W-012");
    expect("ideas" in snap.state!).toBe(false);
    expect(checkSchema(schema, snap)).toEqual([]);
  });

  it("with NO statement table (every existing caller): no posing, no idea support, no `ideas`, and the same record as before", async () => {
    const story = async (w: World) => {
      sparks(w);
      await w.clock.advance(1_000);
      await run(w);
      await w.clock.advance(10 * 60_000);
      return w.record.entries();
    };
    const without = await story(load("a2p5", undefined, { statements: undefined }));
    expect(without.filter((e) => e.kind === "statement")).toEqual([]);
    expect(without.filter((e) => e.kind === "support" && e.target.startsWith("ST-"))).toEqual([]);
    const w = load("a2p5", undefined, { statements: undefined });
    await story(w);
    expect("ideas" in w.engine.state()!).toBe(false);
    // With the table, the record up to the posing's support is the same entries.
    const withTable = await story(load());
    const cut = withTable.findIndex((e) => e.kind === "support" && e.target.startsWith("ST-"));
    expect(cut).toBeGreaterThan(0);
    expect(withTable.slice(0, cut)).toEqual(without.slice(0, cut));
  });

  it("model mode (the built-in policy off): nothing is posed", async () => {
    const w = load("a2p5", undefined, { policy: false });
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await w.clock.advance(10 * 60_000);
    expect(w.of("statement")).toEqual([]);
    expect(w.of("support")).toEqual([]);
  });

  // Changed by plan 007 amendment 18: this test expected ST-W-005 (the confounded-comparison statement,
  // raised by the set-up). ST-W-005 is a procedure statement and no wish to test was signalled, so the
  // set-up brings on ST-W-003; the shown-by item is still recorded.
  it("on the drought page, a confounded set-up with no wish to test poses no procedure statement; its shown-by item is still recorded", async () => {
    const w = load("a2p3");
    sparks(w);
    await w.clock.advance(1_000);
    w.ev("SimulationStarted", startPayload({ zones: [["Plains", "Shrub", "Mild Drought"], ["Foothills", "Shrub", "Medium Drought"]], sparks: [SPARK_A, SPARK_B] }));
    await w.clock.advance(60_000);
    w.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    await untilPosed(w, 20 * 60_000);
    expect(w.posings().map((p) => p.statementId)).toEqual(["ST-W-003"]);
    const items = w.engine.state()!.ideas!["MC-X-confounded-comparison"];
    expect(items).toMatchObject({ status: "observed", items: [{ kind: "shown-by", polarity: "neither", page: "a2p3" }] });
  });
});


// Plan 019, unit F4b (docs/completion/019-F4b.md; the owner's engine ruling of 2026-12-07, plan 019 section 7):
// `statementPosing: "external"` keeps the policy on for every move but its statement row, which yields to an outside
// chooser (`engine.startStatement`). The same story as above on a2p5 (sparks, one completed run, then time).
describe("statementPosing (plan 019, F4b): the policy yields only its statement posings", () => {
  const story = async (w: World, ms = 10 * 60_000) => {
    sparks(w);
    await w.clock.advance(1_000);
    await run(w);
    await w.clock.advance(ms);
    return w.record.entries();
  };
  const notIdea = (e: EvidenceEntry) => !(e.kind === "support" && e.target.startsWith("ST-"));

  it('"external": the same prompts and hints as the default up to the row\'s posing; the row poses nothing; an outside start still poses', async () => {
    const before = await story(load());
    const cut = before.findIndex((e) => e.kind === "support" && e.target.startsWith("ST-"));
    expect(cut).toBeGreaterThan(0);
    // The default policy issued ladder moves (prompts, hints) before its statement posing, on this same story.
    const promptsBefore = before.slice(0, cut).filter((e): e is SupportEntry => e.kind === "support" && e.source === "rules" && e.ladderRung >= 1);
    expect(promptsBefore.length).toBeGreaterThan(0);

    const w = load("a2p5", undefined, { statementPosing: "external" });
    const after = await story(w);
    // Up to the point where the default posed, the record is entry for entry the same: the policy's other moves act.
    expect(after.slice(0, cut)).toEqual(before.slice(0, cut));
    expect(after.slice(0, cut).filter((e) => e.kind === "support" && e.source === "rules" && e.ladderRung >= 1)).toEqual(promptsBefore);
    // ...and it poses no statement of its own, in ten minutes.
    expect(w.posings()).toEqual([]);
    expect(w.ideaSupports()).toEqual([]);
    expect(after.every(notIdea)).toBe(true);
    // The statement table still feeds the state, and an outside chooser's start poses through the row's own checks.
    expect(w.engine.state()!.ideas).toBeDefined();
    const r = w.engine.startStatement("ST-W-012", "rival", { source: "rules" });
    expect(r).toMatchObject({ ok: true, rung: 6 });
    expect(w.posings().map((p) => p.statementId)).toEqual(["ST-W-012"]);
    expect(w.ideaSupports()).toMatchObject([{ target: "ST-W-012", source: "rules", ladderRung: 6 }]);
  });

  it('without the option, or with "policy", the engine is exactly as before: the same record, the row\'s posing included', async () => {
    const none = await story(load());
    const policy = await story(load("a2p5", undefined, { statementPosing: "policy" }));
    expect(policy).toEqual(none);
    expect(none.some((e) => e.kind === "statement" && e.response === null && e.statementId === "ST-W-012")).toBe(true);
  });

  it('with the policy off (model=) the option changes nothing: no support, no posing', async () => {
    const off = await story(load("a2p5", undefined, { policy: false }));
    const offExternal = await story(load("a2p5", undefined, { policy: false, statementPosing: "external" }));
    expect(offExternal).toEqual(off);
    expect(off.filter((e) => e.kind === "support" || e.kind === "statement")).toEqual([]);
  });
});

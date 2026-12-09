// @vitest-environment jsdom
// Plan 020, unit WF1 (docs/completion/020-WF1.md): the wildfire fixes in the assembled engine — the harness of
// statements.engine.test.ts (the REAL record, facts, state, policy, ladder and statement card; a fake dispatcher and
// clock), copied as that file's own is. The wind page (a2p4) is no longer silent, and every decision the engine acts
// on, the statement row's included, is in `engine.trace()` with its reason.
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
import { acrossRunWordsFor } from "../features/engine-words";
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


const windRun = async (w: World, mph: number, result = [FLAT_1, FLAT_2]) => {
  w.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B], mph }));
  await w.clock.advance(60_000);
  w.ev("SimulationEnded", endPayload(result));
};

describe("plan 020 WF1: the wind page (a2p4) in the engine", () => {
  // Plan 020, WF2: ST-W-010 is now posed first on a2p4 (the page's order, policy/causal.ts STATEMENT_PAGE_ORDER); was ST-W-008.
  it("is active; on the intended path (wind 0, then 20 mph) it predicts, poses ST-W-010 after run 1, and points at the graph after run 2", async () => {
    const w = load("a2p4");
    expect(w.engine.status()).toMatchObject({ page: "a2p4", active: true, note: "the causal policy is active on this page" });
    sparks(w);
    await w.clock.advance(DEBOUNCE + 1_000);
    // Row 1 (predict) on the first spark.
    expect(w.engine.trace().map((t) => [t.row, t.intent, t.result])).toEqual([[1, "predict", "started"]]);
    await windRun(w, 0);
    await untilPosed(w);
    expect(w.posings().map((p) => p.statementId)).toEqual(["ST-W-010"]);
    expect(w.ideaSupports()[0]).toMatchObject({ intent: "rival", target: "ST-W-010", decisionKey: `statement:${w.of("rung")[0]!.seq}` });
    // The student answers the card, then runs at 20 mph (the same sparks).
    w.region.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')?.click();
    await w.clock.advance(QUIET + 1_000);
    sparks(w);
    await windRun(w, 20, [RESULTS.WINDY, RESULTS.WINDY]);
    await w.clock.advance(QUIET + DEBOUNCE + 1_000);
    expect(w.engine.facts()!.runs[1]!.fairTest).toMatchObject({ target: "wind-speed", fair: true });
    const graph = w.engine.trace().find((t) => t.row === 4);
    expect(graph).toMatchObject({ intent: "notice", target: "graph-tab", result: "started" });
    expect(graph!.why).toContain("up to 5");
    // Rows 2 and 3 never acted on this page.
    expect(w.engine.trace().some((t) => t.row === 2 || t.row === 3)).toBe(false);
  });
});

// Plan 020, unit AP2 (added; docs/completion/020-AP2.md): the same path with the approved W-EN-W words given, as
// features/engine.ts gives them (acrossRunWordsFor): row 4 climbs to rung 6 on a2p4, with D3 as its words.
describe("plan 020 AP2: the wind page with the approved across-run words", () => {
  it("on the intended path, row 4 points at the graph after run 2 up to rung 6, its ask D3", async () => {
    const w = load("a2p4", undefined, { acrossRunWords: acrossRunWordsFor("?engine=causal") });
    sparks(w);
    await w.clock.advance(DEBOUNCE + 1_000);
    await windRun(w, 0);
    await untilPosed(w);
    w.region.querySelector<HTMLButtonElement>('[data-testid="statement-agree"]')?.click();
    await w.clock.advance(QUIET + 1_000);
    sparks(w);
    await windRun(w, 20, [RESULTS.WINDY, RESULTS.WINDY]);
    await w.clock.advance(QUIET + DEBOUNCE + 1_000);
    const graph = w.engine.trace().find((t) => t.row === 4);
    expect(graph).toMatchObject({ intent: "notice", target: "graph-tab", result: "started" });
    expect(graph!.why).toContain("up to 6");
    expect(w.engine.trace().some((t) => t.row === 2 || t.row === 3)).toBe(false);
  });
});

describe("plan 020 WF1: a continuing student's entry to a2p5 is traced", () => {
  // Plan 020, WF2: changed. Nothing is posed at the entry now; the posing waits for a run on a2p5 and is still keyed by
  // the visit's rung entry, its reason naming both runs.
  it("nothing is posed at the entry; after a run on a2p5 the posing is in the trace, keyed by the visit's rung entry, naming the run on a2p3 and the run here", async () => {
    const a = load("a2p3");
    sparks(a);
    await a.clock.advance(1_000);
    a.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    await a.clock.advance(60_000);
    const end = a.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    a.engine.dispose();
    // The next page, the same record (a continuing student: Concord's next page).
    const b = load("a2p5", { store: a.store, clock: a.clock });
    const entry = b.of("rung").at(-1)!;
    await b.clock.advance(QUIET + DEBOUNCE + 1_000);
    await untilPosed(b);
    expect(b.posings().filter((p) => p.rung === "a2p5")).toEqual([]);
    expect(b.engine.trace().some((x) => x.row === "statement")).toBe(false);
    sparks(b);
    await b.clock.advance(1_000);
    b.ev("SimulationStarted", startPayload({ sparks: [SPARK_A, SPARK_B] }));
    await b.clock.advance(60_000);
    const here = b.ev("SimulationEnded", endPayload([FLAT_1, FLAT_2]));
    await untilPosed(b);
    const posing = b.posings().find((p) => p.rung === "a2p5")!;
    expect(posing.statementId).toBe("ST-W-012");
    const t = b.engine.trace().find((x) => x.row === "statement")!;
    expect(t).toMatchObject({ page: "a2p5", key: `statement:${entry.seq}`, intent: "rival", target: "ST-W-012", triggerSeq: entry.seq, result: "started" });
    expect(t.why).toContain(`first completed run ended at seq ${end.seq} on a2p3`);
    expect(t.why).toContain(`a run was completed on this page during this visit (seq ${here.seq}`);
    expect(b.ideaSupports().find((s) => s.rung === "a2p5")).toMatchObject({ decisionKey: t.key });
    // The trace is plain data.
    expect(JSON.parse(JSON.stringify(b.engine.trace()))).toEqual(b.engine.trace());
  });
});

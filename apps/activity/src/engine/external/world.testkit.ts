// Test support for external/*.test.ts (not shipped, never imported by code
// that is): the REAL record, facts, state and ladder, the engine around them,
// and the external interface, with a fake clock and a FAKE dispatcher that
// keeps the real dispatcher's contract — it validates with actions/validate,
// checks actions/permissions for the request's source, and writes one record
// entry per request (`action-dispatched` or `action-rejected`).
import { afterAll, beforeAll, expect } from "vitest";
import { DEFAULT_PERMISSIONS, type Action, type ActionRequest, type EvidenceEntry, type StudentEventEntry, type SupportEntry } from "@hazbot/contracts";
import { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload, type ZoneResult } from "../../../../../fixtures/wildfire-model/engine/generate";
import { checkPermission } from "../../actions/permissions";
import { validateAction } from "../../actions/validate";
import { createRecord, type AssistHook, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore, type EvidenceStore } from "../../evidence/store";
import { createEngine, type Engine, type EngineOptions } from "../index";
import type { LadderDispatchHandle, LadderDispatchOutcome } from "../ladder/index";
import { findStatement, posingDraft } from "../../features/statement";
import { WILDFIRE_STATEMENT_POLICY } from "../policy/causal";
import { createExternal, type External, type ExternalOptions } from "./propose";

export { DEFAULT_ZONE, RESULTS, SPARK_A, SPARK_B, endPayload, startPayload };
export const MEDIUM_ZONE: readonly [string, string, string] = ["Plains", "Shrub", "Medium Drought"];
export const DEFAULTS = { sparks: [SPARK_A, SPARK_B] };
export const FAIR = { zones: [DEFAULT_ZONE, MEDIUM_ZONE], sparks: [SPARK_A, SPARK_B] };

const flush = () => new Promise<void>((r) => setImmediate(r));

export function fakeClock(start = 1_795_154_100_000) {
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
export type FakeClock = ReturnType<typeof fakeClock>;

export interface World {
  store: EvidenceStore;
  record: EvidenceRecord;
  engine: Engine;
  external: External;
  clock: FakeClock;
  requests: ActionRequest[];
  actions(): Action[];
  ev(name: string, data?: unknown): StudentEventEntry;
  of<K extends EvidenceEntry["kind"]>(k: K): Extract<EvidenceEntry, { kind: K }>[];
  supports(target?: string): SupportEntry[];
  card: ({ question: string } | { sentence: string } | null)[];
}

// `statements` (plan 009, unit M1): the engine and the external are given the
// generated statement table, as features/engine.ts gives them, and the page
// poses a statement as T3's card records it (features/statement.ts
// `posingDraft`, the card's own entry, without the DOM).
export function load(
  opts: {
    page?: string;
    policy?: boolean;
    shared?: { store: EvidenceStore; clock: FakeClock };
    extra?: Partial<EngineOptions>;
    statements?: boolean;
    // Plan 012, unit G11: the external is given the claim table.
    claims?: ExternalOptions["claims"];
  } = {},
): World {
  const page = opts.page ?? "a2p3";
  const clock = opts.shared?.clock ?? fakeClock();
  const store = opts.shared?.store ?? createMemoryStore();
  let assist: AssistHook | null = null;
  const record = createRecord({
    store,
    now: clock.now,
    sessionId: "test",
    assist: (s) => assist?.(s) ?? { assistance: "unaided", supportSeq: null },
  });
  record.setRung(page);

  const requests: ActionRequest[] = [];
  const card: World["card"] = [];
  let graphOpen = false;
  const ev = (name: string, data?: unknown) => {
    if (name === "ChartTabShown") graphOpen = true;
    if (name === "ChartTabHidden") graphOpen = false;
    return record.appendStreamEvent({ name, data, at: clock.now() }) as StudentEventEntry;
  };
  // The dispatcher's contract, faked: validate, check permission for the
  // request's source, one record entry per request, at once.
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    const v = validateAction(request.action);
    let outcome: LadderDispatchOutcome;
    if (!v.ok) {
      const e = record.append({ kind: "action-rejected", source: request.source, action: request.action, code: v.code, reason: v.reason });
      outcome = { ok: false, code: v.code, reason: v.reason, seq: e.seq };
    } else {
      const p = checkPermission(request.source, v.value, DEFAULT_PERMISSIONS);
      if (!p.ok) {
        const e = record.append({ kind: "action-rejected", source: request.source, action: request.action, code: p.code, reason: p.reason });
        outcome = { ok: false, code: p.code, reason: p.reason, seq: e.seq };
      } else {
        requests.push(request);
        const e = record.append({ kind: "action-dispatched", source: request.source, action: v.value });
        if (v.value.type === "openGraph" && !graphOpen) {
          record.expectEcho("ChartTabShown", e.seq, 3000);
          clock.schedule(() => void ev("ChartTabShown"), 50);
        }
        outcome = { ok: true, seq: e.seq };
      }
    }
    const p = Promise.resolve(outcome);
    return { accepted: p, completed: p };
  };

  const engine = createEngine({
    record,
    dispatch,
    now: clock.now,
    schedule: clock.schedule,
    ui: {
      showQuestion: (q) => card.push({ question: q.text }),
      hideQuestion: () => card.push(null),
      showSentence: (sentence) => card.push({ sentence }),
      hideSentence: () => card.push(null),
      ...(opts.statements
        ? {
            poseStatement: (id: string, supportSeq: number) => {
              const row = findStatement(id);
              if (!row) return false;
              record.append(posingDraft(row, supportSeq));
              return true;
            },
          }
        : {}),
    },
    places: { thinkingBox: { kind: "surface", id: "thinking" } },
    policy: opts.policy,
    ...(opts.statements ? { statements: WILDFIRE_STATEMENT_POLICY } : {}),
    ...opts.extra,
  });
  assist = (s) => engine.assist(s);
  const external = createExternal({
    record,
    engine,
    dispatch,
    now: clock.now,
    ...(opts.statements ? { statements: WILDFIRE_STATEMENT_POLICY } : {}),
    ...(opts.claims ? { claims: opts.claims } : {}),
  });

  const of = <K extends EvidenceEntry["kind"]>(k: K) =>
    record.entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === k);
  return {
    store,
    record,
    engine,
    external,
    clock,
    requests,
    actions: () => requests.map((r) => r.action),
    ev,
    of,
    supports: (target) => of("support").filter((s) => target === undefined || s.target === target),
    card,
  };
}

export const sparks = (w: World) => {
  for (const s of [SPARK_A, SPARK_B]) {
    w.ev("SparkButtonClicked");
    w.ev("SparkPlaced", { x: s.x, y: s.y, elevation: 600 });
  }
};

// A run from Start to burn-out, `ms` of clock time long.
export async function runFor(w: World, start: Parameters<typeof startPayload>[0], result: readonly ZoneResult[], ms = 60_000) {
  w.ev("SimulationStarted", startPayload(start));
  await w.clock.advance(ms);
  w.ev("SimulationEnded", endPayload(result));
}

// The suite makes no network request: `fetch` is stubbed to throw, and each
// file asserts it was never called. Call once at the top of a test file.
export function guardNetwork() {
  const original = globalThis.fetch;
  const calls: unknown[][] = [];
  beforeAll(() => {
    globalThis.fetch = ((...args: unknown[]) => {
      calls.push(args);
      throw new Error("the external suite must not use the network");
    }) as typeof fetch;
  });
  afterAll(() => {
    globalThis.fetch = original;
    expect(calls, "fetch was called").toEqual([]);
  });
}

// Two zones that burned a little, the same.
export const FLAT_1_RESULT: readonly ZoneResult[] = [RESULTS.FLAT_1, RESULTS.FLAT_2];

// @vitest-environment jsdom
// Plan 018, unit RR1: saved runs, the shelf and the replay viewer on one common
// architecture (features/run-record.ts), flood first. The member each adapter
// declares; that saved-runs.ts and replay.ts import nothing of any one
// simulation; flood's run phase; flood's member (K12, the piece, the digest);
// and the shelf mounted on a flood simulation against a real record, a fake host
// and a fake run hook. Wildfire's behaviour is pinned, unedited, by
// saved-runs.test.ts, replay.test.ts and replay-viewer.test.ts; the browser
// path by e2e/flood-saved-runs.spec.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { EvidenceEntry, SavedEntry, SimPage, SimRunPhase } from "@hazbot/contracts";
import { bridgeParts, type CaptureResult } from "@hazbot/sim-host";
import { FLOOD_CELL_VALUES, FLOOD_RUN_HOOK_FORMAT, type FloodModelState, type FloodRunRead } from "@hazbot/sim-host/sims/flooding-model";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryContent } from "../evidence/content";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { NOT_REPRODUCIBLE, phaseFromRecord, shelf } from "../evidence/saved";
import { labRunRecord } from "../sims/lab/run-record";
import type { EvidenceStore } from "../evidence/store";
import { FLOOD_PAGES, floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle, floodRunPhases } from "../sims/flooding-model/run-lifecycle";
import { floodDigestOf, floodRunRecord, isFloodReplayPiece } from "../sims/flooding-model/run-record";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { wildfireRunRecord } from "../sims/wildfire-model/run-record";
import type { FeatureContext } from "../main";
import { SAVED_RUNS_WORDS, cardModel, mountSavedRuns, replayPieceOf, type CapturePort, type RunPort } from "./saved-runs";
import { REPLAY_WORDS, replayOffer } from "./replay";
import { runLifecycleOf, runRecordOf } from "./run-record";

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---- a flood run as patch 0002 gives it --------------------------------------------------

const STARTED = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };
const stateAt = (ticks: number, bump = 0): FloodModelState => ({
  format: FLOOD_RUN_HOOK_FORMAT,
  time: ticks * 10,
  gridWidth: 2,
  gridHeight: 2,
  cells: Float64Array.from({ length: 4 * FLOOD_CELL_VALUES }, (_, i) => i * 0.25 + ticks + bump),
  waterSaturationIncrement: 0.0075,
  rainIntensity: 2,
  rainDurationInDays: 3,
  initialRiverStage: 0.5,
});
const floodRead = (ticks: number, o: { started?: Record<string, unknown>; startHash?: string } = {}): FloodRunRead => ({
  format: FLOOD_RUN_HOOK_FORMAT,
  config: { gridWidth: 2, timeStep: 5, speedMult: 2, modelTimeToHours: 0.05, preset: "past", timePeriod: "past" },
  timePeriod: "past",
  rainIntensity: 2,
  rainDurationInDays: 3,
  initialRiverStage: 0.5,
  levees: [],
  started: o.started ?? STARTED,
  startTime: 0,
  startHash: o.startHash ?? "00112233445566ff",
  ticks,
  times: Array.from({ length: ticks }, (_, i) => (i + 1) * 10),
  water: Array.from({ length: ticks }, (_, i) => i * 0.5),
  inputs: ticks > 2 ? [{ kind: "pause", tick: 2 }, { kind: "resume", tick: 2 }] : [],
  endedByRestart: false,
  state: stateAt(ticks),
});
const PARAMS = "permeabilityValues=[0.001,0.002,0.0008]&maxLevees=0&tabs=[maps,graph]&preset=past";
const BUILD = "index.70daa34128dc1bb8da68.js";
const UA = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36";

// ---- the architecture ------------------------------------------------------------------------

describe("one member per simulation, declared by its adapter", () => {
  it("wildfire and flood declare one; the bridge checks both; with no simulation given the default is wildfire's", () => {
    expect(wildfireAdapter.runRecord).toBe(wildfireRunRecord);
    expect(floodAdapter.runRecord).toBe(floodRunRecord);
    expect(floodAdapter.runPhase).toBe(floodRunPhases);
    expect(() => bridgeParts(wildfireAdapter)).not.toThrow();
    expect(() => bridgeParts(floodAdapter)).not.toThrow();
    expect(runRecordOf()).toBe(wildfireRunRecord);
    expect(runRecordOf({ key: "flooding-model" })).toBe(floodRunRecord);
    expect(runRecordOf(floodAdapter)).toBe(floodRunRecord);
    expect(runLifecycleOf({ key: "flooding-model" })).toBe(floodRunLifecycle);
    // Plan 016, unit L6 (named by the orchestrator, 2026-12-07): the Lab has its run-record member (was: toBeNull()).
    expect(runRecordOf({ key: "lab" })).toBe(labRunRecord);
  });

  it("saved-runs.ts and replay.ts import nothing of any one simulation", () => {
    const specifiersOf = (source: string): string[] => [...source.matchAll(/^import\s+(?!type\b)[^;]*?\bfrom\s*["']([^"']+)["']/gms)].map((m) => m[1]!);
    for (const f of ["saved-runs.ts", "replay.ts", "run-record.ts", "../evidence/run-record.ts", "../evidence/run-card.ts"]) {
      const source = readFileSync(path.join(HERE, f), "utf8");
      const specifiers = [...source.matchAll(/\bfrom\s*["']([^"']+)["']/g)].map((m) => m[1]!);
      expect(specifiers.filter((s) => /sims\/(wildfire-model|flooding-model|lab|connected-bio-spaces)/.test(s)), f).toEqual([]);
      if (!f.endsWith("run-record.ts")) expect(source, f).not.toMatch(/(?<![.\w])(packRun|unpackRun|replayQuery|wildfireRunData|deriveRuns)\(/);
    }
    // The members import nothing under features/ (actions/import-graph.test.ts forbids it for all of sims/) and not the registry: no import cycle.
    for (const f of ["../sims/wildfire-model/run-record.ts", "../sims/flooding-model/run-record.ts"]) {
      const imported = specifiersOf(readFileSync(path.join(HERE, f), "utf8"));
      expect(imported.filter((s) => /features\/|sims\/index$/.test(s)), f).toEqual([]);
    }
  });
});

// ---- flood's run phase -------------------------------------------------------------------------

describe("flood's run phase (plan 005 V1's, over flood's run tracker)", () => {
  it("running, paused, running again, ended by itself; a Start after the natural end is no new run; Restart keeps the window", () => {
    const p = floodRunPhases.create();
    expect(p.observe("SimulationStarted", STARTED, 3).phase).toBe("running");
    expect(p.observe("SimulationStopped", {}, 4)).toMatchObject({ phase: "paused", startedSeq: 3, pausedSeq: 4 });
    expect(p.observe("SimulationStopped", {}, 5)).toMatchObject({ phase: "paused", pausedSeq: 4 });
    expect(p.observe("SimulationStarted", STARTED, 6)).toMatchObject({ phase: "running", startedSeq: 3, pausedSeq: null });
    expect(p.observe("SimulationEnded", { reason: "ByItself" }, 7)).toMatchObject({ phase: "ended", ended: "completed", saveable: { startedSeq: 3, endedSeq: 7 } });
    expect(p.observe("SimulationStarted", STARTED, 8)).toMatchObject({ phase: "ended", startedSeq: 3 });
    expect(p.observe("SimulationEnded", { reason: "SimulationRestarted" }, 9)).toMatchObject({ phase: "ended" });
    expect(p.observe("SimulationRestarted", {}, 10)).toMatchObject({ phase: "idle", saveable: { startedSeq: 3 } });
    expect(p.observe("SimulationStarted", STARTED, 11)).toMatchObject({ phase: "running", startedSeq: 11, saveable: { startedSeq: 11 } });
    expect(p.pageChanged()).toMatchObject({ phase: "idle", saveable: null });
  });

  it("a page load ends the window; the tracker abandons a run open at the load", () => {
    const p = floodRunPhases.create();
    p.observe("SimulationStarted", STARTED, 3);
    expect(p.newSession()).toMatchObject({ phase: "idle", saveable: null });
    // The run open at the load was abandoned: the next Start opens a new run.
    expect(p.observe("SimulationStarted", STARTED, 9)).toMatchObject({ phase: "running", startedSeq: 9 });
  });
});

// ---- flood's member ----------------------------------------------------------------------------

describe("flood's member: K12, the piece, the digest", () => {
  it("a full read is reproducible; its piece holds the packed record and plan 005's common fields, not the state", async () => {
    const run = floodRead(6);
    const { piece, status } = await replayPieceOf({ ok: true, run }, STARTED, PARAMS, BUILD, UA, floodRunRecord);
    expect(status).toEqual({ reproducible: true, reason: null });
    expect(piece).toMatchObject({ pieceFormat: 1, format: 1, ticks: 6, params: PARAMS, build: BUILD, engine: { family: "chromium", major: 131 }, levees: [], timePeriod: "past" });
    expect(piece!.digest).toBe(await floodDigestOf(run.state));
    expect("state" in piece!).toBe(false);
    expect(isFloodReplayPiece(piece)).toBe(true);
    const unpacked = floodRunRecord.unpack(piece!)!;
    const { state: _s, ...record } = run;
    expect(unpacked).toEqual(record);
    expect(floodRunRecord.replayQuery(PARAMS, piece!)).toBe(PARAMS);
    // Hours per tick from the record's configuration: 10 model units x 0.05 h = 30 min.
    expect(floodRunRecord.tickMinutes(unpacked).slice(0, 3)).toEqual([0, 30, 60]);
    expect(floodRunRecord.sameRecord(record, unpacked)).toBe(true);
    expect(floodRunRecord.sameRecord({ ...record, water: [9, ...record.water.slice(1)] }, unpacked)).toBe(false);
    // Wildfire's member does not take a flood piece, nor flood's a wildfire one.
    expect(wildfireRunRecord.isPiece(piece)).toBe(false);
  });

  it("says plan 005's first reason that applies, and writes no piece", async () => {
    const reason = async (read: Parameters<typeof replayPieceOf>[0] | { ok: true; run: unknown }, started: unknown = STARTED, params: string | null = PARAMS, build: string | null = BUILD) => {
      const r = await replayPieceOf(read as never, started, params, build, UA, floodRunRecord);
      expect(r.piece).toBeNull();
      return r.status.reason;
    };
    expect(await reason(null)).toBe(NOT_REPRODUCIBLE.noHook);
    expect(await reason({ ok: false, reason: "no-run-hook" })).toBe(NOT_REPRODUCIBLE.noHook);
    expect(await reason({ ok: true, run: null })).toBe(NOT_REPRODUCIBLE.noRecord);
    // Another run's settings at Start: the record is of another run.
    expect(await reason({ ok: true, run: floodRead(4) }, { ...STARTED, rainIntensity: "light" })).toBe(NOT_REPRODUCIBLE.otherRun);
    expect(await reason({ ok: true, run: { ...floodRead(4), water: [1, 2] } })).toBe(NOT_REPRODUCIBLE.steps);
    expect(await reason({ ok: true, run: { ...floodRead(4), inputs: [{ kind: "levee", tick: 5, segment: 1 }] } })).toBe(NOT_REPRODUCIBLE.inputs);
    expect(await reason({ ok: true, run: floodRead(4) }, STARTED, null)).toBe(NOT_REPRODUCIBLE.params);
    expect(await reason({ ok: true, run: floodRead(4) }, STARTED, PARAMS, null)).toBe(NOT_REPRODUCIBLE.build);
    expect(await reason({ ok: true, run: { ...floodRead(4), state: { ...stateAt(4), cells: new Float64Array(3) } } })).toBe(NOT_REPRODUCIBLE.state);
  });

  it("the digest is SHA-256 over the state's bytes: the same state gives the same digest; any one cell value changes it", async () => {
    const a = await floodDigestOf(stateAt(5));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await floodDigestOf(stateAt(5))).toBe(a);
    const changed = stateAt(5);
    changed.cells[7] = changed.cells[7]! + 1e-12;
    expect(await floodDigestOf(changed)).not.toBe(a);
    expect(await floodDigestOf({ ...stateAt(5), waterSaturationIncrement: 0.005 })).not.toBe(a);
  });

  it("a read later continues a piece only when it is the same run (start hash, Start data, configuration)", async () => {
    const was = (await replayPieceOf({ ok: true, run: floodRead(3) }, STARTED, PARAMS, BUILD, UA, floodRunRecord)).piece!;
    const next = (await replayPieceOf({ ok: true, run: floodRead(8) }, STARTED, PARAMS, BUILD, UA, floodRunRecord)).piece!;
    const other = (await replayPieceOf({ ok: true, run: floodRead(8, { startHash: "ffffffffffffffff" }) }, STARTED, PARAMS, BUILD, UA, floodRunRecord)).piece!;
    expect(floodRunRecord.continues(was, next)).toBe(true);
    expect(floodRunRecord.continues(was, other)).toBe(false);
  });

  it("Replay is offered on a flood piece of this build, by flood's member", async () => {
    const piece = (await replayPieceOf({ ok: true, run: floodRead(3) }, STARTED, PARAMS, BUILD, UA, floodRunRecord)).piece!;
    const saved = { reproducible: true, reason: null } as const;
    expect(replayOffer({ saved, piece, build: BUILD, running: false, member: floodRunRecord })).toEqual({ shown: true, enabled: true, why: null });
    expect(replayOffer({ saved, piece, build: "index.0000000000000000.js", running: false, member: floodRunRecord })).toEqual({ shown: false, why: REPLAY_WORDS.otherBuild });
    expect(replayOffer({ saved, piece, build: BUILD, running: false, member: wildfireRunRecord })).toEqual({ shown: false, why: REPLAY_WORDS.noRecord });
  });
});

// ---- mounted on a flood simulation ---------------------------------------------------------------

function persistedStore(): EvidenceStore {
  const entries: EvidenceEntry[] = [];
  return { persisted: true, load: () => [], append: (e) => void entries.push(e) };
}
let clock = 1_000;
let record: EvidenceRecord;
const ev = (name: string, data: unknown = {}) => record.appendStreamEvent({ name, data, at: clock })!;
const settle = async (): Promise<void> => {
  for (let i = 0; i < 8; i++) await new Promise((r) => setTimeout(r, 0));
};
const q = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement;
const SIM = { ...floodAdapter, pages: { list: FLOOD_PAGES as readonly SimPage[], query: floodAdapter.pages.query } };

beforeEach(() => {
  document.body.replaceChildren();
  clock = 1_000;
  record = createRecord({ store: persistedStore(), now: () => (clock += 1000), sessionId: "s1" });
  record.setRung("a2p1");
});

function mountFlood(read: () => ReturnType<RunPort["read"]>) {
  const root = document.createElement("main");
  document.body.append(root);
  const frame = document.createElement("iframe");
  frame.setAttribute("src", `/sim/flooding-model/index.html?${PARAMS}`);
  const host = { subscribeState: () => () => undefined, subscribeHello: () => () => undefined };
  const capture: CapturePort = { register: () => true, take: async (): Promise<CaptureResult> => ({ ok: true, picture: "data:image/jpeg;base64,F", width: 480, height: 318, differing: 0.6 }) };
  const debug: Record<string, any> = {};
  const run: RunPort = { read, modelState: () => null, build: () => BUILD, replayer: () => null };
  const ctx = { sim: SIM, surface: { root, thinking: root }, frame, host, debug } as unknown as FeatureContext;
  const content = createMemoryContent("flooding-model");
  const feature = mountSavedRuns(ctx, record, capture, { content, run });
  return { feature, content, debug };
}

describe("mounted on flood: save, the shelf's card, Replay offered", () => {
  it("saves a paused run reproducible with flood's piece; its card has plan 005's words and no setup or outcome line; Restart completes the piece", async () => {
    let live = floodRead(4);
    const m = mountFlood(() => ({ ok: true, run: live }));
    expect(m.feature).not.toBeNull();
    expect(q("saved-runs")).not.toBeNull();
    const start = ev("SimulationStarted", STARTED);
    ev("SimulationStopped", { outcome: { floodAreaAcres: 12 } });
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    const item = `run:s1:${start.seq}`;
    const saved = record.entries().find((e): e is SavedEntry => e.kind === "saved" && e.item === item)!;
    expect(saved).toMatchObject({ reproducible: true, reason: null, pieces: ["picture", "replay"], page: "a2p1" });
    expect((await m.content.get(item, "replay"))!.value).toMatchObject({ ticks: 4, format: 1 });
    const cards = m.debug.savedRuns.cards() as ReturnType<typeof cardModel>[];
    expect(cards).toHaveLength(1);
    // Plan 020, unit PA4 (named edit; "3) number every started"): was /^Run started /.
    expect(cards[0]!.title).toBe("Run 1");
    expect(cards[0]).toMatchObject({ kindLabel: SAVED_RUNS_WORDS.running, setup: [], burned: "", graph: null });
    // Restart ends it: the piece is completed to where the record ended.
    live = { ...floodRead(9), endedByRestart: true };
    ev("SimulationEnded", { reason: "SimulationRestarted" });
    ev("SimulationRestarted");
    await settle();
    expect(((await m.content.get(item, "replay"))!.value as { ticks: number }).ticks).toBe(9);
    expect(m.debug.savedRuns.replayCompletions()).toEqual([{ item, from: 4, to: 9 }]);
    const after = (m.debug.savedRuns.cards() as ReturnType<typeof cardModel>[])[0]!;
    expect(after).toMatchObject({ status: "stopped-early", kindLabel: SAVED_RUNS_WORDS.stoppedEarly, burned: "" });
    await settle();
    expect(m.debug.savedRuns.replayOffers()).toEqual([{ item, offer: { shown: true, enabled: true, why: null }, label: null }]);
    expect(shelf(record.entries())).toHaveLength(1);
  });

  it("a finished flood run is titled by flood's own run ordinal", async () => {
    const m = mountFlood(() => ({ ok: true, run: floodRead(5) }));
    const start = ev("SimulationStarted", STARTED);
    ev("SimulationEnded", { reason: "ByItself", outcome: {} });
    await settle();
    q("saved-runs-save-run").click();
    await settle();
    const cards = m.debug.savedRuns.cards() as ReturnType<typeof cardModel>[];
    expect(cards[0]).toMatchObject({ item: `run:s1:${start.seq}`, title: "Run 1", status: "finished", kindLabel: SAVED_RUNS_WORDS.finished, setup: [], burned: "" });
    const phase: SimRunPhase = phaseFromRecord(record.entries(), floodRunPhases);
    expect(phase).toMatchObject({ phase: "ended", ended: "completed" });
  });
});

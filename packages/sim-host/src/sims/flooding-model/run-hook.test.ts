// Plan 018, unit RR1: flood's run hook (patch 0002's `window.hazbotRun` and
// `window.hazbotReplay`, through ReachIn), the packing of its record, and the
// bridge's check of an adapter's saved-runs member. Runs in node, with no
// window: the frame is a fake ReachIn whose globals are plain objects.
import { describe, expect, it } from "vitest";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { bridgeParts, bridgeRunHook, isRunRecordMember, RUN_RECORD_MEMBERS } from "../../bridge/index";
import {
  FLOOD_CELL_VALUES,
  FLOOD_RUN_HOOK_FORMAT,
  floodRunHook,
  packFloodRun,
  toFloodModelState,
  toFloodRunRead,
  toFloodRunRecord,
  unpackFloodRun,
  type FloodRunRecord,
} from "./run-hook";

const cells = Float64Array.from({ length: 2 * 2 * FLOOD_CELL_VALUES }, (_, i) => i / 3);
const state = {
  format: FLOOD_RUN_HOOK_FORMAT,
  time: 120,
  gridWidth: 2,
  gridHeight: 2,
  cells,
  waterSaturationIncrement: 0.0075,
  rainIntensity: 2,
  rainDurationInDays: 3,
  initialRiverStage: 0.5,
};
const record: FloodRunRecord = {
  format: FLOOD_RUN_HOOK_FORMAT,
  config: { gridWidth: 2, timeStep: 5, speedMult: 2, modelTimeToHours: 0.05, preset: "past" },
  timePeriod: "past",
  rainIntensity: 2,
  rainDurationInDays: 3,
  initialRiverStage: 0.5,
  levees: [1, 4],
  started: { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", levees: [] },
  startTime: 0,
  startHash: "0123456789abcdef",
  ticks: 3,
  times: [10, 20, 0.1 + 0.2],
  water: [0, 1e-300, Math.PI],
  inputs: [
    { kind: "levee", tick: 1, segment: 4 },
    { kind: "pause", tick: 2 },
    { kind: "restore", tick: 2, day: 0.25 },
    { kind: "resume", tick: 2 },
    { kind: "rainIntensity", tick: 3, value: 1 },
  ],
  endedByRestart: false,
};

function fakeReach(globals: Record<string, unknown>, dataReady = true): ReachIn {
  return {
    global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }),
    status: () => ({ ok: true, value: { dataReady } }),
  } as unknown as ReachIn;
}

describe("flood's run record (patch 0002), read and packed", () => {
  it("reads a record and its state into this realm, checked; the state's cells stay 64-bit floats", () => {
    const read = toFloodRunRead({ ...record, state });
    expect(read).not.toBeNull();
    expect(read!.state.cells).toBeInstanceOf(Float64Array);
    expect(read!.state.cells).not.toBe(cells);
    expect(Array.from(read!.state.cells)).toEqual(Array.from(cells));
    expect({ ...read!, state: null }).toEqual({ ...record, state: null });
  });

  it("refuses what is not a record or a state", () => {
    expect(toFloodRunRecord({ ...record, format: 2 })).toBeNull();
    expect(toFloodRunRecord({ ...record, startHash: "x" })).toBeNull();
    expect(toFloodRunRecord({ ...record, inputs: [{ kind: "fireLine", tick: 1 }] })).toBeNull();
    expect(toFloodRunRecord({ ...record, levees: [-1] })).toBeNull();
    expect(toFloodModelState({ ...state, cells: new Float64Array(3) })).toBeNull();
    expect(toFloodModelState({ ...state, format: 9 })).toBeNull();
  });

  it("packs and unpacks to the same record, every time and water sum bit for bit; a short list does not unpack", () => {
    const packed = packFloodRun(record);
    expect(typeof packed.times).toBe("string");
    expect(typeof packed.water).toBe("string");
    expect(unpackFloodRun(packed)).toEqual(record);
    expect(unpackFloodRun({ ...packed, ticks: 4 })).toBeNull();
    expect(unpackFloodRun({ ...packed, water: "not base64!" })).toBeNull();
  });
});

describe("flood's run hook through ReachIn", () => {
  it("reads the live record, the model state and the build; none before the first run; no hook without the patch", () => {
    const live = { format: FLOOD_RUN_HOOK_FORMAT, current: () => ({ ...record, state }), modelState: () => state };
    const read = floodRunHook.read(fakeReach({ hazbotRun: live }));
    expect(read.ok && read.value && read.value.ticks).toBe(3);
    const ms = floodRunHook.modelState(fakeReach({ hazbotRun: live }));
    expect(ms.ok && Array.from((ms.value as typeof state).cells)).toEqual(Array.from(cells));
    expect(floodRunHook.read(fakeReach({ hazbotRun: { ...live, current: () => null } }))).toEqual({ ok: true, value: null });
    expect(floodRunHook.read(fakeReach({}))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(floodRunHook.read(fakeReach({ hazbotRun: { ...live, format: 2 } }))).toEqual({ ok: false, reason: "no-run-hook" });
    const doc = (srcs: string[]) => ({ querySelectorAll: () => srcs.map((s) => ({ getAttribute: () => s })) });
    expect(floodRunHook.build(fakeReach({ document: doc(["assets/index.70daa34128dc1bb8da68.js"]) }))).toEqual({ ok: true, value: "index.70daa34128dc1bb8da68.js" });
  });

  it("loads and advances a replay instance, reporting the first tick whose water sum differs", async () => {
    let ticks = 0;
    const replay = {
      load: async () => ((ticks = 0), null),
      advance: (to: number) => ((ticks = Math.min(to, ticks + 1)), { ticks, firstDifference: ticks >= 2 ? { tick: 2, recorded: 1, replayed: 2 } : null }),
      ticks: () => ticks,
    };
    const reach = fakeReach({ hazbotReplay: replay });
    expect(floodRunHook.replay.ready(reach)).toEqual({ ok: true, value: true });
    expect(await floodRunHook.replay.load(reach, record)).toBeNull();
    expect(floodRunHook.replay.advance(reach, 3, 8)).toEqual({ ok: true, value: { ticks: 1, firstDifference: null } });
    expect(floodRunHook.replay.advance(reach, 3, 8)).toEqual({ ok: true, value: { ticks: 2, firstDifference: { tick: 2, recorded: 1, replayed: 2 } } });
    expect(await floodRunHook.replay.load(fakeReach({}), record)).toMatch(/no-replay-hook/);
  });

  it("is a run hook the bridge takes", () => {
    expect(bridgeRunHook({ vocabulary: { anchors: {} }, runCapture: floodRunHook })).toBe(floodRunHook);
  });
});

describe("the bridge checks an adapter's saved-runs member (plan 018, RR1)", () => {
  const member = Object.fromEntries([...RUN_RECORD_MEMBERS.map((k) => [k, () => null]), ["card", { setup: () => [] }]]);

  it("accepts a member with every function and a card, refuses one without, and returns the same parts either way", () => {
    expect(isRunRecordMember(member)).toBe(true);
    expect(isRunRecordMember({ ...member, card: {} })).toBe(false);
    const { digest: _d, ...noDigest } = member;
    expect(isRunRecordMember(noDigest)).toBe(false);
    expect(bridgeParts({ vocabulary: { anchors: {} }, runRecord: member })).toStrictEqual({ anchors: {}, graphRead: null, regions: null, camera: null });
    expect(() => bridgeParts({ key: "flooding-model", vocabulary: { anchors: {} }, runRecord: { pack: () => null } })).toThrow(
      'the simulation "flooding-model" has a runRecord member that is not a saved-runs member',
    );
  });
});

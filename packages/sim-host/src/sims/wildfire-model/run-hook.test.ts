// Plan 005, unit V7: wildfire's run hook (patch 0005's `window.hazbotRun` and
// `window.hazbotReplay`, through ReachIn), the packing of a record, and the
// pacing of a replay. Runs in node, with no window: the frame is a fake
// ReachIn whose globals are plain objects.
import { describe, expect, it } from "vitest";
import type { ReplayRecord } from "@hazbot/contracts";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { bridgeRunHook, driveReplay } from "../../bridge/index";
import {
  RUN_HOOK_FORMAT,
  packFloat64,
  packRun,
  packUint32,
  replayQuery,
  toModelState,
  toRunRecord,
  unpackFloat64,
  unpackRun,
  unpackUint32,
  wildfireRunHook,
} from "./run-hook";

const state = {
  time: 2160.5,
  gridWidth: 3,
  gridHeight: 2,
  fireState: [0, 1, 2, 2, 0, 0],
  survivors: [3],
  burnedCellsInZone: { 0: 3 },
  wind: { speed: 4, direction: 90 },
};
const record: ReplayRecord = {
  format: RUN_HOOK_FORMAT,
  islandSeed: 1234567,
  runSeed: 424242,
  config: { gridWidth: 3, preset: "plainsTwoZone", sparks: [[1, 2]] },
  zones: [{ vegetation: 0, terrainType: 0, droughtLevel: 1 }],
  zoneIndex: [[0]],
  wind: { speed: 4, direction: 90 },
  sparks: [[1500, 2500]],
  speedIndex: 1,
  builtIslands: 10,
  inactiveIslands: [4, 5],
  ticks: 3,
  steps: [1, 0.1 + 0.2, 33.333333333333336],
  burned: [1, 2, 3],
  inputs: [
    { kind: "helitack", tick: 1, x: 1000.25, y: 2000.5 },
    { kind: "pause", tick: 2 },
    { kind: "resume", tick: 2 },
    { kind: "fireLine", tick: 2, x0: 1, y0: 2, x1: 3, y1: 4 },
  ],
  endedByRestart: false,
};

// A ReachIn answering `global` from `globals`, and `status` as data ready.
function fakeReach(globals: Record<string, unknown>, dataReady = true): ReachIn {
  return {
    global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }),
    status: () => ({ ok: true, value: { dataReady } }),
  } as unknown as ReachIn;
}

describe("packing a record (stored as content)", () => {
  it("keeps every step bit for bit, little-endian, and every count", () => {
    const awkward = [1, 0.1 + 0.2, 1e-300, 2 ** 53 + 2, Math.PI, 33.333333333333336, 5e-324];
    expect(unpackFloat64(packFloat64(awkward))).toEqual(awkward);
    expect(packFloat64([1])).toBe("AAAAAAAA8D8="); // 1.0 as little-endian IEEE 754
    expect(unpackUint32(packUint32([0, 1, 4294967295, 38400]))).toEqual([0, 1, 4294967295, 38400]);
    expect(packUint32([1])).toBe("AQAAAA==");
    expect(unpackFloat64("AAA=")).toBeNull();
    expect(unpackFloat64("not base64!")).toBeNull();
  });

  it("packs and unpacks a record to the same record; a short step list does not unpack", () => {
    const packed = packRun(record);
    expect(typeof packed.steps).toBe("string");
    expect(JSON.parse(JSON.stringify(packed))).toEqual(packed);
    expect(unpackRun(packed)).toEqual(record);
    expect(unpackRun({ ...packed, ticks: 4 })).toBeNull();
    expect(unpackRun({ ...packed, steps: packFloat64([1, 2]) })).toBeNull();
  });

  it("is smaller than the steps as JSON text", () => {
    const steps = Array.from({ length: 1000 }, (_, i) => 16.6 + i / 7);
    expect(packFloat64(steps).length).toBeLessThan(JSON.stringify(steps).length);
  });
});

describe("the shapes the hook gives", () => {
  it("keeps only the model state of K11: graph, speed and view fields are left behind", () => {
    const withView = { ...state, graphOpen: true, speedIndex: 2, showVegetationKey: true, chartSamples: [[1, 2]], endReason: "ByItself" };
    expect(toModelState(withView)).toEqual(toModelState({ ...state }));
    expect(Object.keys(toModelState(withView)!).sort()).toEqual(["burnedCellsInZone", "fireState", "gridHeight", "gridWidth", "survivors", "time", "wind"]);
  });

  it("refuses a state or a record that is not one", () => {
    expect(toModelState({ ...state, fireState: [0, 1] })).toBeNull();
    expect(toModelState({ ...state, wind: { speed: "4", direction: 90 } })).toBeNull();
    expect(toRunRecord({ ...record, runSeed: undefined })).toBeNull();
    expect(toRunRecord({ ...record, format: 2 })).toBeNull();
    expect(toRunRecord({ ...record, inputs: [{ kind: "spark", tick: 0 }] })).toBeNull();
    expect(toRunRecord({ ...record, inputs: [{ kind: "helitack", tick: -1, x: 1, y: 1 }] })).toBeNull();
    expect(toRunRecord({ ...record, steps: [1, Number.NaN, 2] })).toBeNull();
    expect(toRunRecord(record)).toEqual(record);
  });
});

describe("wildfire's run hook, through ReachIn", () => {
  it("reads the live run's record with its state, as plain data; null before any run", () => {
    const live = { format: RUN_HOOK_FORMAT, current: () => ({ ...record, state, extra: "dropped" }), modelState: () => state };
    const read = wildfireRunHook.read(fakeReach({ hazbotRun: live }));
    expect(read).toEqual({ ok: true, value: { ...record, state } });
    expect(wildfireRunHook.modelState(fakeReach({ hazbotRun: live }))).toEqual({ ok: true, value: state });
    expect(wildfireRunHook.read(fakeReach({ hazbotRun: { ...live, current: () => null } }))).toEqual({ ok: true, value: null });
  });

  it("says no-run-hook without the patch, with another format, or when the hook throws", () => {
    expect(wildfireRunHook.read(fakeReach({}))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(wildfireRunHook.read(fakeReach({ hazbotRun: { format: 2, current: () => record } }))).toEqual({ ok: false, reason: "no-run-hook" });
    const throwing = { format: RUN_HOOK_FORMAT, current: () => { throw new Error("x"); }, modelState: () => { throw new Error("x"); } };
    expect(wildfireRunHook.read(fakeReach({ hazbotRun: throwing }))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(wildfireRunHook.modelState(fakeReach({ hazbotRun: throwing }))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("names the build by the one hashed script the document loaded", () => {
    const doc = (srcs: string[]) => ({ querySelectorAll: () => srcs.map((src) => ({ getAttribute: () => src })) });
    expect(wildfireRunHook.build(fakeReach({ document: doc(["assets/index.8ee9e8866f02e983b34d.js"]) }))).toEqual({ ok: true, value: "index.8ee9e8866f02e983b34d.js" });
    expect(wildfireRunHook.build(fakeReach({ document: doc(["vendor.js"]) }))).toEqual({ ok: true, value: null });
    expect(wildfireRunHook.build(fakeReach({ document: doc(["assets/index.aaaaaaaa.js", "assets/index.bbbbbbbb.js"]) }))).toEqual({ ok: true, value: null });
  });

  it("loads and advances a replay instance, passing plain data and reporting the first difference", async () => {
    const calls: unknown[] = [];
    let ticks = 0;
    const replay = {
      load: async (r: unknown) => {
        calls.push(r);
        return null;
      },
      advance: (to: number, budget: number) => {
        calls.push([to, budget]);
        ticks = Math.min(to, ticks + 1);
        return { ticks, firstDifference: ticks === 2 ? { tick: 2, recorded: 5, replayed: 6 } : null };
      },
      ticks: () => ticks,
    };
    const reach = fakeReach({ hazbotReplay: replay });
    expect(wildfireRunHook.replay.ready(reach)).toEqual({ ok: true, value: true });
    expect(await wildfireRunHook.replay.load(reach, record)).toBeNull();
    expect(calls[0]).toEqual(record);
    expect(calls[0]).not.toBe(record);
    expect(wildfireRunHook.replay.advance(reach, 3, 8)).toEqual({ ok: true, value: { ticks: 1, firstDifference: null } });
    expect(wildfireRunHook.replay.advance(reach, 3, 8)).toEqual({ ok: true, value: { ticks: 2, firstDifference: { tick: 2, recorded: 5, replayed: 6 } } });
    expect(await wildfireRunHook.replay.load(fakeReach({}), record)).toMatch(/no-replay-hook/);
    const refusing = fakeReach({ hazbotReplay: { ...replay, load: async () => "the configuration differs" } });
    expect(await wildfireRunHook.replay.load(refusing, record)).toBe("the configuration differs");
  });
});

describe("the replay's query string", () => {
  it("is the saved parameters as they were, with the record's seeds", () => {
    const params = "preset=plainsTwoZone&helitackAvailable=false&showZoneLines";
    expect(replayQuery(params, { islandSeed: 7, runSeed: 9 })).toBe(`${params}&islandSeed=7&runSeed=9`);
    expect(replayQuery(`islandSeed=1&${params}&runSeed=2`, { islandSeed: 7, runSeed: 9 })).toBe(`${params}&islandSeed=7&runSeed=9`);
  });
});

describe("the pacing of a replay (ours, K10, K13)", () => {
  // An instance where each tick costs `tickMs` on a fake clock.
  function instance(total: number, tickMs: number) {
    let clock = 0;
    let ticks = 0;
    const budgets: number[] = [];
    const advance = (to: number, budget: number): Reach<{ ticks: number; firstDifference: null }> => {
      budgets.push(budget);
      const start = clock;
      do {
        ticks += 1;
        clock += tickMs;
      } while (ticks < Math.min(to, total) && clock - start < budget);
      return { ok: true, value: { ticks, firstDifference: null } };
    };
    return { advance, now: () => clock, budgets, ticks: () => ticks };
  }

  it("in one go: one call, no yield", async () => {
    const i = instance(100, 1);
    let yields = 0;
    const r = await driveReplay(i.advance, 100, { now: i.now, yieldTo: async () => void yields++ });
    expect(r).toMatchObject({ ok: true, slices: 1, progress: { ticks: 100 } });
    expect(yields).toBe(0);
    expect(i.budgets).toEqual([Number.POSITIVE_INFINITY]);
  });

  it("in 8 ms slices: each slice ends within 8 ms once a tick's cost is known, with a yield between", async () => {
    const i = instance(100, 3);
    let yields = 0;
    const r = await driveReplay(i.advance, 100, { sliceMs: 8, now: i.now, yieldTo: async () => void yields++ });
    expect(r.ok).toBe(true);
    expect(r.progress!.ticks).toBe(100);
    expect(yields).toBe(r.slices - 1);
    expect(r.slices).toBeGreaterThan(10);
    // After the first slice, the budget leaves room for one more tick.
    expect(i.budgets.slice(1).every((b) => b === 5)).toBe(true);
    expect(r.longestSliceMs).toBeLessThanOrEqual(9);
  });

  it("stops with a reason when the instance stops short", async () => {
    const r = await driveReplay(() => ({ ok: true, value: { ticks: 5, firstDifference: null } }), 10, { sliceMs: 8, yieldTo: async () => undefined });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/stopped before/);
    const gone = await driveReplay(() => ({ ok: false, reason: "no-replay-hook" }), 10);
    expect(gone).toMatchObject({ ok: false, reason: "no-replay-hook" });
  });
});

describe("the bridge takes the hook from `runCapture`", () => {
  const vocabulary = { anchors: {} };
  it("checks the member's shape and accepts wildfire's", () => {
    expect(bridgeRunHook({ vocabulary, runCapture: wildfireRunHook })).toBe(wildfireRunHook);
    expect(bridgeRunHook({ vocabulary })).toBeNull();
    expect(() => bridgeRunHook({ key: "x", vocabulary, runCapture: { read: () => null } })).toThrow('the simulation "x" has a runCapture member that is not a run hook');
  });
});

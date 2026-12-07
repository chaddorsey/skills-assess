// Plan 016, unit L6a: the Lab's run hook (the shell's `window.hazbotRun` and `window.hazbotReplay`, through ReachIn),
// the packing of its record, and the bridge's acceptance of it. Runs in node, with no window: the frame is a fake
// ReachIn whose globals are plain objects.
import { describe, expect, it } from "vitest";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { bridgeRunHook } from "../../bridge/index";
import { isRunHook } from "../../bridge/run";
import { LAB_RUN_HOOK_FORMAT, labRunHook, packLabRun, toLabModelState, toLabRunRead, toLabRunRecord, unpackLabRun, type LabRunRecord } from "./run-hook";

const state = {
  format: LAB_RUN_HOOK_FORMAT,
  ticks: 3,
  breeds: { rain: Float64Array.from([1, -2, 3.5, 4]), evap: new Float64Array(0), wellWater: new Float64Array(0), spray: new Float64Array(0) },
};
const record: LabRunRecord = {
  format: LAB_RUN_HOOK_FORMAT,
  interactive: "water-table",
  seed: 4294967295,
  template: "state/low-res/water-table-high.json",
  rainProbability: 0.5,
  evapProbability: 0,
  started: { rainProbability: 0.5, template: "state/low-res/water-table-high.json", seed: 4294967295 },
  readyAtStart: true,
  startHash: 123,
  ticks: 3,
  hashes: [0, 1, 4294967295],
  inputs: [{ kind: "rain", tick: 2, value: 0.72 }],
  consistent: true,
};

function fakeReach(globals: Record<string, unknown>): ReachIn {
  return { global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }) } as unknown as ReachIn;
}

describe("the Lab's span record, read and packed", () => {
  it("reads a record and its state into this realm, checked; positions stay 64-bit floats", () => {
    const read = toLabRunRead({ ...record, state });
    expect(read).not.toBeNull();
    expect(read!.state.breeds.rain).toBeInstanceOf(Float64Array);
    expect(read!.state.breeds.rain).not.toBe(state.breeds.rain);
    expect(Array.from(read!.state.breeds.rain)).toEqual([1, -2, 3.5, 4]);
    expect({ ...read!, state: null }).toEqual({ ...record, state: null });
  });

  it("refuses what is not a record or a state", () => {
    expect(toLabRunRecord({ ...record, format: 2 })).toBeNull();
    expect(toLabRunRecord({ ...record, seed: -1 })).toBeNull();
    expect(toLabRunRecord({ ...record, hashes: [1, 2] })).toBeNull();
    expect(toLabRunRecord({ ...record, inputs: [{ kind: "template", tick: 1, value: 1 }] })).toBeNull();
    expect(toLabRunRecord({ ...record, readyAtStart: null })).toBeNull();
    expect(toLabModelState({ ...state, breeds: { ...state.breeds, rain: new Float64Array(3) } })).toBeNull();
    expect(toLabModelState({ ...state, breeds: { rain: state.breeds.rain } })).toBeNull();
  });

  it("packs the hashes as little-endian uint32s and unpacks to the same record; a wrong length does not unpack", () => {
    const packed = packLabRun(record);
    expect(typeof packed.hashes).toBe("string");
    expect(unpackLabRun(packed)).toEqual(record);
    expect(unpackLabRun({ ...packed, ticks: 4 })).toBeNull();
    expect(unpackLabRun({ ...packed, hashes: "!" })).toBeNull();
  });
});

describe("the hook through ReachIn", () => {
  it("is a run hook with checkpoints, and the bridge takes it", () => {
    expect(isRunHook(labRunHook)).toBe(true);
    expect(labRunHook.replay.checkpoint).toBeTypeOf("function");
    expect(bridgeRunHook({ key: "lab", vocabulary: { anchors: {} }, runCapture: labRunHook })).toBe(labRunHook);
  });

  it("reads the live record, the state and the shell's build; null before a span; no hook says so", () => {
    const hazbotRun = { format: LAB_RUN_HOOK_FORMAT, build: "lab-water/1", current: () => ({ ...record, state }), modelState: () => state };
    const reach = fakeReach({ hazbotRun });
    const r = labRunHook.read(reach);
    expect(r.ok && (r.value as LabRunRecord | null)?.seed).toBe(record.seed);
    expect(labRunHook.build(reach)).toEqual({ ok: true, value: "lab-water/1" });
    expect(labRunHook.modelState(reach).ok).toBe(true);
    expect(labRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, current: () => null } }))).toEqual({ ok: true, value: null });
    expect(labRunHook.read(fakeReach({}))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(labRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, format: 2 } }))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("drives the replay global: ready, load (a plain copy), advance with its first difference, checkpoint", async () => {
    let loaded: unknown = null;
    const hazbotReplay = {
      ready: () => true,
      load: async (r: unknown) => {
        loaded = r;
        return null;
      },
      advance: (to: number) => ({ ticks: to, firstDifference: to > 2 ? { tick: 3, recorded: 1, replayed: 2 } : null }),
      ticks: () => 0,
      checkpoint: () => ({ ticks: 2, bytes: 64 }),
      restore: () => null,
    };
    const reach = fakeReach({ hazbotReplay });
    expect(labRunHook.replay.ready(reach)).toEqual({ ok: true, value: true });
    expect(await labRunHook.replay.load(reach, record)).toBeNull();
    expect(loaded).toEqual(record);
    expect(loaded).not.toBe(record);
    expect(labRunHook.replay.advance(reach, 2, 8)).toEqual({ ok: true, value: { ticks: 2, firstDifference: null } });
    expect(labRunHook.replay.advance(reach, 3, 8)).toEqual({ ok: true, value: { ticks: 3, firstDifference: { tick: 3, recorded: 1, replayed: 2 } } });
    const cp = labRunHook.replay.checkpoint!(reach);
    expect(cp.ok && [cp.value?.ticks, cp.value?.bytes]).toEqual([2, 64]);
    expect(labRunHook.replay.ready(fakeReach({}))).toEqual({ ok: false, reason: "no-replay-hook" });
  });
});

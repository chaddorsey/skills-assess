// Plan 025, unit RP6: the Evolution Readiness run hook (the shell's `window.hazbotRun.record()` and
// `window.hazbotReplay`, through ReachIn), the packing of its record, and the bridge's acceptance of it. Runs in node,
// with no window: the frame is a fake ReachIn whose globals are plain objects. Modelled on ../lab/run-hook.test.ts.
import { describe, expect, it } from "vitest";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { bridgeRunHook } from "../../bridge/index";
import { isRunHook } from "../../bridge/run";
import { ER_RUN_HOOK_FORMAT, type ErModelState } from "./read";
import { ER_RECORD_FORMAT, ER_RELOAD_LIMIT_MS, erHashCount, erReplayLoad, erRunHook, packErRun, toErRunRead, toErRunRecord, unpackErRun, type ErRunRecord } from "./run-hook";
import * as folder from "./index";

const state: ErModelState = {
  model: "super-model-no-foxes",
  date: 3,
  season: null,
  running: false,
  counts: { rabbits: { total: 12, by: { color: { white: 12 } } }, hawks: { total: 2, by: {} } },
  settings: {},
};
const record: ErRunRecord = {
  format: ER_RECORD_FORMAT,
  model: "super-model-no-foxes",
  seed: 4294967295,
  build: "er/867018e+5+022-ER2",
  episode: 0,
  start: { via: "load", rng: { model: -5, input: 77 }, settings: { "water-level-select": "Most", mountains1: true } },
  inputs: [
    { tick: 0, type: "click", target: '[data-testid="add-rabbits"]', x: 0.5, y: 0.25, running: false },
    { tick: 0, type: "click", target: '[data-testid="play"]', running: false },
    { tick: 55, type: "click", target: "field", x: 120.5, y: 33, running: true },
    { tick: 60, type: "change", target: '[data-testid="mountains5"]', value: true, running: true },
    { tick: 61, type: "keydown", target: "body", value: { key: "ArrowUp", code: "ArrowUp" }, running: true },
  ],
  ticks: 237,
  hashEvery: 10,
  hashes: Array.from({ length: 23 }, (_, i) => (i === 22 ? 4294967295 : i * 1000003)),
  startHash: 123,
  running: false,
  speed: 50,
};

function fakeReach(globals: Record<string, unknown>): ReachIn {
  return { global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }) } as unknown as ReachIn;
}

describe("the episode record, read and packed", () => {
  it("reads a record and its state into this realm, checked", () => {
    const read = toErRunRead({ ...record, state });
    expect(read).not.toBeNull();
    expect(read).toEqual({ ...record, state });
    expect(read!.inputs).not.toBe(record.inputs);
    expect(erHashCount(record)).toBe(23);
  });

  it("refuses what is not a record", () => {
    expect(toErRunRecord({ ...record, format: "er-record/2" })).toBeNull();
    expect(toErRunRecord({ ...record, seed: -1 })).toBeNull();
    expect(toErRunRecord({ ...record, hashes: [1, null] })).toBeNull();
    expect(toErRunRecord({ ...record, hashEvery: 0 })).toBeNull();
    expect(toErRunRecord({ ...record, start: { via: "later", rng: null, settings: {} } })).toBeNull();
    expect(toErRunRecord({ ...record, inputs: [{ tick: -1, type: "click", target: "field", running: true }] })).toBeNull();
    expect(toErRunRecord({ ...record, inputs: [{ tick: 1, type: "click", target: "field", x: 1, running: true }] })).toBeNull();
    expect(toErRunRecord({ ...record, inputs: [{ tick: 1, type: "keydown", target: "body", value: { key: 1 }, running: true }] })).toBeNull();
    // What the shell may legitimately hold: no seed, no build, no start yet, no start hash yet, no speed slider.
    expect(toErRunRecord({ ...record, seed: null, build: null, start: null, startHash: null, speed: null })).not.toBeNull();
  });

  it("packs the hashes as little-endian uint32s and unpacks to a deep-equal record; a wrong count does not unpack", () => {
    const packed = packErRun(record);
    expect(typeof packed.hashes).toBe("string");
    const bytes = Uint8Array.from(atob(packed.hashes), (c) => c.charCodeAt(0));
    expect(bytes.length).toBe(23 * 4);
    expect(new DataView(bytes.buffer).getUint32(4, true)).toBe(1000003);
    expect(unpackErRun(packed)).toEqual(record);
    expect(unpackErRun(JSON.parse(JSON.stringify(packed)))).toEqual(record);
    // 240 ticks would hold 24 hashes.
    expect(unpackErRun({ ...packed, ticks: 240 })).toBeNull();
    expect(unpackErRun({ ...packed, hashes: "!" })).toBeNull();
    const empty: ErRunRecord = { ...record, ticks: 9, hashes: [] };
    expect(unpackErRun(packErRun(empty))).toEqual(empty);
    // Plan 025, RP4: an episode begun at a Reset carries `start.leftover` (plain data), kept through pack and unpack.
    const afterReset: ErRunRecord = {
      ...record,
      episode: 1,
      start: { via: "reset", rng: { model: 1, input: 2 }, settings: {}, leftover: { season: "fall", cells: [[3, 4, { "num agents": -1, food: null }]], model: { numRabbits: 9 } } },
    };
    expect(toErRunRecord(afterReset)).toEqual(afterReset);
    expect(unpackErRun(JSON.parse(JSON.stringify(packErRun(afterReset))))).toEqual(afterReset);
    expect(toErRunRecord({ ...record, start: { via: "reset", rng: null, settings: {}, leftover: 3 } })).toBeNull();
    // Plan 027, AR3: `start.gaussian` (the library's cached Gaussian draw at the Reset press) is kept too, with and
    // without `leftover`; anything but a finite number is refused; a record without it is as it was.
    const withGaussian: ErRunRecord = { ...afterReset, start: { ...afterReset.start!, gaussian: -0.47288394280486884 } };
    expect(toErRunRecord(withGaussian)).toEqual(withGaussian);
    expect(unpackErRun(JSON.parse(JSON.stringify(packErRun(withGaussian))))).toEqual(withGaussian);
    const bare: ErRunRecord = { ...record, episode: 1, start: { via: "reset", rng: { model: 1, input: 2 }, settings: {}, gaussian: 0.5 } };
    expect(toErRunRecord(bare)).toEqual(bare);
    expect(toErRunRecord({ ...record, start: { via: "reset", rng: null, settings: {}, gaussian: "0.5" } })).toBeNull();
    expect("gaussian" in toErRunRecord(afterReset)!.start!).toBe(false);
  });
});

describe("the hook through ReachIn", () => {
  const hazbotRun = { format: ER_RUN_HOOK_FORMAT, build: "er/867018e+5+022-ER2", record: () => record, modelState: () => state, current: () => null };

  it("is a run hook with the checkpoint pair, the bridge takes it, and the folder exports it", () => {
    expect(isRunHook(erRunHook)).toBe(true);
    expect(erRunHook.replay.checkpoint).toBeTypeOf("function");
    expect(erRunHook.replay.restore).toBeTypeOf("function");
    expect(bridgeRunHook({ key: "evolution-readiness", vocabulary: { anchors: {} }, runCapture: erRunHook })).toBe(erRunHook);
    expect(folder.erRunHook).toBe(erRunHook);
    expect(folder.packErRun).toBe(packErRun);
    expect(folder.unpackErRun).toBe(unpackErRun);
  });

  it("reads the record with the state now, and the shell's build", () => {
    const reach = fakeReach({ hazbotRun });
    const r = erRunHook.read(reach);
    expect(r).toEqual({ ok: true, value: { ...record, state } });
    expect(erRunHook.build(reach)).toEqual({ ok: true, value: "er/867018e+5+022-ER2" });
    expect(erRunHook.modelState(reach)).toEqual({ ok: true, value: state });
    expect(erRunHook.build(fakeReach({ hazbotRun: { ...hazbotRun, build: "" } }))).toEqual({ ok: true, value: null });
  });

  it("is null before the episode has run (no recorder, or no step and not running); a running tick-0 episode reads", () => {
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => null } }))).toEqual({ ok: true, value: null });
    const setup = { ...record, ticks: 0, hashes: [], running: false };
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => setup } }))).toEqual({ ok: true, value: null });
    const started = { ...setup, running: true };
    const r = erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => started } }));
    expect(r.ok && (r.value as ErRunRecord | null)?.running).toBe(true);
  });

  it("no hook, another format, a shell with no recorder, or a malformed record: no-run-hook", () => {
    expect(erRunHook.read(fakeReach({}))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, format: "er-run/2" } }))).toEqual({ ok: false, reason: "no-run-hook" });
    const { record: _r, ...noRecorder } = hazbotRun;
    expect(erRunHook.read(fakeReach({ hazbotRun: noRecorder }))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => ({ ...record, hashes: [null] }) } }))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, modelState: () => ({}) } }))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => { throw new Error("x"); } } }))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("drives the replay global: ready, load (a plain copy), advance with its first difference, checkpoint", async () => {
    let loaded: unknown = null;
    const hazbotReplay = {
      ready: () => true,
      load: async (r: unknown) => {
        loaded = r;
        return null;
      },
      advance: (to: number) => ({ ticks: to, firstDifference: to > 20 ? { tick: 30, recorded: 1, replayed: 2 } : null }),
      ticks: () => 0,
      checkpoint: () => ({ ticks: 20, bytes: 640 }),
      restore: () => null,
    };
    const reach = fakeReach({ hazbotReplay });
    expect(erRunHook.replay.ready(reach)).toEqual({ ok: true, value: true });
    expect(await erRunHook.replay.load(reach, record)).toBeNull();
    expect(loaded).toEqual(record);
    expect(loaded).not.toBe(record);
    expect(erRunHook.replay.advance(reach, 20, 8)).toEqual({ ok: true, value: { ticks: 20, firstDifference: null } });
    expect(erRunHook.replay.advance(reach, 40, 8)).toEqual({ ok: true, value: { ticks: 40, firstDifference: { tick: 30, recorded: 1, replayed: 2 } } });
    const cp = erRunHook.replay.checkpoint!(reach);
    expect(cp.ok && [cp.value?.ticks, cp.value?.bytes]).toEqual([20, 640]);
    expect(erRunHook.replay.restore!(reach, cp.ok ? cp.value! : (null as never))).toBeNull();
    expect(erRunHook.replay.ready(fakeReach({}))).toEqual({ ok: false, reason: "no-replay-hook" });
    expect(await erRunHook.replay.load(fakeReach({ hazbotReplay: { ...hazbotReplay, load: async () => "no such model" } }), record)).toBe("no such model");
  });

  it("in a replay frame (the shell records nothing), reads the replay instance's own record with the state", () => {
    const own = { format: ER_RECORD_FORMAT, model: record.model, seed: record.seed, build: record.build, ticks: 237, hashEvery: 10, hashes: record.hashes, startHash: 123, inputs: record.inputs, firstDifference: null, reason: null };
    const hazbotReplay = { ready: () => true, load: async () => null, advance: () => null, ticks: () => 237, read: () => own };
    const r = erRunHook.read(fakeReach({ hazbotRun: { ...hazbotRun, record: () => null }, hazbotReplay }));
    expect(r).toEqual({ ok: true, value: { ...own, state } });
    expect(erRunHook.read(fakeReach({ hazbotRun, hazbotReplay: { ...hazbotReplay, read: () => ({ ticks: -1 }) } }))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("a replay global without the checkpoint pair (RP5 not built, or not offered) gives no checkpoint", () => {
    const hazbotReplay = { ready: () => true, load: async () => null, advance: (to: number) => ({ ticks: to, firstDifference: null }), ticks: () => 0 };
    expect(erRunHook.replay.checkpoint!(fakeReach({ hazbotReplay }))).toEqual({ ok: true, value: null });
  });

  // Plan 025, BG9: going back is a fresh page. A fake frame whose `hazbotReplay` global is swapped for a new instance
  // some polls after the old one's reloadPage() (as the frame's document reloads), with no global in between.
  describe("BG9: a load on a used replay page reloads the frame and loads into the new instance", () => {
    interface Inst {
      id: string;
      usedNow: boolean;
      readyNow: boolean;
      loaded: unknown[];
      reloads: number;
      ready(): boolean;
      used(): boolean;
      load(r: unknown): Promise<string | null>;
      reloadPage(): null;
      advance(): unknown;
      ticks(): number;
    }
    const inst = (id: string, used: boolean, onReload?: () => void): Inst => {
      const i: Inst = {
        id,
        usedNow: used,
        readyNow: true,
        loaded: [],
        reloads: 0,
        ready: () => i.readyNow,
        used: () => i.usedNow,
        load: async (r) => {
          if (i.usedNow) return "this replay page has been used";
          i.loaded.push(r);
          i.usedNow = true;
          return null;
        },
        reloadPage: () => {
          i.reloads += 1;
          i.readyNow = false;
          onReload?.();
          return null;
        },
        advance: () => ({ ticks: 0, firstDifference: null }),
        ticks: () => 0,
      };
      return i;
    };
    // A frame: `globals.hazbotReplay` is read afresh on every call, as reach-in.ts resolves the window every call.
    const frame = (first: Inst, next: () => Inst, gapPolls: number, notReadyPolls = 0) => {
      const globals: Record<string, unknown> = { hazbotReplay: first };
      let polls = -1;
      let fresh: Inst | null = null;
      const reach = {
        global: <T>(name: string, missing: string): Reach<T> => {
          if (polls >= 0) {
            polls += 1;
            if (polls <= gapPolls) delete globals.hazbotReplay;
            else {
              if (!fresh) {
                fresh = next();
                fresh.readyNow = false;
              }
              fresh.readyNow = polls > gapPolls + notReadyPolls;
              globals.hazbotReplay = fresh;
            }
          }
          return globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never };
        },
      } as unknown as ReachIn;
      return { reach, startPolling: () => (polls = 0), fresh: () => fresh };
    };

    it("is bounded below the shared viewer's own load limit (120 000 ms)", () => {
      expect(ER_RELOAD_LIMIT_MS).toBeLessThan(120_000);
    });

    it("a fresh instance loads directly, with no reload", async () => {
      const a = inst("a", false);
      const f = frame(a, () => inst("b", false), 0);
      expect(await erReplayLoad({ pollMs: 1, limitMs: 500 })(f.reach, record)).toBeNull();
      expect(a.reloads).toBe(0);
      expect(a.loaded).toEqual([record]);
    });

    it("a used instance: reloadPage, then (no global, then a new one not yet ready) the record goes into the new instance", async () => {
      let f: ReturnType<typeof frame>;
      const a = inst("a", true, () => f.startPolling());
      f = frame(a, () => inst("b", false), 3, 2);
      // The hook's ready reads false from the reload on.
      expect(await erReplayLoad({ pollMs: 1, limitMs: 2000 })(f.reach, record)).toBeNull();
      expect(a.reloads).toBe(1);
      expect(a.loaded).toEqual([]);
      expect(f.fresh()!.loaded).toEqual([record]);
      expect(f.fresh()!.loaded[0]).not.toBe(record);
      expect(erRunHook.replay.ready(f.reach)).toEqual({ ok: true, value: true });
    });

    it("never takes the old instance (or one with its id) for the new one: a page that never comes back is a reason, within the bound", async () => {
      // The global stays the old object, which reads ready again after its reload call: still not taken.
      const a = inst("a", true, () => (a.readyNow = true));
      const f = frame(a, () => a, 0);
      const t0 = Date.now();
      expect(await erReplayLoad({ pollMs: 1, limitMs: 60 })(f.reach, record)).toMatch(/did not come back ready within 60 ms/);
      expect(Date.now() - t0).toBeLessThan(1000);
      // Another object with the old id: not taken either.
      let g: ReturnType<typeof frame>;
      const c = inst("c", true, () => g.startPolling());
      g = frame(c, () => inst("c", false), 0);
      expect(await erReplayLoad({ pollMs: 1, limitMs: 60 })(g.reach, record)).toMatch(/did not come back ready/);
      expect(g.fresh()!.loaded).toEqual([]);
      // A new instance that is itself used: not taken.
      let h: ReturnType<typeof frame>;
      const d = inst("d", true, () => h.startPolling());
      h = frame(d, () => inst("e", true), 0);
      expect(await erReplayLoad({ pollMs: 1, limitMs: 60 })(h.reach, record)).toMatch(/did not come back ready/);
    });

    it("a used instance without reloadPage (an older shell) is a reason, not a load", async () => {
      const a = inst("a", true);
      const { reloadPage: _x, ...noReload } = a;
      const f = frame(noReload as Inst, () => inst("b", false), 0);
      expect(await erReplayLoad({ pollMs: 1, limitMs: 60 })(f.reach, record)).toMatch(/cannot be reloaded/);
    });
  });
});

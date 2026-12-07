// Plan 019, unit N2: a replay instance's checkpoints through the run hook
// (run.ts `replayCheckpoints`; patch 0006 on wildfire, patch 0003 on flood).
// Runs in node: the frame is a fake ReachIn whose globals are plain objects.
import { describe, expect, it } from "vitest";
import type { Reach, ReachIn } from "./reach-in";
import { isRunHook, replayCheckpoints, type SimRunHook } from "./run";
import { wildfireRunHook } from "../sims/wildfire-model/run-hook";
import { floodRunHook } from "../sims/flooding-model/run-hook";

function fakeReach(globals: Record<string, unknown>): ReachIn {
  return {
    global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }),
    status: () => ({ ok: true, value: { dataReady: true } }),
  } as unknown as ReachIn;
}

// A replay global that keeps the object it handed out, as patches 0006 and 0003 do.
function fakeReplay() {
  const given: object[] = [];
  const restored: unknown[] = [];
  return {
    given,
    restored,
    global: {
      checkpoint: () => {
        const cp = { ticks: 7, bytes: 1234, model: { inner: true } };
        given.push(cp);
        return cp;
      },
      restore: (cp: unknown) => {
        restored.push(cp);
        return given.includes(cp as object) ? null : "the checkpoint is not of the record loaded now";
      },
    },
  };
}

describe("replay checkpoints through the run hook (N2)", () => {
  for (const [name, hook] of [
    ["wildfire", wildfireRunHook],
    ["flood", floodRunHook],
  ] as const) {
    it(`${name}: the hook has both, and hands the instance's own object back to it`, () => {
      expect(isRunHook(hook)).toBe(true);
      const f = fakeReplay();
      const reach = fakeReach({ hazbotReplay: f.global });
      const cp = hook.replay.checkpoint!(reach);
      expect(cp.ok).toBe(true);
      if (!cp.ok || !cp.value) throw new Error("no checkpoint");
      expect(cp.value.ticks).toBe(7);
      expect(cp.value.bytes).toBe(1234);
      // Not copied: the very object the instance gave.
      expect(cp.value.handle).toBe(f.given[0]);
      expect(hook.replay.restore!(reach, cp.value)).toBeNull();
      expect(f.restored[0]).toBe(f.given[0]);
      expect(hook.replay.restore!(reach, { ticks: 7, bytes: 0, handle: { other: true } })).toMatch(/not of the record/);
    });
  }

  it("a build without checkpoints gives none, so the viewer keeps none", () => {
    const c = replayCheckpoints("hazbotReplay");
    const reach = fakeReach({ hazbotReplay: { load: () => null, advance: () => ({ ticks: 0 }) } });
    expect(c.checkpoint(reach)).toEqual({ ok: true, value: null });
    expect(c.restore(reach, { ticks: 0, bytes: 0, handle: {} })).toMatch(/cannot restore/);
  });

  it("no instance, a malformed checkpoint, or a throw is not a checkpoint", () => {
    const c = replayCheckpoints("hazbotReplay");
    expect(c.checkpoint(fakeReach({}))).toEqual({ ok: false, reason: "no-replay-hook" });
    expect(c.restore(fakeReach({}), { ticks: 0, bytes: 0, handle: {} })).toMatch(/cannot be reached/);
    for (const bad of [{ ticks: -1, bytes: 0 }, { ticks: 1.5, bytes: 0 }, { ticks: 1, bytes: Number.NaN }, { ticks: 1 }, [1]]) {
      expect(c.checkpoint(fakeReach({ hazbotReplay: { checkpoint: () => bad } }))).toEqual({ ok: false, reason: "no-replay-hook" });
    }
    const throws = { checkpoint: () => { throw new Error("x"); }, restore: () => { throw new Error("y"); } };
    expect(c.checkpoint(fakeReach({ hazbotReplay: throws }))).toEqual({ ok: false, reason: "no-replay-hook" });
    expect(c.restore(fakeReach({ hazbotReplay: throws }), { ticks: 0, bytes: 0, handle: {} })).toMatch(/failed to restore.*y/);
    expect(c.checkpoint(fakeReach({ hazbotReplay: { checkpoint: () => null } }))).toEqual({ ok: true, value: null });
  });

  it("a hook has both checkpoint members or neither", () => {
    const { checkpoint, restore, ...plain } = wildfireRunHook.replay;
    const without: SimRunHook = { ...wildfireRunHook, replay: plain };
    expect(isRunHook(without)).toBe(true);
    expect(isRunHook({ ...wildfireRunHook, replay: { ...plain, checkpoint } })).toBe(false);
    expect(isRunHook({ ...wildfireRunHook, replay: { ...plain, restore } })).toBe(false);
  });
});

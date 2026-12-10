// Plan 022, unit ER3: the Evolution Readiness state reader over a stand-in for the shell's hook (shell/run.js).
import { describe, expect, it } from "vitest";
import type { Reach } from "../../bridge/reach-in";
import { readErState, toErModelState } from "./index";

const STATE = {
  model: "hawk-rabbit-evolution",
  date: 100,
  season: "spring",
  running: true,
  counts: { rabbits: { total: 10, by: { color: { white: 9, brown: 1 } } } },
  settings: {},
};
const HEX = "a".repeat(64);
const hook = (over: Record<string, unknown> = {}) => ({
  format: "er-run/1",
  build: "er/867018e+1+022-ER2",
  current: () => ({ model: "hawk-rabbit-evolution", seed: 7, tick: 100, running: true }),
  modelState: () => STATE,
  digests: () => ({ "50": HEX, "100": null }),
  ...over,
});
const reach = (value: unknown) => ({
  global: <T>(_name: string, missing: any): Reach<T> => (value ? { ok: true, value: value as T } : { ok: false, reason: missing }),
});

describe("readErState (plan 022 ER3, K10)", () => {
  it("copies the hook's current run, model state and digests as plain data", () => {
    const r = readErState(reach(hook()));
    expect(r).toEqual({ ok: true, value: { format: "er-run/1", build: "er/867018e+1+022-ER2", current: { model: "hawk-rabbit-evolution", seed: 7, tick: 100, running: true }, state: STATE, digests: { "50": HEX, "100": null } } });
    if (r.ok) {
      expect(r.value.state).not.toBe(STATE);
      expect(structuredClone(r.value)).toEqual(r.value);
    }
  });

  it("is no-run-hook when the hook is missing, of another format, malformed, or throws", () => {
    expect(readErState(reach(null))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(readErState(reach(hook({ format: "er-run/2" })))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(readErState(reach(hook({ digests: () => ({ "50": "nope", "100": null }) })))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(readErState(reach(hook({ current: () => ({ model: "x", seed: -1, tick: 0, running: false }) })))).toEqual({ ok: false, reason: "no-run-hook" });
    expect(readErState(reach(hook({ modelState: () => { throw new Error("x"); } })))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("rejects a state whose counts are not whole numbers", () => {
    expect(toErModelState({ ...STATE, counts: { rabbits: { total: 1.5, by: {} } } })).toBeNull();
    expect(toErModelState({ ...STATE, counts: { rabbits: { total: 1, by: { color: { white: -1 } } } } })).toBeNull();
    expect(toErModelState(STATE)).toEqual(STATE);
  });
});

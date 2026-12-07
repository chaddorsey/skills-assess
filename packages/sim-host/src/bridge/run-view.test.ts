// Plan 019, unit N3: the live page's view through the run hook (run.ts `runView`; wildfire patch 0007, flood patch
// 0004: `window.hazbotRun.view()`), and the bridge's `run.view()`. Runs in node: the frame is a fake ReachIn whose
// globals are plain objects.
import { describe, expect, it } from "vitest";
import type { Reach, ReachIn } from "./reach-in";
import { isRunHook, runView, type SimRunHook } from "./run";
import { RUN_RECORD_MEMBERS, isRunRecordMember } from "./index";
import { wildfireRunHook } from "../sims/wildfire-model/run-hook";
import { floodRunHook } from "../sims/flooding-model/run-hook";

function fakeReach(globals: Record<string, unknown>): ReachIn {
  return {
    global: <T>(name: string, missing: string): Reach<T> => (globals[name] ? { ok: true, value: globals[name] as T } : { ok: false, reason: missing as never }),
  } as unknown as ReachIn;
}

describe("the live page's view through the run hook (N3)", () => {
  for (const [name, hook] of [
    ["wildfire", wildfireRunHook],
    ["flood", floodRunHook],
  ] as const) {
    it(`${name}'s hook reads hazbotRun.view(), as plain data`, () => {
      expect(isRunHook(hook)).toBe(true);
      const tab = { tab: name === "flood" ? "gauge2" : "graph" };
      const r = hook.view!(fakeReach({ hazbotRun: { view: () => tab } }));
      expect(r).toEqual({ ok: true, value: tab });
      expect((r as { value: unknown }).value).not.toBe(tab);
    });
  }

  it("a build without view() reads null; no run global is the hook's reason", () => {
    const v = runView("hazbotRun");
    expect(v.view(fakeReach({ hazbotRun: { current: () => null } }))).toEqual({ ok: true, value: null });
    expect(v.view(fakeReach({ hazbotRun: { view: () => undefined } }))).toEqual({ ok: true, value: null });
    expect(v.view(fakeReach({ hazbotRun: { view: () => { throw new Error("x"); } } }))).toEqual({ ok: true, value: null });
    expect(v.view(fakeReach({}))).toEqual({ ok: false, reason: "no-run-hook" });
  });

  it("the view member is optional, but a function when present", () => {
    const { view: _view, ...without } = wildfireRunHook;
    expect(isRunHook(without)).toBe(true);
    expect(isRunHook({ ...without, view: 3 } as unknown as SimRunHook)).toBe(false);
  });
});

describe("the bridge checks a saved-runs member's optional replayView (N3)", () => {
  const member = Object.fromEntries([...RUN_RECORD_MEMBERS.map((k) => [k, () => null]), ["card", { setup: () => [] }]]);
  const view = { query: (q: string) => q, display: () => null, viewing: [{ id: "graph-tab", selector: "[role=tab]" }], runChanging: [] };

  it("accepts a member without one or with a whole one, and refuses a malformed one", () => {
    expect(isRunRecordMember(member)).toBe(true);
    expect(isRunRecordMember({ ...member, replayView: view })).toBe(true);
    expect(isRunRecordMember({ ...member, replayView: { ...view, query: undefined } })).toBe(false);
    expect(isRunRecordMember({ ...member, replayView: { ...view, viewing: [{ id: "x" }] } })).toBe(false);
    expect(isRunRecordMember({ ...member, replayView: null })).toBe(false);
  });
});

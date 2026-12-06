// @vitest-environment jsdom
// Plan 018, unit L2: the switch `flood-ladder=1` (off by default). With it, where the flood chooser mounts (a recorded
// file, or situations=1), the flood external is given the ladder: the record's assist hook is bound to the flood
// ladder, the debug handle has `ladder()`, and pointing moves ring. Without it, nothing of the ladder exists.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionRequest } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { LiveRecord } from "../engine/external/flood-situations.testkit";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { FLOOD_LADDER_PARAM, floodLadderOn, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";

const PAGE = "a2p1";
const SITUATIONS = "?sim=flooding-model&page=a2p1&claims=1&statements=1&facts=1&tiers=1&situations=1&opening=beside";
const RECORDED = "?sim=flooding-model&page=a2p1&claims=1&model=recorded:flood-demo-a2p1";

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());
const ctxFor = () => ({ sim: floodAdapter, surface: createSurface(app), debug: {} as Record<string, unknown> });

function gate(record: EvidenceRecord) {
  const requests: ActionRequest[] = [];
  let binds = 0;
  const actions = {
    record,
    dispatcher: {
      dispatch(request: ActionRequest) {
        requests.push(request);
        const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
        const out = Promise.resolve({ ok: true as const, seq: e.seq });
        return { accepted: out, completed: out };
      },
    },
    bindAssist: () => void binds++,
  } as unknown as Pick<Actions, "record" | "dispatcher" | "bindAssist">;
  return { requests, actions, binds: () => binds };
}

describe("flood-ladder=1", () => {
  it("is read only as 1", () => {
    expect(FLOOD_LADDER_PARAM).toBe("flood-ladder");
    expect(floodLadderOn("?flood-ladder=1")).toBe(true);
    expect(floodLadderOn("?flood-ladder=0")).toBe(false);
    expect(floodLadderOn("?flood-ladder")).toBe(false);
    expect(floodLadderOn("")).toBe(false);
  });

  for (const [name, base] of [["situations=1", SITUATIONS], ["a recorded file", RECORDED]] as const) {
    it(`${name}: off by default (no ladder on the debug handle, no assist hook bound); on with flood-ladder=1`, () => {
      for (const on of [false, true]) {
        const r = new LiveRecord(PAGE, `l2-switch-${on}`);
        vi.setSystemTime(r.entries().at(-1)!.at);
        const ctx = ctxFor();
        const url = on ? `${base}&flood-ladder=1` : base;
        const card = url.includes("statements=1") ? mountFloodStatement(ctx as never, r.record, PAGE, url) : null;
        const g = gate(r.record);
        const chooser = mountFloodChooser(ctx as never, g.actions, PAGE, url, card)!;
        expect(chooser, url).not.toBeNull();
        const handle = ctx.debug.floodChooser as { ladder?: () => unknown };
        expect(g.binds(), url).toBe(on ? 1 : 0);
        expect(typeof handle.ladder, url).toBe(on ? "function" : "undefined");
        if (on) expect(handle.ladder!()).toMatchObject({ open: null, last: null, runInProgress: false, budget: { started: 0 } });
        chooser.dispose();
      }
    });
  }

  it("alone it mounts nothing (the chooser's own switches decide)", () => {
    const r = new LiveRecord(PAGE, "l2-alone");
    const ctx = ctxFor();
    const g = gate(r.record);
    expect(mountFloodChooser(ctx as never, g.actions, PAGE, "?sim=flooding-model&page=a2p1&flood-ladder=1", null)).toBeNull();
    expect(g.binds()).toBe(0);
  });

  it("a recorded file's point (flood-demo-a2p1, setting-changed: lookAt and pointAt at rain-duration) rings with flood-ladder=1, and not without", async () => {
    for (const on of [false, true]) {
      const r = new LiveRecord(PAGE, `l2-demo-${on}`);
      vi.setSystemTime(r.entries().at(-1)!.at);
      const ctx = ctxFor();
      const g = gate(r.record);
      const chooser = mountFloodChooser(ctx as never, g.actions, PAGE, on ? `${RECORDED}&flood-ladder=1` : RECORDED, null)!;
      r.ev("RainIntensityUpdated", { value: "Heavy" });
      await vi.advanceTimersByTimeAsync(1_000);
      expect(g.requests.map((q) => q.action.type), String(on)).toEqual(on ? ["lookAt", "pointAt", "pulse"] : ["lookAt", "pointAt"]);
      chooser.dispose();
    }
  });
});

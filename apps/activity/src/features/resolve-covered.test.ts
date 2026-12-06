// @vitest-environment jsdom
// Plan 013 (the owner's answer m3 of 2026-12-05): a region target whose point
// lies under one of the simulation's own controls is refused like one off the
// view — `resolveTarget` returns null, so lookAt/pointAt/moveTo record "does
// not currently exist". The bridge is a fake (as capabilities.test.ts's), with
// `regionCovered` answering for the point the region projects to. jsdom only
// because `@hazbot/sim-host` reads `window` when it is imported.
import { describe, expect, it } from "vitest";
import type { Point, RegionRef, Target } from "@hazbot/contracts";
import { mountActions } from "./actions";
import { floodAdapter } from "../sims/flooding-model/adapter";

function fakeBridge(opts: { covered: boolean; visible: boolean }) {
  const asked: { ref: RegionRef; point: Point }[] = [];
  const bridge = {
    anchorRect: (testId: string) => ({ found: false as const, testId }),
    regions: () => [],
    region: (ref: RegionRef) => ({ name: ref.name, index: 0, cellCount: 1, cells: [{ x: 1, y: 1 }], boundary: [{ x: 1, y: 1 }], bounds: { minX: 1, minY: 1, maxX: 1, maxY: 1 }, centroid: { x: 1, y: 1 } }),
    regionCovered: (ref: RegionRef, point: Point) => (asked.push({ ref, point }), opts.covered),
    projectCell: () => ({ x: 300, y: 640, visible: opts.visible }),
    projectCells: () => null,
    camera: { readCamera: () => null, writePose: () => null, framePose: () => null, limits: () => null },
    highlight: { setHighlight: () => true, clearHighlight: () => true, getHighlight: () => null },
    pointer: { isDown: () => false, onDown: () => () => {} },
    graph: { read: () => null, highlight: () => true, open: () => "pressed" as const, close: () => "pressed" as const, range: () => null, setRange: () => "pressed" as const },
  };
  return { bridge, asked };
}

function mount(opts: { covered: boolean; visible: boolean }) {
  const { bridge, asked } = fakeBridge(opts);
  const doc = document;
  const debug: Record<string, unknown> = {};
  const rect = { x: 0, y: 0, width: 0, height: 0 };
  const ctx = {
    sim: floodAdapter,
    surface: { root: doc.body, simSlot: doc.body, promptArea: doc.body, home: doc.body, thinking: doc.body, rectOf: () => rect },
    frame: doc.createElement("iframe"),
    host: { subscribe: () => () => {} },
    debug,
  };
  const actions = mountActions(ctx as never, bridge as never, new Promise(() => {}), floodAdapter.pages.list[0]!.id);
  const dispatch = debug.dispatch as (r: unknown) => Promise<{ accepted: { ok: boolean; reason?: string } }>;
  return { actions, dispatch, asked };
}

const target = (name: string): Target => ({ kind: "region", region: { name } as RegionRef });

describe("resolveTarget and a place under the simulation's own controls", () => {
  it("returns the projected point when the bridge says it is not covered, asking at that point", () => {
    const m = mount({ covered: false, visible: true });
    expect(m.actions.locate(target("poi-hospital"))).toEqual({ x: 300, y: 640 });
    expect(m.asked).toEqual([{ ref: { name: "poi-hospital" }, point: { x: 300, y: 640 } }]);
  });

  it("returns null when covered, and pointAt is refused 'does not currently exist' (one action-rejected)", async () => {
    const m = mount({ covered: true, visible: true });
    expect(m.actions.locate(target("poi-airport"))).toBeNull();
    const out = await m.dispatch({ source: "script", action: { type: "pointAt", target: target("poi-airport") } });
    expect(out.accepted).toMatchObject({ ok: false, reason: expect.stringContaining("poi-airport does not currently exist") });
    const entries = m.actions.record.entries();
    expect(entries.filter((e) => e.kind === "action-rejected")).toHaveLength(1);
    expect(entries.filter((e) => e.kind === "action-dispatched")).toEqual([]);
  });

  it("does not ask about covering for a point already off the view", () => {
    const m = mount({ covered: true, visible: false });
    expect(m.actions.locate(target("poi-airport"))).toBeNull();
    expect(m.asked).toEqual([]);
  });
});

// Unit 10: `highlight` / `clearHighlight` and `view` / `restoreView` against
// fake ports (a fake bridge highlight hook, camera, pointer, event stream).
// Realiser modules are imported directly here: the import-graph rule exempts
// test files, and this is a unit test of the realisers themselves.
import { describe, expect, it } from "vitest";
import type { CameraPose, CellRef, HighlightRequest, Region, RegionRef, StreamEvent } from "@hazbot/contracts";
import {
  BLINK_CYCLES,
  BLINK_PHASE_MS,
  createHighlighter,
  OUTLINE_COLOR,
  OUTLINE_EXTRA_RINGS,
  outlineCells,
  TINT_COLOR,
} from "./highlight";
import { restoreViewRealiser } from "./restore-view";
import type { RealiserContext, RealiserTimers } from "./types";
import { createViewDirector } from "./view";

// A 5×4 block of burned cells at x 10..14, y 20..23; boundary = its edge ring.
function block(name: Region["name"], x0: number, y0: number, w: number, h: number): Region {
  const cells: CellRef[] = [];
  const boundary: CellRef[] = [];
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      cells.push({ x, y });
      if (x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1) boundary.push({ x, y });
    }
  }
  return {
    name,
    index: 0,
    cellCount: cells.length,
    bounds: { minX: x0, maxX: x0 + w - 1, minY: y0, maxY: y0 + h - 1 },
    centroid: { x: x0 + Math.floor(w / 2), y: y0 + Math.floor(h / 2) },
    cells,
    boundary,
  };
}
const BURNED = block("burned", 10, 20, 5, 4);
const ZONE = block("zone", 0, 0, 3, 3);

type Call = { op: "set"; request: HighlightRequest } | { op: "clear" };

function fakeTimers(): RealiserTimers & { pending(): number; runNext(): boolean } {
  const queue = new Map<number, { fn: () => void; ms: number }>();
  let next = 1;
  return {
    set(fn, ms) {
      const id = next++;
      queue.set(id, { fn, ms });
      return id;
    },
    clear(handle) {
      queue.delete(handle as number);
    },
    pending: () => queue.size,
    runNext() {
      const first = queue.entries().next();
      if (first.done) return false;
      const [id, { fn, ms }] = first.value;
      expect(ms).toBe(BLINK_PHASE_MS);
      queue.delete(id);
      fn();
      return true;
    },
  };
}

function world(options: { reduced?: boolean; regions?: Region[]; pointerDown?: boolean } = {}) {
  const calls: Call[] = [];
  const announced: string[] = [];
  const streamListeners: ((e: StreamEvent) => void)[] = [];
  const reloadListeners: (() => void)[] = [];
  const downListeners: (() => void)[] = [];
  const timers = fakeTimers();
  let pointerDown = options.pointerDown ?? false;
  const regions = options.regions ?? [BURNED, ZONE];
  let pose: CameraPose = { position: [0.5, -0.35, 1.285], target: [0.5, 0.366, -0.04], up: [0, 0, 1] };
  const writes: CameraPose[] = [];
  let button: (() => void) | null = null;
  const context: RealiserContext = {
    findRegion: (ref: RegionRef) => regions.find((r) => r.name === ref.name && r.index === (ref.index ?? 0)) ?? null,
    simHighlight: {
      set(request) {
        calls.push({ op: "set", request });
        return true;
      },
      clear() {
        calls.push({ op: "clear" });
        return true;
      },
    },
    simCamera: {
      readPose: () => pose,
      framePose: (b) => ({ position: [b.minX, b.minY, 1], target: [b.maxX, b.maxY, 0], up: [0, 0, 1] }),
      writePose(p) {
        writes.push(p);
        pose = p;
        return p;
      },
    },
    simPointer: {
      isDown: () => pointerDown,
      onDown(listener) {
        downListeners.push(listener);
        return () => {};
      },
    },
    simEvents: {
      subscribe(listener) {
        streamListeners.push(listener);
        return () => {};
      },
      onReload(listener) {
        reloadListeners.push(listener);
        return () => {};
      },
    },
    restoreButton: {
      show(onPress) {
        button = onPress;
      },
      hide() {
        button = null;
      },
      shown: () => button !== null,
    },
    announce: (text) => announced.push(text),
    reducedMotion: () => options.reduced === true,
    timers,
  };
  return {
    context,
    calls,
    announced,
    timers,
    writes,
    pose: () => pose,
    button: () => button,
    emit: (name: string) => streamListeners.forEach((l) => l({ name, data: null, at: 0 })),
    reload: () => reloadListeners.forEach((l) => l()),
    pointerDown(down = true) {
      pointerDown = down;
      if (down) downListeners.forEach((l) => l());
    },
  };
}

const highlight = (style: "tint" | "outline" | "blink", region: RegionRef = { name: "burned" }) =>
  ({ type: "highlight", region, style }) as const;
const key = (c: CellRef) => `${c.x},${c.y}`;
const keys = (cells: readonly CellRef[]) => cells.map(key).sort();

describe("highlight", () => {
  it("tint passes all the region's cells, in the tint colour", () => {
    const w = world();
    const h = createHighlighter(w.context);
    expect(h.highlight(highlight("tint"))).toEqual({ ok: true });
    expect(w.calls).toHaveLength(1);
    const call = w.calls[0]!;
    expect(call.op).toBe("set");
    if (call.op !== "set") return;
    expect(keys(call.request.cells)).toEqual(keys(BURNED.cells));
    expect(call.request.color).toEqual(TINT_COLOR);
    expect(w.announced).toEqual(["The burned area is highlighted."]);
    expect(h.hook.status()).toMatchObject({ active: true, requested: "tint", realisedAs: "tint", cells: 20 });
  });

  it("outline passes only the boundary cells (interior untouched), in the outline colour", () => {
    const w = world();
    const h = createHighlighter(w.context);
    expect(h.highlight(highlight("outline")).ok).toBe(true);
    const call = w.calls[0]!;
    if (call.op !== "set") throw new Error("expected set");
    expect(keys(call.request.cells)).toEqual(keys(outlineCells(BURNED, OUTLINE_EXTRA_RINGS)));
    if (OUTLINE_EXTRA_RINGS === 0) expect(keys(call.request.cells)).toEqual(keys(BURNED.boundary));
    // The interior of the 5×4 block (x 11..13, y 21..22) is never passed.
    for (const c of [{ x: 12, y: 21 }, { x: 12, y: 22 }]) expect(keys(call.request.cells)).not.toContain(key(c));
    expect(call.request.color).toEqual(OUTLINE_COLOR);
  });

  it("outlineCells thickens inward only, by whole rings", () => {
    const big = block("burned", 0, 0, 9, 9);
    expect(outlineCells(big, 0)).toHaveLength(32);
    const two = outlineCells(big, 1);
    expect(two).toHaveLength(32 + 24);
    const inside = new Set(big.cells.map(key));
    for (const c of two) expect(inside.has(key(c))).toBe(true);
    expect(keys(two)).not.toContain("4,4");
  });

  it("blink forced on then off issues the tint then a clear", () => {
    const w = world();
    const h = createHighlighter(w.context);
    expect(h.highlight(highlight("blink")).ok).toBe(true);
    expect(w.calls.at(-1)).toMatchObject({ op: "set", request: { color: TINT_COLOR } });
    expect(h.hook.forceBlinkPhase("on")).toBe(true);
    expect(w.timers.pending()).toBe(0);
    expect(w.calls.at(-1)).toMatchObject({ op: "set", request: { color: TINT_COLOR } });
    expect(h.hook.status()).toMatchObject({ realisedAs: "blink", phase: "on", forced: true });
    expect(h.hook.forceBlinkPhase("off")).toBe(true);
    expect(w.calls.at(-1)).toEqual({ op: "clear" });
    expect(h.hook.status()).toMatchObject({ phase: "off", forced: true });
    // Forcing on a tint (or with nothing active) is refused.
    h.highlight(highlight("tint"));
    expect(h.hook.forceBlinkPhase("on")).toBe(false);
  });

  it(`blink on its timer runs ${BLINK_CYCLES} cycles and ends OFF`, () => {
    const w = world();
    const h = createHighlighter(w.context);
    h.highlight(highlight("blink"));
    while (w.timers.runNext()) {
      /* each phase */
    }
    const ops = w.calls.map((c) => c.op);
    // on, off × 3; the last call is a clear and nothing is left scheduled.
    expect(ops).toEqual(["set", "clear", "set", "clear", "set", "clear"]);
    expect(w.timers.pending()).toBe(0);
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "blink-done" });
  });

  it("reduced motion turns blink into tint, with no timer", () => {
    const w = world({ reduced: true });
    const h = createHighlighter(w.context);
    expect(h.highlight(highlight("blink")).ok).toBe(true);
    expect(w.calls).toEqual([{ op: "set", request: { cells: expect.any(Array), color: TINT_COLOR } }]);
    expect(w.timers.pending()).toBe(0);
    expect(h.hook.status()).toMatchObject({ requested: "blink", realisedAs: "tint" });
    expect(h.hook.forceBlinkPhase("off")).toBe(false);
  });

  it("a region that does not currently exist is refused with a reason; nothing is set", () => {
    const w = world({ regions: [ZONE] });
    const h = createHighlighter(w.context);
    const r = h.highlight(highlight("tint"));
    expect(r).toEqual({ ok: false, reason: "region burned does not currently exist" });
    expect(w.calls).toEqual([]);
  });

  it("a missing port is refused with a reason naming it", () => {
    const h = createHighlighter({});
    expect(h.highlight(highlight("tint"))).toMatchObject({ ok: false, reason: expect.stringContaining("simHighlight") });
  });

  it("a restart (or reload) on the stream clears the highlight; passive events do not", () => {
    const w = world();
    const h = createHighlighter(w.context);
    h.highlight(highlight("blink"));
    w.emit("SimulationEnded");
    w.emit("SimulationMouseEnter");
    expect(h.hook.status().active).toBe(true);
    w.emit("SimulationRestarted");
    expect(w.calls.at(-1)).toEqual({ op: "clear" });
    expect(w.timers.pending()).toBe(0);
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "event:SimulationRestarted" });
    h.highlight(highlight("tint"));
    w.emit("SimulationReloaded");
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "event:SimulationReloaded" });
  });

  it("the student acting (pointer-down, a student event) or a frame reload clears it", () => {
    const w = world();
    const h = createHighlighter(w.context);
    h.highlight(highlight("tint"));
    w.pointerDown();
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "pointer-down" });
    expect(w.calls.at(-1)).toEqual({ op: "clear" });
    h.highlight(highlight("tint"));
    w.emit("SparkButtonClicked");
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "event:SparkButtonClicked" });
    h.highlight(highlight("tint"));
    w.reload();
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "frame-reload" });
  });

  it("a new highlight replaces the old one, stopping its blink", () => {
    const w = world();
    const h = createHighlighter(w.context);
    h.highlight(highlight("blink"));
    expect(w.timers.pending()).toBe(1);
    h.highlight(highlight("outline", { name: "zone", index: 0 }));
    expect(w.timers.pending()).toBe(0);
    expect(h.hook.status()).toMatchObject({ active: true, realisedAs: "outline", region: { name: "zone", index: 0 } });
    const last = w.calls.at(-1)!;
    if (last.op !== "set") throw new Error("expected set");
    expect(keys(last.request.cells)).toEqual(keys(ZONE.boundary));
  });

  it("clearHighlight clears and stops the blink", () => {
    const w = world();
    const h = createHighlighter(w.context);
    h.highlight(highlight("blink"));
    expect(h.clearHighlight()).toEqual({ ok: true });
    expect(w.calls.at(-1)).toEqual({ op: "clear" });
    expect(w.timers.pending()).toBe(0);
    expect(h.hook.status()).toMatchObject({ active: false, lastEnded: "clearHighlight" });
    expect(w.announced.at(-1)).toBe("The highlight is cleared.");
  });
});

describe("view and restoreView", () => {
  const view = (region: RegionRef = { name: "zone", index: 0 }) => ({ type: "view", region }) as const;

  it("frames the region, shows the button, and the button restores the ORIGINAL pose across two views", () => {
    const w = world();
    const d = createViewDirector(w.context);
    const original = w.pose();
    expect(d.view(view()).ok).toBe(true);
    expect(w.pose()).toEqual({ position: [0, 0, 1], target: [2, 2, 0], up: [0, 0, 1] });
    expect(w.button()).not.toBeNull();
    expect(d.view(view({ name: "burned" })).ok).toBe(true);
    expect(d.captured()).toEqual(original);
    w.button()!();
    expect(w.pose()).toEqual(original);
    expect(w.button()).toBeNull();
    expect(d.captured()).toBeNull();
  });

  it("is refused while a pointer is down on the simulation; nothing moves", () => {
    const w = world({ pointerDown: true });
    const d = createViewDirector(w.context);
    const r = d.view(view());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toMatch(/pointer is down/);
    expect(w.writes).toEqual([]);
    expect(w.button()).toBeNull();
  });

  it("restoreView restores as the button does, and refuses when there is nothing to restore", () => {
    const w = world();
    const d = createViewDirector(w.context);
    const restoreView = restoreViewRealiser(d);
    const meta = { source: "script", owner: undefined } as const;
    expect(restoreView({ type: "restoreView" }, w.context, meta)).toMatchObject({ ok: false, reason: expect.stringMatching(/nothing|no view/) });
    const original = w.pose();
    d.view(view());
    expect(restoreView({ type: "restoreView" }, w.context, meta)).toEqual({ ok: true });
    expect(w.pose()).toEqual(original);
    expect(w.button()).toBeNull();
  });

  it("a missing region is refused; a frame reload forgets the captured pose", () => {
    const w = world();
    const d = createViewDirector(w.context);
    expect(d.view(view({ name: "spark" })).ok).toBe(false);
    d.view(view());
    w.reload();
    expect(d.captured()).toBeNull();
    expect(w.button()).toBeNull();
  });
});

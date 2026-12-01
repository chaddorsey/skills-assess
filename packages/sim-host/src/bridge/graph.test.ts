// @vitest-environment jsdom
// UNIT E1: the bridge's graph (patch 0003). A fake frame as in pointer.test.ts,
// whose window carries a fake `hazbotGraph` that answers like the patch: chart
// pixels, the canvas's rectangle in the simulation's viewport, and a tab that
// toggles the panel when clicked.
import { afterEach, describe, expect, it } from "vitest";
import { WILDFIRE_VOCABULARY, type GraphPoint, type GraphSnapshot } from "@hazbot/contracts";
import { createBridge, type Bridge } from "./index";
import { wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "../sims/wildfire-model/index";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { largestRisePx, pointOnGraph, steepestStretch, wholeLinePoint } from "./graph";
import { createReachIn } from "./reach-in";

// Plan 004, S7: the bridge is made for one simulation; these tests use wildfire's parts.
const WILDFIRE = { key: "wildfire-model", vocabulary: WILDFIRE_VOCABULARY, graphRead: wildfireGraphRead, regions: wildfireRegionLocator, camera: wildfireCamera };

const stubRect = (el: Element, left: number, top: number, width: number, height: number): void => {
  el.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
};

// A typed array and a class instance, as a live chart would hand over, so a
// value passed by reference instead of copied is caught.
class Pt {
  constructor(public hour: number, public acres: number, public x: number, public y: number) {}
}

function fakeGraphWindow() {
  const doc = document.implementation.createHTMLDocument("sim");
  const tab = doc.createElement("div");
  tab.setAttribute("data-testid", "right-panel-tab");
  doc.body.appendChild(tab);
  const state = { open: false, highlight: null as unknown, clicks: 0, throwOnGet: false, rangeClicks: 0, showAll: false };
  tab.addEventListener("click", () => {
    state.clicks++;
    state.open = !state.open;
  });
  // Unit E11: the graph's range control, as upstream renders it — a bare div
  // under #line-chart-controls inside the panel, no test id, no role.
  const panel = doc.createElement("div");
  panel.setAttribute("data-testid", "right-panel");
  const controls = doc.createElement("div");
  controls.id = "line-chart-controls";
  const slider = doc.createElement("div");
  const toggle = doc.createElement("div");
  toggle.className = "toggleDataSubset--hashed";
  toggle.textContent = "Show All Data";
  toggle.getBoundingClientRect = () =>
    ({ left: 790, top: 470, width: 136, height: 28, right: 926, bottom: 498, x: 790, y: 470, toJSON: () => ({}) }) as DOMRect;
  toggle.addEventListener("click", () => {
    state.rangeClicks++;
    state.showAll = !state.showAll;
    toggle.textContent = state.showAll ? "Show Recent Data" : "Show All Data";
  });
  controls.append(slider, toggle);
  panel.appendChild(controls);
  doc.body.appendChild(panel);
  const hazbotGraph = {
    get() {
      if (state.throwOnGet) throw new Error("boom");
      return {
        open: state.open,
        allData: state.showAll,
        // The canvas at (700,100) in the sim's viewport; chart pixels at half
        // its CSS size (a scaled box), so the bridge must scale by 2.
        canvas: { left: 700, top: 100, width: 300, height: 400, chartWidth: 150, chartHeight: 200 },
        plot: { left: 20, top: 30, right: 140, bottom: 170 },
        hours: { min: 23, max: 42 },
        acres: { min: 0, max: 100 },
        series: [
          { zone: 1, color: "rgba(232,91,212,1)", visible: true, points: [new Pt(23, 1, 20, 170), new Pt(24, 3, 80, 160), new Pt(25, 4, 140, 155)] },
          { zone: 2, color: "rgba(43,149,240,1)", visible: true, points: Float64Array.from([]) },
        ],
        highlight: state.highlight,
      };
    },
    highlight(spec: unknown) {
      if (spec !== null && !Number.isInteger((spec as { zone: number }).zone)) throw new TypeError("bad");
      state.highlight = spec;
    },
  };
  return { win: { document: doc, location: { href: "http://localhost/sim/index.html" }, hazbotGraph } as any, state };
}

function fakeFrame(win: unknown): HTMLIFrameElement {
  const iframe = document.createElement("iframe");
  Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => win });
  stubRect(iframe, 168, 16, 1092, 702);
  return iframe;
}

const bridges: Bridge[] = [];
afterEach(() => {
  while (bridges.length) bridges.pop()!.dispose();
});
const bridgeFor = (win: unknown): Bridge => {
  const b = createBridge(fakeFrame(win), WILDFIRE);
  bridges.push(b);
  return b;
};

function assertPlain(value: unknown): void {
  expect(structuredClone(value)).toStrictEqual(value);
  expect(JSON.parse(JSON.stringify(value))).toStrictEqual(value);
  const walk = (v: unknown): void => {
    if (v === null || typeof v !== "object") return;
    expect([Object.prototype, Array.prototype]).toContain(Object.getPrototypeOf(v));
    for (const x of Object.values(v as object)) walk(x);
  };
  walk(value);
}

describe("bridge.graph.read", () => {
  it("converts chart pixels to host-page pixels: frame + canvas + scaled chart pixel", () => {
    const { win, state } = fakeGraphWindow();
    state.open = true;
    const g = bridgeFor(win).graph.read()!;
    assertPlain(g);
    expect(g.open).toBe(true);
    expect(g.allData).toBe(false);
    expect(g.canvas).toStrictEqual({ x: 868, y: 116, width: 300, height: 400 });
    expect(g.plot).toStrictEqual({ x: 868 + 40, y: 116 + 60, width: 240, height: 280 });
    expect(g.hours).toStrictEqual({ min: 23, max: 42 });
    expect(g.acres).toStrictEqual({ min: 0, max: 100 });
    expect(g.series[0]!.points[1]).toStrictEqual({ hour: 24, acres: 3, x: 868 + 160, y: 116 + 320 });
    expect(g.series[1]!.points).toStrictEqual([]);
    expect(g.highlight).toBeNull();
  });

  it("is null without the hook, and when the hook throws", () => {
    const { win, state } = fakeGraphWindow();
    delete win.hazbotGraph;
    expect(bridgeFor(win).graph.read()).toBeNull();
    const other = fakeGraphWindow();
    other.state.throwOnGet = true;
    expect(bridgeFor(other.win).graph.read()).toBeNull();
    void state;
  });

  it("reports no geometry before the chart has drawn", () => {
    const { win } = fakeGraphWindow();
    win.hazbotGraph.get = () => ({ open: true, allData: true, canvas: null, plot: null, hours: null, acres: null, series: [], highlight: null });
    expect(bridgeFor(win).graph.read()).toStrictEqual({
      open: true, allData: true, canvas: null, plot: null, hours: null, acres: null, series: [], highlight: null,
    });
  });
});

describe("bridge.graph.open / close press the simulation's own tab, only when needed", () => {
  it("opens by one click, and opening an open graph presses nothing", () => {
    const { win, state } = fakeGraphWindow();
    const b = bridgeFor(win);
    expect(b.graph.open()).toBe("pressed");
    expect(state).toMatchObject({ open: true, clicks: 1 });
    expect(b.graph.open()).toBe("already");
    expect(state.clicks).toBe(1);
    expect(b.graph.close()).toBe("pressed");
    expect(b.graph.close()).toBe("already");
    expect(state).toMatchObject({ open: false, clicks: 2 });
  });

  it("is null when there is no hook or no tab", () => {
    const { win } = fakeGraphWindow();
    win.document.querySelector('[data-testid="right-panel-tab"]').remove();
    expect(bridgeFor(win).graph.open()).toBeNull();
    const bare = fakeGraphWindow();
    delete bare.win.hazbotGraph;
    expect(bridgeFor(bare.win).graph.open()).toBeNull();
    expect(bare.state.clicks).toBe(0);
  });
});

// Unit E11 (plan amendment 58).
describe("bridge.graph.range / setRange press the graph's own range control, only when needed", () => {
  it("reads the range from the control's label and its box in host-page pixels", () => {
    const { win } = fakeGraphWindow();
    const b = bridgeFor(win);
    const r = b.graph.range()!;
    assertPlain(r);
    // Frame at (168,16) + the control at (790,470) in the sim's viewport.
    expect(r).toStrictEqual({ range: "recent", rect: { x: 958, y: 486, width: 136, height: 28 } });
  });

  it("refuses while the panel is closed, presses once to show all, then presses nothing", () => {
    const { win, state } = fakeGraphWindow();
    const b = bridgeFor(win);
    expect(b.graph.setRange("all")).toBe("closed");
    expect(state.rangeClicks).toBe(0);
    b.graph.open();
    expect(b.graph.setRange("recent")).toBe("already");
    expect(b.graph.setRange("all")).toBe("pressed");
    expect(state).toMatchObject({ rangeClicks: 1, showAll: true });
    expect(b.graph.range()!.range).toBe("all");
    expect(b.graph.read()!.allData).toBe(true);
    expect(b.graph.setRange("all")).toBe("already");
    expect(state.rangeClicks).toBe(1);
    expect(b.graph.setRange("recent")).toBe("pressed");
    expect(state).toMatchObject({ rangeClicks: 2, showAll: false });
    // Anything else is not a range: nothing pressed.
    expect(b.graph.setRange("some" as never)).toBeNull();
    expect(state.rangeClicks).toBe(2);
  });

  it("is null without the control, and presses nothing when the label is ambiguous", () => {
    const { win, state } = fakeGraphWindow();
    state.open = true;
    const controls = win.document.querySelector("#line-chart-controls");
    const twin = win.document.createElement("span");
    twin.textContent = "Show Recent Data";
    controls.appendChild(twin);
    const b = bridgeFor(win);
    expect(b.graph.range()).toBeNull();
    expect(b.graph.setRange("all")).toBeNull();
    expect(state.rangeClicks).toBe(0);
    twin.remove();
    controls.remove();
    expect(b.graph.range()).toBeNull();
    expect(b.graph.setRange("all")).toBeNull();
  });
});

// The plan's Boundaries (amendment 58): the graph tab and the range control
// are the ONLY simulation controls any code may press. Both press functions
// take no argument, so no caller can aim them elsewhere; a same-labelled
// element outside the graph panel, and every other control, is never clicked.
describe("the host can press only the graph tab and the graph's range control", () => {
  it("each press function takes no argument and clicks only its own control", () => {
    const { win, state } = fakeGraphWindow();
    const reach = createReachIn(fakeFrame(win));
    expect(reach.pressGraphTab.length).toBe(0);
    expect(reach.pressGraphRangeControl.length).toBe(0);
    // Decoys: a Start button, and a "Show All Data" outside the graph panel.
    const clicked: string[] = [];
    const start = win.document.createElement("button");
    start.setAttribute("data-testid", "start-button");
    const outside = win.document.createElement("div");
    outside.textContent = "Show All Data";
    for (const [el, name] of [[start, "start"], [outside, "outside"]] as const) {
      el.addEventListener("click", () => clicked.push(name));
      win.document.body.prepend(el);
    }
    expect((reach.pressGraphTab as (...a: unknown[]) => unknown)("start-button")).toStrictEqual({ ok: true, value: true });
    expect((reach.pressGraphRangeControl as (...a: unknown[]) => unknown)("start-button")).toStrictEqual({ ok: true, value: true });
    expect(clicked).toEqual([]);
    expect(state).toMatchObject({ clicks: 1, rangeClicks: 1 });
  });

  it("no other source file of the bridge clicks anything, and reach-in clicks exactly twice", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const sources = readdirSync(here).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    const clicks = Object.fromEntries(
      sources.map((f) => [f, (readFileSync(join(here, f), "utf8").match(/\.click\(|dispatchEvent\(/g) ?? []).length]),
    );
    expect(Object.entries(clicks).filter(([, n]) => n > 0)).toEqual([["reach-in.ts", 2]]);
  });
});

describe("bridge.graph.highlight", () => {
  it("passes a copied spec to the hook and reads it back; null clears", () => {
    const { win, state } = fakeGraphWindow();
    const b = bridgeFor(win);
    expect(b.graph.highlight({ zone: 1, fromHour: 24, toHour: 25 })).toBe(true);
    expect(state.highlight).toStrictEqual({ zone: 1, fromHour: 24, toHour: 25 });
    expect(b.graph.read()!.highlight).toStrictEqual({ zone: 1, fromHour: 24, toHour: 25 });
    expect(b.graph.highlight({ zone: 2 })).toBe(true);
    expect(state.highlight).toStrictEqual({ zone: 2 });
    expect(b.graph.highlight(null)).toBe(true);
    expect(state.highlight).toBeNull();
  });

  it("refuses a bad spec without calling the hook, and is false without the hook", () => {
    const { win, state } = fakeGraphWindow();
    const b = bridgeFor(win);
    expect(b.graph.highlight({ zone: 1.5 })).toBe(false);
    expect(b.graph.highlight({ zone: 1, fromHour: Number.NaN })).toBe(false);
    expect(state.highlight).toBeNull();
    delete win.hazbotGraph;
    expect(b.graph.highlight(null)).toBe(false);
  });
});

const pts = (...xy: [number, number][]): GraphPoint[] => xy.map(([x, y], i) => ({ hour: i + 1, acres: 0, x, y }));

describe("choosing a point on a line", () => {
  it("steepest: the consecutive pair that climbs most pixels, its middle and hours; earliest wins a tie", () => {
    const s = steepestStretch(pts([0, 100], [10, 95], [20, 70], [30, 45], [40, 44]))!;
    expect(s).toStrictEqual({ fromHour: 2, toHour: 3, risePx: 25, point: { x: 15, y: 82.5 } });
    // A flat line: the first segment, rise 0.
    expect(steepestStretch(pts([0, 50], [10, 50], [20, 50]))).toStrictEqual({ fromHour: 1, toHour: 2, risePx: 0, point: { x: 5, y: 50 } });
    expect(steepestStretch(pts([3, 4]))).toStrictEqual({ fromHour: 1, toHour: 1, risePx: 0, point: { x: 3, y: 4 } });
    expect(steepestStretch([])).toBeNull();
  });

  it("whole: halfway along the drawn line by length", () => {
    expect(wholeLinePoint(pts([0, 0], [10, 0], [10, 10]))).toStrictEqual({ x: 10, y: 0 });
    expect(wholeLinePoint(pts([0, 0], [30, 0], [30, 10]))).toStrictEqual({ x: 20, y: 0 });
    expect(wholeLinePoint(pts([5, 5], [5, 5]))).toStrictEqual({ x: 5, y: 5 });
    expect(wholeLinePoint([])).toBeNull();
  });

  const snapshot = (over: Partial<GraphSnapshot> = {}): GraphSnapshot => ({
    open: true, allData: true,
    canvas: { x: 0, y: 0, width: 200, height: 200 },
    plot: { x: 10, y: 10, width: 100, height: 100 },
    hours: { min: 0, max: 10 }, acres: { min: 0, max: 100 },
    series: [
      { zone: 1, color: "c1", visible: true, points: pts([10, 110], [60, 100], [110, 40]) },
      { zone: 2, color: "c2", visible: false, points: pts([10, 110], [110, 100]) },
      { zone: 3, color: "c3", visible: true, points: [] },
    ],
    highlight: null,
    ...over,
  });
  const screen = { x: 0, y: 0, width: 1000, height: 1000 };

  it("resolves only lines drawn now, inside the plot and the visible box", () => {
    expect(pointOnGraph(snapshot(), 1, "steepest", screen)).toStrictEqual({ x: 85, y: 70 });
    expect(pointOnGraph(snapshot(), 1, "whole", screen)).not.toBeNull();
    // A zero line sits on the plot's bottom edge: inside.
    expect(pointOnGraph(snapshot({ series: [{ zone: 1, color: "c", visible: true, points: pts([10, 110], [110, 110]) }] }), 1, "whole", screen))
      .toStrictEqual({ x: 60, y: 110 });
    expect(pointOnGraph(snapshot({ open: false }), 1, "whole", screen)).toBeNull();
    expect(pointOnGraph(snapshot(), 2, "whole", screen)).toBeNull(); // hidden through the legend
    expect(pointOnGraph(snapshot(), 3, "whole", screen)).toBeNull(); // nothing drawn
    expect(pointOnGraph(snapshot(), 4, "whole", screen)).toBeNull(); // no such zone
    expect(pointOnGraph(snapshot({ plot: null }), 1, "whole", screen)).toBeNull();
    expect(pointOnGraph(null, 1, "whole", screen)).toBeNull();
    // The panel still sliding in: the point is outside the frame's box.
    expect(pointOnGraph(snapshot(), 1, "steepest", { x: 0, y: 0, width: 80, height: 1000 })).toBeNull();
  });

  it("largestRisePx: the steepest climb among visible lines", () => {
    expect(largestRisePx(snapshot())).toBe(60);
    expect(largestRisePx(snapshot({ series: [] }))).toBe(0);
  });
});

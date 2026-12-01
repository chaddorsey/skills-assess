// Plan 004, unit S9: flood's bridge readers — the graph reader, the gauge
// locator and the read-only camera — against fake frames shaped like flood
// at its pin (083868b). Runs in node with no `window`: the flood adapter
// imports these and node unit tests import the adapter.
import { describe, expect, it } from "vitest";
import type { GridInfo, Rect } from "@hazbot/contracts";
import type { LiveModel, Reach, ReachIn } from "../../bridge/reach-in";
import { cellToWorld } from "../../bridge/projection";
import { isGraphReader, pointOnGraph } from "../../bridge/graph";
import { isRegionLocator } from "../../bridge/regions";
import { isSimCamera, readLimits, snapshotCamera, writePose } from "../../bridge/camera";
import * as flood from "./index";
import { FLOOD_CAMERA_LIMITS, floodCamera, floodGaugeLocator, floodGraphRead } from "./index";

// Flood's grid at A3P4 ("present"): 300 x 300 cells over 8000 m.
const grid: GridInfo = { gridWidth: 300, gridHeight: 300, planeWidth: 1, planeHeight: 1, ftToViewUnit: 1 / 8000 };

// The "present" preset's three cross-sections, as upstream src/presets.ts
// has them (riverGauge and marker only).
const crossSections = [
  { riverGauge: { x: 187 / 300, y: 223 / 300 }, marker: { anchorX: 0.6, anchorY: 0.35 } },
  { riverGauge: { x: 0.12, y: 0.37 }, marker: { anchorX: 0.5, anchorY: 0.5, scale: 1.3 } },
  { riverGauge: { x: 0.55, y: 0.2 }, marker: {} },
];
const config = (tabs: string[]) => ({ tabs, modelWidth: 8000, modelHeight: 8000, crossSections });

function reachWith(parts: { model?: Reach<LiveModel>; globals?: Record<string, unknown>; frame?: Rect }): ReachIn {
  return {
    model: () => parts.model ?? { ok: false, reason: "data-not-ready" },
    global: (name: string, missing: string) =>
      parts.globals && parts.globals[name] !== undefined ? { ok: true, value: parts.globals[name] } : { ok: false, reason: missing },
    frameRect: () => parts.frame ?? { x: 0, y: 0, width: 0, height: 0 },
  } as unknown as ReachIn;
}

describe("flood's readers load without a window, and have the shapes the bridge checks", () => {
  it("export the three adapter members", () => {
    expect(typeof globalThis.window).toBe("undefined");
    expect(isGraphReader(flood.floodGraphRead)).toBe(true);
    expect(isRegionLocator(flood.floodGaugeLocator)).toBe(true);
    expect(isSimCamera(flood.floodCamera)).toBe(true);
    expect(flood.floodCamera.readOnly).toBe(true);
  });
});

describe("the gauge locator", () => {
  const model = (tabs: string[]): Reach<LiveModel> => ({ ok: true, value: { sim: { config: config(tabs), crossSections }, grid, cellSize: 8000 / 300 } });

  it("finds one region per gauge whose tab the page has, named gauge-1..3", () => {
    const all = floodGaugeLocator.locate(reachWith({ model: model(["maps", "graph", "gauge1", "gauge2", "gauge3"]) }))!;
    expect(all.map((r) => `${r.name}:${r.index}`)).toEqual(["gauge-1:0", "gauge-2:0", "gauge-3:0"]);
    const one = floodGaugeLocator.locate(reachWith({ model: model(["maps", "graph", "gauge2"]) }))!;
    expect(one.map((r) => r.name)).toEqual(["gauge-2"]);
  });

  it("finds none on a page with no gauge tabs (A1P7: upstream draws no marker)", () => {
    expect(floodGaugeLocator.locate(reachWith({ model: model(["maps", "graph"]) }))).toEqual([]);
  });

  it("puts gauge 1's centroid where the bridge's projection lands on the marker's centre (x and y), as S3 measured it", () => {
    const [g1] = floodGaugeLocator.locate(reachWith({ model: model(["maps", "graph", "gauge1"]) }))!;
    const world = cellToWorld(g1!.centroid, 0, grid);
    // S3 measured the marker mesh at world (0.61533, 0.75533) on A3P4.
    expect(world[0]).toBeCloseTo(0.61533, 4);
    expect(world[1]).toBeCloseTo(0.75533, 4);
    // The cells are the rounded centroid.
    expect(g1!.cells).toEqual([{ x: Math.round(g1!.centroid.x), y: Math.round(g1!.centroid.y) }]);
  });

  it("keys on the grid and the markers, and is null (never a throw) while not ready", () => {
    const a = floodGaugeLocator.key(reachWith({ model: model(["maps", "graph", "gauge1"]) }));
    const b = floodGaugeLocator.key(reachWith({ model: model(["maps", "graph", "gauge1", "gauge2"]) }));
    expect(a).not.toBeNull();
    expect(a).not.toBe(b);
    expect(floodGaugeLocator.key(reachWith({}))).toBeNull();
    expect(floodGaugeLocator.locate(reachWith({}))).toBeNull();
  });
});

describe("the graph reader", () => {
  // A chart.js 2.9-shaped chart: 681 x 715 CSS px, linear scales.
  const chart = (connected = true) => ({
    width: 681,
    height: 715,
    chartArea: { left: 69, top: 8, right: 671, bottom: 657 },
    canvas: { isConnected: connected, getBoundingClientRect: () => ({ left: 20, top: 96, width: 681, height: 715 }) },
    data: { datasets: [{ borderColor: "#50acff", data: [{ x: 0, y: 0 }, { x: 1, y: 1700 }, { x: 2, y: 3400 }] }] },
    isDatasetVisible: () => true,
    scales: {
      "x-axis-1": { isHorizontal: () => true, min: 0, max: 14, getPixelForValue: (v: number) => 69 + (v / 14) * 602 },
      "y-axis-1": { isHorizontal: () => false, min: 0, max: 3400, getPixelForValue: (v: number) => 657 - (v / 3400) * 649 },
    },
  });
  const stores = (tab: number) => ({ ui: { tabIndex: tab }, simulation: { config: { tabs: ["maps", "graph", "gauge1"] } } });
  const frame = { x: 300, y: 10, width: 1100, height: 800 };

  it("reads the open Graph tab's chart in host-page pixels: the flood-area line is zone 1", () => {
    const g = floodGraphRead.read(reachWith({ globals: { stores: stores(1), Chart: { instances: { 3: chart() } } }, frame }))!;
    expect(g.open).toBe(true);
    expect(g.plot).toEqual({ x: 300 + 20 + 69, y: 10 + 96 + 8, width: 602, height: 649 });
    expect(g.series).toHaveLength(1);
    expect(g.series[0]!.zone).toBe(1);
    expect(g.series[0]!.points.map((p) => [p.hour, p.acres])).toEqual([[0, 0], [24, 1700], [48, 3400]]);
    expect(g.series[0]!.points[2]).toMatchObject({ x: 300 + 20 + 69 + (2 / 14) * 602, y: 10 + 96 + 8 });
    expect(g.hours).toEqual({ min: 0, max: 14 * 24 });
    // `whole`: halfway along the drawn line.
    const p = pointOnGraph(g, 1, "whole", frame)!;
    expect(p.x).toBeCloseTo(300 + 20 + 69 + (1 / 14) * 602, 6);
  });

  it("says the graph is not open while another tab is (a gauge tab's chart is never read as the flood-area line)", () => {
    const g = floodGraphRead.read(reachWith({ globals: { stores: stores(2), Chart: { instances: { 4: chart() } } }, frame }))!;
    expect(g).toMatchObject({ open: false, plot: null, series: [] });
    expect(pointOnGraph(g, 1, "whole", frame)).toBeNull();
  });

  it("looks the chart up on every read: a chart no longer in the document is not read", () => {
    const g = floodGraphRead.read(reachWith({ globals: { stores: stores(1), Chart: { instances: { 3: chart(false) } } }, frame }))!;
    expect(g).toMatchObject({ open: true, plot: null, series: [] });
    expect(floodGraphRead.read(reachWith({}))).toBeNull();
  });
});

describe("the camera: read-only (plan 004, amendment 94(d))", () => {
  const vec = (x: number, y: number, z: number) => ({ x, y, z, set() {}, clone() { return vec(this.x, this.y, this.z); } });
  const camera = { position: vec(0.5, 0.5, 2), up: vec(0, 0, 1), projectionMatrix: { elements: Array(16).fill(0) }, matrixWorldInverse: { elements: Array(16).fill(0) }, updateMatrixWorld() {} };
  const controls = {
    camera,
    minDistance: 1,
    maxDistance: 4,
    maxPolarAngle: Math.PI * 0.45,
    minAzimuthAngle: -Math.PI * 0.4,
    maxAzimuthAngle: Math.PI * 0.4,
    getTarget(out: { x: number; y: number; z: number }, end: boolean) {
      expect(end).toBe(false);
      out.x = 0.5; out.y = 0.5; out.z = 0;
      return out;
    },
  };
  // The bridge hands the camera functions a reach whose camera()/controls() are the simulation's.
  const frameReach = reachWith({ globals: { hazbotCamera: camera, hazbotCameraControls: controls } });
  const reach = { ...frameReach, camera: () => floodCamera.camera(frameReach), controls: () => floodCamera.controls(frameReach) } as ReachIn;

  it("reads the live camera and the controls' current target and limits", () => {
    expect(snapshotCamera(reach)).toMatchObject({ position: [0.5, 0.5, 2], target: [0.5, 0.5, 0], up: [0, 0, 1] });
    expect(readLimits(reach, FLOOD_CAMERA_LIMITS)).toStrictEqual({ ...FLOOD_CAMERA_LIMITS });
  });

  it("refuses to write: a pose write throws, naming the rule", () => {
    expect(() => writePose(reach, { position: [0.5, 0.5, 1], target: [0.5, 0.5, 0], up: [0, 0, 1] })).toThrow(/read-only/);
  });

  it("is not ready without the patch's globals", () => {
    expect(floodCamera.camera(reachWith({}))).toEqual({ ok: false, reason: "no-camera" });
    expect(floodCamera.controls(reachWith({}))).toEqual({ ok: false, reason: "no-controls" });
  });
});

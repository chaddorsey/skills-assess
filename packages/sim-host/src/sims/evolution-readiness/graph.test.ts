// @vitest-environment jsdom
// Plan 022, unit ER4: the Evolution Readiness graph reader (`graph.ts`), from a synthetic `window.hazbotGraph.get()` in
// the store shape `er-charts/1` (unit ER8's store, docs/completion/022-ER8-draft.md "The store's shape"). ER8 rewrites
// the shell's charts.js and must pass this file UNEDITED (plan 022, ER8 Done-when).
// jsdom: the snapshot reader locates the charts' SVG marks in a document.
import { describe, expect, it } from "vitest";
import { ER_GRAPH_SERIES } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import { isGraphReader } from "../../bridge/graph";
import { erGraphRead, readErGraph, readErGraphSnapshot, toErGraph } from "./index";

// What the hook gives on `hawk-rabbit-evolution` (a line chart) and on `dam-plants-rabbits` (two bar charts), as the
// store holds them.
const LINE = {
  format: "er-charts/1",
  model: "hawk-rabbit-evolution",
  charts: [
    {
      id: "graph",
      kind: "line",
      region: null,
      title: "Rabbits",
      xTitle: "Time (s)",
      yTitle: "Number of rabbits",
      width: 500,
      height: 300,
      axis: { x: { min: 0, max: 100, ticks: 10, interval: 0.0545 }, y: { min: 0, max: 50, ticks: 5 } },
      series: [
        { name: "white-rabbits", label: "White rabbits", token: "--er-series-white-rabbits", values: [10, 12, 15], bars: null },
        { name: "brown-rabbits", label: "Brown rabbits", token: "--er-series-brown-rabbits", values: [5, 4, 3], bars: null },
      ],
    },
  ],
};
const BARS = {
  format: "er-charts/1",
  model: "dam-plants-rabbits",
  charts: ["top", "bottom"].map((region, i) => ({
    id: `chart${i + 1}`,
    kind: "bars",
    region,
    title: `Rabbits and plants in ${region} of the field`,
    xTitle: "Size",
    yTitle: "Number",
    width: 300,
    height: 250,
    axis: { y: { min: 0, max: 30, lines: 4 } },
    categories: ["Small", "Medium", "Big"],
    series: [
      { name: "rabbits", label: "Rabbits", token: "--er-series-rabbits", values: [1, 2, 3], bars: null },
      { name: "grass", label: "Plants", token: "--er-series-grass", values: [4, null, 6], bars: null },
    ],
  })),
};

const reachWith = (get: () => unknown, frame = { x: 0, y: 0 }): ReachIn =>
  ({
    global: (name: string) => (name === "hazbotGraph" ? { ok: true, value: { get } } : { ok: false, reason: "no-sim" }),
    find: (locator: { by: string; selector?: string }) => ({ ok: true, value: locator.by === "css" ? document.querySelector(locator.selector!) : null }),
    frameRect: () => ({ x: frame.x, y: frame.y, width: 1280, height: 800 }),
  }) as unknown as ReachIn;

// jsdom has no layout: each chart's svg is given a box.
const placeSvg = (id: string, box: { left: number; top: number; width: number; height: number }) => {
  const svg = document.querySelector(`#${id} svg`)!;
  (svg as any).getBoundingClientRect = () => ({ ...box, x: box.left, y: box.top, right: box.left + box.width, bottom: box.top + box.height });
};

describe("the Evolution Readiness graph reader (plan 022, unit ER4)", () => {
  it("returns series names that are all in ER_GRAPH_SERIES, as plain data (structuredClone round-trips it)", () => {
    for (const hook of [LINE, BARS]) {
      const r = readErGraph(reachWith(() => hook));
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const names = r.value.charts.flatMap((c) => c.series.map((s) => s.name));
      expect(names.length).toBeGreaterThan(0);
      for (const n of names) expect(ER_GRAPH_SERIES as readonly string[]).toContain(n);
      expect(structuredClone(r.value)).toEqual(r.value);
    }
    const line = readErGraph(reachWith(() => LINE));
    expect(line.ok && line.value.charts[0]!.series.map((s) => [s.name, s.values])).toEqual([
      ["white-rabbits", [10, 12, 15]],
      ["brown-rabbits", [5, 4, 3]],
    ]);
    const bars = readErGraph(reachWith(() => BARS));
    expect(bars.ok && bars.value.charts.map((c) => [c.id, c.region, c.series.map((s) => s.name)])).toEqual([
      ["chart1", "top", ["rabbits", "grass"]],
      ["chart2", "bottom", ["rabbits", "grass"]],
    ]);
  });

  it("keeps per-row bars by their names and leaves out a series or bar of no decided name", () => {
    const hook = {
      format: "er-charts/1",
      model: "hawk-rabbit-brown",
      charts: [
        {
          id: "chart1",
          kind: "bars",
          region: null,
          categories: ["Brown", "Sandy", "White"],
          series: [
            {
              name: "rabbits",
              label: "Rabbits",
              token: "--er-series-rabbits",
              values: [2, 5, 14],
              bars: [
                { name: "brown-rabbits", label: "Brown", token: "--er-series-brown-rabbits", tone: "full" },
                { name: "rabbits", label: "Sandy", token: "--er-series-brown-rabbits", tone: "light" },
                { name: "sandy", label: "x", token: null, tone: "full" },
              ],
            },
            { name: null, label: "Series 2", token: null, values: [1, 1, 1], bars: null },
          ],
        },
      ],
    };
    const r = readErGraph(reachWith(() => hook));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.charts[0]!.series).toHaveLength(1);
    expect(r.value.charts[0]!.series[0]!.bars!.map((b) => [b.name, b.label, b.tone])).toEqual([
      ["brown-rabbits", "Brown", "full"],
      ["rabbits", "Sandy", "light"],
    ]);
  });

  it("is no-graph without the hook, for another format, a malformed shape or a throwing get", () => {
    const none = { global: () => ({ ok: false, reason: "no-graph" }) } as unknown as ReachIn;
    expect(readErGraph(none)).toEqual({ ok: false, reason: "no-graph" });
    expect(readErGraph(reachWith(() => ({ ...LINE, format: "er-charts/2" })))).toEqual({ ok: false, reason: "no-graph" });
    expect(readErGraph(reachWith(() => ({ ...LINE, charts: [{ id: "graph", kind: "pie", series: [] }] })))).toEqual({ ok: false, reason: "no-graph" });
    expect(readErGraph(reachWith(() => { throw new Error("x"); }))).toEqual({ ok: false, reason: "no-graph" });
    expect(toErGraph(null)).toBeNull();
    expect(readErGraphSnapshot(reachWith(() => ({ format: "er-charts/1", model: "three-sunlight", charts: [] })))).toBeNull();
  });

  it("the bridge's snapshot: a line per series, zone = its place in ER_GRAPH_SERIES, points where the SVG drew them", () => {
    expect(isGraphReader(erGraphRead)).toBe(true);
    // ER1's and ER8's marks: polyline.er-line[data-series], one point per finite sample (user units = px of the svg).
    document.body.innerHTML =
      '<div id="graph"><svg width="500" height="300" viewBox="0 0 500 300">' +
      '<polyline class="er-line" data-series="0" points="52,200 60,190 70,180"/>' +
      '<polyline class="er-line" data-series="1" points="52,250 60,252 70,254"/></svg></div>';
    // Drawn at half size, at (300, 40) in the frame; the frame at (100, 10) on the page.
    placeSvg("graph", { left: 300, top: 40, width: 250, height: 150 });
    const snap = erGraphRead.read(reachWith(() => LINE, { x: 100, y: 10 }))!;
    expect(snap.open).toBe(true);
    expect(snap.canvas).toEqual({ x: 400, y: 50, width: 250, height: 150 });
    expect(snap.hours).toEqual({ min: 0, max: 100 });
    expect(snap.acres).toEqual({ min: 0, max: 50 });
    expect(snap.series.map((s) => [s.zone, ER_GRAPH_SERIES[s.zone - 1], s.points.length])).toEqual([
      [3, "white-rabbits", 3],
      [4, "brown-rabbits", 3],
    ]);
    expect(snap.series[0]!.points[1]).toEqual({ hour: 0.0545, acres: 12, x: 400 + 30, y: 50 + 95 });
    expect(structuredClone(snap)).toEqual(snap);
  });

  it("bars: one point per row with a value, the top middle of its rect; the dam's two charts both listed, in order", () => {
    const svg = (rects: string) => `<svg width="300" height="250">${rects}</svg>`;
    const rect = (r: number, s: number, x: number, y: number) => `<rect class="er-bar" data-row="${r}" data-series="${s}" x="${x}" y="${y}" width="10" height="5"/>`;
    document.body.innerHTML =
      `<div id="chart1">${svg(rect(0, 0, 50, 100) + rect(1, 0, 100, 90) + rect(2, 0, 150, 80) + rect(0, 1, 60, 70) + rect(2, 1, 160, 60))}</div>` +
      `<div id="chart2">${svg("")}</div>`;
    placeSvg("chart1", { left: 0, top: 0, width: 300, height: 250 });
    placeSvg("chart2", { left: 0, top: 300, width: 0, height: 0 });
    const snap = erGraphRead.read(reachWith(() => BARS))!;
    expect(snap.series.map((s) => [ER_GRAPH_SERIES[s.zone - 1], s.visible, s.points.length])).toEqual([
      ["rabbits", true, 3],
      ["grass", true, 2],
      ["rabbits", false, 0],
      ["grass", false, 0],
    ]);
    expect(snap.series[1]!.points.map((p) => [p.hour, p.acres, p.x, p.y])).toEqual([
      [0, 4, 65, 70],
      [2, 6, 165, 60],
    ]);
    expect(snap.hours).toEqual({ min: 0, max: 2 });
    // No chart shown: not open.
    placeSvg("chart1", { left: 0, top: 0, width: 0, height: 0 });
    expect(erGraphRead.read(reachWith(() => BARS))!.open).toBe(false);
  });
});

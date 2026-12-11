// @vitest-environment jsdom
// Plan 028, unit GR: Hazbot's highlight in the shell's charts (charts.js "Hazbot's highlight") and sim-host's graph
// control over it (`erGraphControl`, packages/sim-host/src/sims/evolution-readiness/graph-control.ts). The calls are
// the models' own shapes (as graph-hook.test.ts makes them). Asserted:
//  - a halo (`.er-halo`) is laid UNDER the named series' marks only, in the series' own colour token, in every chart
//    that draws the series; a stretch (`from`..`to`) halos only those samples or rows;
//  - a redraw keeps it (the line extended in place, the line redrawn, the bar chart redrawn); null clears it;
//  - it is never in the store: `hazbotGraph.get()` is byte-identical with and without it, and the reader's marks
//    (`polyline.er-line`, `rect.er-bar`) are untouched, so the graph reader reads the same snapshot series;
//  - a malformed spec changes nothing (-1); a series drawn nowhere marks nothing (0) and keeps nothing;
//  - sim-host's control: zone -> series name (contracts ER_GRAPH_SERIES, from 1), `highlighted()` back as the
//    bridge's spec, and the snapshot's `highlight`.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { ER_GRAPH_SERIES } from "@hazbot/contracts";
import { erGraphHighlight, erGraphHighlighted, readErGraphSnapshot } from "@hazbot/sim-host/sims/evolution-readiness";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, "charts.js"), "utf8");

const install = (model: string): { google: any; LabGrapher: any; hook: any } => {
  const win = window as any;
  delete win.google;
  delete win.LabGrapher;
  delete win.hazbotGraph;
  win.ErShell = { model };
  new Function("window", "document", SOURCE)(window, document);
  return { google: win.google, LabGrapher: win.LabGrapher, hook: win.hazbotGraph };
};

// A reach over this document (the frame's, in the page).
const reach = () =>
  ({
    global: (name: string) => (name in window ? { ok: true, value: (window as any)[name] } : { ok: false, reason: "no-graph" }),
    find: (l: { by: string; selector?: string; testId?: string }) => ({ ok: true, value: document.querySelector(l.by === "css" ? l.selector! : `[data-testid="${l.testId}"]`) }),
    frameRect: () => ({ x: 0, y: 0, width: 1280, height: 800 }),
  }) as any;

const zone = (name: string) => (ER_GRAPH_SERIES as readonly string[]).indexOf(name) + 1;
const halos = (id: string) => [...document.querySelectorAll(`#${id} .er-halo`)];

beforeEach(() => {
  document.body.innerHTML = '<div id="chart"></div><div id="chart1"></div><div id="chart2"></div><div id="graph"></div>';
});

function rabbitsLine() {
  const { LabGrapher, hook } = install("hawk-rabbit-evolution");
  const g = LabGrapher("#graph", { title: "Rabbits", xlabel: "Time (s)", ylabel: "Number of rabbits", xmin: 0, xmax: 100, ymin: 0, ymax: 50, sampleInterval: 1 });
  for (const v of [[3, 5], [4, 6], [8, 6], [9, 7]]) g.addSamples(v);
  return { g, hook };
}

function damBars() {
  const { google, hook } = install("dam-plants-rabbits");
  const draw = (id: string, rabbits: number[], grass: number[]) => {
    const t = new google.visualization.DataTable();
    t.addColumn("string", "Size");
    t.addColumn("number", "Rabbits");
    t.addColumn("number", "Plants");
    t.addRows(rabbits.map((r, i) => [["Small", "Medium", "Big"][i], r, grass[i]]));
    new google.visualization.ColumnChart(document.getElementById(id)).draw(t, { title: id, vAxis: { minValue: 0, maxValue: 30 } });
  };
  draw("chart1", [1, 2, 3], [4, 5, 6]);
  draw("chart2", [2, 2, 2], [7, 8, 9]);
  return { hook, draw };
}

describe("charts.js: Hazbot's highlight (plan 028, unit GR)", () => {
  it("a line: one halo under the named series only, in its token, before (under) its line", () => {
    const { hook } = rabbitsLine();
    const store = JSON.stringify(hook.get());
    const lines = document.querySelector("#graph svg")!.innerHTML;
    expect(hook.highlight({ series: "brown-rabbits" })).toBe(1);
    const [h] = halos("graph");
    expect(halos("graph")).toHaveLength(1);
    expect(h!.getAttribute("class")).toBe("er-halo er-halo-line");
    expect(h!.getAttribute("data-series")).toBe("1");
    expect(h!.getAttribute("style")).toBe("stroke:var(--er-series-brown-rabbits)");
    const line = document.querySelector('#graph polyline.er-line[data-series="1"]')!;
    expect(h!.nextElementSibling).toBe(line);
    expect(h!.getAttribute("points")).toBe(line.getAttribute("points"));
    // Not in the store; the reader's marks are untouched.
    expect(JSON.stringify(hook.get())).toBe(store);
    expect(document.querySelector("#graph svg")!.innerHTML.replace(/<polyline class="er-halo[^>]*><\/polyline>/g, "")).toBe(lines);
    expect(hook.highlighted()).toEqual({ series: "brown-rabbits" });
  });

  it("a line: a stretch halos only its samples; an extended line keeps the halo and grows it", () => {
    const { g, hook } = rabbitsLine();
    expect(hook.highlight({ series: "white-rabbits", from: 1, to: 2 })).toBe(1);
    const pts = document.querySelector('#graph polyline.er-line[data-series="0"]')!.getAttribute("points")!.split(" ");
    expect(halos("graph")[0]!.getAttribute("points")).toBe(pts.slice(1, 3).join(" "));
    // The whole series, then one more sample: the halo follows the line.
    hook.highlight({ series: "white-rabbits" });
    g.addSamples([10, 7]);
    const now = document.querySelector('#graph polyline.er-line[data-series="0"]')!.getAttribute("points");
    expect(halos("graph")).toHaveLength(1);
    expect(halos("graph")[0]!.getAttribute("points")).toBe(now);
    // A full redraw (a reset) keeps the highlight; with no samples there is nothing to halo, then it comes back.
    g.reset();
    expect(halos("graph")).toHaveLength(0);
    g.addSamples([1, 1]);
    expect(halos("graph")).toHaveLength(1);
    expect(hook.highlighted()).toEqual({ series: "white-rabbits" });
  });

  it("bars: every chart drawing the series is marked (both dam halves); a stretch marks only its rows; a redraw keeps it", () => {
    const { hook, draw } = damBars();
    expect(hook.highlight({ series: "rabbits" })).toBe(6);
    for (const id of ["chart1", "chart2"]) {
      expect(halos(id).map((h) => [h.getAttribute("class"), h.getAttribute("data-series"), h.getAttribute("data-row")])).toEqual([
        ["er-halo er-halo-bar", "0", "0"],
        ["er-halo er-halo-bar", "0", "1"],
        ["er-halo er-halo-bar", "0", "2"],
      ]);
      for (const h of halos(id)) {
        const bar = h.nextElementSibling!;
        expect(bar.matches(`rect.er-bar[data-series="0"][data-row="${h.getAttribute("data-row")}"]`)).toBe(true);
        expect(Number(h.getAttribute("x"))).toBeCloseTo(Number(bar.getAttribute("x")) - 4, 0);
        expect(h.getAttribute("style")).toBe("fill:var(--er-series-rabbits)");
      }
    }
    expect(hook.highlight({ series: "grass", from: 1, to: 2 })).toBe(4);
    expect(halos("chart1").map((h) => h.getAttribute("data-row"))).toEqual(["1", "2"]);
    draw("chart1", [3, 3, 3], [1, 1, 1]);
    expect(halos("chart1").map((h) => [h.getAttribute("data-series"), h.getAttribute("data-row")])).toEqual([["1", "1"], ["1", "2"]]);
  });

  it("null clears; a malformed spec changes nothing; a series drawn nowhere marks nothing and keeps nothing", () => {
    const { hook } = rabbitsLine();
    hook.highlight({ series: "white-rabbits" });
    expect(hook.highlight({ series: "not-a-series" })).toBe(-1);
    expect(hook.highlight({ series: "rabbits", from: Number.NaN })).toBe(-1);
    expect(hook.highlight("rabbits")).toBe(-1);
    expect(halos("graph")).toHaveLength(1);
    expect(hook.highlight({ series: "foxes" })).toBe(0);
    expect(halos("graph")).toHaveLength(0);
    expect(hook.highlighted()).toBeNull();
    hook.highlight({ series: "white-rabbits" });
    expect(hook.highlight(null)).toBe(0);
    expect(halos("graph")).toHaveLength(0);
    expect(hook.highlighted()).toBeNull();
  });
});

describe("sim-host erGraphControl over the shell's hook (plan 028, unit GR)", () => {
  it("highlight: zone -> name; the snapshot and highlighted() say what is marked; null clears", () => {
    rabbitsLine();
    const r = reach();
    expect(erGraphHighlight(r, { zone: zone("brown-rabbits"), fromHour: 1, toHour: 3 })).toBe(true);
    expect(halos("graph")).toHaveLength(1);
    expect(erGraphHighlighted(r)).toEqual({ zone: zone("brown-rabbits"), fromHour: 1, toHour: 3 });
    // jsdom has no layout: give the chart a box so the snapshot reads it.
    const svg = document.querySelector("#graph svg")! as any;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 300, x: 0, y: 0, right: 500, bottom: 300 });
    expect(readErGraphSnapshot(r)?.highlight).toEqual({ zone: zone("brown-rabbits"), fromHour: 1, toHour: 3 });
    // A series drawn nowhere, a zone outside the vocabulary, a fractional zone: false.
    expect(erGraphHighlight(r, { zone: zone("foxes") })).toBe(false);
    expect(erGraphHighlight(r, { zone: ER_GRAPH_SERIES.length + 1 })).toBe(false);
    expect(erGraphHighlight(r, { zone: 1.5 })).toBe(false);
    expect(erGraphHighlight(r, null)).toBe(true);
    expect(erGraphHighlighted(r)).toBeNull();
    expect(halos("graph")).toHaveLength(0);
  });

  it("a hook without highlight (a bundle built before this unit): false, nothing thrown", () => {
    (window as any).hazbotGraph = { get: () => ({ format: "er-charts/1", model: null, charts: [] }) };
    expect(erGraphHighlight(reach(), { zone: 1 })).toBe(false);
    expect(erGraphHighlighted(reach())).toBeNull();
  });
});

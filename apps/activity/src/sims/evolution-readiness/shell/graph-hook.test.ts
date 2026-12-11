// @vitest-environment jsdom
// Plan 022, unit ER4: the shell's graph hook `window.hazbotGraph.get()` (the marked block at the end of
// shell/charts.js) gives the store shape `er-charts/1` (unit ER8's) for what the models drew, and sim-host's reader
// (`readErGraph`, the contract) reads it by the decided series names. The calls are the models' own shapes. Only the
// contract is asserted here, so ER8's rewrite of charts.js (whose `get` is its store's `snapshot()`) passes it too.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import { ER_GRAPH_SERIES } from "@hazbot/contracts";
import { readErGraph } from "@hazbot/sim-host/sims/evolution-readiness";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, "charts.js"), "utf8");

// charts.js is a classic browser script; the shell names the incarnation in `ErShell.model` before it loads.
const install = (model: string): { google: any; LabGrapher: any; get: () => any } => {
  const win = window as any;
  delete win.google;
  delete win.LabGrapher;
  delete win.hazbotGraph;
  win.ErShell = { model };
  new Function("window", "document", SOURCE)(window, document);
  return { google: win.google, LabGrapher: win.LabGrapher, get: () => win.hazbotGraph.get() };
};
const reach = () => ({ global: (name: string) => (name in window ? { ok: true, value: (window as any)[name] } : { ok: false, reason: "no-graph" }) }) as any;

beforeEach(() => {
  document.body.innerHTML = '<div id="chart"></div><div id="chart1"></div><div id="chart2"></div><div id="graph"></div>';
});

describe("window.hazbotGraph (plan 022, unit ER4)", () => {
  it("hawk-rabbit-evolution: the line graph's samples, as white-rabbits and brown-rabbits", () => {
    const { LabGrapher, get } = install("hawk-rabbit-evolution");
    expect(get()).toEqual({ format: "er-charts/1", model: "hawk-rabbit-evolution", charts: [] });
    const g = LabGrapher("#graph", { title: "Rabbits", xlabel: "Time (s)", ylabel: "Number of rabbits", xmin: 0, xmax: 100, ymin: 0, ymax: 50, sampleInterval: 0.0545 });
    g.addSamples([3, 5]);
    g.addSamples([4, 6]);
    const hook = get();
    expect(hook.format).toBe("er-charts/1");
    expect(hook.model).toBe("hawk-rabbit-evolution");
    expect(hook.charts).toHaveLength(1);
    const c = hook.charts[0];
    expect([c.id, c.kind, c.region, c.title, c.xTitle, c.yTitle]).toEqual(["graph", "line", null, "Rabbits", "Time (s)", "Number of rabbits"]);
    expect(c.axis.x).toMatchObject({ min: 0, max: 100, interval: 0.0545 });
    expect(c.axis.y).toMatchObject({ min: 0, max: 50 });
    expect(c.series.map((s: any) => [s.name, s.token, s.values, s.bars])).toEqual([
      ["white-rabbits", "--er-series-white-rabbits", [3, 4], null],
      ["brown-rabbits", "--er-series-brown-rabbits", [5, 6], null],
    ]);
    expect(structuredClone(hook)).toEqual(hook);
    // The reader takes it as it is, by decided names.
    const r = readErGraph(reach());
    expect(r.ok && r.value.charts[0]!.series.map((s) => s.name)).toEqual(["white-rabbits", "brown-rabbits"]);
    // A reset empties the series.
    g.reset();
    expect(get().charts[0].series).toEqual([]);
  });

  it("dam-plants-rabbits: two bar charts, top and bottom, each with rabbits and grass", () => {
    const { google, get } = install("dam-plants-rabbits");
    for (const id of ["chart1", "chart2"]) {
      const data = new google.visualization.DataTable();
      data.addColumn("string", "Size");
      data.addColumn("number", "Rabbits");
      data.addColumn({ type: "string", role: "style" });
      data.addColumn("number", "Plants");
      data.addColumn({ type: "string", role: "style" });
      data.addRows([["Small", 0, "", 0, ""], ["Medium", 0, "", 0, ""], ["Big", 0, "", 0, ""]]);
      data.setValue(1, 1, id === "chart1" ? 7 : 2);
      data.setValue(2, 3, 9);
      new google.visualization.ColumnChart(document.getElementById(id)).draw(data, { title: id, width: 300, height: 250, vAxis: { minValue: 0, maxValue: 30 } });
    }
    const hook = get();
    expect(hook.charts.map((c: any) => [c.id, c.kind, c.region, c.categories, c.series.map((s: any) => [s.name, s.label, s.values])])).toEqual([
      ["chart1", "bars", "top", ["Small", "Medium", "Big"], [["rabbits", "Rabbits", [0, 7, 0]], ["grass", "Plants", [0, 0, 9]]]],
      ["chart2", "bars", "bottom", ["Small", "Medium", "Big"], [["rabbits", "Rabbits", [0, 2, 0]], ["grass", "Plants", [0, 0, 9]]]],
    ]);
    expect(hook.charts[0].axis.y).toMatchObject({ min: 0, max: 30 });
    expect(hook.charts[0]).toMatchObject({ width: 300, height: 250 });
    // A redraw replaces the chart's entry, it does not add one.
    expect(structuredClone(hook)).toEqual(hook);
  });

  it("hawk-rabbit-brown: the fixed one-series chart, with its rows named (K13: the values stay upstream's)", () => {
    const { google, get } = install("hawk-rabbit-brown");
    const data = new google.visualization.DataTable();
    data.addColumn("string", "Color");
    data.addColumn("number", "Rabbits");
    data.addRows([["Brown", 2], ["Sandy", 5], ["White", 14]]);
    new google.visualization.ColumnChart(document.getElementById("chart1")).draw(data, {});
    const s = get().charts[0].series[0];
    expect([s.name, s.values]).toEqual(["rabbits", [2, 5, 14]]);
    expect(s.bars.map((b: any) => [b.name, b.label, b.token, b.tone])).toEqual([
      ["brown-rabbits", "Brown", "--er-series-brown-rabbits", "full"],
      ["rabbits", "Sandy", "--er-series-brown-rabbits", "light"],
      ["white-rabbits", "White", "--er-series-white-rabbits", "full"],
    ]);
  });

  it("every series name the hook gives on a mapped page is a decided one; a page with no chart gives none", () => {
    const { LabGrapher, get } = install("super-model-foxes-open");
    LabGrapher("#graph", {}).addSamples([1, 2, 3, 4]);
    const names = get().charts.flatMap((c: any) => c.series.map((s: any) => s.name));
    expect(names).toEqual(["grass", "rabbits", "hawks", "foxes"]);
    for (const n of names) expect(ER_GRAPH_SERIES as readonly string[]).toContain(n);
    expect(install("three-sunlight").get().charts).toEqual([]);
  });
});

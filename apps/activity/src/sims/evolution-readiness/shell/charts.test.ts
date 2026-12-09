// @vitest-environment jsdom
// Plan 022 (K7), unit ER1: our charts (shell/charts.js) present the interfaces the models call —
// `google.visualization.DataTable` / `ColumnChart` and `LabGrapher` — and draw them as SVG.
// The calls below are the models' own shapes (for example `field-one-plant-variation.coffee`:
// three columns, the third a style role, ten rows, `setValue(i, 1, n)`, then `draw`).
// Colours are deliberately not asserted here: ER8 takes them from tokens and must pass this file
// unedited.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(join(HERE, "charts.js"), "utf8");

interface Grapher {
  addSamples(values: number[]): void;
  reset(): void;
  data(): number[][];
}

// charts.js is a classic browser script that installs window.google and window.LabGrapher.
const install = (): { google: any; LabGrapher: (selector: string, options: object) => Grapher } => {
  const win = window as any;
  delete win.google;
  delete win.LabGrapher;
  new Function("window", "document", SOURCE)(window, document);
  return { google: win.google, LabGrapher: win.LabGrapher };
};

beforeEach(() => {
  document.body.innerHTML = '<div id="chart"></div><div id="graph"></div>';
});

describe("ColumnChart", () => {
  it("a chart drawn from a DataTable of 10 rows renders 10 bars whose data-value are the values", () => {
    const { google } = install();
    const data = new google.visualization.DataTable();
    data.addColumn("string", "Plant Type (Leaf Size)");
    data.addColumn("number", "Flowers");
    data.addColumn({ type: "string", role: "style" });
    const rows = Array.from({ length: 10 }, (_, i) => [String(i + 1), 0, "color: #D34441"]);
    data.addRows(rows);
    const values = [3, 0, 7, 1, 12, 5, 0, 2, 9, 4];
    values.forEach((v, i) => data.setValue(i, 1, v));
    const chart = new google.visualization.ColumnChart(document.getElementById("chart"));
    chart.draw(data, { title: "Number of Flowers", hAxis: { title: "Plant Type (Leaf Size)" }, vAxis: { title: "Flowers", minValue: 0, maxValue: 10, gridlines: { count: 6 } }, legend: { position: "none" }, width: 500, height: 400 });

    const bars = [...document.querySelectorAll("#chart svg .er-bar")];
    expect(bars).toHaveLength(10);
    expect(bars.map((b) => b.getAttribute("data-value"))).toEqual(values.map(String));
    // A value above maxValue still fits: the tallest bar is no taller than the plot.
    const heights = bars.map((b) => Number(b.getAttribute("height")));
    expect(Math.max(...heights)).toBeLessThanOrEqual(400);
    expect(heights[4]!).toBeGreaterThan(heights[2]!);
    // Redrawing replaces the drawing, it does not add to it.
    data.setValue(0, 1, 6);
    chart.draw(data, {});
    expect(document.querySelectorAll("#chart svg")).toHaveLength(1);
    expect(document.querySelectorAll("#chart .er-bar")[0]!.getAttribute("data-value")).toBe("6");
  });

  it("two series (the dam charts' shape) give two bars per row", () => {
    const { google } = install();
    const data = new google.visualization.DataTable();
    data.addColumn("string", "Types");
    data.addColumn("number", "Number of rabbits");
    data.addColumn({ type: "string", role: "style" });
    data.addColumn("number", "Number of plants");
    data.addColumn({ type: "string", role: "style" });
    data.addRows([
      ["Small", 1, "color: #b77738", 2, "color: #00FF00"],
      ["Medium", 3, "color: #6b5021", 4, "color: #00CC00"],
      ["Big", 5, "color: #4c190a", 6, "color: #008800"],
    ]);
    new google.visualization.ColumnChart(document.getElementById("chart")).draw(data, { title: "Rabbits and plants in top of the field" });
    const bars = [...document.querySelectorAll("#chart .er-bar")];
    expect(bars.map((b) => b.getAttribute("data-value"))).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(bars.map((b) => b.getAttribute("data-series"))).toEqual(["0", "1", "0", "1", "0", "1"]);
  });

  it("google.load is harmless and setOnLoadCallback calls back", async () => {
    const { google } = install();
    expect(() => google.load("visualization", "1", { packages: ["corechart"] })).not.toThrow();
    await new Promise<void>((resolve) => google.setOnLoadCallback(resolve));
  });
});

describe("LabGrapher", () => {
  it("after addSamples([3,5]) twice it has 2 series of 2 points; reset() empties them", () => {
    const { LabGrapher } = install();
    const graph = LabGrapher("#graph", { title: "Number of rabbits", xlabel: "Time (s)", ylabel: "Number of rabbits", xmax: 100, xmin: 0, ymax: 50, ymin: 0, sampleInterval: 0.0545, dataColors: [[153, 153, 153], [153, 85, 0]] });
    graph.addSamples([3, 5]);
    graph.addSamples([3, 5]);
    expect(graph.data()).toEqual([[3, 3], [5, 5]]);
    const lines = [...document.querySelectorAll("#graph svg .er-line")];
    expect(lines).toHaveLength(2);
    expect(lines.map((l) => (l.getAttribute("points") ?? "").trim().split(/\s+/).filter(Boolean).length)).toEqual([2, 2]);

    graph.reset();
    expect(graph.data()).toEqual([]);
    expect(document.querySelectorAll("#graph .er-line")).toHaveLength(0);
    expect(document.querySelectorAll("#graph svg")).toHaveLength(1);
  });
});

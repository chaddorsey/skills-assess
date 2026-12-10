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

// ---------------------------------------------------------------------------------------------
// Plan 022, unit ER8. Everything above is ER1's, unedited. Below: the series tokens, the
// legend, the axis titles against what each model passes (fixtures/evolution-readiness/
// chart-options.json, recorded from the compiled models by scripts/er-chart-options.mjs), the
// per-incarnation series mapping and the plain-data store.
// ---------------------------------------------------------------------------------------------

const REPO = join(HERE, "..", "..", "..", "..", "..", "..");
const TOKENS_CSS = readFileSync(join(HERE, "charts-tokens.css"), "utf8");
const CHARTS_CSS = readFileSync(join(HERE, "charts.css"), "utf8");
const OPTIONS: { pin: string; incarnations: Record<string, { graph: string; model: string; charts: any[] }> } = JSON.parse(
  readFileSync(join(REPO, "fixtures", "evolution-readiness", "chart-options.json"), "utf8"),
);
const MANIFEST: { pin: unknown; incarnations: { id: string; graph: string; scripts: string[]; domIds: string[] }[] } = JSON.parse(
  readFileSync(join(HERE, "..", "incarnations.json"), "utf8"),
);

// Plan 022, ER4 "Series (decided)".
const DECIDED = ["plants", "rabbits", "white-rabbits", "brown-rabbits", "hawks", "foxes", "grass", "flowers-by-leaf-size", "flowers-by-root-size", "by-size-top", "by-size-bottom"];
const WITH_GRAPH = MANIFEST.incarnations.filter((i) => i.graph !== "none");
const TOKEN_NAMES = [...TOKENS_CSS.matchAll(/(--er-[a-z0-9-]+)\s*:/g)].map((m) => m[1]!);
const text = (el: Element | null): string => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const texts = (root: ParentNode, selector: string): string[] => [...root.querySelectorAll(selector)].map(text);

// Draws one incarnation's charts as its model does: the recorded table and options, then values.
const replay = (id: string): { win: any; charts: any[]; graphs: Grapher[] } => {
  const inc = OPTIONS.incarnations[id]!;
  document.body.innerHTML = inc.charts.map((c) => `<div id="${c.element}"></div>`).join("");
  const { google, LabGrapher } = install();
  const win = window as any;
  win.ErCharts.use(id);
  const graphs: Grapher[] = [];
  for (const c of inc.charts) {
    if (c.library === "ColumnChart") {
      const table = new google.visualization.DataTable();
      c.columns.forEach((col: any, i: number) => (col.role ? table.addColumn({ type: "string", role: col.role }) : table.addColumn(i === 0 ? "string" : "number", col.label)));
      table.addRows(c.rows.map((r: unknown[]) => [...r]));
      new google.visualization.ColumnChart(document.getElementById(c.element)).draw(table, c.options);
    } else {
      const graph = LabGrapher(`#${c.element}`, c.options);
      const n = win.ErCharts.MAPPING[id][c.element].series.length;
      graph.addSamples(Array.from({ length: n }, (_, i) => 10 + i));
      graph.addSamples(Array.from({ length: n }, (_, i) => 12 + i));
      graphs.push(graph);
    }
  }
  return { win, charts: inc.charts, graphs };
};

describe("ER8: series colours are tokens", () => {
  it("charts.js holds no colour literal", () => {
    expect(SOURCE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(SOURCE).not.toMatch(/\b(rgba?|hsla?|oklch|oklab|color-mix)\s*\(/);
    expect(SOURCE).not.toMatch(/["'](red|green|blue|black|white|gr[ae]y|brown|orange)["']/);
  });

  it("charts-tokens.css defines exactly --er-series-<name> for the eleven decided names, each a hex colour", () => {
    expect([...TOKEN_NAMES].sort()).toEqual(DECIDED.map((n) => `--er-series-${n}`).sort());
    for (const name of DECIDED) expect(TOKENS_CSS).toMatch(new RegExp(`--er-series-${name}:\\s*#[0-9a-f]{6};`));
    const { win } = replay("hawk-rabbit-evolution");
    expect(Object.keys(win.ErCharts.SERIES).sort()).toEqual([...DECIDED].sort());
  });

  it("charts.css sets no series colour: the only colour literals are the grid and the two base-token fallbacks", () => {
    const rules = CHARTS_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
    const literals = [...rules.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)].map((m) => m[0]);
    expect([...new Set(literals)].sort()).toEqual(["#434e56", "#ffffff", "rgba(0, 0, 0, 0.1)"]);
    expect(rules).not.toContain("--er-series-");
  });
});

describe("ER8: the recorded options and the mapping cover the 19 incarnations with a graph", () => {
  it("the fixture is the manifest's 13 bar and 6 line incarnations, from the same pin", () => {
    expect(WITH_GRAPH).toHaveLength(19);
    expect(WITH_GRAPH.filter((i) => i.graph === "bars")).toHaveLength(13);
    expect(WITH_GRAPH.filter((i) => i.graph === "line")).toHaveLength(6);
    expect(Object.keys(OPTIONS.incarnations)).toEqual(WITH_GRAPH.map((i) => i.id));
    expect(OPTIONS.pin).toEqual(MANIFEST.pin);
    for (const inc of WITH_GRAPH) {
      const rec = OPTIONS.incarnations[inc.id]!;
      expect(rec.graph).toBe(inc.graph);
      expect(inc.scripts).toContain(rec.model);
      expect(rec.charts.length).toBeGreaterThan(0);
      for (const c of rec.charts) {
        expect(c.library).toBe(inc.graph === "bars" ? "ColumnChart" : "LabGrapher");
        expect(inc.domIds).toContain(c.element);
      }
    }
  });

  it("MAPPING names, for every recorded chart, one decided series per series the model draws", () => {
    const { win } = replay("hawk-rabbit-evolution");
    const { MAPPING, SERIES } = win.ErCharts;
    expect(Object.keys(MAPPING).sort()).toEqual(WITH_GRAPH.map((i) => i.id).sort());
    for (const inc of WITH_GRAPH) {
      const rec = OPTIONS.incarnations[inc.id]!;
      expect(Object.keys(MAPPING[inc.id]).sort()).toEqual(rec.charts.map((c) => c.element).sort());
      for (const c of rec.charts) {
        const map = MAPPING[inc.id][c.element];
        for (const name of map.series) expect(SERIES[name]).toBeDefined();
        if (c.library === "ColumnChart") {
          expect(map.series).toHaveLength(c.columns.filter((col: any, i: number) => i > 0 && !col.role).length);
          if (map.bars) {
            expect(map.bars).toHaveLength(c.rows.length);
            for (const b of map.bars) expect(SERIES[b.name]).toBeDefined();
          }
        } else if (c.options.dataColors) {
          // A model never samples more series than it names colours for.
          expect(map.series.length).toBeLessThanOrEqual(c.options.dataColors.length);
        }
      }
    }
  });
});

// The series each chart draws, read from the models at the pin (interactives/models/<name>.coffee):
// which organisms the step handler counts, in the order it gives them to `addSamples` or the
// number columns of its table. Written out here so that a changed MAPPING fails a test.
const EXPECTED_SERIES: Record<string, Record<string, string[]>> = {
  "five-sunlight-three-plants-graph": { chart: ["flowers-by-leaf-size"] }, // flowering plants by `size`
  "five-water-three-plants": { chart: ["flowers-by-root-size"] }, // flowering plants by `root size`
  "field-three-plants-breed-true": { chart: ["flowers-by-leaf-size"] },
  "field-one-plant-variation": { chart: ["flowers-by-leaf-size"] },
  "field-water-one-plant-variation": { chart: ["flowers-by-root-size"] },
  "rabbit-controllable": { graph: ["plants"] }, // addSamples [plants]
  "rabbit-controllable-multi": { graph: ["plants"] },
  "hawk-controllable": { graph: ["white-rabbits", "brown-rabbits"] }, // addSamples [whiteRabbits, brownRabbits]
  "hawk-rabbit-evolution": { graph: ["white-rabbits", "brown-rabbits"] }, // countRabbits()
  "mountain-sunlight-variation": { chart: ["flowers-by-leaf-size"] },
  "mountain-sunlight-variation-chart": { chart: ["flowers-by-leaf-size"] },
  "grass-variation": { chart: ["grass"] }, // plants by `roots`
  "dam-plants-rabbits": { chart1: ["rabbits", "grass"], chart2: ["rabbits", "grass"] }, // columns 1 and 3
  "dam-plants-rabbits-reverse": { chart1: ["rabbits", "grass"], chart2: ["rabbits", "grass"] },
  "super-model-foxes-open": { graph: ["grass", "rabbits", "hawks", "foxes"] }, // [plants, rabbits, hawks, foxes]
  "super-model-no-foxes": { graph: ["grass", "rabbits", "hawks"] }, // [plants, rabbits, hawks]
  "dam-plants": { chart1: ["by-size-top"], chart2: ["by-size-bottom"] },
  "hawk-rabbit-snow": { chart1: ["rabbits"] }, // rows: brown, white
  "hawk-rabbit-brown": { chart1: ["rabbits"] }, // rows: brown, sandy, white (fixed numbers)
};

describe("ER8: the mapping is the one read from the models", () => {
  it("MAPPING's series are EXPECTED_SERIES, and every decided series is drawn somewhere", () => {
    const { win } = replay("hawk-rabbit-evolution");
    const { MAPPING } = win.ErCharts;
    const actual = Object.fromEntries(Object.entries(MAPPING).map(([id, charts]) => [id, Object.fromEntries(Object.entries(charts as object).map(([el, m]) => [el, (m as any).series]))]));
    expect(actual).toEqual(EXPECTED_SERIES);
    expect(MAPPING["hawk-rabbit-snow"].chart1.bars.map((b: any) => b.name)).toEqual(["brown-rabbits", "white-rabbits"]);
    const used = new Set<string>(Object.values(MAPPING).flatMap((charts) => Object.values(charts as object).flatMap((m: any) => [...m.series, ...(m.bars ?? []).map((b: any) => b.name)])));
    expect([...used].sort()).toEqual([...DECIDED].sort());
  });
});

describe("ER8: each incarnation's chart, drawn from what its model passes", () => {
  for (const inc of WITH_GRAPH) {
    it(`${inc.id}: titles are the model's options, every series has a legend entry with its label, marks are painted by tokens`, () => {
      const { win, charts } = replay(inc.id);
      const store = win.ErCharts.snapshot();
      expect(store.model).toBe(inc.id);
      expect(store.charts.map((c: any) => c.id)).toEqual(charts.map((c) => c.element));

      charts.forEach((c, index) => {
        const root = document.getElementById(c.element)!;
        const entry = store.charts[index];
        const o = c.options;
        const bars = c.library === "ColumnChart";

        // Axis titles equal the options the model passed.
        expect(o.title).toBeTruthy();
        expect(texts(root, ".er-title").join(" ")).toBe(o.title);
        expect(texts(root, ".er-axis-title-x")).toEqual([bars ? o.hAxis.title : o.xlabel]);
        expect(texts(root, ".er-axis-title-y")).toEqual([bars ? o.vAxis.title : o.ylabel]);
        expect([entry.title, entry.xTitle, entry.yTitle]).toEqual(bars ? [o.title, o.hAxis.title, o.vAxis.title] : [o.title, o.xlabel, o.ylabel]);

        // Every series drawn has a legend entry whose text is the series' label.
        const drawn: { name: string; label: string; token: string }[] = entry.series.flatMap((s: any) => s.bars ?? [s]);
        expect(drawn.length).toBeGreaterThan(0);
        const legend = [...root.querySelectorAll(".er-legend-entry")];
        expect(legend.map((g) => text(g.querySelector(".er-legend-label")))).toEqual(drawn.map((s) => s.label));
        expect(legend.map((g) => g.getAttribute("data-series-name"))).toEqual(drawn.map((s) => s.name));
        for (const s of drawn) {
          expect(s.label).toBeTruthy();
          expect(DECIDED).toContain(s.name);
        }
        if (bars) {
          const labels = c.columns.filter((col: any, i: number) => i > 0 && !col.role).map((col: any) => col.label);
          expect(entry.series.map((s: any) => s.label)).toEqual(labels);
          expect(entry.categories).toEqual(c.rows.map((r: unknown[]) => r[0]));
        }

        // Colours come from --er-series-* tokens that charts-tokens.css defines.
        const marks = [...root.querySelectorAll(bars ? ".er-bar" : ".er-line")];
        expect(marks.length).toBe(bars ? c.rows.length * entry.series.length : entry.series.length);
        const swatches = [...root.querySelectorAll(".er-legend-swatch")];
        expect(swatches).toHaveLength(drawn.length);
        for (const mark of [...marks, ...swatches]) {
          const style = mark.getAttribute("style") ?? "";
          const m = /^(fill|stroke):var\((--er-series-[a-z-]+)\)$/.exec(style);
          expect(m, style).not.toBeNull();
          expect(TOKEN_NAMES).toContain(m![2]);
          expect(mark.getAttribute("fill")).toBeNull();
          expect(mark.getAttribute("stroke")).toBeNull();
        }
        for (const mark of marks) expect(mark.getAttribute("style")).toContain(`var(${mark.getAttribute("data-token")})`);
        if (!bars) expect(marks.map((l) => l.getAttribute("data-series-name"))).toEqual(win.ErCharts.MAPPING[inc.id][c.element].series);
      });
    });
  }

  it("the swatches are 29 px wide and the legend sits under the plot", () => {
    replay("dam-plants-rabbits");
    const root = document.getElementById("chart1")!;
    const axisY = Number(root.querySelector(".er-axis")!.getAttribute("y1"));
    for (const s of root.querySelectorAll("rect.er-legend-swatch")) {
      expect(s.getAttribute("width")).toBe("29");
      expect(Number(s.getAttribute("y"))).toBeGreaterThan(axisY);
    }
    replay("super-model-foxes-open");
    const lines = [...document.querySelectorAll("#graph line.er-legend-swatch")];
    expect(lines).toHaveLength(4);
    for (const l of lines) expect(Number(l.getAttribute("x2")) - Number(l.getAttribute("x1"))).toBeCloseTo(29, 5);
  });

  it("hawk-rabbit-brown keeps upstream's fixed values (K13): 2, 5 and 14, whatever the model counts", () => {
    replay("hawk-rabbit-brown");
    const bars = [...document.querySelectorAll("#chart1 .er-bar")];
    expect(bars.map((b) => b.getAttribute("data-value"))).toEqual(["2", "5", "14"]);
    expect(bars.map((b) => b.getAttribute("data-series-name"))).toEqual(["brown-rabbits", "rabbits", "white-rabbits"]);
    expect(bars.map((b) => b.getAttribute("data-token"))).toEqual(["--er-series-brown-rabbits", "--er-series-brown-rabbits", "--er-series-white-rabbits"]);
    expect(bars.map((b) => b.getAttribute("data-tone"))).toEqual([null, "light", null]);
    expect(texts(document, "#chart1 .er-legend-label")).toEqual(["Brown", "Sandy", "White"]);
  });

  it("the dam pages name the half of the field each chart counts", () => {
    const { win } = replay("dam-plants");
    expect(win.ErCharts.snapshot().charts.map((c: any) => [c.id, c.region, c.series[0].name])).toEqual([["chart1", "top", "by-size-top"], ["chart2", "bottom", "by-size-bottom"]]);
    const both = replay("dam-plants-rabbits-reverse").win.ErCharts.snapshot();
    expect(both.charts.map((c: any) => [c.id, c.region, c.series.map((s: any) => s.name)])).toEqual([["chart1", "top", ["rabbits", "grass"]], ["chart2", "bottom", ["rabbits", "grass"]]]);
  });
});

describe("ER8: tick labels", () => {
  const ticks = (selector: string): number[] => texts(document, selector).map(Number);

  it("every line chart's ticks are evenly spaced whole numbers from the model's minimum to its maximum", () => {
    for (const inc of WITH_GRAPH.filter((i) => i.graph === "line")) {
      const { charts } = replay(inc.id);
      const o = charts[0].options;
      for (const [selector, lo, hi] of [["#graph .er-tick-x", o.xmin, o.xmax], ["#graph .er-tick-y", o.ymin, o.ymax]] as const) {
        const t = ticks(selector);
        expect(t.length, `${inc.id} ${selector}`).toBeGreaterThanOrEqual(3);
        expect(t[0]).toBe(lo);
        expect(t[t.length - 1]).toBe(hi);
        const step = t[1]! - t[0]!;
        expect([1, 2, 5]).toContain(step / 10 ** Math.floor(Math.log10(step)));
        t.forEach((v, i) => expect(v).toBe(lo + i * step));
      }
    }
  });

  it("hawk-controllable's time axis reads 0, 2, … 20 (ER1 drew 0 1 3 4 5 7 8 …)", () => {
    replay("hawk-controllable");
    expect(ticks("#graph .er-tick-x")).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
    expect(ticks("#graph .er-tick-y")).toEqual([0, 10, 20, 30, 40, 50, 60, 70, 80]);
  });

  it("a bar chart's axis starts at the model's minimum, ends at its maximum and grows in whole steps when a count passes it", () => {
    const { google } = install();
    document.body.innerHTML = '<div id="chart"></div>';
    const table = new google.visualization.DataTable();
    table.addColumn("string", "Types");
    table.addColumn("number", "Number of plants");
    table.addRows([["Small", 0], ["Medium", 0], ["Big", 0]]);
    const chart = new google.visualization.ColumnChart(document.getElementById("chart"));
    const options = { vAxis: { minValue: 0, maxValue: 10, gridlines: { count: 6 } }, width: 300, height: 250 };
    chart.draw(table, options);
    expect(ticks("#chart .er-tick-y")).toEqual([0, 2, 4, 6, 8, 10]);
    table.setValue(2, 1, 37);
    chart.draw(table, { ...options, vAxis: { ...options.vAxis, gridlines: { count: -1 } } });
    expect(ticks("#chart .er-tick-y")).toEqual([0, 10, 20, 30, 40]);
    const bar = document.querySelectorAll("#chart .er-bar")[2]!;
    expect(Number(bar.getAttribute("y"))).toBeGreaterThan(0);
  });
});

describe("ER8: the store is plain data, apart from the drawing", () => {
  it("snapshot() survives structuredClone unchanged and holds what the model gave", () => {
    const { win, graphs } = replay("super-model-foxes-open");
    const snap = win.ErCharts.snapshot();
    expect(structuredClone(snap)).toEqual(snap);
    expect(JSON.parse(JSON.stringify(win.ErCharts.store))).toEqual(snap);
    expect(snap.format).toBe("er-charts/1");
    const [chart] = snap.charts;
    expect(chart.kind).toBe("line");
    expect(chart.axis).toEqual({ x: { min: 0, max: 100, ticks: 10, interval: 0.0545 }, y: { min: 0, max: 50, ticks: 10 } });
    expect(chart.series.map((s: any) => [s.name, s.label, s.token, s.values])).toEqual([
      ["grass", "Grass", "--er-series-grass", [10, 12]],
      ["rabbits", "Rabbits", "--er-series-rabbits", [11, 13]],
      ["hawks", "Hawks", "--er-series-hawks", [12, 14]],
      ["foxes", "Foxes", "--er-series-foxes", [13, 15]],
    ]);
    // A snapshot is a copy: changing it changes neither the store nor the drawing.
    snap.charts[0].series[0].values.push(99);
    expect(graphs[0]!.data()[0]).toEqual([10, 12]);
    // Removing the drawing loses no data.
    document.getElementById("graph")!.innerHTML = "";
    expect(win.ErCharts.snapshot().charts[0].series[0].values).toEqual([10, 12]);
  });

  it("a bar chart's entry carries its categories, values and per-bar tokens", () => {
    const { win } = replay("hawk-rabbit-snow");
    const [chart] = win.ErCharts.snapshot().charts;
    expect(chart).toMatchObject({ id: "chart1", kind: "bars", title: "Rabbits in the field", xTitle: "Rabbit types", yTitle: "Number of rabbits", width: 300, height: 250, categories: ["Brown", "White"] });
    expect(chart.axis).toEqual({ y: { min: 0, max: 20, lines: 6 } });
    expect(chart.series).toEqual([
      {
        name: "rabbits", label: "Number of rabbits", token: "--er-series-rabbits", values: [0, 0],
        bars: [
          { name: "brown-rabbits", label: "Brown", token: "--er-series-brown-rabbits", tone: "full" },
          { name: "white-rabbits", label: "White", token: "--er-series-white-rabbits", tone: "full" },
        ],
      },
    ]);
  });

  it("a line grows sample by sample without redrawing, and its points stay the samples", () => {
    const { graphs } = replay("hawk-controllable");
    const svg = document.querySelector("#graph svg");
    for (let i = 0; i < 100; i++) graphs[0]!.addSamples([20 + (i % 7), 30 - (i % 5)]);
    expect(document.querySelector("#graph svg")).toBe(svg);
    const lines = [...document.querySelectorAll("#graph .er-line")];
    expect(lines.map((l) => l.getAttribute("points")!.trim().split(/\s+/).length)).toEqual([102, 102]);
    // Past the model's xmax (20 s is 367 samples) the axis grows and the drawing is rebuilt.
    for (let i = 0; i < 300; i++) graphs[0]!.addSamples([20, 30]);
    expect(document.querySelectorAll("#graph svg")).toHaveLength(1);
    expect(document.querySelector("#graph svg")).not.toBe(svg);
    const xs = document.querySelector("#graph .er-line")!.getAttribute("points")!.trim().split(/\s+/).map((p) => Number(p.split(",")[0]));
    expect(xs).toHaveLength(402);
    expect(Math.max(...xs)).toBeLessThanOrEqual(500);
  });

  it("a chart no mapping names is still drawn, with a token colour and its own label", () => {
    document.body.innerHTML = '<div id="graph"></div>';
    const { LabGrapher } = install();
    LabGrapher("#graph", {}).addSamples([1, 2]);
    expect(texts(document, "#graph .er-legend-label")).toEqual(["Series 1", "Series 2"]);
    expect([...document.querySelectorAll("#graph .er-line")].map((l) => l.getAttribute("style"))).toEqual(["stroke:var(--er-series-plants)", "stroke:var(--er-series-rabbits)"]);
    expect((window as any).ErCharts.snapshot().charts[0].series.map((s: any) => s.name)).toEqual([null, null]);
  });

  it("window.hazbotGraph.get() is the store's snapshot (ER4's contract)", () => {
    install();
    const graph = (window as any).hazbotGraph;
    expect(typeof graph.get).toBe("function");
    expect(graph.get()).toEqual((window as any).ErCharts.snapshot());
    expect(graph.get()).not.toBe(graph.get()); // a copy each time
    expect(graph.get().format).toBe("er-charts/1");
  });
});

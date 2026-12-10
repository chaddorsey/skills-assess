// Plan 022, unit ER8 (draft): how the sheets in this folder were made. For LOOKING only (plan
// 7.5); no test and no build uses it. It draws every incarnation's chart with shell/charts.js in
// jsdom from fixtures/evolution-readiness/chart-options.json and SYNTHETIC values (a fixed
// pseudo-random walk; hawk-rabbit-brown keeps its own fixed numbers), puts charts.css and the
// tokens in as a style element with every var() replaced by its value (resvg resolves none), and
// rasterises contact sheets with @resvg/resvg-js from tools/populations-build.
// The font is Arial from this machine (macOS), because no Ubuntu font file is on it: glyph
// widths in these pictures are Arial's, not the page's.
//   node docs/completion/022-ER8-draft-shots/render.mjs <round> [all|big|small|line|edge|zoom]
import { dirname, resolve as pathResolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const OUT = dirname(fileURLToPath(import.meta.url));
const WT = pathResolve(OUT, "..", "..", "..");
const req = createRequire(WT + "/apps/activity/package.json");
const { JSDOM } = req("jsdom");
const { Resvg } = createRequire(WT + "/tools/populations-build/package.json")("@resvg/resvg-js");
const SH = WT + "/apps/activity/src/sims/evolution-readiness/shell/";
const round = process.argv[2] || "r1";
const fixture = JSON.parse(readFileSync(WT + "/fixtures/evolution-readiness/chart-options.json", "utf8"));
const src = readFileSync(SH + "charts.js", "utf8");
const tokens = {};
for (const m of readFileSync(SH + "charts-tokens.css", "utf8").matchAll(/(--er-[a-z-]+):\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
const resolve = (s) => s.replace(/var\((--[a-z-]+)(?:,\s*([^)]+))?\)/g, (_m, n, fb) => tokens[n] || fb || "magenta");
const css = resolve(readFileSync(SH + "charts.css", "utf8"));
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function chartsOf(id, mode) {
  const inc = fixture.incarnations[id];
  const dom = new JSDOM(`<body>${inc.charts.map((c) => `<div id="${c.element}"></div>`).join("")}</body>`);
  const w = dom.window;
  w.ErShell = { model: id };
  new w.Function("window", "document", src)(w, w.document);
  const out = [];
  for (const c of inc.charts) {
    const el = w.document.getElementById(c.element);
    if (c.library === "ColumnChart") {
      const t = new w.google.visualization.DataTable();
      for (const col of c.columns) col.role ? t.addColumn({ type: "string", role: col.role }) : t.addColumn(col.label === c.columns[0].label && col === c.columns[0] ? "string" : "number", col.label);
      t.addRows(c.rows.map((r) => [...r]));
      const chart = new w.google.visualization.ColumnChart(el);
      chart.draw(t, c.options);
      if (mode !== "empty") {
        c.columns.forEach((col, ci) => { if (ci > 0 && !col.role) c.rows.forEach((r, ri) => { if (!(id === "hawk-rabbit-brown")) t.setValue(ri, ci, Math.round(rnd() * (mode === "over" ? 2.4 : 0.9) * (c.options.vAxis.maxValue || 10))); }); });
        chart.draw(t, c.options);
      }
    } else {
      const n = w.ErCharts.MAPPING[id][c.element].series.length;
      const g = w.LabGrapher("#" + c.element, c.options);
      const steps = mode === "empty" ? 1 : Math.round(((mode === "over" ? 1.6 : 0.8) * c.options.xmax) / c.options.sampleInterval);
      const v = Array.from({ length: n }, (_, i) => c.options.ymax * (0.3 + 0.15 * i));
      for (let k = 0; k < steps; k++) {
        for (let i = 0; i < n; i++) v[i] = Math.max(0, v[i] + (rnd() - 0.5 + 0.06 * Math.sin(k / 90 + i * 2)) * c.options.ymax * (mode === "over" ? 0.05 : 0.02));
        g.addSamples(v.map(Math.round));
      }
    }
    const svg = el.querySelector("svg");
    out.push({ id, element: c.element, w: +svg.getAttribute("width"), h: +svg.getAttribute("height"), inner: resolve(svg.innerHTML) , cls: svg.getAttribute("class")});
  }
  return out;
}

function sheet(name, ids, mode, cols, scale, bg) {
  const cells = ids.flatMap((id) => chartsOf(id, mode));
  const cw = Math.max(...cells.map((c) => c.w)) + 24, ch = Math.max(...cells.map((c) => c.h)) + 44;
  const rows = Math.ceil(cells.length / cols);
  let body = "";
  cells.forEach((c, i) => {
    const x = (i % cols) * cw + 12, y = Math.floor(i / cols) * ch + 30;
    body += `<text x="${x}" y="${y - 8}" font-size="12" font-family="Arial" fill="#000">${c.id} #${c.element} (${mode}, synthetic)</text>`;
    body += `<svg class="${c.cls}" x="${x}" y="${y}" width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}">${c.inner}</svg>`;
  });
  const W = cols * cw, H = rows * ch + 10;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style><![CDATA[${css}]]></style><rect width="${W}" height="${H}" fill="${bg || "#ffecc0"}"/>${body}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: "zoom", value: scale }, font: { loadSystemFonts: false, fontFiles: ["/System/Library/Fonts/Supplemental/Arial.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf"], defaultFontFamily: "Arial" } }).render().asPng();
  writeFileSync(`${OUT}/${round}-${name}.png`, png);
  console.log(`${round}-${name}.png`, W * scale, H * scale);
}
const ids = Object.keys(fixture.incarnations);
const big = ids.filter((i) => fixture.incarnations[i].graph === "bars" && fixture.incarnations[i].charts[0].options.width >= 450);
const small = ids.filter((i) => fixture.incarnations[i].graph === "bars" && fixture.incarnations[i].charts[0].options.width < 450);
const line = ids.filter((i) => fixture.incarnations[i].graph === "line");
const want = process.argv[3] || "all";
if (want === "all" || want === "big") sheet("bars-big", big, "run", 3, 1);
if (want === "all" || want === "small") sheet("bars-small", small, "run", 4, 1.5);
if (want === "all" || want === "line") sheet("lines", line, "run", 3, 1);
if (want === "all" || want === "edge") { sheet("edge-empty", ["five-water-three-plants", "dam-plants-rabbits", "rabbit-controllable", "hawk-controllable"], "empty", 4, 1.2); sheet("edge-over", ["field-one-plant-variation", "dam-plants", "hawk-rabbit-evolution", "super-model-foxes-open"], "over", 4, 1.2); }
if (want === "zoom") { sheet("zoom-line", ["super-model-foxes-open", "hawk-controllable"], "run", 2, 2.5); sheet("zoom-bars", ["dam-plants-rabbits", "hawk-rabbit-brown"], "run", 3, 3); }

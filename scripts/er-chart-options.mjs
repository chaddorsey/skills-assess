#!/usr/bin/env node
// Plan 022, unit ER8: records what each Evolution Readiness model passes to its chart library.
//
// For each incarnation of apps/activity/src/sims/evolution-readiness/incarnations.json whose
// `graph` is not "none", this loads the incarnation's COMPILED model file (the bundle's
// models/<name>.js, made by `npm run build:sim -- evolution-readiness`) in a Node `vm` with
//   - a `require` that answers every module with an inert stand-in (nothing of vendor.js runs;
//     one number, Environment.DEFAULT_RUN_LOOP_DELAY, is read from its text),
//   - recording stand-ins for the two interfaces the models call: `google.visualization`
//     (`DataTable`, `ColumnChart(el).draw(table, options)`) and `LabGrapher(selector, options)`,
// then calls the model's own chart set-up method (`setupChart`, `setupCharts` or `setupGraph` on
// `window.model`) once. What the first `draw` / the `LabGrapher` call received is the record.
// No model is edited, no browser is used, nothing is fetched.
//
//   node scripts/er-chart-options.mjs [--bundle <dir>] [--out <file>] [--check]
//
// --bundle  the built bundle (default apps/activity/public/sim/evolution-readiness)
// --out     the fixture (default fixtures/evolution-readiness/chart-options.json)
// --check   write nothing; exit 1 unless the fixture's bytes equal what would be written
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? resolve(process.argv[i + 1]) : fallback;
};
const BUNDLE = arg("--bundle", join(ROOT, "apps/activity/public/sim/evolution-readiness"));
const OUT = arg("--out", join(ROOT, "fixtures/evolution-readiness/chart-options.json"));
const CHECK = process.argv.includes("--check");

const manifest = JSON.parse(readFileSync(join(ROOT, "apps/activity/src/sims/evolution-readiness/incarnations.json"), "utf8"));

// A stand-in that can be read, called and constructed without ever throwing.
const inert = () => {
  const f = function () {};
  const p = new Proxy(f, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : p),
    apply: () => p,
    construct: () => p,
    set: () => true,
  });
  return p;
};

const plain = (v) => JSON.parse(JSON.stringify(v));

// The one library value a model's chart options are computed from (`sampleInterval:
// Environment.DEFAULT_RUN_LOOP_DELAY / 1000`), read from the bundle's own vendor.js.
const vendor = readFileSync(join(BUNDLE, "js/vendor.js"), "utf8");
const delay = /Environment\.DEFAULT_RUN_LOOP_DELAY = ([0-9.]+);/.exec(vendor);
if (!delay) throw new Error("js/vendor.js: Environment.DEFAULT_RUN_LOOP_DELAY not found");
const environment = new Proxy(function () {}, {
  get: (_t, k) => (k === "DEFAULT_RUN_LOOP_DELAY" ? Number(delay[1]) : inert()),
  apply: () => inert(),
  construct: () => inert(),
});

function record(modelFile) {
  const charts = [];
  class DataTable {
    constructor() { this.columns = []; this.rows = []; }
    addColumn(type, label) {
      this.columns.push(typeof type === "object" ? { type: type.type, label: type.label ?? "", role: type.role ?? null } : { type, label: label ?? "", role: null });
    }
    addRows(rows) { for (const r of rows) this.rows.push([...r]); }
    addRow(r) { this.rows.push([...r]); }
    setValue(r, c, v) { this.rows[r][c] = v; }
    getValue(r, c) { return this.rows[r][c]; }
    getNumberOfRows() { return this.rows.length; }
  }
  class ColumnChart {
    constructor(el) { this.el = el; this.drawn = false; }
    draw(table, options) {
      if (this.drawn) return;
      this.drawn = true;
      charts.push({ library: "ColumnChart", element: this.el && this.el.id, options: plain(options), columns: plain(table.columns), rows: plain(table.rows) });
    }
  }
  const LabGrapher = (selector, options) => {
    charts.push({ library: "LabGrapher", element: String(selector).replace(/^#/, ""), options: plain(options) });
    return { addSamples() {}, reset() {} };
  };
  const window = {};
  const sandbox = {
    window,
    document: { getElementById: (id) => ({ id, addEventListener() {}, style: {}, classList: { add() {}, remove() {} } }), addEventListener() {}, querySelector: () => inert() },
    require: (name) => (name === "models/environment" ? environment : inert()),
    $: inert(),
    jQuery: inert(),
    google: { load() {}, setOnLoadCallback() {}, visualization: { DataTable, ColumnChart } },
    LabGrapher,
    iframePhone: inert(),
    console: { log() {}, warn() {}, error() {} },
    setTimeout: () => 0,
    setInterval: () => 0,
    Math, JSON, Object, Array, String, Number, Date,
  };
  window.google = sandbox.google;
  window.LabGrapher = LabGrapher;
  vm.runInNewContext(readFileSync(modelFile, "utf8"), sandbox, { filename: modelFile });
  const model = window.model;
  if (!model) throw new Error(`${modelFile}: no window.model`);
  const setups = ["setupChart", "setupCharts", "setupGraph"].filter((n) => typeof model[n] === "function");
  if (setups.length !== 1) throw new Error(`${modelFile}: expected one chart set-up method, found ${JSON.stringify(setups)}`);
  // The model's own onload sets these before its set-up runs; one model (dam-plants-rabbits-reverse)
  // counts agents once during set-up. An inert environment has none.
  for (const k of ["env", "interactive"]) if (model[k] == null) model[k] = inert();
  model[setups[0]]();
  return { setup: setups[0], charts };
}

const incarnations = {};
for (const inc of manifest.incarnations) {
  if (inc.graph === "none") continue;
  const script = inc.scripts.find((s) => s.startsWith("models/"));
  const { setup, charts } = record(join(BUNDLE, script));
  incarnations[inc.id] = { graph: inc.graph, model: script, setup, charts };
}

const fixture = {
  about: "Plan 022, unit ER8. What each Evolution Readiness model passes to its chart library on set-up, recorded by scripts/er-chart-options.mjs from the compiled models (unpatched pin; no browser). Read by shell/charts.test.ts. Do not edit by hand.",
  pin: manifest.pin,
  incarnations,
};
const bytes = JSON.stringify(fixture, null, 2) + "\n";
if (CHECK) {
  const same = readFileSync(OUT, "utf8") === bytes;
  console.log(same ? `chart-options: identical (${Object.keys(incarnations).length} incarnations)` : "chart-options: DIFFERS from the fixture");
  process.exit(same ? 0 : 1);
}
writeFileSync(OUT, bytes);
console.log(`chart-options: wrote ${OUT} (${Object.keys(incarnations).length} incarnations)`);

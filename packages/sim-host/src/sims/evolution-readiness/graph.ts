// The Evolution Readiness graph reader (plan 022, unit ER4; K7, K11 "Graph read: with the shell's charts"). The charts
// are the shell's (apps/activity/src/sims/evolution-readiness/shell/charts.js, K7); their hook
// `window.hazbotGraph.get()` gives every chart on the page as plain data in the store shape `er-charts/1` (unit ER8's
// store; ER4 wrote the hook against it, and ER8 keeps it):
//
//   { format: "er-charts/1", model, charts: [ { id, kind: "bars"|"line", region: "top"|"bottom"|null, title, xTitle,
//     yTitle, width, height, axis, categories?, series: [ { name, label, token, values, bars } ] } ] }
//
// Two readers, both reaching the frame only through `ReachIn` (`global`, `find`, `frameRect`):
//  - `readErGraph(reach)`: the hook's data, copied into this realm and checked: the graph by its decided series names
//    (contracts ER_GRAPH_SERIES). A series (or a per-row bar) whose name is not one of them is left out (a chart the
//    shell's mapping does not name); everything else the hook gives is kept as given. `no-graph` when the hook is
//    missing, of another format, malformed or throwing.
//  - `erGraphRead` (the adapter's `graphRead`, the bridge's `graph.read()`): the same graph as the bridge's
//    `GraphSnapshot`, located on the page. A series is a `GraphLine` whose `zone` is its name's place in
//    ER_GRAPH_SERIES, from 1 (as features/actions.ts `zoneOf` counts it over the vocabulary's `graphSeries`); its
//    points are where the chart drew them, read from the chart's SVG (a line's `polyline.er-line[data-series=i]`, one
//    point per finite sample in order; a bar's `rect.er-bar[data-row=r][data-series=i]`, the middle of its top edge),
//    in host-page pixels. `hour` is a line sample's time (`axis.x.min + i * axis.x.interval`) or a bar's row index;
//    `acres` is the value. Both chart kinds' marks are ER1's and kept by ER8 (charts.js head comment).
//    The snapshot holds every chart's series in the hook's order; on the two rabbit dam pages `rabbits` and `grass`
//    are drawn twice (the top and bottom halves), so a zone appears twice there and the first chart's comes first
//    (the halves, with `region`, are in `readErGraph`). `open`: some chart is shown (`mountain-sunlight-variation`
//    hides its chart until the student asks). `canvas` and `plot` are the first shown chart's box (the drawing marks
//    no plot area). `hours`/`acres`: the first chart's axes. `allData` true: there is no recent window (K11).
//    `highlight`: plan 028, unit GR (was: "and `highlight` null ... and no highlight (K11)"): what the shell's
//    `hazbotGraph.highlighted()` says is marked (`./graph-control.ts`), null when nothing is or the hook has no
//    `highlighted` (a bundle built before GR). Null when the hook is unreadable or the page has no chart.
//
// Importable in node: nothing touches `window` when this file is loaded.
import { ER_GRAPH_SERIES, type AxisRange, type GraphLine, type GraphPoint, type GraphSnapshot, type Rect } from "@hazbot/contracts";
import type { SimGraphReader } from "../../bridge/graph";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { erGraphHighlighted } from "./graph-control";

export const ER_GRAPH_FORMAT = "er-charts/1";

export type ErGraphSeriesName = (typeof ER_GRAPH_SERIES)[number];

export interface ErGraphBar {
  readonly name: ErGraphSeriesName;
  readonly label: string;
  readonly token: string | null;
  readonly tone: string;
}

export interface ErGraphSeries {
  readonly name: ErGraphSeriesName;
  // The series' position among the chart's series as drawn (`data-series`), kept when an unnamed one is left out.
  readonly index: number;
  readonly label: string;
  readonly token: string | null;
  // Per row (bars) or per sample (line); null where the chart holds no number.
  readonly values: readonly (number | null)[];
  // Per-row organisms of a one-series bar chart (`hawk-rabbit-snow`, `hawk-rabbit-brown`), else null.
  readonly bars: readonly ErGraphBar[] | null;
}

export interface ErGraphAxis {
  readonly min: number;
  readonly max: number;
  // A line chart's x axis: the time between samples.
  readonly interval?: number;
}

export interface ErGraphChart {
  readonly id: string;
  readonly kind: "bars" | "line";
  readonly region: "top" | "bottom" | null;
  readonly title: string;
  readonly xTitle: string;
  readonly yTitle: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly axis: { readonly x: ErGraphAxis | null; readonly y: ErGraphAxis | null };
  // A bar chart's row labels; [] for a line chart.
  readonly categories: readonly string[];
  readonly series: readonly ErGraphSeries[];
}

export interface ErGraph {
  readonly format: typeof ER_GRAPH_FORMAT;
  readonly model: string | null;
  readonly charts: readonly ErGraphChart[];
}

const isObj = (x: unknown): x is Record<string, any> => typeof x === "object" && x !== null && !Array.isArray(x);
const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const str = (x: unknown): string => (typeof x === "string" ? x : "");
const isSeriesName = (x: unknown): x is ErGraphSeriesName => typeof x === "string" && (ER_GRAPH_SERIES as readonly string[]).includes(x);
const CHART_ID = /^[A-Za-z][\w-]*$/;

function toAxis(x: unknown): ErGraphAxis | null {
  if (!isObj(x) || !finite(x.min) || !finite(x.max)) return null;
  return finite(x.interval) ? { min: x.min, max: x.max, interval: x.interval } : { min: x.min, max: x.max };
}

function toBars(x: unknown): ErGraphBar[] | null | undefined {
  if (x === null || x === undefined) return null;
  if (!Array.isArray(x)) return undefined;
  const out: ErGraphBar[] = [];
  for (const b of x) {
    if (!isObj(b)) return undefined;
    if (!isSeriesName(b.name)) continue;
    out.push({ name: b.name, label: str(b.label), token: typeof b.token === "string" ? b.token : null, tone: typeof b.tone === "string" ? b.tone : "full" });
  }
  return out;
}

function toChart(x: unknown): ErGraphChart | null {
  if (!isObj(x) || typeof x.id !== "string" || (x.kind !== "bars" && x.kind !== "line") || !Array.isArray(x.series)) return null;
  const region = x.region === "top" || x.region === "bottom" ? x.region : null;
  if (!(x.region === null || x.region === undefined || region !== null)) return null;
  const series: ErGraphSeries[] = [];
  for (const [index, s] of x.series.entries()) {
    if (!isObj(s) || !Array.isArray(s.values)) return null;
    const bars = toBars(s.bars);
    if (bars === undefined) return null;
    if (!isSeriesName(s.name)) continue;
    const values = s.values.map((v: unknown) => (finite(v) ? v : null));
    series.push({ name: s.name, index, label: str(s.label), token: typeof s.token === "string" ? s.token : null, values, bars });
  }
  const categories = Array.isArray(x.categories) ? x.categories.map((c: unknown) => (c === null || c === undefined ? "" : String(c))) : [];
  const axis = isObj(x.axis) ? { x: toAxis(x.axis.x), y: toAxis(x.axis.y) } : { x: null, y: null };
  return {
    id: x.id,
    kind: x.kind,
    region,
    title: str(x.title),
    xTitle: str(x.xTitle),
    yTitle: str(x.yTitle),
    width: finite(x.width) ? x.width : null,
    height: finite(x.height) ? x.height : null,
    axis,
    categories,
    series,
  };
}

// The hook's data, checked, in this realm; null when it is not `er-charts/1`.
export function toErGraph(x: unknown): ErGraph | null {
  if (!isObj(x) || x.format !== ER_GRAPH_FORMAT || !Array.isArray(x.charts)) return null;
  if (!(x.model === null || x.model === undefined || typeof x.model === "string")) return null;
  const charts: ErGraphChart[] = [];
  for (const c of x.charts) {
    const chart = toChart(c);
    if (!chart) return null;
    charts.push(chart);
  }
  return { format: ER_GRAPH_FORMAT, model: typeof x.model === "string" ? x.model : null, charts };
}

interface LiveGraphHook {
  get(): unknown;
}

const noGraph = (): Reach<never> => ({ ok: false, reason: "no-graph" });

// One read of the shell's graph hook.
export function readErGraph(reach: Pick<ReachIn, "global">): Reach<ErGraph> {
  const h = reach.global<LiveGraphHook>("hazbotGraph", "no-graph");
  if (!h.ok) return h;
  try {
    if (typeof h.value?.get !== "function") return noGraph();
    const graph = toErGraph(h.value.get());
    return graph ? { ok: true, value: graph } : noGraph();
  } catch {
    return noGraph();
  }
}

// ---- the bridge's GraphSnapshot -------------------------------------------------------------------------------------

// The chart's SVG and how to turn its own units into host-page pixels; null when it is not drawn or not shown.
interface Drawn {
  readonly svg: Element;
  readonly box: Rect;
  readonly toPage: (x: number, y: number) => { x: number; y: number };
}

function drawn(reach: ReachIn, id: string): Drawn | null {
  if (!CHART_ID.test(id)) return null;
  const found = reach.find({ by: "css", selector: `#${id}` });
  if (!found.ok || !found.value) return null;
  const svg = found.value.querySelector("svg");
  if (!svg) return null;
  const r = svg.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return null;
  const userW = Number(svg.getAttribute("width"));
  const userH = Number(svg.getAttribute("height"));
  const sx = finite(userW) && userW > 0 ? r.width / userW : 1;
  const sy = finite(userH) && userH > 0 ? r.height / userH : 1;
  const frame = reach.frameRect();
  const left = frame.x + r.left;
  const top = frame.y + r.top;
  return { svg, box: { x: left, y: top, width: r.width, height: r.height }, toPage: (x, y) => ({ x: left + x * sx, y: top + y * sy }) };
}

function linePoints(chart: ErGraphChart, s: ErGraphSeries, d: Drawn): GraphPoint[] {
  const line = d.svg.querySelector(`polyline.er-line[data-series="${s.index}"]`);
  const pts = (line?.getAttribute("points") ?? "")
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0)
    .map((p) => p.split(",").map(Number) as [number, number]);
  const x0 = chart.axis.x?.min ?? 0;
  const step = chart.axis.x?.interval ?? 1;
  const out: GraphPoint[] = [];
  let k = 0;
  for (const [i, v] of s.values.entries()) {
    if (v === null) continue;
    const p = pts[k++];
    if (!p || !finite(p[0]) || !finite(p[1])) break;
    const at = d.toPage(p[0], p[1]);
    out.push({ hour: x0 + i * step, acres: v, x: at.x, y: at.y });
  }
  return out;
}

function barPoints(s: ErGraphSeries, d: Drawn): GraphPoint[] {
  const out: GraphPoint[] = [];
  for (const [r, v] of s.values.entries()) {
    if (v === null) continue;
    const bar = d.svg.querySelector(`rect.er-bar[data-row="${r}"][data-series="${s.index}"]`);
    if (!bar) continue;
    const x = Number(bar.getAttribute("x")) + Number(bar.getAttribute("width")) / 2;
    const y = Number(bar.getAttribute("y"));
    if (!finite(x) || !finite(y)) continue;
    const at = d.toPage(x, y);
    out.push({ hour: r, acres: v, x: at.x, y: at.y });
  }
  return out;
}

const range = (a: ErGraphAxis | null): AxisRange | null => (a ? { min: a.min, max: a.max } : null);

export function readErGraphSnapshot(reach: ReachIn): GraphSnapshot | null {
  const g = readErGraph(reach);
  if (!g.ok || g.value.charts.length === 0) return null;
  const series: GraphLine[] = [];
  let first: Drawn | null = null;
  for (const chart of g.value.charts) {
    const d = drawn(reach, chart.id);
    if (d && !first) first = d;
    for (const s of chart.series) {
      const points = d ? (chart.kind === "line" ? linePoints(chart, s, d) : barPoints(s, d)) : [];
      series.push({ zone: ER_GRAPH_SERIES.indexOf(s.name) + 1, color: s.token ?? "", visible: d !== null, points });
    }
  }
  const head = g.value.charts[0]!;
  const hours = head.kind === "line" ? range(head.axis.x) : head.categories.length > 0 ? { min: 0, max: head.categories.length - 1 } : null;
  return {
    open: first !== null,
    allData: true,
    canvas: first ? first.box : null,
    plot: first ? first.box : null,
    hours,
    acres: range(head.axis.y),
    series,
    highlight: erGraphHighlighted(reach),
  };
}

export const erGraphRead: SimGraphReader = { read: readErGraphSnapshot };

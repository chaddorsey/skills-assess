// Flood's graph reader (plan 004, unit S9; FLOOD §6): no patch. The Graph
// tab's chart is a live chart.js 2.9 instance in `window.Chart.instances`.
//
// - Only the open tab's chart exists (react-tabs unmounts the others), and
//   the chart is re-created when fonts load (`graph.tsx` bumps its key). So
//   the chart is looked up on EVERY read and never kept.
// - Which chart it is comes from the open tab: `stores.ui.tabIndex` indexes
//   `sim.config.tabs` (as `gauges.tsx` uses it). Unless that tab is `graph`,
//   the snapshot says the graph is not open, whatever chart a gauge tab draws.
// - Dataset 0 is the flood-area line ("Total Flood Area vs. Time", one point
//   per simulated hour, `{x: days, y: acres}`; `flood-area-dataset.ts`). It is
//   zone 1, the position of `flood-area` in `FLOOD_GRAPH_SERIES`.
//
// Units in the snapshot: `hour` is days × 24, `acres` is acres (flood's y
// axis), `hours` and `acres` are the axes' drawn ranges in those units.
// Pixels are host-page pixels: the chart's own pixels scaled by the canvas's
// CSS box over the chart's size, plus the canvas's place in the frame, plus
// the frame.
//
// Reaches the frame only through `ReachIn.global()` and `frameRect()`. Plain
// data out. Importable in node.

import type { GraphLine, GraphPoint, GraphSnapshot } from "@hazbot/contracts";
import type { SimGraphReader } from "../../bridge/graph";
import type { ReachIn } from "../../bridge/reach-in";

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

const CLOSED: GraphSnapshot = { open: false, allData: true, canvas: null, plot: null, hours: null, acres: null, series: [], highlight: null };

// The tab open now, by its name in the page's `tabs` ("maps", "graph",
// "gauge1"…), or null while it cannot be read.
export function openTab(reach: ReachIn): string | null {
  const stores = reach.global<any>("stores", "no-graph");
  if (!stores.ok) return null;
  const tabs: unknown = stores.value?.simulation?.config?.tabs;
  const index = num(stores.value?.ui?.tabIndex);
  if (!Array.isArray(tabs) || !Number.isInteger(index)) return null;
  const tab = tabs[index];
  return typeof tab === "string" ? tab : null;
}

// The one live chart whose canvas is in the document, or null.
function liveChart(reach: ReachIn): any | null {
  const Chart = reach.global<any>("Chart", "no-graph");
  if (!Chart.ok) return null;
  const instances = Object.values((Chart.value?.instances ?? {}) as Record<string, any>).filter(
    (c) => c?.canvas?.isConnected && c?.chartArea && typeof c.canvas.getBoundingClientRect === "function",
  );
  return instances.length === 1 ? instances[0] : null;
}

const scaleOf = (chart: any, horizontal: boolean): any =>
  Object.values((chart?.scales ?? {}) as Record<string, any>).find(
    (s) => typeof s?.isHorizontal === "function" && s.isHorizontal() === horizontal && typeof s.getPixelForValue === "function",
  ) ?? null;

export function readFloodGraph(reach: ReachIn): GraphSnapshot | null {
  const tab = openTab(reach);
  if (tab === null) return null;
  if (tab !== "graph") return CLOSED;
  const chart = liveChart(reach);
  const xs = scaleOf(chart, true);
  const ys = scaleOf(chart, false);
  if (!chart || !xs || !ys) return { ...CLOSED, open: true };
  const box = chart.canvas.getBoundingClientRect();
  const frame = reach.frameRect();
  const width = num(chart.width);
  const height = num(chart.height);
  const left = num(box.left);
  const top = num(box.top);
  const cssW = num(box.width);
  const cssH = num(box.height);
  if (![width, height, left, top, cssW, cssH].every(finite) || width <= 0 || height <= 0) return { ...CLOSED, open: true };
  const sx = cssW / width;
  const sy = cssH / height;
  const toX = (x: number): number => frame.x + left + x * sx;
  const toY = (y: number): number => frame.y + top + y * sy;
  const area = chart.chartArea;
  const plot = {
    x: toX(num(area.left)),
    y: toY(num(area.top)),
    width: (num(area.right) - num(area.left)) * sx,
    height: (num(area.bottom) - num(area.top)) * sy,
  };
  if (![plot.x, plot.y, plot.width, plot.height].every(finite)) return { ...CLOSED, open: true };
  const dataset = chart.data?.datasets?.[0];
  const visible = typeof chart.isDatasetVisible === "function" ? chart.isDatasetVisible(0) !== false : true;
  const points: GraphPoint[] = Array.from((dataset?.data ?? []) as ArrayLike<any>, (q): GraphPoint => {
    const days = num(q?.x);
    const acres = num(q?.y);
    return { hour: days * 24, acres, x: toX(num(xs.getPixelForValue(days))), y: toY(num(ys.getPixelForValue(acres))) };
  }).filter((q) => finite(q.hour) && finite(q.acres) && finite(q.x) && finite(q.y));
  const line: GraphLine = { zone: 1, color: String(dataset?.borderColor ?? ""), visible, points };
  const range = (s: any, k: number) => (finite(num(s.min)) && finite(num(s.max)) ? { min: num(s.min) * k, max: num(s.max) * k } : null);
  return {
    open: true,
    // Flood's graph has no recent/all toggle: it always shows every point.
    allData: true,
    canvas: { x: frame.x + left, y: frame.y + top, width: cssW, height: cssH },
    plot,
    hours: range(xs, 24),
    acres: range(ys, 1),
    series: [line],
    highlight: null,
  };
}

export const floodGraphRead: SimGraphReader = { read: readFloodGraph };

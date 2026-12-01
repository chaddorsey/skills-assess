// Wildfire's graph reader (plan 004, unit S7; AUDIT §1.3 row `graph.ts`): the
// field mapping of patch 0003's hook, `window.hazbotGraph.get()` — series by
// `zone`, points by `hour` and `acres` — into a `GraphSnapshot` in host-page
// pixels. Moved here unchanged from `../../bridge/graph.ts` (`toSnapshot`,
// `toSpec`, `readGraph`).
//
// Reaches the frame only through `ReachIn.graph()`. Returns plain data only.
// Importable in node.

import type { AxisRange, GraphHighlightSpec, GraphLine, GraphPoint, GraphSnapshot, Rect } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import type { SimGraphReader } from "../../bridge/graph";

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

// The patch's `get()` result, shape-checked. Everything is copied into plain
// data in this realm; anything malformed reads as "no chart".
function toSnapshot(raw: any, frame: Rect): GraphSnapshot {
  const open = raw?.open === true;
  const allData = raw?.allData === true;
  const c = raw?.canvas;
  const p = raw?.plot;
  const empty: GraphSnapshot = {
    open, allData, canvas: null, plot: null, hours: null, acres: null, series: [],
    highlight: toSpec(raw?.highlight),
  };
  if (!c || !p) return empty;
  const left = num(c.left);
  const top = num(c.top);
  const chartWidth = num(c.chartWidth);
  const chartHeight = num(c.chartHeight);
  const width = num(c.width);
  const height = num(c.height);
  if (![left, top, width, height, chartWidth, chartHeight].every(finite) || chartWidth <= 0 || chartHeight <= 0) return empty;
  // Chart pixels -> host page: the canvas's rectangle in the frame, scaled
  // should its CSS box differ from the chart's own size, plus the frame.
  const sx = width / chartWidth;
  const sy = height / chartHeight;
  const toX = (x: number): number => frame.x + left + x * sx;
  const toY = (y: number): number => frame.y + top + y * sy;
  const plot = { x: toX(num(p.left)), y: toY(num(p.top)), width: (num(p.right) - num(p.left)) * sx, height: (num(p.bottom) - num(p.top)) * sy };
  if (![plot.x, plot.y, plot.width, plot.height].every(finite)) return empty;
  const range = (r: any): AxisRange | null => (r && finite(num(r.min)) && finite(num(r.max)) ? { min: num(r.min), max: num(r.max) } : null);
  const series: GraphLine[] = Array.from((raw.series ?? []) as ArrayLike<any>, (s) => ({
    zone: num(s?.zone),
    color: String(s?.color ?? ""),
    visible: s?.visible !== false,
    points: Array.from((s?.points ?? []) as ArrayLike<any>, (q): GraphPoint => ({
      hour: num(q?.hour),
      acres: num(q?.acres),
      x: toX(num(q?.x)),
      y: toY(num(q?.y)),
    })).filter((q) => finite(q.hour) && finite(q.acres) && finite(q.x) && finite(q.y)),
  })).filter((s) => Number.isInteger(s.zone));
  return {
    open,
    allData,
    canvas: { x: frame.x + left, y: frame.y + top, width, height },
    plot,
    hours: range(raw.hours),
    acres: range(raw.acres),
    series,
    highlight: toSpec(raw.highlight),
  };
}

function toSpec(raw: any): GraphHighlightSpec | null {
  if (!raw || !Number.isInteger(raw.zone)) return null;
  const spec: { zone: number; fromHour?: number; toHour?: number } = { zone: raw.zone };
  if (finite(raw.fromHour)) spec.fromHour = raw.fromHour;
  if (finite(raw.toHour)) spec.toHour = raw.toHour;
  return spec;
}

// The graph now, in host-page pixels; null when patch 0003's hook is absent
// (simulation not loaded).
export function readGraph(reach: ReachIn): GraphSnapshot | null {
  const hook = reach.graph();
  if (!hook.ok) return null;
  let raw: unknown;
  try {
    raw = hook.value.get();
  } catch {
    return null;
  }
  return toSnapshot(raw, reach.frameRect());
}

// Wildfire's reader, as the adapter's `graphRead` member carries it.
export const wildfireGraphRead: SimGraphReader = { read: readGraph };

// The simulation's graph (plan Unit E1), over the hook patch 0003 installs:
// `window.hazbotGraph { get(), highlight(spec | null) }`. Geometry comes from
// the chart's own scales and plot area, so a point is where the chart drew it;
// this file only moves it from the chart's pixels to host-page pixels.
//
// Opening and closing the panel press the simulation's own tab, as a student
// would (`reach.pressGraphTab`); the simulation then logs `ChartTabShown` /
// `ChartTabHidden` exactly as for a student, which is why the realiser
// registers an expected echo (plan KE4).
//
// Unit E11 (plan amendment 58): the graph's own "Show All Data" / "Show Recent
// Data" control is the one other control the host may press
// (`reach.pressGraphRangeControl`); the simulation then logs
// `GraphDataRangeToggled` exactly as for a student.
//
// Pure helpers below (`steepestStretch`, `wholeLinePoint`, `pointOnGraph`)
// choose a page point on a drawn line; they read only a `GraphSnapshot`.
import type { AxisRange, GraphRange, GraphRangeControl, GraphHighlightSpec, GraphPoint, GraphLine, GraphSnapshot, Point, Rect } from "@hazbot/contracts";
import { GRAPH_RANGE_LABELS, type ReachIn } from "./reach-in";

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

// Marks a series (or its hours from..to) in the chart's own drawing, or
// removes the mark with null. False when the hook is absent or the spec is
// not a whole zone number with finite hours.
export function setGraphHighlight(reach: ReachIn, spec: GraphHighlightSpec | null): boolean {
  if (spec !== null) {
    if (!Number.isInteger(spec.zone)) return false;
    if (spec.fromHour !== undefined && !finite(spec.fromHour)) return false;
    if (spec.toHour !== undefined && !finite(spec.toHour)) return false;
  }
  const hook = reach.graph();
  if (!hook.ok) return false;
  const copy = spec === null ? null : { zone: spec.zone, ...(spec.fromHour === undefined ? {} : { fromHour: spec.fromHour }), ...(spec.toHour === undefined ? {} : { toHour: spec.toHour }) };
  try {
    hook.value.highlight(copy);
  } catch {
    return false;
  }
  return true;
}

// What pressing the tab did: "pressed", "already" (the panel was already in
// the wanted state; nothing pressed), or null (no hook or no tab: not pressed).
export type GraphTabOutcome = "pressed" | "already" | null;

export function setGraphOpen(reach: ReachIn, open: boolean): GraphTabOutcome {
  const now = readGraph(reach);
  if (!now) return null;
  if (now.open === open) return "already";
  const pressed = reach.pressGraphTab();
  return pressed.ok && pressed.value ? "pressed" : null;
}

// The range control now, in host-page pixels; null when it is not in the
// document (simulation not loaded, no chart).
export function readGraphRange(reach: ReachIn): GraphRangeControl | null {
  const found = reach.graphRangeControl();
  if (!found.ok || !found.value) return null;
  const frame = reach.frameRect();
  const r = found.value.rect;
  return {
    range: GRAPH_RANGE_LABELS[found.value.label],
    rect: { x: frame.x + r.x, y: frame.y + r.y, width: r.width, height: r.height },
  };
}

// What asking for a range did: "pressed"; "already" (the graph already shows
// that range; nothing pressed); "closed" (the panel is closed; nothing
// pressed — a student cannot see the control then either); or null (no hook
// or no control: not pressed).
export type GraphRangeOutcome = "pressed" | "already" | "closed" | null;

export function setGraphRange(reach: ReachIn, range: GraphRange): GraphRangeOutcome {
  if (range !== "all" && range !== "recent") return null;
  const now = readGraph(reach);
  if (!now) return null;
  if (!now.open) return "closed";
  const control = readGraphRange(reach);
  if (!control) return null;
  if (control.range === range) return "already";
  const pressed = reach.pressGraphRangeControl();
  return pressed.ok && pressed.value ? "pressed" : null;
}

// ---- choosing a point on a line (pure) ----------------------------------------

export interface Stretch {
  readonly fromHour: number;
  readonly toHour: number;
  // Pixels the line climbs over the stretch (page y decreases upward); 0 when flat.
  readonly risePx: number;
  // The middle of the stretch, on the line.
  readonly point: Point;
}

// The drawn segment between consecutive points that climbs the most pixels;
// the earliest wins a tie. A one-point line is its own (zero) stretch. Null
// for a line with no points.
export function steepestStretch(points: readonly GraphPoint[]): Stretch | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    const only = points[0]!;
    return { fromHour: only.hour, toHour: only.hour, risePx: 0, point: { x: only.x, y: only.y } };
  }
  let best = 0;
  let bestRise = -Infinity;
  for (let i = 0; i + 1 < points.length; i++) {
    const rise = points[i]!.y - points[i + 1]!.y;
    if (rise > bestRise) {
      bestRise = rise;
      best = i;
    }
  }
  const a = points[best]!;
  const b = points[best + 1]!;
  return {
    fromHour: a.hour,
    toHour: b.hour,
    risePx: Math.max(0, bestRise),
    point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  };
}

// The largest pixel climb between consecutive drawn points of any visible
// series: what a student could see as a slope. 0 when every line is flat.
export function largestRisePx(snapshot: GraphSnapshot): number {
  let most = 0;
  for (const s of snapshot.series) if (s.visible) most = Math.max(most, steepestStretch(s.points)?.risePx ?? 0);
  return most;
}

// The point halfway along the drawn line (by its length in pixels).
export function wholeLinePoint(points: readonly GraphPoint[]): Point | null {
  if (points.length === 0) return null;
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const d = Math.hypot(points[i + 1]!.x - points[i]!.x, points[i + 1]!.y - points[i]!.y);
    lengths.push(d);
    total += d;
  }
  if (total === 0) return { x: points[0]!.x, y: points[0]!.y };
  let left = total / 2;
  for (let i = 0; i < lengths.length; i++) {
    const d = lengths[i]!;
    if (left <= d && d > 0) {
      const t = left / d;
      const a = points[i]!;
      const b = points[i + 1]!;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= d;
  }
  const last = points[points.length - 1]!;
  return { x: last.x, y: last.y };
}

const insideRect = (p: Point, r: Rect): boolean =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

// The series a zone names, if the chart draws it now: the panel open, the
// series visible, at least one point drawn.
export function drawnSeries(snapshot: GraphSnapshot | null, zone: number): GraphLine | null {
  if (!snapshot || !snapshot.open || !snapshot.plot) return null;
  const s = snapshot.series.find((x) => x.zone === zone);
  return s && s.visible && s.points.length > 0 ? s : null;
}

// A page point on zone's drawn line: `whole` = halfway along it, `steepest` =
// the middle of its steepest stretch. Null unless the line is drawn now and
// the point lies inside the plot area and inside `visible` (the frame's box —
// a panel still sliding in may be partly outside it).
export function pointOnGraph(
  snapshot: GraphSnapshot | null,
  zone: number,
  stretch: "whole" | "steepest",
  visible: Rect,
): Point | null {
  const s = drawnSeries(snapshot, zone);
  if (!s || !snapshot?.plot) return null;
  const p = stretch === "whole" ? wholeLinePoint(s.points) : steepestStretch(s.points)?.point ?? null;
  if (!p) return null;
  // A point on the plot's edge (a zero line sits on the bottom edge) counts as inside.
  return insideRect(p, snapshot.plot) && insideRect(p, visible) ? p : null;
}

// What crosses from the simulation's iframe to the host (K2): plain data only —
// numbers, strings, booleans, arrays and plain objects of those. Never a live
// object from the iframe, never a three.js object. Every shape here must
// survive `structuredClone` unchanged, which is what keeps a later
// message-based (cross-origin) bridge possible.

import type { GraphRange, RegionName } from "./actions";

// A rectangle in host-page viewport pixels.
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

// A grid cell, in the simulation's own cell coordinates.
export interface CellRef {
  readonly x: number;
  readonly y: number;
}

// A missing anchor is reported as not-found, never as a zero rectangle.
export type AnchorLookup =
  | {
      readonly found: true;
      readonly testId: string;
      readonly rect: Rect;
      // The control's corner radii in CSS px: top-left, top-right,
      // bottom-right, bottom-left (plan 004 amendment 89). Optional: absent
      // when the style cannot be read.
      readonly radii?: readonly [number, number, number, number];
      // Plan 031 iteration 3, I3-T5: true when the control is disabled (the element, or the one control it wraps, is
      // `:disabled` or aria-disabled="true"). Optional: absent when not disabled or not known.
      readonly disabled?: boolean;
    }
  | { readonly found: false; readonly testId: string };

export type Vec3 = readonly [number, number, number];
// Column-major, as three.js stores `Matrix4.elements`.
export type Mat4 = readonly number[];

export interface CameraPose {
  readonly position: Vec3;
  readonly target: Vec3;
  readonly up: Vec3;
}

export interface CameraSnapshot extends CameraPose {
  readonly projectionMatrix: Mat4;
  readonly matrixWorldInverse: Mat4;
}

export interface GridInfo {
  readonly gridWidth: number;
  readonly gridHeight: number;
  // The terrain plane's extent in view units.
  readonly planeWidth: number;
  readonly planeHeight: number;
  // Multiplies a cell's elevation (feet) into view units along +Z.
  readonly ftToViewUnit: number;
}

// The fire state of every cell, row-major (index = y * gridWidth + x), using
// the simulation's own numeric FireState values.
export interface CellStateSnapshot {
  readonly grid: GridInfo;
  readonly cellsStateFlag: number;
  readonly fireState: readonly number[];
  readonly zoneIndex: readonly number[];
  readonly elevation: readonly number[];
  readonly sparks: readonly CellRef[];
  readonly towns: readonly { readonly name: string; readonly x: number; readonly y: number }[];
}

export interface CellBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface Region {
  readonly name: RegionName;
  // Position among regions of the same name: components largest first; zones,
  // sparks and towns in the simulation's own order.
  readonly index: number;
  readonly cellCount: number;
  readonly bounds: CellBounds;
  readonly centroid: CellRef;
  readonly cells: readonly CellRef[];
  // The region's cells that touch a cell outside it (4-neighbour) or the grid edge.
  readonly boundary: readonly CellRef[];
}

// A point projected to host-page viewport pixels.
export interface Projected {
  readonly x: number;
  readonly y: number;
  // False when behind the camera or outside the simulation's canvas.
  readonly visible: boolean;
}

// Linear RGBA in 0..1, as the patch-0002 hook takes it.
export type HighlightColor = readonly [number, number, number, number];

export interface HighlightRequest {
  readonly cells: readonly CellRef[];
  readonly color: HighlightColor;
}

// ---- The graph (patch 0003, `window.hazbotGraph`; plan Unit E1) ----------------
// The simulation's "Acres Burned vs. Time" graph, read from the chart's own
// scales and plot area. Every pixel here is a HOST-PAGE viewport pixel, like
// every other bridge rectangle; the bridge converts from the chart's pixels.

// One point the chart draws now. `acres` is the plotted value, in THOUSANDS of
// acres (the axis's unit; upstream rounds each sample up to a whole thousand).
export interface GraphPoint {
  readonly hour: number;
  readonly acres: number;
  readonly x: number;
  readonly y: number;
}

export interface GraphLine {
  // 1-based, as the legend says ("Zone 1"); `zone1` in the action vocabulary.
  readonly zone: number;
  // The line's colour as the chart strokes it, e.g. "rgba(232,91,212,1)".
  readonly color: string;
  // False when hidden through the legend.
  readonly visible: boolean;
  // The points drawn now, in the chart's order (hour order): only the "Show
  // Recent Data" window unless all data is shown, downsampled as upstream draws.
  readonly points: readonly GraphPoint[];
}

export interface AxisRange {
  readonly min: number;
  readonly max: number;
}

// What `hazbotGraph.highlight` marks: a halo under one zone's line, over the
// whole line or over the hours fromHour..toHour.
export interface GraphHighlightSpec {
  readonly zone: number;
  readonly fromHour?: number;
  readonly toHour?: number;
}

export interface GraphSnapshot {
  // The graph panel is open (upstream `ui.showChart`).
  readonly open: boolean;
  // Every recorded hour lies within the drawn range. False in the default
  // "Show Recent Data" mode once a run is longer than its 20-sample window.
  readonly allData: boolean;
  // The chart's canvas and its plot area; null until the chart has drawn
  // (no data yet). A closed panel's canvas lies off to the right of the frame.
  readonly canvas: Rect | null;
  readonly plot: Rect | null;
  // Axis ranges as drawn: hours, and thousands of acres.
  readonly hours: AxisRange | null;
  readonly acres: AxisRange | null;
  readonly series: readonly GraphLine[];
  readonly highlight: GraphHighlightSpec | null;
}

// The graph's own "Show All Data" / "Show Recent Data" control (Unit E11, plan
// amendment 58). `range` is what the graph shows NOW, read from the control's
// label: "Show All Data" is up while the recent hours are shown. `rect` is the
// control's box in host-page pixels (off to the right of the frame while the
// panel is closed).
export interface GraphRangeControl {
  readonly range: GraphRange;
  readonly rect: Rect;
}

// ---- A run's record and the model state (patch 0005; plan 005, V7) -----------
// What `window.hazbotRun` gives and `window.hazbotReplay` takes, as plain data
// (K9, K11). Read and driven only through sim-host
// (`packages/sim-host/src/sims/wildfire-model/run-hook.ts`).

// An input to a run, with the ticks completed when it took effect. `pause` and
// `resume` change nothing in the model (a resume's first one-minute tick is in
// the step list); they are kept so the record says what happened.
export type RunInput =
  | { readonly kind: "fireLine"; readonly tick: number; readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
  | { readonly kind: "helitack"; readonly tick: number; readonly x: number; readonly y: number }
  | { readonly kind: "pause"; readonly tick: number }
  | { readonly kind: "resume"; readonly tick: number };

// The model state the digest is taken over (K11): model time, the burn map
// with survivors, burned cells per zone, and wind. Nothing a viewer owns.
export interface RunModelState {
  readonly time: number;
  readonly gridWidth: number;
  readonly gridHeight: number;
  // Per cell, row-major (y * gridWidth + x): the simulation's FireState.
  readonly fireState: readonly number[];
  // Cell indices of the survivors, ascending.
  readonly survivors: readonly number[];
  // By zone index; a zone with nothing burned may be absent.
  readonly burnedCellsInZone: { readonly [zone: string]: number };
  readonly wind: { readonly speed: number; readonly direction: number };
}

// What a run started from, and what it did (K9). `config` is the
// simulation's resolved configuration without its two seeds.
export interface ReplayRecordStart {
  readonly islandSeed: number;
  readonly runSeed: number;
  readonly config: { readonly [key: string]: unknown };
  readonly zones: readonly { readonly vegetation: number; readonly terrainType: number; readonly droughtLevel: number }[];
  readonly zoneIndex: unknown;
  readonly wind: { readonly speed: number; readonly direction: number };
  // In model feet.
  readonly sparks: readonly (readonly [number, number])[];
  readonly speedIndex: number;
  // Island cells as the cells were built, and those an earlier run removed.
  readonly builtIslands: number;
  readonly inactiveIslands: readonly number[];
}

export interface ReplayRecord extends ReplayRecordStart {
  // The hook's record format.
  readonly format: number;
  readonly ticks: number;
  // Model minutes per tick, in order; one per tick.
  readonly steps: readonly number[];
  // Burned cells (all zones) after each tick.
  readonly burned: readonly number[];
  readonly inputs: readonly RunInput[];
  readonly endedByRestart: boolean;
}

// A record as read, with the model state the run reached.
export interface ReplayRead extends ReplayRecord {
  readonly state: RunModelState;
}

// A record as stored (plan 005, V7): the step list as packed 64-bit floats,
// little-endian, in base64; the burned counts as packed unsigned 32-bit
// integers the same way. Not JSON numbers: a run at the slow speed has four
// times the steps.
export interface PackedReplayRecord extends ReplayRecordStart {
  readonly format: number;
  readonly ticks: number;
  readonly steps: string;
  readonly burned: string;
  readonly inputs: readonly RunInput[];
  readonly endedByRestart: boolean;
}

// ---- Any simulation's run record (plan 018, unit RR1) -------------------------
// Since RR1 the bridge's run hook, `bridge.run` and a replayer carry any
// simulation's record (wildfire's above; flood's patch 0002 record is read in
// `packages/sim-host/src/sims/flooding-model/run-hook.ts`). All the bridge
// knows of a run read is its tick count and that it carries a model state;
// everything else is the simulation's, read by its adapter's `runRecord`
// member (apps/activity/src/evidence/run-record.ts). Wildfire's `ReplayRead`
// is one.
export interface SimRunRead {
  readonly ticks: number;
  readonly state: unknown;
}

// How far a replay has advanced, and the first tick whose burned-cell count
// differs from the record's (null while none has). Flood's (RR1): the first
// tick whose water sum differs.
export interface ReplayProgress {
  readonly ticks: number;
  readonly firstDifference: { readonly tick: number; readonly recorded: number; readonly replayed: number } | null;
}

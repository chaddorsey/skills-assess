// The bridge: everything the host reads from, and the little it writes to, the
// simulation in its same-origin iframe (plan Unit 8).
//
// K2: every value returned is plain data — numbers, strings, booleans, arrays,
// plain objects — and survives `structuredClone` unchanged. The one exception
// is `block()`, which returns the function that releases the block.
//
// Not ready (simulation not loaded, data not ready, camera missing, frame not
// readable) is never thrown: reads return `null` (or `{found:false}`, or an
// empty list), writes return `null`/`false`, and `status().reason` says why.
//
// Coordinates: rectangles and projected points are in HOST-PAGE VIEWPORT
// pixels (what `getBoundingClientRect` gives on the host page, what
// `page.mouse.click` takes). Cells are the simulation's grid cells, x right,
// y up the terrain (row 0 is the near edge), row-major index y*gridWidth+x.
import type {
  AnchorLookup,
  CameraPose,
  CameraSnapshot,
  CellBounds,
  CellRef,
  CellStateSnapshot,
  GraphHighlightSpec,
  GraphRange,
  GraphRangeControl,
  GraphSnapshot,
  HighlightRequest,
  Projected,
  Region,
  RegionRef,
} from "@hazbot/contracts";
import { anchorRect } from "./anchors";
import { createBlocking } from "./blocking";
import { framePose, readLimits, snapshotCamera, writePose, type CameraLimits } from "./camera";
import { clearHighlight, getHighlight, setHighlight, type HighlightState } from "./highlight";
import {
  readGraph,
  readGraphRange,
  setGraphHighlight,
  setGraphOpen,
  setGraphRange,
  type GraphRangeOutcome,
  type GraphTabOutcome,
} from "./graph";
import { createPointerWatch } from "./pointer";
import { projectCell, projectCells } from "./projection";
import { createReachIn, type NotReadyReason, type SimStatus } from "./reach-in";
import { deriveRegions, findRegion } from "./regions";

export interface BridgeStatus {
  // True when the document, `sim`, its data and the camera are all there.
  readonly ready: boolean;
  // Why not, or null when ready.
  readonly reason: NotReadyReason | null;
  // The simulation's flags; null while `sim` itself cannot be read.
  readonly sim: SimStatus | null;
}

export interface Bridge {
  ready(): boolean;
  status(): BridgeStatus;

  // A control's rectangle. `{found:false}` when there is no such element now.
  anchorRect(testId: string): AnchorLookup;

  // Fire state, zone and elevation of every cell; sparks and towns as cells.
  readCellState(): CellStateSnapshot | null;
  // Named regions derived from the cell state. Cached: recomputed only when
  // the simulation's `cellsStateFlag`, grid size, sparks or towns change, or
  // the frame reloads. Empty while not ready.
  regions(): readonly Region[];
  // One region; an omitted index means 0. Null when there is none.
  region(ref: RegionRef): Region | null;

  // A cell (its terrain vertex, at the cell's elevation) in viewport pixels.
  projectCell(cell: CellRef): Projected | null;
  projectCells(cells: readonly CellRef[]): Projected[] | null;

  readonly camera: {
    readCamera(): CameraSnapshot | null;
    // Position + target, then the controls' own update. Returns the pose
    // reached (upstream clamps distance, polar and azimuth).
    writePose(pose: CameraPose): CameraPose | null;
    // A pose framing the cells in `bounds`; writes nothing.
    framePose(bounds: CellBounds): CameraPose | null;
    limits(): CameraLimits | null;
  };

  readonly highlight: {
    setHighlight(request: HighlightRequest): boolean;
    clearHighlight(): boolean;
    getHighlight(): HighlightState | null;
  };

  // `inert` on the control, re-applied after re-renders and reloads. Returns
  // the release function. Counted per anchor.
  block(testId: string): () => void;
  blocked(): { testId: string; count: number }[];

  // UNIT 10 ADDITION: the pointer on the simulation (pointer.ts). Listening
  // starts at the first call and follows reloads.
  readonly pointer: {
    // True while a pointer is down in the simulation's document.
    isDown(): boolean;
    // Calls back on every pointer-down in the simulation's document; returns
    // the function that removes the listener.
    onDown(listener: () => void): () => void;
  };
  // UNIT E1 ADDITION: the simulation's graph (patch 0003, graph.ts).
  readonly graph: {
    // The graph now, host-page pixels; null when the hook is absent.
    read(): GraphSnapshot | null;
    // Marks a series (or hours of it) inside the chart's own drawing; null
    // removes the mark. False when the hook is absent or the spec is bad.
    highlight(spec: GraphHighlightSpec | null): boolean;
    // Opens / closes the panel by pressing the simulation's own tab, only if
    // it is not already in that state. See GraphTabOutcome.
    open(): GraphTabOutcome;
    close(): GraphTabOutcome;
    // UNIT E11 ADDITION (plan amendment 58): the graph's own "Show All Data"
    // / "Show Recent Data" control — what range it says is shown and where it
    // is (null when not in the document), and pressing it, only when the
    // panel is open and not already showing that range. See GraphRangeOutcome.
    range(): GraphRangeControl | null;
    setRange(range: GraphRange): GraphRangeOutcome;
  };

  // True while blocking has an observer or load listener installed.
  watching(): boolean;

  // Releases every block, stops the pointer watch, and removes the bridge's
  // own load listener.
  dispose(): void;
}

export function createBridge(iframe: HTMLIFrameElement): Bridge {
  const reach = createReachIn(iframe);
  const blocking = createBlocking(reach);
  const pointer = createPointerWatch(reach);

  // The regions cache holds plain data only (never anything from the frame).
  let cache: { key: string; regions: readonly Region[] } | null = null;
  // A reloaded simulation restarts `cellsStateFlag` at 0, so a key could
  // repeat across loads: drop the cache on every load.
  const stopLoadListener = reach.onLoad(() => {
    cache = null;
  });

  const regions = (): readonly Region[] => {
    const key = reach.regionsKey();
    if (!key.ok) return [];
    if (cache && cache.key === key.value) return cache.regions;
    const state = reach.readCellState();
    if (!state.ok) return [];
    cache = { key: key.value, regions: deriveRegions(state.value) };
    return cache.regions;
  };

  const status = (): BridgeStatus => {
    const reason = reach.notReady();
    const sim = reach.status();
    return { ready: reason === null, reason, sim: sim.ok ? sim.value : null };
  };

  return {
    ready: () => reach.notReady() === null,
    status,
    anchorRect: (testId) => anchorRect(reach, testId),
    readCellState() {
      const state = reach.readCellState();
      return state.ok ? state.value : null;
    },
    regions,
    region: (ref) => findRegion(regions(), ref),
    projectCell: (cell) => projectCell(reach, cell),
    projectCells: (cells) => projectCells(reach, cells),
    camera: {
      readCamera: () => snapshotCamera(reach),
      writePose: (pose) => writePose(reach, pose),
      framePose: (bounds) => framePose(reach, bounds),
      limits: () => readLimits(reach),
    },
    highlight: {
      setHighlight: (request) => setHighlight(reach, request),
      clearHighlight: () => clearHighlight(reach),
      getHighlight: () => getHighlight(reach),
    },
    block: (testId) => blocking.block(testId),
    blocked: () => blocking.blocked(),
    pointer: {
      isDown: () => pointer.isDown(),
      onDown: (listener) => pointer.onDown(listener),
    },
    graph: {
      read: () => readGraph(reach),
      highlight: (spec) => setGraphHighlight(reach, spec),
      open: () => setGraphOpen(reach, true),
      close: () => setGraphOpen(reach, false),
      range: () => readGraphRange(reach),
      setRange: (range) => setGraphRange(reach, range),
    },
    watching: () => blocking.watching(),
    dispose() {
      blocking.releaseAll();
      pointer.stop();
      stopLoadListener();
      cache = null;
    },
  };
}

export type { NotReadyReason, Reach, ReachIn, SimStatus } from "./reach-in";
export { createReachIn } from "./reach-in";
export type { CameraLimits, WorldBox } from "./camera";
export { framePoseForBox } from "./camera";
export type { HighlightState } from "./highlight";
export type { GraphRangeOutcome, GraphTabOutcome, Stretch } from "./graph";
export { drawnSeries, largestRisePx, pointOnGraph, steepestStretch, wholeLinePoint } from "./graph";
export { cellToWorld, projectWorld } from "./projection";
export { deriveRegions, findRegion, FIRE_STATE } from "./regions";

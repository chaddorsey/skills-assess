// The bridge: everything the host reads from, and the little it writes to, the
// simulation in its same-origin iframe (plan Unit 8).
//
// K2: every value returned is plain data — numbers, strings, booleans, arrays,
// plain objects — and survives `structuredClone` unchanged. The one exception
// is `block()`, which returns the function that releases the block, and (plan
// 005, V2) `capture.take()`, whose promise resolves with plain data.
//
// Not ready (simulation not loaded, data not ready, camera missing, frame not
// readable) is never thrown: reads return `null` (or `{found:false}`, or an
// empty list), writes return `null`/`false`, and `status().reason` says why.
//
// Coordinates: rectangles and projected points are in HOST-PAGE VIEWPORT
// pixels (what `getBoundingClientRect` gives on the host page, what
// `page.mouse.click` takes). Cells are the simulation's grid cells, x right,
// y up the terrain (row 0 is the near edge), row-major index y*gridWidth+x.
//
// Plan 004, unit S7 (K3, K7): the bridge is made for ONE simulation, from its
// adapter: `createBridge(iframe, adapter)`. Anchor lookup uses the adapter's
// vocabulary (id -> locator); graph reading, region location and camera
// access use the adapter's `graphRead`, `regions` and `camera` members. A
// member that is absent leaves that part of the bridge reading nothing (null,
// [], not found), and the page refuses the actions that need it
// (apps/activity/src/features/actions.ts). A member that is present but is not
// the reader the bridge needs is an error at creation, never a silent skip.
import type {
  AnchorLocator,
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
  Point,
  Projected,
  Region,
  RegionRef,
  ReplayProgress,
  SimRunRead,
} from "@hazbot/contracts";
import { anchorRect } from "./anchors";
import { createBlocking } from "./blocking";
import { framePose, isSimCamera, readLimits, snapshotCamera, writePose, type CameraLimits, type SimCamera } from "./camera";
import { clearHighlight, getHighlight, setHighlight, type HighlightState } from "./highlight";
import {
  isGraphReader,
  readGraphRange,
  setGraphHighlight,
  setGraphOpen,
  setGraphRange,
  type GraphRangeOutcome,
  type GraphRead,
  type GraphTabOutcome,
  type SimGraphReader,
} from "./graph";
import { createCapture, type CaptureResult } from "./capture";
import { createPointerWatch } from "./pointer";
import { projectCell, projectCells } from "./projection";
import { createReachIn, type NotReadyReason, type ReachIn, type SimStatus } from "./reach-in";
import { findRegion, isRegionLocator, type SimRegionLocator } from "./regions";
import { driveReplay, isRunHook, type DriveOptions, type DriveResult, type ReplayCheckpoint, type SimRunHook } from "./run";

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

  // A control's rectangle, by its anchor id in the simulation's vocabulary
  // (found by that anchor's locator). `{found:false}` when there is no such
  // element now, or the vocabulary has no such anchor.
  anchorRect(testId: string): AnchorLookup;

  // The cell state the simulation's regions are derived from, where it has
  // one (wildfire: fire state, zone and elevation of every cell; sparks and
  // towns as cells). Null without one, or while not ready.
  readCellState(): CellStateSnapshot | null;
  // The simulation's named regions (its region locator). Cached: recomputed
  // only when the locator's key changes (wildfire: `cellsStateFlag`, grid
  // size, sparks or towns), or the frame reloads. Empty while not ready, and
  // for a simulation with no region locator.
  regions(): readonly Region[];
  // One region; an omitted index means 0. Null when there is none.
  region(ref: RegionRef): Region | null;
  // Plan 013 (the owner's answer m3): true when the region is one its locator
  // calls coverable and `point` (host-page viewport pixels, where the region
  // projects) lies under one of the simulation's own controls rather than its
  // canvas. False for every other region, and while the frame cannot be read.
  regionCovered(ref: RegionRef, point: Point): boolean;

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
    // Plan 028, unit GR: what the simulation logs after `open` / `close`
    // pressed (null: nothing); absent: wildfire's ChartTabShown / ChartTabHidden.
    readonly echoes?: { readonly open: string; readonly close: string } | null;
    // UNIT E11 ADDITION (plan amendment 58): the graph's own "Show All Data"
    // / "Show Recent Data" control — what range it says is shown and where it
    // is (null when not in the document), and pressing it, only when the
    // panel is open and not already showing that range. See GraphRangeOutcome.
    range(): GraphRangeControl | null;
    setRange(range: GraphRange): GraphRangeOutcome;
  };

  // PLAN 005, UNIT V2 ADDITION (capture.ts; K7, V0's method): the
  // simulation's picture. `register()` on every hello (once per document,
  // idempotent); `take()` from a task, never from a frame callback: a 480 px
  // JPEG data URL of the drawing canvas, or why not.
  readonly capture: {
    register(): boolean;
    take(): Promise<CaptureResult>;
  };

  // PLAN 005, UNIT V7 ADDITION (run.ts; the adapter's `runCapture`, patch
  // 0005): the live run's record and model state, read only, and a replayer
  // for a SEPARATE frame holding a replay instance. Without a run hook every
  // read says `no-run-hook` and `replayer` is null.
  // Plan 018, unit RR1: any simulation's (contracts `SimRunRead`); the
  // adapter's `runRecord` member reads what a run and a state hold.
  readonly run: {
    read(): { readonly ok: true; readonly run: SimRunRead | null } | { readonly ok: false; readonly reason: NotReadyReason };
    modelState(): unknown;
    // The simulation's build identity (run.ts, `build`), or null.
    build(): string | null;
    // Plan 019, unit N3: what the live page shows now (run.ts, `view`), or null. Optional, so a port made
    // without it (a test's fake) is still one.
    view?(): unknown;
    // Null for the bridge's own (live) frame: the live simulation is never driven.
    replayer(frame: HTMLIFrameElement): Replayer | null;
  };

  // True while blocking has an observer or load listener installed.
  watching(): boolean;

  // Releases every block, stops the pointer watch, and removes the bridge's
  // own load listener.
  dispose(): void;
}

// What the bridge takes from the simulation's adapter (a `SimAdapter` is one).
// The three readers are typed `unknown` in contracts (K4); the bridge checks
// their shape here.
export interface BridgeSim {
  readonly key?: string;
  readonly vocabulary: { readonly anchors: { readonly [id: string]: AnchorLocator } };
  readonly graphRead?: unknown;
  readonly regions?: unknown;
  readonly camera?: unknown;
  readonly runCapture?: unknown;
  // Plan 018, unit RR1: checked by `bridgeParts` (its shape only).
  readonly runRecord?: unknown;
  // Plan 028, unit GR: read only when it is a graph controller (`isGraphController`); any other value (wildfire's
  // patch descriptor `{patch, hook}`) leaves the graph port as it was.
  readonly graphControl?: unknown;
}

// Plan 028, unit GR: a simulation's own graph control (Evolution Readiness's, `../sims/evolution-readiness/
// graph-control.ts`). When the adapter's `graphControl` member is one, the graph port opens, closes and highlights
// through it instead of through wildfire's tab press and patch 0003's hook; `echoes` is what the realiser expects the
// simulation to log after a press (null: nothing).
export interface SimGraphController {
  open(reach: ReachIn, read: GraphRead, want: boolean): GraphTabOutcome;
  highlight(reach: ReachIn, spec: GraphHighlightSpec | null): boolean;
  highlighted?(reach: ReachIn): GraphHighlightSpec | null;
  readonly echoes: { readonly open: string; readonly close: string } | null;
}

export const isGraphController = (x: unknown): x is SimGraphController => {
  const c = x as Record<string, unknown> | null;
  return !!c && typeof c === "object" && typeof c.open === "function" && typeof c.highlight === "function" && (c.echoes === null || (typeof c.echoes === "object" && c.echoes !== undefined));
};

// A replay instance in a frame of its own (plan 005, V7; K13).
export interface Replayer {
  // True once the instance can take a record.
  ready(): boolean;
  load(record: unknown): Promise<string | null>;
  // To `to` ticks: in one go, or in slices with a yield between (K13).
  advanceTo(to: number, options?: DriveOptions): Promise<DriveResult>;
  modelState(): unknown;
  // The instance's own record of what it replayed.
  read(): SimRunRead | null;
  // Plan 019, unit N2: present only when the simulation's hook has checkpoints
  // (run.ts, `replayCheckpoints`). A checkpoint of the loaded replay now (null
  // when it cannot give one), and putting the loaded replay back to one taken
  // since its last load (null, or why it cannot).
  readonly checkpoint?: () => ReplayCheckpoint | null;
  readonly restore?: (checkpoint: ReplayCheckpoint) => string | null;
}

// The parts, checked.
export interface SimBridgeParts {
  readonly anchors: { readonly [id: string]: AnchorLocator };
  readonly graphRead: SimGraphReader | null;
  readonly regions: SimRegionLocator | null;
  readonly camera: SimCamera | null;
}

// The adapter's members as bridge parts; throws, naming the simulation and the
// member, when a present member is not the reader the bridge needs.
export function bridgeParts(sim: BridgeSim): SimBridgeParts {
  const who = `the simulation${sim.key ? ` "${sim.key}"` : ""}`;
  const check = <T>(name: string, value: unknown, is: (x: unknown) => x is T, shape: string): T | null => {
    if (value === undefined) return null;
    if (!is(value)) throw new Error(`${who} has a ${name} member that is not ${shape}`);
    return value;
  };
  // Plan 018, unit RR1: the saved-runs member is checked here too, but is not
  // a bridge part (apps/activity reads it from the adapter).
  check("runRecord", sim.runRecord, isRunRecordMember, `a saved-runs member ({${RUN_RECORD_MEMBERS.join(", ")}}, and an optional replayView)`);
  return {
    anchors: sim.vocabulary.anchors,
    graphRead: check("graphRead", sim.graphRead, isGraphReader, "a graph reader ({read(reach)})"),
    regions: check("regions", sim.regions, isRegionLocator, "a region locator ({key(reach), locate(reach)})"),
    camera: check("camera", sim.camera, isSimCamera, "camera access ({camera(reach), controls(reach), limits})"),
  };
}

// Plan 018, unit RR1: the functions a saved-runs member has (its type is
// apps/activity's `SimRunRecord`, src/evidence/run-record.ts), and `card`.
export const RUN_RECORD_MEMBERS = ["reproducibility", "piece", "isPiece", "unpack", "replayQuery", "digest", "continues", "tickMinutes", "sameRecord", "checkFacts"] as const;

export function isRunRecordMember(x: unknown): x is Record<(typeof RUN_RECORD_MEMBERS)[number], (...args: never[]) => unknown> & { readonly card: object } {
  const m = x as Record<string, unknown> | null;
  if (!m || typeof m !== "object") return false;
  const card = m.card as Record<string, unknown> | null | undefined;
  return RUN_RECORD_MEMBERS.every((k) => typeof m[k] === "function") && !!card && typeof card === "object" && typeof card.setup === "function" && isReplayViewPart(m.replayView);
}

// Plan 019, unit N3: the member's optional `replayView` ({query, display, viewing, runChanging}; apps/activity's
// `SimReplayView`), when present.
const isControlList = (x: unknown): boolean =>
  Array.isArray(x) && x.every((c) => !!c && typeof c === "object" && typeof (c as { id?: unknown }).id === "string" && typeof (c as { selector?: unknown }).selector === "string");
function isReplayViewPart(x: unknown): boolean {
  if (x === undefined) return true;
  const v = x as Record<string, unknown> | null;
  return !!v && typeof v === "object" && typeof v.query === "function" && typeof v.display === "function" && isControlList(v.viewing) && isControlList(v.runChanging);
}

// Plan 005, V7: the adapter's `runCapture` member as a run hook (run.ts), or
// null when absent; throws, as bridgeParts does, when present and not one.
export function bridgeRunHook(sim: BridgeSim): SimRunHook | null {
  if (sim.runCapture === undefined) return null;
  if (!isRunHook(sim.runCapture)) {
    throw new Error(`the simulation${sim.key ? ` "${sim.key}"` : ""} has a runCapture member that is not a run hook ({read, modelState, build, replay})`);
  }
  return sim.runCapture;
}

export function createBridge(iframe: HTMLIFrameElement, sim: BridgeSim): Bridge {
  const parts = bridgeParts(sim);
  const runHook = bridgeRunHook(sim);
  const frameReach = createReachIn(iframe);
  // The camera and its controls are the simulation's: every camera and
  // projection function below gets them through this view of the frame.
  const camera = parts.camera;
  const reach: ReachIn = {
    ...frameReach,
    camera: () => (camera ? camera.camera(frameReach) : { ok: false, reason: "no-camera" }),
    controls: () => (camera ? camera.controls(frameReach) : { ok: false, reason: "no-controls" }),
  };
  const limits = camera?.limits ?? null;
  const graphRead = (): GraphSnapshot | null => parts.graphRead?.read(reach) ?? null;
  // Plan 028, unit GR: the simulation's own graph control, when its adapter has one (Evolution Readiness).
  const graphControl = isGraphController(sim.graphControl) ? sim.graphControl : null;
  const anchorOf = (id: string): AnchorLocator | undefined =>
    Object.hasOwn(parts.anchors, id) ? parts.anchors[id] : undefined;
  const blocking = createBlocking(reach);
  const pointer = createPointerWatch(reach);
  const capture = createCapture(reach);

  // The regions cache holds plain data only (never anything from the frame).
  let cache: { key: string; regions: readonly Region[] } | null = null;
  // A reloaded simulation restarts `cellsStateFlag` at 0, so a key could
  // repeat across loads: drop the cache on every load.
  const stopLoadListener = reach.onLoad(() => {
    cache = null;
  });

  const regions = (): readonly Region[] => {
    const locator = parts.regions;
    if (!locator) return [];
    const key = locator.key(reach);
    if (key === null) return [];
    if (cache && cache.key === key) return cache.regions;
    const found = locator.locate(reach);
    if (!found) return [];
    cache = { key, regions: found };
    return cache.regions;
  };

  // Plan 016, unit L7 (owner, 2026-12-07: option A, "your recommendation"): a simulation whose regions project without a
  // camera (its region locator declares `project`, the Lab's since L1) has no `window.sim` and no camera to wait for, so
  // it is ready once its document can be reached. Every other simulation keeps `reach.notReady()` unchanged.
  const planar = typeof parts.regions?.project === "function";
  const notReady = (): NotReadyReason | null => {
    if (!planar) return reach.notReady();
    const d = reach.query("hazbot-ready-probe");
    return d.ok ? null : d.reason;
  };

  const status = (): BridgeStatus => {
    const reason = notReady();
    const sim = reach.status();
    return { ready: reason === null, reason, sim: sim.ok ? sim.value : null };
  };

  return {
    ready: () => notReady() === null,
    status,
    anchorRect: (testId) => anchorRect(reach, testId, anchorOf(testId)),
    readCellState: () => parts.regions?.cellState?.(reach) ?? null,
    regions,
    region: (ref) => findRegion(regions(), ref),
    regionCovered(ref, point) {
      if (!parts.regions?.coverable?.(ref.name)) return false;
      const frame = reach.frameRect();
      const shown = reach.canvasShownAt(point.x - frame.x, point.y - frame.y);
      return shown.ok && !shown.value;
    },
    // Plan 016, unit L1: a region locator that projects its own cells (the Lab's 2D grid) does so; otherwise the
    // camera projection, unchanged.
    projectCell: (cell) => (parts.regions?.project ? (parts.regions.project(reach, [cell])?.[0] ?? null) : projectCell(reach, cell)),
    projectCells: (cells) => (parts.regions?.project ? parts.regions.project(reach, cells) : projectCells(reach, cells)),
    camera: {
      readCamera: () => snapshotCamera(reach),
      writePose: (pose) => writePose(reach, pose),
      framePose: (bounds) => (limits ? framePose(reach, bounds, limits) : null),
      limits: () => (limits ? readLimits(reach, limits) : null),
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
      read: graphRead,
      highlight: (spec) => (graphControl ? graphControl.highlight(reach, spec) : setGraphHighlight(reach, spec)),
      open: () => (graphControl ? graphControl.open(reach, graphRead, true) : setGraphOpen(reach, graphRead, true)),
      close: () => (graphControl ? graphControl.open(reach, graphRead, false) : setGraphOpen(reach, graphRead, false)),
      ...(graphControl ? { echoes: graphControl.echoes } : {}),
      range: () => readGraphRange(reach),
      setRange: (range) => setGraphRange(reach, graphRead, range),
    },
    capture: {
      register: () => capture.register(),
      take: () => capture.take(),
    },
    run: {
      read: () => {
        if (!runHook) return { ok: false, reason: "no-run-hook" };
        const r = runHook.read(reach);
        return r.ok ? { ok: true, run: r.value } : r;
      },
      modelState: () => {
        const r = runHook?.modelState(reach);
        return r?.ok ? r.value : null;
      },
      build: () => {
        const r = runHook?.build(reach);
        return r?.ok ? r.value : null;
      },
      view: () => {
        const r = runHook?.view?.(reach);
        return r?.ok ? r.value : null;
      },
      replayer: (other) => (runHook && other !== iframe ? createReplayer(runHook, createReachIn(other)) : null),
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

function createReplayer(hook: SimRunHook, reach: ReachIn): Replayer {
  return {
    ready: () => {
      const r = hook.replay.ready(reach);
      return r.ok && r.value;
    },
    load: (record) => hook.replay.load(reach, record),
    advanceTo: (to, options) => driveReplay((t, budget): ReturnType<SimRunHook["replay"]["advance"]> => hook.replay.advance(reach, t, budget), to, options),
    modelState: () => {
      const r = hook.modelState(reach);
      return r.ok ? r.value : null;
    },
    read: () => {
      const r = hook.read(reach);
      return r.ok ? r.value : null;
    },
    ...(hook.replay.checkpoint && hook.replay.restore
      ? {
          checkpoint: (): ReplayCheckpoint | null => {
            const r = hook.replay.checkpoint!(reach);
            return r.ok ? r.value : null;
          },
          restore: (checkpoint: ReplayCheckpoint): string | null => hook.replay.restore!(reach, checkpoint),
        }
      : {}),
  };
}

export type { ReplayProgress };
export type { DriveOptions, DriveResult, ReplayCheckpoint, SimRunHook } from "./run";
export { driveReplay, isRunHook, replayCheckpoints, runView } from "./run";
export type { LiveCamera, LiveControls, LiveModel, NotReadyReason, Reach, ReachIn, SimStatus } from "./reach-in";
export { createReachIn } from "./reach-in";
export type { CameraLimits, SimCamera, WorldBox } from "./camera";
export { framePoseForBox } from "./camera";
export type { HighlightState } from "./highlight";
export type { Capture, CaptureFailure, CaptureResult } from "./capture";
export { BLANK_BELOW, CAPTURE_QUALITY, CAPTURE_WIDTH, createCapture, differingFraction, isBlank, scaledSize } from "./capture";
export type { GraphRangeOutcome, GraphTabOutcome, SimGraphReader, Stretch } from "./graph";
export { drawnSeries, largestRisePx, pointOnGraph, steepestStretch, wholeLinePoint } from "./graph";
export { cellToWorld, projectWorld } from "./projection";
export type { SimRegionLocator } from "./regions";
export { findRegion } from "./regions";

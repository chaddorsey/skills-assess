// The ONLY file that touches the simulation iframe's `contentWindow` or
// `contentDocument` (plan Unit 8; `plain-data.test.ts` enforces it).
//
// Rules this file keeps:
// - The window is resolved FRESH on every call. Nothing here caches the
//   window, the document, `sim`, the camera, or anything hanging off them.
//   (Dot's stale-document bug: `about:blank` is same-origin and scriptable
//   before the simulation loads, so a cached document goes stale silently.)
// - "Not ready" is a typed plain result, never a throw: `{ok:false, reason}`.
//   A cross-origin frame is `"unreachable"`.
// - Reads of the model are reads only (K3). The writes this file makes are:
//   the `inert` attribute on an element (blocking), one press of the graph
//   panel's own tab (`pressGraphTab`, plan Unit E1), one press of the graph's
//   own "Show All Data" / "Show Recent Data" control (`pressGraphRangeControl`,
//   Unit E11, plan amendment 58), and nothing else. Those two are the ONLY
//   simulation controls the host can press: each press function takes NO
//   argument and finds its one control by a fixed selector, so no caller can
//   point it at anything else (graph.test.ts asserts it). Camera
//   pose and highlight writes go through the patch globals, in `camera.ts`
//   and `highlight.ts`, which get the live objects from here per call.
//
// Plan 004, unit S7: what is one simulation's moved out to
// `../sims/<key>/` (wildfire: the cell-state reader and the regions key, in
// `../sims/wildfire-model/regions.ts`). Those modules reach the frame only
// through this file: `model()` (the live `sim` with its grid), `global()` (a
// window global by name) and `find()` (an element by an anchor's locator).
import type { AnchorLocator, CellRef, GridInfo, Rect } from "@hazbot/contracts";

export type NotReadyReason =
  // The frame is cross-origin, or detached from the document.
  | "unreachable"
  // Still `about:blank`: the simulation's document has not replaced it yet.
  | "not-loaded"
  // The simulation's document is there but `window.sim` is not (yet).
  | "no-sim"
  // `sim.dataReady` is false, or the cell array is not filled.
  | "data-not-ready"
  // A patch global is missing (patch 0001: camera, controls; patch 0002:
  // highlight; patch 0003: graph).
  | "no-camera"
  | "no-controls"
  | "no-highlight"
  | "no-graph"
  // No `<canvas>` in the simulation's document.
  | "no-canvas"
  // Plan 005, V7: patch 0005's `window.hazbotRun` / `window.hazbotReplay` is
  // missing (a build without the patch, or not loaded yet).
  | "no-run-hook"
  | "no-replay-hook";

export type Reach<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: NotReadyReason };

const ok = <T>(value: T): Reach<T> => ({ ok: true, value });
const no = (reason: NotReadyReason): Reach<never> => ({ ok: false, reason });

// Status flags of the simulation, as plain booleans and numbers.
export interface SimStatus {
  readonly dataReady: boolean;
  readonly simulationStarted: boolean;
  readonly simulationRunning: boolean;
  readonly simulationEnded: boolean;
  readonly cellsStateFlag: number;
  readonly hasCamera: boolean;
  readonly hasControls: boolean;
  readonly hasHighlight: boolean;
}

// Minimal structural types of the live objects the two patches expose. They
// never leave the bridge: `camera.ts` and `highlight.ts` turn them into plain
// data before returning anything.
interface LiveVec3 { x: number; y: number; z: number; set(x: number, y: number, z: number): unknown }
interface LiveMat4 { elements: ArrayLike<number> }
export interface LiveCamera {
  position: LiveVec3;
  up: LiveVec3;
  projectionMatrix: LiveMat4;
  matrixWorldInverse: LiveMat4;
  updateMatrixWorld(force?: boolean): void;
}
export interface LiveControls {
  target: LiveVec3;
  update(): unknown;
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  minAzimuthAngle?: number;
  maxAzimuthAngle?: number;
}
export interface LiveHighlight {
  set(cells: { x: number; y: number }[], color: number[]): void;
  clear(): void;
  get(): { count: number; color: ArrayLike<number> | null };
}

// Patch 0003's `window.hazbotGraph`. `get()` returns the patch's own data, in
// the CHART's pixels and the simulation's viewport; `graph.ts` checks it and
// converts it.
export interface LiveGraph {
  get(): unknown;
  highlight(spec: { zone: number; fromHour?: number; toHour?: number } | null): void;
}

// The simulation's live model (`window.sim`) once its data is ready, with the
// grid derived from it. The model's `cells` each carry an `elevation` (feet):
// wildfire's and flood's both do (AUDIT §1.3, projection.ts). A live object:
// for a simulation's own reader under `../sims/`, never returned from the
// bridge.
export interface LiveModel {
  readonly sim: any;
  readonly grid: GridInfo;
  // Model feet per cell.
  readonly cellSize: number;
}

export interface ReachIn {
  // Why the simulation cannot be read right now, or null when it can
  // (document, `sim`, data and the camera are all there).
  notReady(): NotReadyReason | null;
  // Top-left of the iframe's content box in host-page viewport pixels, and the
  // content box's size. Add this to a rectangle measured inside the iframe.
  frameRect(): Rect;
  // The element carrying `data-testid`, or null. A live element: for
  // `anchors.ts` and `blocking.ts` only, never returned from the bridge.
  query(testId: string): Reach<Element | null>;
  // PLAN 004, S7: the one element an anchor's locator names (a test id, a CSS
  // selector, or a role plus its visible text), or null when there is none or
  // more than one. A live element: for `anchors.ts` only.
  find(locator: AnchorLocator): Reach<Element | null>;
  // The simulation's `<canvas>` rectangle, in the iframe's own viewport pixels.
  canvasRect(): Reach<Rect>;
  // PLAN 013 ADDITION (the owner's answer m3): whether the topmost element at
  // a point (the iframe's own viewport pixels) is that canvas, i.e. none of the
  // simulation's own controls is drawn over the map there. Read only
  // (`elementFromPoint`); false outside the document's viewport.
  canvasShownAt(x: number, y: number): Reach<boolean>;
  status(): Reach<SimStatus>;
  // PLAN 004, S7: the live model once its data is ready (see LiveModel). For a
  // simulation's own reader (wildfire's cell state, `../sims/wildfire-model/`).
  model(): Reach<LiveModel>;
  // The grid and the elevation (feet) of each given cell, without copying the
  // whole grid. A cell outside the grid has elevation 0.
  readElevations(cells: readonly CellRef[]): Reach<{ grid: GridInfo; elevations: number[] }>;
  // PLAN 004, S7: a global of the simulation's window by name, live, or
  // `missing` when it is not there. For a simulation's own camera shim or
  // reader. Do not keep it.
  global<T>(name: string, missing: NotReadyReason): Reach<T>;
  // The three patch globals, live. Do not keep them.
  camera(): Reach<LiveCamera>;
  controls(): Reach<LiveControls>;
  highlight(): Reach<LiveHighlight>;
  graph(): Reach<LiveGraph>;
  // UNIT E1 ADDITION: clicks the graph panel's own tab (test id
  // "right-panel-tab") exactly as a student's click would, which toggles the
  // panel. The value is false when the tab is not in the document. With
  // pressGraphRangeControl below, the ONLY simulation controls the host ever
  // presses (plan Boundaries, amendment 58).
  pressGraphTab(): Reach<boolean>;
  // UNIT E11 ADDITION (plan amendment 58): the graph's own range control —
  // the one element inside the graph panel whose whole text is "Show All
  // Data" or "Show Recent Data" (upstream line-chart-controls.tsx; it has no
  // test id). Read: its label and rectangle in the iframe's viewport pixels,
  // or null when it is not in the document (or the label matches more than
  // one element). Press: a real click on it, exactly as a student's; false
  // when it is not there. Takes no argument: it can press nothing else. With
  // pressGraphTab, the ONLY simulation controls the host ever presses.
  graphRangeControl(): Reach<{ readonly label: GraphRangeLabel; readonly rect: Rect } | null>;
  pressGraphRangeControl(): Reach<boolean>;
  // Sets or removes `inert` on the element with the test id. The value is
  // false when no such element exists right now.
  setInert(testId: string, on: boolean): Reach<boolean>;
  // Calls back after any DOM change in the simulation's CURRENT document
  // (elements added or removed, an `inert` attribute changed). Returns the
  // function that stops it. A reload makes a new document: observe again.
  observe(callback: () => void): Reach<() => void>;
  // Calls back each time the frame finishes loading a document.
  onLoad(callback: () => void): () => void;
  // UNIT 10 ADDITION (minimal): calls back on `pointerdown` ("down") and on
  // `pointerup` / `pointercancel` ("up") anywhere in the simulation's CURRENT
  // document, in the capture phase, so it is heard before the simulation's own
  // handlers. Only listens; never prevents or stops anything. Returns the
  // function that stops listening. A reload makes a new document: listen again.
  onPointer(callback: (phase: "down" | "up") => void): Reach<() => void>;
  // PLAN 005, UNIT V2 ADDITION (K7; docs/completion/V0.md, "What this means
  // for V1 and V2"): what `capture.ts` needs, and nothing else.
  // Marks the frame's CURRENT window as a document that has said hello. True
  // the first time for that window, false after (one or two hellos arrive per
  // load; nothing counts them). The mark is held here, in a WeakSet keyed by
  // the window object, never written into the simulation's window.
  registerDocument(): Reach<boolean>;
  // One callback from the CURRENT window's own requestAnimationFrame, only if
  // that window is registered (else `ok(null)`: nothing is requested). The
  // callback is handed the drawing canvas found afresh in that document when
  // the callback runs (the terrain's `canvas[data-engine^="three.js"]`, else
  // the first canvas), or null. Call it from a task, never from inside a frame
  // callback, and never from a frame loop: a request made from a task is
  // queued after the renderer's own request for the same frame, so the
  // callback runs after the draw and before the cleared buffer is presented.
  // Returns the function that cancels the request.
  onNextFrame(callback: (canvas: HTMLCanvasElement | null) => void): Reach<(() => void) | null>;
}

// The range control's two labels (upstream line-chart-controls.tsx,
// `toggleButtonText`), and the range the graph shows while each is up: the
// button names what pressing it WILL show.
export const GRAPH_RANGE_LABELS = { "Show All Data": "recent", "Show Recent Data": "all" } as const;
export type GraphRangeLabel = keyof typeof GRAPH_RANGE_LABELS;
const isRangeLabel = (t: string): t is GraphRangeLabel => Object.prototype.hasOwnProperty.call(GRAPH_RANGE_LABELS, t);

// The range control inside the graph panel: the single leaf element, under the
// chart's controls, whose whole text is one of the two labels. The panel is
// found by its test id ("right-panel", an extra anchor) and the controls by
// upstream's own element id ("line-chart-controls"); the CSS-module class is
// hashed, so it is not used.
function findRangeControl(d: Document): HTMLElement | null {
  const box = d.querySelector('[data-testid="right-panel"] #line-chart-controls');
  if (!box) return null;
  const found = Array.from(box.querySelectorAll("*")).filter(
    (el) => el.childElementCount === 0 && isRangeLabel((el.textContent ?? "").trim()),
  );
  return found.length === 1 ? (found[0] as HTMLElement) : null;
}

// The role an element has by its tag when it carries no `role` attribute, for
// the roles an anchor is likely to name. Not the full ARIA mapping.
const IMPLICIT_ROLES: { readonly [tag: string]: string } = { BUTTON: "button", A: "link", SELECT: "combobox", TEXTAREA: "textbox" };
const roleOf = (el: Element): string | null => {
  const explicit = el.getAttribute("role");
  if (explicit) return explicit.trim().split(/\s+/)[0] ?? null;
  if (el.tagName === "A" && !el.hasAttribute("href")) return null;
  if (el.tagName === "INPUT") {
    const type = (el.getAttribute("type") ?? "text").toLowerCase();
    return type === "button" || type === "submit" || type === "reset" ? "button" : type === "checkbox" ? "checkbox" : type === "radio" ? "radio" : "textbox";
  }
  return IMPLICIT_ROLES[el.tagName] ?? null;
};
const visibleText = (el: Element): string => (el.textContent ?? "").replace(/\s+/g, " ").trim();

// The single element a locator names in `d`, or null (none, or more than one:
// an ambiguous anchor is not found, never a guess).
function findByLocator(d: Document, locator: AnchorLocator): Element | null {
  let found: Element[];
  switch (locator.by) {
    case "testId":
      return d.querySelector(selector(locator.testId));
    case "css":
      try {
        found = Array.from(d.querySelectorAll(locator.selector));
      } catch {
        return null; // a selector the document cannot parse
      }
      break;
    case "role": {
      const text = locator.text.replace(/\s+/g, " ").trim();
      found = Array.from(d.querySelectorAll("*")).filter((el) => roleOf(el) === locator.role && visibleText(el) === text);
      break;
    }
    default:
      return null;
  }
  return found.length === 1 ? found[0]! : null;
}

const selector = (testId: string): string => `[data-testid="${testId.replace(/["\\]/g, "\\$&")}"]`;

const bool = (v: unknown): boolean => v === true;
const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));

export function createReachIn(iframe: HTMLIFrameElement): ReachIn {
  // Plan 005, V2: the windows that have said hello (registerDocument).
  const registered = new WeakSet<object>();
  // Fresh on every call; never stored.
  const win = (): Reach<any> => {
    try {
      const w = iframe.contentWindow as any;
      if (!w) return no("unreachable");
      // Touching a property throws when the frame is cross-origin.
      if (!w.document) return no("unreachable");
      return ok(w);
    } catch {
      return no("unreachable");
    }
  };

  const doc = (): Reach<Document> => {
    const w = win();
    return w.ok ? ok(w.value.document as Document) : w;
  };

  const sim = (): Reach<{ w: any; sim: any }> => {
    const w = win();
    if (!w.ok) return w;
    try {
      const s = w.value.sim;
      if (!s) {
        const href = w.value.location?.href;
        return no(href === "about:blank" ? "not-loaded" : "no-sim");
      }
      return ok({ w: w.value, sim: s });
    } catch {
      return no("unreachable");
    }
  };

  const readySim = (): Reach<{ w: any; sim: any; grid: GridInfo; cellSize: number }> => {
    const s = sim();
    if (!s.ok) return s;
    const m = s.value.sim;
    if (!m.dataReady || !m.config) return no("data-not-ready");
    const gridWidth = num(m.gridWidth);
    const gridHeight = num(m.gridHeight);
    const modelWidth = num(m.config.modelWidth);
    const modelHeight = num(m.config.modelHeight);
    const cellSize = num(m.config.cellSize);
    if (!(gridWidth > 0 && gridHeight > 0 && modelWidth > 0 && modelHeight > 0 && cellSize > 0)) return no("data-not-ready");
    if (!m.cells || m.cells.length !== gridWidth * gridHeight) return no("data-not-ready");
    // The mapping under the plan's "Verified upstream facts"
    // (upstream `components/view-3d/helpers.ts`): PLANE_WIDTH is 1.
    const planeWidth = 1;
    const grid: GridInfo = {
      gridWidth,
      gridHeight,
      planeWidth,
      planeHeight: (modelHeight * planeWidth) / modelWidth,
      ftToViewUnit: planeWidth / modelWidth,
    };
    return ok({ w: s.value.w, sim: m, grid, cellSize });
  };

  const global = <T>(name: string, missing: NotReadyReason): Reach<T> => {
    const w = win();
    if (!w.ok) return w;
    try {
      const v = w.value[name];
      return v ? ok(v as T) : no(missing);
    } catch {
      return no("unreachable");
    }
  };

  return {
    notReady() {
      const s = readySim();
      if (!s.ok) return s.reason;
      return s.value.w.hazbotCamera ? null : "no-camera";
    },

    frameRect() {
      const r = iframe.getBoundingClientRect();
      // clientLeft/clientTop: the iframe's own border, should it ever have one.
      const left = r.left + (iframe.clientLeft || 0);
      const top = r.top + (iframe.clientTop || 0);
      return { x: left, y: top, width: iframe.clientWidth || r.width, height: iframe.clientHeight || r.height };
    },

    query(testId) {
      const d = doc();
      if (!d.ok) return d;
      return ok(d.value.querySelector(selector(testId)));
    },

    find(locator) {
      const d = doc();
      if (!d.ok) return d;
      return ok(findByLocator(d.value, locator));
    },

    canvasRect() {
      const d = doc();
      if (!d.ok) return d;
      // The simulation's document holds more than one <canvas> (measured on
      // rung 1: two). The terrain's is the one three.js marks `data-engine`.
      const canvas = d.value.querySelector('canvas[data-engine^="three.js"]') ?? d.value.querySelector("canvas");
      if (!canvas) return no("no-canvas");
      const r = canvas.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0)) return no("no-canvas");
      return ok({ x: r.left, y: r.top, width: r.width, height: r.height });
    },

    canvasShownAt(x, y) {
      const d = doc();
      if (!d.ok) return d;
      // The same canvas as canvasRect; the test N0's probe used ("seen").
      const canvas = d.value.querySelector('canvas[data-engine^="three.js"]') ?? d.value.querySelector("canvas");
      if (!canvas) return no("no-canvas");
      return ok(d.value.elementFromPoint(x, y) === canvas);
    },

    status() {
      const s = sim();
      if (!s.ok) return s;
      const { w, sim: m } = s.value;
      return ok({
        dataReady: bool(m.dataReady),
        simulationStarted: bool(m.simulationStarted),
        simulationRunning: bool(m.simulationRunning),
        simulationEnded: bool(m.simulationEnded),
        cellsStateFlag: num(m.cellsStateFlag),
        hasCamera: !!w.hazbotCamera,
        hasControls: !!w.hazbotCameraControls,
        hasHighlight: !!w.hazbotHighlight,
      });
    },

    model() {
      const s = readySim();
      if (!s.ok) return s;
      return ok({ sim: s.value.sim, grid: s.value.grid, cellSize: s.value.cellSize });
    },

    readElevations(cells) {
      const s = readySim();
      if (!s.ok) return s;
      const { sim: m, grid } = s.value;
      const elevations = cells.map((c) => {
        const x = Math.round(c.x);
        const y = Math.round(c.y);
        if (!(x >= 0 && y >= 0 && x < grid.gridWidth && y < grid.gridHeight)) return 0;
        return num(m.cells[y * grid.gridWidth + x].elevation);
      });
      return ok({ grid, elevations });
    },

    global: <T>(name: string, missing: NotReadyReason) => global<T>(name, missing),

    camera: () => global<LiveCamera>("hazbotCamera", "no-camera"),
    controls: () => global<LiveControls>("hazbotCameraControls", "no-controls"),
    highlight: () => global<LiveHighlight>("hazbotHighlight", "no-highlight"),
    graph: () => global<LiveGraph>("hazbotGraph", "no-graph"),

    pressGraphTab() {
      const d = doc();
      if (!d.ok) return d;
      const tab = d.value.querySelector(selector("right-panel-tab")) as HTMLElement | null;
      if (!tab || typeof tab.click !== "function") return ok(false);
      // A real click event; it bubbles to upstream's handler on the tab's parent.
      tab.click();
      return ok(true);
    },

    graphRangeControl() {
      const d = doc();
      if (!d.ok) return d;
      const el = findRangeControl(d.value);
      if (!el) return ok(null);
      const r = el.getBoundingClientRect();
      const label = (el.textContent ?? "").trim() as GraphRangeLabel;
      return ok({ label, rect: { x: num(r.left), y: num(r.top), width: num(r.width), height: num(r.height) } });
    },

    pressGraphRangeControl() {
      const d = doc();
      if (!d.ok) return d;
      const el = findRangeControl(d.value);
      if (!el || typeof el.click !== "function") return ok(false);
      // A real click event; React hears it as a student's click.
      el.click();
      return ok(true);
    },

    setInert(testId, on) {
      const d = doc();
      if (!d.ok) return d;
      const el = d.value.querySelector(selector(testId));
      if (!el) return ok(false);
      // Only write when it changes, so the observer below does not feed itself.
      if (el.hasAttribute("inert") !== on) el.toggleAttribute("inert", on);
      return ok(true);
    },

    observe(callback) {
      const w = win();
      if (!w.ok) return w;
      const Observer: typeof MutationObserver = w.value.MutationObserver ?? MutationObserver;
      const observer = new Observer(() => callback());
      observer.observe(w.value.document, { subtree: true, childList: true, attributes: true, attributeFilter: ["inert"] });
      return ok(() => observer.disconnect());
    },

    onLoad(callback) {
      const listener = (): void => callback();
      iframe.addEventListener("load", listener);
      return () => iframe.removeEventListener("load", listener);
    },

    // PLAN 005, UNIT V2 ADDITION. Keyed on the window object, which the
    // simulation's own Reload and a page change (same iframe, new `src`)
    // replace; a WeakSet so an old window is not kept alive by its mark.
    registerDocument() {
      const w = win();
      if (!w.ok) return w;
      if (registered.has(w.value)) return ok(false);
      registered.add(w.value);
      return ok(true);
    },

    onNextFrame(callback) {
      const w = win();
      if (!w.ok) return w;
      const target = w.value;
      if (!registered.has(target) || typeof target.requestAnimationFrame !== "function") return ok(null);
      const id = target.requestAnimationFrame(() => {
        let canvas: HTMLCanvasElement | null = null;
        try {
          const d = target.document as Document;
          canvas = (d.querySelector('canvas[data-engine^="three.js"]') ?? d.querySelector("canvas")) as HTMLCanvasElement | null;
        } catch {
          canvas = null;
        }
        callback(canvas);
      });
      return ok(() => {
        try {
          target.cancelAnimationFrame(id);
        } catch {
          // The document has gone; its frame callbacks with it.
        }
      });
    },

    // UNIT 10 ADDITION. The document is resolved now, held only by the
    // listener closures for as long as they are installed, and released by the
    // returned stop function (which `pointer.ts` calls on every reload).
    onPointer(callback) {
      const d = doc();
      if (!d.ok) return d;
      const target = d.value;
      const down = (): void => callback("down");
      const up = (): void => callback("up");
      const options = { capture: true, passive: true } as const;
      target.addEventListener("pointerdown", down, options);
      target.addEventListener("pointerup", up, options);
      target.addEventListener("pointercancel", up, options);
      return ok(() => {
        target.removeEventListener("pointerdown", down, options);
        target.removeEventListener("pointerup", up, options);
        target.removeEventListener("pointercancel", up, options);
      });
    },
  };
}

// @vitest-environment jsdom
// K2: every bridge return value is plain data and survives `structuredClone`
// unchanged. The frame here is a fake: a jsdom iframe element whose window is
// swapped for an object holding a real (jsdom) document and fake `sim`,
// camera, controls and highlight objects built from CLASS INSTANCES WITH
// GETTERS, as the real ones are — so a value passed through by reference
// instead of copied fails the test.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { ANCHOR_IDS, WILDFIRE_VOCABULARY } from "@hazbot/contracts";
import { createBridge, type Bridge } from "./index";
import { wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "../sims/wildfire-model/index";
// Plan 004, S7: the bridge is made for one simulation; these tests use wildfire's parts.
const WILDFIRE = { key: "wildfire-model", vocabulary: WILDFIRE_VOCABULARY, graphRead: wildfireGraphRead, regions: wildfireRegionLocator, camera: wildfireCamera };

// ---- fakes -----------------------------------------------------------------

class Vector2 {
  constructor(public x: number, public y: number) {}
  get length(): number { return Math.hypot(this.x, this.y); }
}
class Vector3 {
  constructor(public x: number, public y: number, public z: number) {}
  set(x: number, y: number, z: number): this { this.x = x; this.y = y; this.z = z; return this; }
  get isVector3(): boolean { return true; }
}
class Matrix4 {
  elements: number[];
  constructor(elements: number[]) { this.elements = elements; }
}
class Cell {
  baseElevation = 0;
  fireState = 0;
  constructor(public x: number, public y: number, public zoneIdx: number) {}
  get elevation(): number { return this.baseElevation; }
}
class Camera {
  position = new Vector3(0.5, -0.4, 1.3);
  up = new Vector3(0, 0, 1);
  // Any invertible pair will do; the numbers are checked for being copied.
  projectionMatrix = new Matrix4([2, 0, 0, 0, 0, 3, 0, 0, 0, 0, -1.02, -1, 0, 0, -0.2, 0]);
  matrixWorldInverse = new Matrix4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -0.5, -0.3, -2, 1]);
  updates = 0;
  updateMatrixWorld(): void { this.updates++; }
}
class Controls {
  target = new Vector3(0.5, 0.3, 0);
  minDistance = 0.8;
  maxDistance = 5;
  maxPolarAngle = Math.PI * 0.4;
  minAzimuthAngle = -Math.PI * 0.25;
  maxAzimuthAngle = Math.PI * 0.25;
  updates = 0;
  constructor(private camera: Camera) {}
  // Like OrbitControls: clamps the distance from the target.
  update(): void {
    this.updates++;
    const p = this.camera.position;
    const t = this.target;
    const d = Math.hypot(p.x - t.x, p.y - t.y, p.z - t.z);
    const clamped = Math.min(this.maxDistance, Math.max(this.minDistance, d));
    const k = clamped / d;
    p.set(t.x + (p.x - t.x) * k, t.y + (p.y - t.y) * k, t.z + (p.z - t.z) * k);
  }
}
class Highlight {
  private cells: { x: number; y: number }[] = [];
  private color: Float32Array | null = null;
  set(cells: { x: number; y: number }[], color: number[]): void { this.cells = cells; this.color = Float32Array.from(color); }
  clear(): void { this.cells = []; this.color = null; }
  // Deliberately NOT plain: a typed array, to prove the bridge copies it.
  get(): { count: number; color: Float32Array | null } { return { count: this.cells.length, color: this.color }; }
}

const GRID_W = 12;
const GRID_H = 8;
const CELL_SIZE = 500;

class Sim {
  config = { modelWidth: GRID_W * CELL_SIZE, modelHeight: GRID_H * CELL_SIZE, gridWidth: GRID_W, cellSize: CELL_SIZE };
  cells: Cell[] = [];
  sparks: Vector2[] = [];
  townMarkers: { name: string; position: Vector2 }[] = [];
  dataReady = true;
  simulationStarted = false;
  simulationRunning = false;
  cellsStateFlag = 1;
  constructor() {
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const cell = new Cell(x, y, x < GRID_W / 2 ? 0 : 1);
        cell.baseElevation = 100 * x + y;
        this.cells.push(cell);
      }
    }
  }
  get gridWidth(): number { return this.config.gridWidth; }
  get gridHeight(): number { return GRID_H; }
  get simulationEnded(): boolean { return this.simulationStarted && !this.simulationRunning; }
  cellAt(x: number, y: number): Cell { return this.cells[y * GRID_W + x]!; }
}

interface FakeWindow {
  document: Document;
  sim?: Sim;
  hazbotCamera?: Camera;
  hazbotCameraControls?: Controls;
  hazbotHighlight?: Highlight;
  location?: { href: string };
}

const stubRect = (el: Element, left: number, top: number, width: number, height: number): void => {
  el.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
};

// A simulation document: every anchor as a button, and a canvas.
function fakeWindow(options: { startAt?: [number, number] } = {}): FakeWindow & { sim: Sim; hazbotCamera: Camera; hazbotCameraControls: Controls; hazbotHighlight: Highlight } {
  const doc = document.implementation.createHTMLDocument("sim");
  ANCHOR_IDS.forEach((id, i) => {
    const el = doc.createElement("button");
    el.setAttribute("data-testid", id);
    const at = id === "start-button" && options.startAt ? options.startAt : [20 + 70 * i, 600];
    stubRect(el, at[0]!, at[1]!, 60, 76);
    doc.body.appendChild(el);
  });
  const hidden = doc.createElement("div");
  hidden.setAttribute("data-testid", "zero-size");
  doc.body.appendChild(hidden); // jsdom's own rectangle: all zeros
  // A decoy first: the real document has a second canvas, and the bridge must
  // pick the three.js one.
  const decoy = doc.createElement("canvas");
  stubRect(decoy, 900, 0, 50, 50);
  doc.body.appendChild(decoy);
  const canvas = doc.createElement("canvas");
  canvas.setAttribute("data-engine", "three.js r150");
  stubRect(canvas, 0, 40, 1000, 600);
  doc.body.appendChild(canvas);
  const camera = new Camera();
  return {
    document: doc,
    sim: new Sim(),
    hazbotCamera: camera,
    hazbotCameraControls: new Controls(camera),
    hazbotHighlight: new Highlight(),
    location: { href: "http://localhost/sim/index.html" },
  };
}

// The frame: a real element (for `load` events), at (168,16) on the host page.
function fakeFrame(initial: unknown): { iframe: HTMLIFrameElement; setWindow(w: unknown): void; reads: () => number } {
  const iframe = document.createElement("iframe");
  let current = initial;
  let reads = 0;
  Object.defineProperty(iframe, "contentWindow", {
    configurable: true,
    get() {
      reads++;
      return current;
    },
  });
  stubRect(iframe, 168, 16, 1092, 702);
  return { iframe, setWindow: (w) => { current = w; }, reads: () => reads };
}

// Plain data: primitives (finite numbers), arrays and plain objects of those.
function assertPlain(value: unknown, path = "value"): void {
  if (value === null || typeof value === "string" || typeof value === "boolean") return;
  if (typeof value === "number") {
    expect(Number.isFinite(value), `${path} is a finite number`).toBe(true);
    return;
  }
  expect(typeof value, `${path} is an object`).toBe("object");
  if (Array.isArray(value)) {
    expect(Object.getPrototypeOf(value), `${path} is a plain array`).toBe(Array.prototype);
    // Indexed loop, so a hole would be seen as undefined and fail.
    for (let i = 0; i < value.length; i++) assertPlain(value[i], `${path}[${i}]`);
    return;
  }
  expect(Object.getPrototypeOf(value), `${path} is a plain object`).toBe(Object.prototype);
  for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(value as object))) {
    expect("value" in descriptor, `${path}.${key} is a data property, not a getter`).toBe(true);
    assertPlain(descriptor.value, `${path}.${key}`);
  }
}

function expectSurvivesClone(value: unknown, name: string): void {
  assertPlain(value, name);
  expect(structuredClone(value), `${name} survives structuredClone`).toStrictEqual(value);
  expect(JSON.parse(JSON.stringify(value)), `${name} survives JSON`).toStrictEqual(value);
}

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const bridges: Bridge[] = [];
const bridgeFor = (iframe: HTMLIFrameElement): Bridge => {
  const bridge = createBridge(iframe, WILDFIRE);
  bridges.push(bridge);
  return bridge;
};
afterEach(() => {
  while (bridges.length) bridges.pop()!.dispose();
});

// ---- tests -----------------------------------------------------------------

describe("every bridge return value is plain data", () => {
  it("survives structuredClone unchanged: status, anchors, cell state, regions, projections, camera, highlight", () => {
    const w = fakeWindow();
    // A burnt block, a burning cell, a spark (model feet) and a town.
    for (let y = 2; y <= 4; y++) for (let x = 3; x <= 5; x++) w.sim.cellAt(x, y).fireState = 2;
    w.sim.cellAt(9, 6).fireState = 1;
    w.sim.sparks.push(new Vector2(4.5 * CELL_SIZE, 3.2 * CELL_SIZE));
    w.sim.townMarkers.push({ name: "Pinecrest", position: new Vector2(10.9 * CELL_SIZE, 1.1 * CELL_SIZE) });
    const bridge = bridgeFor(fakeFrame(w).iframe);

    const values: Record<string, unknown> = {
      ready: bridge.ready(),
      status: bridge.status(),
      anchorFound: bridge.anchorRect("start-button"),
      anchorMissing: bridge.anchorRect("no-such-control"),
      cellState: bridge.readCellState(),
      regions: bridge.regions(),
      regionBurned: bridge.region({ name: "burned" }),
      regionZone1: bridge.region({ name: "zone", index: 1 }),
      regionNone: bridge.region({ name: "town", index: 7 }),
      projectCell: bridge.projectCell({ x: 3, y: 2 }),
      projectCells: bridge.projectCells([{ x: 0, y: 0 }, { x: 11, y: 7 }, { x: 400, y: -3 }]),
      camera: bridge.camera.readCamera(),
      cameraLimits: bridge.camera.limits(),
      framePose: bridge.camera.framePose({ minX: 3, maxX: 5, minY: 2, maxY: 4 }),
      writePose: bridge.camera.writePose({ position: [0.5, -0.2, 1.1], target: [0.5, 0.3, 0], up: [0, 0, 1] }),
      highlightSet: bridge.highlight.setHighlight({ cells: [{ x: 3, y: 2 }, { x: 4, y: 2 }], color: [1, 0, 1, 1] }),
      highlightGet: bridge.highlight.getHighlight(),
      highlightClear: bridge.highlight.clearHighlight(),
      highlightGetCleared: bridge.highlight.getHighlight(),
      blocked: bridge.blocked(),
      watching: bridge.watching(),
    };
    for (const [name, value] of Object.entries(values)) expectSurvivesClone(value, name);

    // And they are the values expected, not merely plain.
    expect(values.ready).toBe(true);
    expect(values.status).toStrictEqual({
      ready: true,
      reason: null,
      sim: {
        dataReady: true, simulationStarted: false, simulationRunning: false, simulationEnded: false,
        cellsStateFlag: 1, hasCamera: true, hasControls: true, hasHighlight: true,
      },
    });
    // Iframe at (168,16) + element at (20+70*4, 600): start-button is ANCHOR_IDS[4].
    expect(values.anchorFound).toStrictEqual({ found: true, testId: "start-button", rect: { x: 468, y: 616, width: 60, height: 76 } });
    const state = bridge.readCellState()!;
    expect(state.grid).toStrictEqual({ gridWidth: 12, gridHeight: 8, planeWidth: 1, planeHeight: 8 / 12, ftToViewUnit: 1 / 6000 });
    expect(state.cellsStateFlag).toBe(1);
    expect(state.fireState.length).toBe(96);
    expect(state.fireState[2 * 12 + 3]).toBe(2);
    expect(state.fireState[6 * 12 + 9]).toBe(1);
    expect(state.zoneIndex[0]).toBe(0);
    expect(state.zoneIndex[11]).toBe(1);
    expect(state.elevation[1 * 12 + 2]).toBe(201);
    // Sparks and towns: model feet -> cells by floor(feet / cellSize).
    expect(state.sparks).toStrictEqual([{ x: 4, y: 3 }]);
    expect(state.towns).toStrictEqual([{ name: "Pinecrest", x: 10, y: 1 }]);
    expect((values.highlightGet as { count: number }).count).toBe(2);
    expect(values.highlightGet).toStrictEqual({ count: 2, color: [1, 0, 1, 1] });
    expect(values.highlightGetCleared).toStrictEqual({ count: 0, color: null });
    const camera = bridge.camera.readCamera()!;
    expect(camera.projectionMatrix).toStrictEqual(w.hazbotCamera.projectionMatrix.elements);
    expect(camera.projectionMatrix).not.toBe(w.hazbotCamera.projectionMatrix.elements);
    expect(camera.target).toStrictEqual([0.5, 0.3, 0]);
    expect(camera.up).toStrictEqual([0, 0, 1]);
    expect(w.hazbotCamera.updates).toBeGreaterThan(0);
  });

  it("copies: a later change in the simulation does not reach a value already returned", () => {
    const w = fakeWindow();
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const state = bridge.readCellState()!;
    const camera = bridge.camera.readCamera()!;
    w.sim.cellAt(0, 0).fireState = 2;
    w.hazbotCamera.position.set(9, 9, 9);
    w.hazbotCamera.projectionMatrix.elements[0] = 99;
    expect(state.fireState[0]).toBe(0);
    expect(camera.position).toStrictEqual([0.5, -0.4, 1.3]);
    expect(camera.projectionMatrix[0]).toBe(2);
  });

  it("projects to host-page pixels: canvas rectangle inside the frame plus the frame's rectangle", () => {
    const w = fakeWindow();
    // An identity camera: NDC = world. Cell (0,0) at elevation 0 is world (0,0,0) = canvas centre.
    w.hazbotCamera.projectionMatrix = new Matrix4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    w.hazbotCamera.matrixWorldInverse = new Matrix4([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    w.sim.cellAt(0, 0).baseElevation = 0;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    // Canvas (0,40,1000x600) in the frame, frame at (168,16): centre = (168+500, 16+40+300).
    expect(bridge.projectCell({ x: 0, y: 0 })).toStrictEqual({ x: 668, y: 356, visible: true });
    // Cell (11,7) at elevation 1107 ft: world (1, 2/3, 1107/6000) -> NDC x = 1, y = 2/3.
    const far = bridge.projectCell({ x: 11, y: 7 })!;
    expect(far.x).toBeCloseTo(168 + 1000, 9);
    expect(far.y).toBeCloseTo(16 + 40 + ((1 - 2 / 3) / 2) * 600, 9);
    expect(far.visible).toBe(true);
  });

  it("writePose writes position and target, updates the controls, and reports the pose reached", () => {
    const w = fakeWindow();
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const reached = bridge.camera.writePose({ position: [0.5, 0.3, 2], target: [0.5, 0.3, 0], up: [0, 0, 1] })!;
    expect(reached).toStrictEqual({ position: [0.5, 0.3, 2], target: [0.5, 0.3, 0], up: [0, 0, 1] });
    expect(w.hazbotCameraControls.updates).toBe(1);
    // Beyond the distance limit (5): the pose reached is the clamped one.
    const clamped = bridge.camera.writePose({ position: [0.5, 0.3, 40], target: [0.5, 0.3, 0], up: [0, 0, 1] })!;
    expect(clamped.position[2]).toBeCloseTo(5, 12);
    // Not finite: refused, nothing written.
    expect(bridge.camera.writePose({ position: [NaN, 0, 0], target: [0, 0, 0], up: [0, 0, 1] })).toBeNull();
    expect(w.hazbotCameraControls.updates).toBe(2);
    // A colour that is not four finite numbers is refused, not thrown.
    expect(bridge.highlight.setHighlight({ cells: [], color: [1, 0, NaN, 1] })).toBe(false);
  });
});

describe("anchors", () => {
  it("a missing test id is not-found, never a zero rectangle", () => {
    const bridge = bridgeFor(fakeFrame(fakeWindow()).iframe);
    const missing = bridge.anchorRect("no-such-control");
    expect(missing).toStrictEqual({ found: false, testId: "no-such-control" });
    expect("rect" in missing).toBe(false);
  });

  it("an element with a zero-size box is not-found too", () => {
    const bridge = bridgeFor(fakeFrame(fakeWindow()).iframe);
    expect(bridge.anchorRect("zero-size")).toStrictEqual({ found: false, testId: "zero-size" });
  });

  it("finds all ten anchors", () => {
    const bridge = bridgeFor(fakeFrame(fakeWindow()).iframe);
    for (const id of ANCHOR_IDS) expect(bridge.anchorRect(id).found, id).toBe(true);
  });
});

describe("not ready is reported, not thrown", () => {
  const callEverything = (bridge: Bridge): Record<string, unknown> => ({
    ready: bridge.ready(),
    status: bridge.status(),
    anchor: bridge.anchorRect("start-button"),
    cellState: bridge.readCellState(),
    regions: bridge.regions(),
    region: bridge.region({ name: "burned" }),
    projectCell: bridge.projectCell({ x: 1, y: 1 }),
    projectCells: bridge.projectCells([{ x: 1, y: 1 }]),
    camera: bridge.camera.readCamera(),
    limits: bridge.camera.limits(),
    framePose: bridge.camera.framePose({ minX: 0, maxX: 1, minY: 0, maxY: 1 }),
    writePose: bridge.camera.writePose({ position: [0, 0, 1], target: [0, 0, 0], up: [0, 0, 1] }),
    highlightSet: bridge.highlight.setHighlight({ cells: [{ x: 1, y: 1 }], color: [1, 0, 0, 1] }),
    highlightClear: bridge.highlight.clearHighlight(),
    highlightGet: bridge.highlight.getHighlight(),
  });

  const NOTHING = {
    ready: false, cellState: null, regions: [], region: null, projectCell: null, projectCells: null,
    camera: null, limits: null, framePose: null, writePose: null, highlightSet: false, highlightClear: false, highlightGet: null,
  };

  it("a frame with no window (detached) is unreachable", () => {
    const bridge = bridgeFor(fakeFrame(null).iframe);
    const got = callEverything(bridge);
    expect(got).toMatchObject(NOTHING);
    expect(got.status).toStrictEqual({ ready: false, reason: "unreachable", sim: null });
    expect(got.anchor).toStrictEqual({ found: false, testId: "start-button" });
    for (const [name, value] of Object.entries(got)) expectSurvivesClone(value, name);
  });

  it("a cross-origin frame (touching it throws) is unreachable", () => {
    const crossOrigin = new Proxy({}, {
      get() { throw new DOMException("Blocked a frame from accessing a cross-origin frame", "SecurityError"); },
    });
    const bridge = bridgeFor(fakeFrame(crossOrigin).iframe);
    const got = callEverything(bridge);
    expect(got).toMatchObject(NOTHING);
    expect(got.status).toStrictEqual({ ready: false, reason: "unreachable", sim: null });
    // Blocking a control of an unreachable frame does not throw either.
    const release = bridge.block("start-button");
    release();
    expect(bridge.watching()).toBe(false);
  });

  it("about:blank before the simulation loads is not-loaded", () => {
    const blank: FakeWindow = { document: document.implementation.createHTMLDocument(""), location: { href: "about:blank" } };
    const bridge = bridgeFor(fakeFrame(blank).iframe);
    const got = callEverything(bridge);
    expect(got).toMatchObject(NOTHING);
    expect(got.status).toStrictEqual({ ready: false, reason: "not-loaded", sim: null });
  });

  it("a loaded document without `sim` is no-sim", () => {
    const w: FakeWindow = fakeWindow();
    delete w.sim;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    expect(bridge.status()).toStrictEqual({ ready: false, reason: "no-sim", sim: null });
    expect(bridge.readCellState()).toBeNull();
    // The document is there, so an anchor can already be found.
    expect(bridge.anchorRect("start-button").found).toBe(true);
  });

  it("data not ready is data-not-ready, with the simulation's flags still readable", () => {
    const w = fakeWindow();
    w.sim.dataReady = false;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const status = bridge.status();
    expect(status.ready).toBe(false);
    expect(status.reason).toBe("data-not-ready");
    expect(status.sim?.dataReady).toBe(false);
    expect(bridge.readCellState()).toBeNull();
    expect(bridge.regions()).toStrictEqual([]);
    expect(bridge.projectCell({ x: 1, y: 1 })).toBeNull();
    expectSurvivesClone(status, "status");
  });

  it("a cell array not yet filled is data-not-ready", () => {
    const w = fakeWindow();
    w.sim.cells.length = 5;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    expect(bridge.status().reason).toBe("data-not-ready");
    expect(bridge.readCellState()).toBeNull();
  });

  it("a missing camera is no-camera: cells readable, projection and camera not", () => {
    const w: FakeWindow = fakeWindow();
    delete w.hazbotCamera;
    delete w.hazbotCameraControls;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const status = bridge.status();
    expect(status.ready).toBe(false);
    expect(status.reason).toBe("no-camera");
    expect(status.sim?.hasCamera).toBe(false);
    expect(bridge.readCellState()).not.toBeNull();
    expect(bridge.camera.readCamera()).toBeNull();
    expect(bridge.projectCell({ x: 1, y: 1 })).toBeNull();
    expect(bridge.camera.writePose({ position: [0, 0, 1], target: [0, 0, 0], up: [0, 0, 1] })).toBeNull();
  });

  it("a missing highlight hook: set and clear report false, get reports null", () => {
    const w: FakeWindow = fakeWindow();
    delete w.hazbotHighlight;
    const bridge = bridgeFor(fakeFrame(w).iframe);
    expect(bridge.highlight.setHighlight({ cells: [{ x: 1, y: 1 }], color: [1, 0, 0, 1] })).toBe(false);
    expect(bridge.highlight.clearHighlight()).toBe(false);
    expect(bridge.highlight.getHighlight()).toBeNull();
    expect(bridge.status().sim?.hasHighlight).toBe(false);
  });
});

describe("the window is resolved fresh on every call", () => {
  it("a second call sees a window swapped in after the first", () => {
    const first = fakeWindow({ startAt: [100, 600] });
    const second = fakeWindow({ startAt: [300, 500] });
    second.sim.cellsStateFlag = 7;
    second.sim.cellAt(0, 0).fireState = 2;
    second.hazbotCamera.position.set(1, 2, 3);
    const frame = fakeFrame(first);
    const bridge = bridgeFor(frame.iframe);

    expect(bridge.status().sim?.cellsStateFlag).toBe(1);
    expect(bridge.anchorRect("start-button")).toMatchObject({ rect: { x: 268, y: 616 } });
    expect(bridge.readCellState()!.fireState[0]).toBe(0);
    expect(bridge.camera.readCamera()!.position).toStrictEqual([0.5, -0.4, 1.3]);

    frame.setWindow(second);

    expect(bridge.status().sim?.cellsStateFlag).toBe(7);
    expect(bridge.anchorRect("start-button")).toMatchObject({ rect: { x: 468, y: 516 } });
    expect(bridge.readCellState()!.fireState[0]).toBe(2);
    expect(bridge.camera.readCamera()!.position).toStrictEqual([1, 2, 3]);
    bridge.highlight.setHighlight({ cells: [{ x: 1, y: 1 }], color: [0, 1, 0, 1] });
    expect(first.hazbotHighlight.get().count).toBe(0);
    expect(second.hazbotHighlight.get().count).toBe(1);
  });

  it("every call reads the frame's window again", () => {
    const frame = fakeFrame(fakeWindow());
    const bridge = bridgeFor(frame.iframe);
    const before = frame.reads();
    bridge.anchorRect("start-button");
    const afterOne = frame.reads();
    bridge.anchorRect("start-button");
    expect(afterOne).toBeGreaterThan(before);
    expect(frame.reads()).toBeGreaterThan(afterOne);
  });

  it("goes from not-loaded to ready when the simulation replaces about:blank", () => {
    const frame = fakeFrame({ document: document.implementation.createHTMLDocument(""), location: { href: "about:blank" } });
    const bridge = bridgeFor(frame.iframe);
    expect(bridge.ready()).toBe(false);
    expect(bridge.anchorRect("start-button").found).toBe(false);
    frame.setWindow(fakeWindow());
    expect(bridge.ready()).toBe(true);
    expect(bridge.anchorRect("start-button").found).toBe(true);
  });
});

describe("regions are cached on the simulation's state", () => {
  it("recomputes only when cellsStateFlag, sparks or towns change, or the frame reloads", () => {
    const w = fakeWindow();
    for (let y = 2; y <= 4; y++) for (let x = 3; x <= 5; x++) w.sim.cellAt(x, y).fireState = 2;
    const frame = fakeFrame(w);
    const bridge = bridgeFor(frame.iframe);

    const first = bridge.regions();
    expect(bridge.region({ name: "burned" })?.bounds).toStrictEqual({ minX: 3, maxX: 5, minY: 2, maxY: 4 });
    expect(bridge.regions()).toBe(first);

    // A cell changes without the flag: still the cached regions (upstream
    // bumps the flag whenever it changes cells).
    w.sim.cellAt(6, 2).fireState = 2;
    expect(bridge.regions()).toBe(first);
    w.sim.cellsStateFlag++;
    const second = bridge.regions();
    expect(second).not.toBe(first);
    expect(bridge.region({ name: "burned" })?.bounds.maxX).toBe(6);

    // A spark is placed (upstream does not bump the flag for that).
    expect(bridge.region({ name: "spark" })).toBeNull();
    w.sim.sparks.push(new Vector2(2.5 * CELL_SIZE, 1.5 * CELL_SIZE));
    expect(bridge.regions()).not.toBe(second);
    expect(bridge.region({ name: "spark" })?.centroid).toStrictEqual({ x: 2, y: 1 });

    // A reload: same flag value, new simulation.
    const third = bridge.regions();
    const reloaded = fakeWindow();
    reloaded.sim.cellsStateFlag = w.sim.cellsStateFlag;
    reloaded.sim.sparks.push(new Vector2(2.5 * CELL_SIZE, 1.5 * CELL_SIZE));
    frame.setWindow(reloaded);
    frame.iframe.dispatchEvent(new Event("load"));
    expect(bridge.regions()).not.toBe(third);
    expect(bridge.region({ name: "burned" })).toBeNull();
  });
});

describe("blocking", () => {
  const start = (w: FakeWindow): Element => w.document.querySelector('[data-testid="start-button"]')!;

  it("applies inert, re-applies it when the element is replaced, and release removes it", async () => {
    const w = fakeWindow();
    const bridge = bridgeFor(fakeFrame(w).iframe);
    expect(bridge.watching()).toBe(false);
    const release = bridge.block("start-button");
    expect(start(w).hasAttribute("inert")).toBe(true);
    expect(bridge.blocked()).toStrictEqual([{ testId: "start-button", count: 1 }]);
    expect(bridge.watching()).toBe(true);

    // A re-render that replaces the element with a fresh one.
    const fresh = w.document.createElement("button");
    fresh.setAttribute("data-testid", "start-button");
    start(w).replaceWith(fresh);
    expect(fresh.hasAttribute("inert")).toBe(false);
    await tick();
    expect(fresh.hasAttribute("inert")).toBe(true);

    // Someone strips the attribute: it comes back.
    fresh.removeAttribute("inert");
    await tick();
    expect(fresh.hasAttribute("inert")).toBe(true);

    release();
    expect(fresh.hasAttribute("inert")).toBe(false);
    expect(bridge.blocked()).toStrictEqual([]);
    expect(bridge.watching()).toBe(false);

    // Nothing left behind: a later replacement is not made inert.
    const later = w.document.createElement("button");
    later.setAttribute("data-testid", "start-button");
    fresh.replaceWith(later);
    await tick();
    expect(later.hasAttribute("inert")).toBe(false);
    // Releasing again does nothing.
    release();
    expect(bridge.blocked()).toStrictEqual([]);
  });

  it("counts: two blocks on one anchor need two releases", async () => {
    const w = fakeWindow();
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const a = bridge.block("start-button");
    const b = bridge.block("start-button");
    const other = bridge.block("spark-button");
    expect(bridge.blocked()).toStrictEqual([{ testId: "start-button", count: 2 }, { testId: "spark-button", count: 1 }]);
    a();
    a(); // the same release twice counts once
    expect(start(w).hasAttribute("inert")).toBe(true);
    expect(bridge.blocked()).toStrictEqual([{ testId: "start-button", count: 1 }, { testId: "spark-button", count: 1 }]);
    b();
    expect(start(w).hasAttribute("inert")).toBe(false);
    expect(w.document.querySelector('[data-testid="spark-button"]')!.hasAttribute("inert")).toBe(true);
    expect(bridge.watching()).toBe(true);
    await tick();
    expect(start(w).hasAttribute("inert")).toBe(false);
    other();
    expect(bridge.watching()).toBe(false);
  });

  it("re-applies after the frame loads a new document", async () => {
    const w = fakeWindow();
    const frame = fakeFrame(w);
    const bridge = bridgeFor(frame.iframe);
    const release = bridge.block("start-button");
    const reloaded = fakeWindow();
    frame.setWindow(reloaded);
    expect(start(reloaded).hasAttribute("inert")).toBe(false);
    frame.iframe.dispatchEvent(new Event("load"));
    expect(start(reloaded).hasAttribute("inert")).toBe(true);
    // And the new document is the one being watched now.
    const fresh = reloaded.document.createElement("button");
    fresh.setAttribute("data-testid", "start-button");
    start(reloaded).replaceWith(fresh);
    await tick();
    expect(fresh.hasAttribute("inert")).toBe(true);
    release();
    expect(fresh.hasAttribute("inert")).toBe(false);
    // After release a load no longer does anything.
    const again = fakeWindow();
    frame.setWindow(again);
    frame.iframe.dispatchEvent(new Event("load"));
    expect(start(again).hasAttribute("inert")).toBe(false);
  });

  it("blocks a control that does not exist yet as soon as it appears", async () => {
    const w = fakeWindow();
    start(w).remove();
    const bridge = bridgeFor(fakeFrame(w).iframe);
    const release = bridge.block("start-button");
    const late = w.document.createElement("button");
    late.setAttribute("data-testid", "start-button");
    w.document.body.appendChild(late);
    await tick();
    expect(late.hasAttribute("inert")).toBe(true);
    release();
    expect(late.hasAttribute("inert")).toBe(false);
  });
});

describe("import discipline", () => {
  it("reach-in.ts is the only bridge source file that mentions the frame's window or document", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const sources = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
    for (const expected of ["reach-in.ts", "anchors.ts", "projection.ts", "blocking.ts", "camera.ts", "highlight.ts", "index.ts", "regions.ts"]) {
      expect(sources, `${expected} is in the bridge directory`).toContain(expected);
    }
    const needle = /contentWindow|contentDocument/;
    const offenders = sources.filter((f) => needle.test(readFileSync(join(dir, f), "utf8")));
    expect(offenders).toStrictEqual(["reach-in.ts"]);
  });
});

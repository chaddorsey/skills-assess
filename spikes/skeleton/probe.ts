// Throwaway host for the walking skeleton (plan Unit 1). Everything the host
// would need from the simulation is done here, in the host page's own context,
// so that the cross-origin run measures what a host can and cannot reach.
import { ParentEndpoint } from "iframe-phone";

interface Logged { name: string; data: unknown; at: number }
interface Rect { x: number; y: number; width: number; height: number }

const params = new URLSearchParams(location.search);
// `simOrigin` is another localhost port for the cross-origin measurement.
const simOrigin = params.get("simOrigin") ?? "";
const simQuery = params.get("simQuery") ?? "";
const iframe = document.getElementById("sim") as HTMLIFrameElement;

const logs: Logged[] = [];
const messages: string[] = [];

iframe.src = `${simOrigin}/sim/index.html?${simQuery}`;

// A bare iframe-phone parent: answer every hello with initInteractive, and
// record what the simulation sends.
const phone = new ParentEndpoint(iframe, () => {
  messages.push("hello");
  phone.post("initInteractive", { version: 1, mode: "runtime", interactiveState: null, authoredState: null });
});
phone.addListener("log", (content: { action: string; data: unknown }) => {
  logs.push({ name: content.action, data: content.data, at: Date.now() });
});
for (const type of ["interactiveState", "supportedFeatures", "height", "hint", "navigation"]) {
  phone.addListener(type, () => messages.push(type));
}

// Resolved fresh on every call; never cached.
const simWindow = (): any => {
  const w = iframe.contentWindow as any;
  // Touching a property throws when the frame is cross-origin.
  void w.document;
  return w;
};

const anchorRect = (testId: string): Rect | null => {
  const el = simWindow().document.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;
  if (!el) return null;
  const inner = el.getBoundingClientRect();
  const outer = iframe.getBoundingClientRect();
  return { x: outer.left + inner.left, y: outer.top + inner.top, width: inner.width, height: inner.height };
};

const multiply = (m: number[], v: number[]): number[] => [
  m[0]! * v[0]! + m[4]! * v[1]! + m[8]! * v[2]! + m[12]! * v[3]!,
  m[1]! * v[0]! + m[5]! * v[1]! + m[9]! * v[2]! + m[13]! * v[3]!,
  m[2]! * v[0]! + m[6]! * v[1]! + m[10]! * v[2]! + m[14]! * v[3]!,
  m[3]! * v[0]! + m[7]! * v[1]! + m[11]! * v[2]! + m[15]! * v[3]!,
];

// Grid cell -> host-page pixel, by the mapping in the plan's "Verified
// upstream facts", through the camera patch 0001 exposes.
const projectCell = (cx: number, cy: number): { x: number; y: number } => {
  const w = simWindow();
  const sim = w.sim;
  const camera = w.hazbotCamera;
  camera.updateMatrixWorld(true);
  const planeWidth = 1;
  const planeHeight = (sim.config.modelHeight * planeWidth) / sim.config.modelWidth;
  const ftToViewUnit = planeWidth / sim.config.modelWidth;
  const cell = sim.cells[cy * sim.gridWidth + cx];
  const world = [
    (cx / (sim.gridWidth - 1)) * planeWidth,
    (cy / (sim.gridHeight - 1)) * planeHeight,
    cell.elevation * ftToViewUnit,
    1,
  ];
  const view = multiply(Array.from(camera.matrixWorldInverse.elements as number[]), world);
  const clip = multiply(Array.from(camera.projectionMatrix.elements as number[]), view);
  const ndcX = clip[0]! / clip[3]!;
  const ndcY = clip[1]! / clip[3]!;
  const canvas = w.document.querySelector("canvas") as HTMLCanvasElement;
  const inner = canvas.getBoundingClientRect();
  const outer = iframe.getBoundingClientRect();
  return {
    x: outer.left + inner.left + ((ndcX + 1) / 2) * inner.width,
    y: outer.top + inner.top + ((1 - ndcY) / 2) * inner.height,
  };
};

const sparkCells = (): { x: number; y: number }[] => {
  const sim = simWindow().sim;
  const cellSize = sim.config.cellSize;
  return Array.from(sim.sparks as { x: number; y: number }[]).map((s) => ({
    x: Math.floor(s.x / cellSize),
    y: Math.floor(s.y / cellSize),
  }));
};

const setInert = (testId: string, on: boolean): boolean => {
  const el = simWindow().document.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;
  if (!el) return false;
  el.inert = on;
  return true;
};

const focus = (testId: string): string | null => {
  const doc = simWindow().document as Document;
  const el = doc.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;
  el?.focus();
  return (doc.activeElement as HTMLElement | null)?.getAttribute("data-testid") ?? null;
};

const activeTestId = (): string | null =>
  (simWindow().document.activeElement as HTMLElement | null)?.getAttribute("data-testid") ?? null;

const simState = () => {
  const sim = simWindow().sim;
  return {
    dataReady: !!sim.dataReady,
    started: !!sim.simulationStarted,
    running: !!sim.simulationRunning,
    ended: !!sim.simulationEnded,
    gridWidth: sim.gridWidth as number,
    gridHeight: sim.gridHeight as number,
    hasCamera: !!simWindow().hazbotCamera,
  };
};

// The resolved configuration the simulation actually loaded, as plain data,
// for building the host engine's defaults (probe 5).
const simConfig = () => {
  const c = simWindow().sim.config;
  return JSON.parse(JSON.stringify({ zones: c.zones, windSpeed: c.windSpeed, windDirection: c.windDirection }));
};

const highlight = (cells: { x: number; y: number }[], color: number[]) => simWindow().hazbotHighlight.set(cells, color);
const clearHighlight = () => simWindow().hazbotHighlight.clear();

(window as any).probe = {
  logs, messages, anchorRect, projectCell, sparkCells, setInert, focus, activeTestId, simState, simConfig,
  highlight, clearHighlight,
};

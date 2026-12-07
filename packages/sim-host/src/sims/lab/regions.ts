// The Lab water model's region locator (plan 016, unit L1; section 6b.3, S6 `regions`): the named places of the two
// templates, located by name from the templates' coordinates, and projected to host-page pixels through the water
// page's own patch grid. No patch: everything is read through two same-origin frames (docs/sims/lab/INVENTORY.md
// section 6): our simulation frame (the shell, reached through `ReachIn`) holds `#iframe-model`, whose window is the
// water page with `window.APP` (the model) and its canvases.
//
// The world (INVENTORY.md section 5; the model's own `APP.world`, read on every call): patches x -200 to 199, y -65 to
// 64, 2 px a patch on 800 x 260 canvases, each canvas stretched to fill `#layers` (the water page's style:
// `#layers canvas {width: 100%; height: 100%}`). A patch (x, y) is drawn with its centre at canvas pixel
// ((x - minX + 0.5) * size, (maxY - y + 0.5) * size) (AgentScript `setCtxTransform`; `patchAtPixel` is its inverse).
//
// The places, in patch coordinates (x and y inclusive). Read from the pinned templates' patches
// (`water/state/low-res/*.json`; the surface of each column is its top non-sky patch, measured for L1):
//  - water-table templates (low, medium and high have the same ground): flat soil at y -17 from x -200 to -66 (the
//    left bank) and at y -18 from x 83 to 199 (the right bank), soil four patches deep; between them the valley, bed
//    at y -55 (x -15 to 31). `river` is the valley as plan 016 6b.3 names it, x -60 to 80, from just above the bed
//    (y -54) to just below the right bank's surface (y -19); `left-bank` and `right-bank` are each bank's soil layer
//    (the band L0 measured saturation in: the top ground patch and the three below it).
//  - permeability template: a flat surface at y -6, soil (the farm) from x -167 to 3, rock4 (the pavement) from x 4
//    to 153; `farm` and `pavement` are each one's top four patches.
// A region exists only while its template is loaded (`APP.template`), so a2p5's places do not currently exist on a3p2
// and the other way round.
//
// Cells are patch coordinates (x and y may be negative); the region's centroid is its rectangle's centre, rounded to a
// patch. Every value returned is plain data. Importable in node: nothing here touches a window when loaded.

import type { CellRef, Projected, Region } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import type { SimRegionLocator } from "../../bridge/regions";

export type LabTemplate = "water-table" | "permeability";

export interface LabPlace {
  readonly name: "river" | "left-bank" | "right-bank" | "farm" | "pavement";
  readonly template: LabTemplate;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

// In the order of contracts' LAB_REGION_NAMES.
export const LAB_PLACES: readonly LabPlace[] = [
  { name: "river", template: "water-table", x0: -60, x1: 80, y0: -54, y1: -19 },
  { name: "left-bank", template: "water-table", x0: -200, x1: -66, y0: -20, y1: -17 },
  { name: "right-bank", template: "water-table", x0: 83, x1: 199, y0: -21, y1: -18 },
  { name: "farm", template: "permeability", x0: -167, x1: 3, y0: -9, y1: -6 },
  { name: "pavement", template: "permeability", x0: 4, x1: 153, y0: -9, y1: -6 },
];

// Which template a model's `template` path is ("state/low-res/water-table-high.json", "state/low-res/permeability.json"),
// or null.
export function templateOf(path: unknown): LabTemplate | null {
  if (typeof path !== "string") return null;
  const file = path.split("/").at(-1) ?? "";
  if (/^water-table-(low|medium|high)\.json$/.test(file)) return "water-table";
  if (file === "permeability.json") return "permeability";
  return null;
}

// A place as a region: every patch of its rectangle, its boundary, its centre.
export function placeRegion(p: LabPlace): Region {
  const cells: CellRef[] = [];
  const boundary: CellRef[] = [];
  for (let y = p.y1; y >= p.y0; y--) {
    for (let x = p.x0; x <= p.x1; x++) {
      const c = { x, y };
      cells.push(c);
      if (x === p.x0 || x === p.x1 || y === p.y0 || y === p.y1) boundary.push(c);
    }
  }
  return {
    name: p.name,
    index: 0,
    cellCount: cells.length,
    bounds: { minX: p.x0, maxX: p.x1, minY: p.y0, maxY: p.y1 },
    centroid: { x: Math.round((p.x0 + p.x1) / 2), y: Math.round((p.y0 + p.y1) / 2) },
    cells,
    boundary,
  };
}

// The regions present for a template, in LAB_PLACES's order.
export function labRegions(template: LabTemplate | null): Region[] {
  return template === null ? [] : LAB_PLACES.filter((p) => p.template === template).map(placeRegion);
}

export interface LabWorld {
  readonly minX: number;
  readonly maxY: number;
  readonly size: number;
  readonly width: number;
  readonly height: number;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

// A patch to host-page pixels, given the world and where the canvas is drawn on the page (the canvas element's box in
// host-page viewport pixels). Visible when inside that box.
export function patchToPage(cell: CellRef, world: LabWorld, canvas: Box): Projected {
  const px = (cell.x - world.minX + 0.5) * world.size;
  const py = (world.maxY - cell.y + 0.5) * world.size;
  const x = canvas.x + (px / world.width) * canvas.width;
  const y = canvas.y + (py / world.height) * canvas.height;
  const visible = x >= canvas.x && x <= canvas.x + canvas.width && y >= canvas.y && y <= canvas.y + canvas.height;
  return { x, y, visible };
}

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));

interface WaterPage {
  readonly frame: HTMLIFrameElement;
  readonly win: any;
}

// The water page inside the shell: the shell's `#iframe-model` (found through ReachIn) and its window, when it is
// same-origin and has a model. Null otherwise. Live objects: never returned from this module.
function waterPage(reach: ReachIn): WaterPage | null {
  const found = reach.find({ by: "css", selector: "#iframe-model" });
  if (!found.ok || !found.value) return null;
  const frame = found.value as HTMLIFrameElement;
  try {
    const win = frame.contentWindow as any;
    if (!win || !win.document || !win.APP) return null;
    return { frame, win };
  } catch {
    return null; // cross-origin or detached
  }
}

function worldOf(win: any): LabWorld | null {
  const w = win.APP?.world ?? win.ABM?.world;
  if (!w) return null;
  const world = { minX: num(w.minX), maxY: num(w.maxY), size: num(w.size), width: num(w.width), height: num(w.height) };
  return Object.values(world).every(Number.isFinite) && world.size > 0 && world.width > 0 && world.height > 0 ? world : null;
}

// The first of the water page's layer canvases, in host-page viewport pixels: the shell frame's box, plus the model
// frame's box in the shell (and its border), plus the canvas's box in the water page.
function canvasBox(reach: ReachIn, page: WaterPage): Box | null {
  const canvas = page.win.document.querySelector("#layers canvas") as HTMLCanvasElement | null;
  if (!canvas) return null;
  const c = canvas.getBoundingClientRect();
  if (!(c.width > 0 && c.height > 0)) return null;
  const f = page.frame.getBoundingClientRect();
  const shell = reach.frameRect();
  return {
    x: shell.x + f.left + (page.frame.clientLeft || 0) + c.left,
    y: shell.y + f.top + (page.frame.clientTop || 0) + c.top,
    width: c.width,
    height: c.height,
  };
}

export const labRegionLocator: SimRegionLocator = {
  // The regions change only when the model frame is replaced (Reset, a template change: the shell's `data-load`) or
  // its template changes.
  key(reach) {
    const page = waterPage(reach);
    if (!page) return null;
    const template = templateOf(page.win.APP.template);
    if (template === null) return null;
    return `${page.frame.dataset.load ?? ""}/${page.win.APP.template}`;
  },
  locate(reach) {
    const page = waterPage(reach);
    if (!page) return null;
    const template = templateOf(page.win.APP.template);
    return template === null ? null : labRegions(template);
  },
  project(reach, cells) {
    const page = waterPage(reach);
    if (!page) return null;
    const world = worldOf(page.win);
    const box = canvasBox(reach, page);
    if (!world || !box) return null;
    return cells.map((c) => patchToPage(c, world, box));
  },
};

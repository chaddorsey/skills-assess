// The Evolution Readiness region locator (plan 022, unit ER4; K11 "Regions: with a 2D `project` (as Lab)"): the named
// places of plan 022's ER4 section (contracts ER_REGION_NAMES), located by the incarnation's environment and projected
// to host-page pixels through the field's own canvas. No patch, no hook: the shell's `ErShell.model` (which incarnation
// is loaded) is read through `ReachIn.global`, and the field's canvas (`#environment canvas`, the library's one pixi
// canvas) through `ReachIn.find`. Nothing in the frame is pressed, set or listened to.
//
// Coordinates. A cell here is a point in the ENVIRONMENT'S PIXELS: x from 0 to columns × 10, y from 0 to rows × 10, the
// space the library's barriers, agents' locations and the background are drawn in (environments' `columns`, `rows`
// and `barriers` [x, y, width, height]; fixtures/evolution-readiness/environments.json, written from the pin by ER0).
// A region's `bounds` are its rectangle's edges in those pixels (minX/minY the top-left corner, maxX/maxY the
// bottom-right one, as the barriers put them); its `cells` are the centres of the library's own 10-px grid cells that
// lie inside the rectangle (the grid `env.set col, row` uses); `boundary` the outermost of those; its `centroid` the
// rectangle's centre, rounded. `project` maps a point linearly from the environment's pixels onto the canvas's box on
// the page (the canvas draws the whole environment; ER5 may scale the frame, which the box already includes).
//
// The places (each read from environments.json's barriers; regions.test.ts derives them again from the fixture):
//  - flowerbox-1 … flowerbox-5: the gaps between the full-width barrier bands of `sunlight-flowerboxes` (five, top to
//    bottom, between the left [0,0,95,…] and right [540,…] barriers), of `sunlight-3-flowerboxes` (three, top to bottom,
//    between x 95 and 545), and between the full-height barriers of `water-flowerboxes` (five, left to right, between
//    the top band [0,0,520,35] and the bottom band [0,465,…]).
//  - field-top, field-bottom: `sunlight-field`'s halves right of its barrier [0,0,70,700], split at half its height
//    (350). Only on the two incarnations that use it (light rises row by row there: `sunlight = ceil(row / 7)`).
//    `water-field` (water rises column by column, `water = col / columns`) has no halves: a top/bottom split would
//    not separate its water levels. Decided here, plan 022 does not say which incarnations have field halves.
//  - mountain-left, mountain-right: `sunlight-mountain` between its two barriers ([0,0,39,520], [561,0,39,520]), split
//    at x 300, where `mountain-sunlight-variation.coffee` splits the light (`if col > 30 then rightSunlight`) and counts
//    its sides (`x < (columns / 2) * _columnWidth`). Only on the two incarnations with mountains
//    (`mountain-sunlight-variation`, `-chart`); `field-one-plant-one-sunlight` uses the same environment with one
//    light everywhere and no mountain.
//  - dam-above, dam-below: `dam` above and below its barrier [0,247,500,20] (the dam across the field); the dam
//    models count "top" and "bottom" on either side of y 250, inside that barrier.
//  - field: the whole canvas, on every incarnation.
//
// Every value returned is plain data. Importable in node: nothing here touches a window when loaded.

import type { CellRef, ErIncarnationId, Projected, Region, RegionName } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import type { SimRegionLocator } from "../../bridge/regions";

export type ErEnvironmentId =
  | "sunlight-flowerboxes"
  | "water-flowerboxes"
  | "sunlight-3-flowerboxes"
  | "sunlight-field"
  | "water-field"
  | "sunlight-mountain"
  | "dam"
  | "desert"
  | "grass-field"
  | "open"
  | "snow";

// Each environment's size in pixels: columns × 10 by rows × 10 (environments.json; the library's cells are 10 px).
export const ER_ENVIRONMENTS: { readonly [E in ErEnvironmentId]: { readonly columns: number; readonly rows: number } } = {
  "sunlight-flowerboxes": { columns: 58, rows: 52 },
  "water-flowerboxes": { columns: 52, rows: 58 },
  "sunlight-3-flowerboxes": { columns: 58, rows: 49 },
  "sunlight-field": { columns: 60, rows: 70 },
  "water-field": { columns: 70, rows: 74 },
  "sunlight-mountain": { columns: 60, rows: 52 },
  dam: { columns: 50, rows: 50 },
  desert: { columns: 45, rows: 45 },
  "grass-field": { columns: 45, rows: 45 },
  open: { columns: 50, rows: 50 },
  snow: { columns: 45, rows: 45 },
};
export const ER_CELL_PX = 10;

// Which environment each incarnation loads (its `environments/<id>.js` in incarnations.json's `scripts`).
export const ER_ENVIRONMENT_OF: { readonly [M in ErIncarnationId]: ErEnvironmentId } = {
  "five-sunlight-one-plant": "sunlight-flowerboxes",
  "five-sunlight-three-plants": "sunlight-flowerboxes",
  "five-sunlight-three-plants-graph": "sunlight-flowerboxes",
  "five-water-three-plants": "water-flowerboxes",
  "field-three-plants-breed-true": "sunlight-field",
  "three-sunlight": "sunlight-3-flowerboxes",
  "field-one-plant-one-sunlight": "sunlight-mountain",
  "field-one-plant-variation": "sunlight-field",
  "field-water-one-plant-variation": "water-field",
  "rabbit-controllable": "grass-field",
  "rabbit-controllable-multi": "grass-field",
  "hawk-controllable": "snow",
  "hawk-rabbit-evolution": "snow",
  "mountain-sunlight-variation": "sunlight-mountain",
  "mountain-sunlight-variation-chart": "sunlight-mountain",
  "grass-variation": "desert",
  "grass-rabbits-variation": "desert",
  "dam-plants-rabbits": "dam",
  "dam-plants-rabbits-reverse": "dam",
  "super-model-foxes-open": "open",
  "super-model-no-foxes": "open",
  "dam-plants": "dam",
  "hawk-rabbit-snow": "snow",
  "hawk-rabbit-brown": "snow",
};

// A named place: a rectangle in the environment's pixels, x0 ≤ x ≤ x1, y0 ≤ y ≤ y1.
export interface ErPlace {
  readonly name: RegionName;
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

const box = (name: RegionName, x0: number, y0: number, x1: number, y1: number): ErPlace => ({ name, x0, y0, x1, y1 });

const SUNLIGHT_BOXES: readonly ErPlace[] = [
  box("flowerbox-1", 95, 60, 540, 105),
  box("flowerbox-2", 95, 155, 540, 200),
  box("flowerbox-3", 95, 245, 540, 295),
  box("flowerbox-4", 95, 340, 540, 390),
  box("flowerbox-5", 95, 430, 540, 470),
];
const WATER_BOXES: readonly ErPlace[] = [
  box("flowerbox-1", 18, 35, 100, 465),
  box("flowerbox-2", 118, 35, 200, 465),
  box("flowerbox-3", 218, 35, 300, 465),
  box("flowerbox-4", 318, 35, 400, 465),
  box("flowerbox-5", 418, 35, 500, 465),
];
const THREE_BOXES: readonly ErPlace[] = [
  box("flowerbox-1", 95, 65, 545, 130),
  box("flowerbox-2", 95, 200, 545, 260),
  box("flowerbox-3", 95, 330, 545, 400),
];
const FIELD_HALVES: readonly ErPlace[] = [box("field-top", 70, 0, 600, 350), box("field-bottom", 70, 350, 600, 700)];
const MOUNTAIN_SIDES: readonly ErPlace[] = [box("mountain-left", 39, 0, 300, 520), box("mountain-right", 300, 0, 561, 520)];
const DAM_HALVES: readonly ErPlace[] = [box("dam-above", 0, 0, 500, 247), box("dam-below", 0, 267, 500, 500)];

// The places of each incarnation other than `field` (which every one has, last), in ER_REGION_NAMES's order.
const OWN: { readonly [M in ErIncarnationId]: readonly ErPlace[] } = {
  "five-sunlight-one-plant": SUNLIGHT_BOXES,
  "five-sunlight-three-plants": SUNLIGHT_BOXES,
  "five-sunlight-three-plants-graph": SUNLIGHT_BOXES,
  "five-water-three-plants": WATER_BOXES,
  "field-three-plants-breed-true": FIELD_HALVES,
  "three-sunlight": THREE_BOXES,
  "field-one-plant-one-sunlight": [],
  "field-one-plant-variation": FIELD_HALVES,
  "field-water-one-plant-variation": [],
  "rabbit-controllable": [],
  "rabbit-controllable-multi": [],
  "hawk-controllable": [],
  "hawk-rabbit-evolution": [],
  "mountain-sunlight-variation": MOUNTAIN_SIDES,
  "mountain-sunlight-variation-chart": MOUNTAIN_SIDES,
  "grass-variation": [],
  "grass-rabbits-variation": [],
  "dam-plants-rabbits": DAM_HALVES,
  "dam-plants-rabbits-reverse": DAM_HALVES,
  "super-model-foxes-open": [],
  "super-model-no-foxes": [],
  "dam-plants": DAM_HALVES,
  "hawk-rabbit-snow": [],
  "hawk-rabbit-brown": [],
};

export const isErIncarnation = (x: unknown): x is ErIncarnationId => typeof x === "string" && Object.hasOwn(ER_ENVIRONMENT_OF, x);

// The environment's size in pixels.
export function envSize(model: ErIncarnationId): { readonly width: number; readonly height: number } {
  const e = ER_ENVIRONMENTS[ER_ENVIRONMENT_OF[model]];
  return { width: e.columns * ER_CELL_PX, height: e.rows * ER_CELL_PX };
}

// The places of an incarnation, `field` last.
export function erPlaces(model: ErIncarnationId): readonly ErPlace[] {
  const { width, height } = envSize(model);
  return [...OWN[model], box("field", 0, 0, width, height)];
}

// A place as a region (see the head of this file for the coordinates).
export function erPlaceRegion(p: ErPlace, model: ErIncarnationId): Region {
  const e = ER_ENVIRONMENTS[ER_ENVIRONMENT_OF[model]];
  const cols: number[] = [];
  const rows: number[] = [];
  for (let c = 0; c < e.columns; c++) {
    const x = c * ER_CELL_PX + ER_CELL_PX / 2;
    if (x >= p.x0 && x <= p.x1) cols.push(x);
  }
  for (let r = 0; r < e.rows; r++) {
    const y = r * ER_CELL_PX + ER_CELL_PX / 2;
    if (y >= p.y0 && y <= p.y1) rows.push(y);
  }
  const cells: CellRef[] = [];
  const boundary: CellRef[] = [];
  for (const y of rows) {
    for (const x of cols) {
      const c = { x, y };
      cells.push(c);
      if (x === cols[0] || x === cols.at(-1) || y === rows[0] || y === rows.at(-1)) boundary.push(c);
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

// The regions of an incarnation, in ER_REGION_NAMES's order (`field` last); none for an unknown one.
export function erRegions(model: unknown): Region[] {
  return isErIncarnation(model) ? erPlaces(model).map((p) => erPlaceRegion(p, model)) : [];
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

// A point in the environment's pixels to host-page pixels, given the environment's size and the canvas's box on the
// page. Visible when inside that box.
export function envToPage(cell: CellRef, env: { readonly width: number; readonly height: number }, canvas: Box): Projected {
  const x = canvas.x + (cell.x / env.width) * canvas.width;
  const y = canvas.y + (cell.y / env.height) * canvas.height;
  const visible = x >= canvas.x && x <= canvas.x + canvas.width && y >= canvas.y && y <= canvas.y + canvas.height;
  return { x, y, visible };
}

// The incarnation loaded in the frame (the shell's `ErShell.model`), or null.
function loadedModel(reach: ReachIn): ErIncarnationId | null {
  const shell = reach.global<any>("ErShell", "no-sim");
  if (!shell.ok) return null;
  try {
    const model: unknown = shell.value?.model;
    return isErIncarnation(model) ? model : null;
  } catch {
    return null;
  }
}

// The field's canvas in host-page viewport pixels: the frame's box plus the canvas's box in the frame.
function canvasBox(reach: ReachIn): Box | null {
  const found = reach.find({ by: "css", selector: "#environment canvas" });
  if (!found.ok || !found.value) return null;
  const c = found.value.getBoundingClientRect();
  if (!(c.width > 0 && c.height > 0)) return null;
  const frame = reach.frameRect();
  return { x: frame.x + c.left, y: frame.y + c.top, width: c.width, height: c.height };
}

export const erRegionLocator: SimRegionLocator = {
  // The regions depend only on which incarnation is loaded.
  key(reach) {
    return loadedModel(reach);
  },
  locate(reach) {
    const model = loadedModel(reach);
    return model === null ? null : erRegions(model);
  },
  project(reach, cells) {
    const model = loadedModel(reach);
    if (model === null) return null;
    const box = canvasBox(reach);
    if (!box) return null;
    const env = envSize(model);
    return cells.map((c) => envToPage(c, env, box));
  },
};

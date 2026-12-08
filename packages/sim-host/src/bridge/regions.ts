// Regions over a cell grid (K2, K12): the generic geometry, and the shape a
// simulation's region locator has. Pure: no DOM, no window, no iframe access;
// plain data in, plain data out.
//
// Plan 004, unit S7: which regions a simulation has, and how they are read,
// are the simulation's own (its adapter's `regions` member). Wildfire's
// locator — the cell-state reader, FIRE_STATE and `deriveRegions` (burned,
// burning, zone, spark, town) — is `../sims/wildfire-model/regions.ts`. What
// stays here is generic: building a region from its cells, 4-neighbour
// connected components, a one-cell region, and finding a region by reference.

import type { CellBounds, CellRef, CellStateSnapshot, Projected, Region, RegionRef } from "@hazbot/contracts";
import type { ReachIn } from "./reach-in";

// A simulation's region locator (the bridge's `regions`/`region`; plan 004,
// S7). Every value it returns is plain data.
export interface SimRegionLocator {
  // A cheap string that changes whenever the regions may have changed; null
  // while they cannot be read. The bridge recomputes only when it changes, and
  // on every frame load.
  key(reach: ReachIn): string | null;
  // Every region present now, in a stable order; null while not readable.
  locate(reach: ReachIn): readonly Region[] | null;
  // The cell state the regions are derived from, where the simulation has one
  // (wildfire); the bridge's `readCellState`.
  cellState?(reach: ReachIn): CellStateSnapshot | null;
  // Plan 013 (flood; the owner's answer m3 of 2026-12-05): true for a region
  // that is refused, like one off the view, when the point it projects to lies
  // under one of the simulation's own controls drawn over its canvas. Absent:
  // no region is (wildfire, and flood's gauge markers, unchanged).
  coverable?(name: string): boolean;
  // Plan 016, unit L1 (the Lab water model): cells to host-page viewport
  // pixels, for a simulation whose regions are not on a camera-projected
  // terrain (the Lab's 2D patch grid, drawn on canvases in a frame inside the
  // simulation's frame). Null while not readable. Absent: the bridge projects
  // cells through the simulation's camera (projection.ts), unchanged.
  project?(reach: ReachIn, cells: readonly CellRef[]): Projected[] | null;
}

// True when `x` has the locator's shape (an adapter member is typed `unknown`
// in contracts, so the bridge checks it at start).
export const isRegionLocator = (x: unknown): x is SimRegionLocator =>
  typeof x === "object" && x !== null &&
  typeof (x as SimRegionLocator).key === "function" &&
  typeof (x as SimRegionLocator).locate === "function" &&
  ((x as SimRegionLocator).cellState === undefined || typeof (x as SimRegionLocator).cellState === "function") &&
  ((x as SimRegionLocator).coverable === undefined || typeof (x as SimRegionLocator).coverable === "function") &&
  ((x as SimRegionLocator).project === undefined || typeof (x as SimRegionLocator).project === "function");

// A region from its member cells (row-major indices into a w*h grid, every one
// labelled `lab` in `label`): bounds, centroid (snapped onto the region when
// the mean falls outside it) and boundary cells.
export function buildRegion(
  name: Region["name"],
  index: number,
  cellIdx: readonly number[],
  label: Int32Array,
  lab: number,
  w: number,
  h: number,
): Region {
  const n = cellIdx.length;
  const cells: CellRef[] = new Array(n);
  const boundary: CellRef[] = [];
  let minX = w, maxX = -1, minY = h, maxY = -1, sx = 0, sy = 0;
  for (let k = 0; k < n; k++) {
    const i = cellIdx[k]!;
    const y = (i / w) | 0;
    const x = i - y * w;
    cells[k] = { x, y };
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    sx += x;
    sy += y;
    // Edge cells are tested first, so the neighbour reads below stay in range.
    if (
      x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
      label[i - 1] !== lab || label[i + 1] !== lab ||
      label[i - w] !== lab || label[i + w] !== lab
    ) {
      boundary.push(cells[k]!);
    }
  }
  let cx = Math.round(sx / n);
  let cy = Math.round(sy / n);
  if (label[cy * w + cx] !== lab) {
    // The rounded mean is outside the region (e.g. a ring): snap to the
    // nearest member cell; ties go to the first in row-major order.
    let best = Infinity;
    const mx = sx / n;
    const my = sy / n;
    for (let k = 0; k < n; k++) {
      const c = cells[k]!;
      const d = (c.x - mx) * (c.x - mx) + (c.y - my) * (c.y - my);
      if (d < best) {
        best = d;
        cx = c.x;
        cy = c.y;
      }
    }
  }
  const bounds: CellBounds = { minX, maxX, minY, maxY };
  return { name, index, cellCount: n, bounds, centroid: { x: cx, y: cy }, cells, boundary };
}

// 4-neighbour connected components of cells whose `values[i] === state`,
// largest first, ties by top-left-most cell (row-major).
export function components(
  name: Region["name"],
  fireState: readonly number[],
  state: number,
  w: number,
  h: number,
): Region[] {
  const total = w * h;
  const label = new Int32Array(total).fill(-1);
  const stack = new Int32Array(total);
  const members: number[][] = [];
  for (let s = 0; s < total; s++) {
    if (fireState[s] !== state || label[s] !== -1) continue;
    const lab = members.length;
    const list: number[] = [];
    let sp = 0;
    stack[sp++] = s;
    label[s] = lab;
    while (sp > 0) {
      const i = stack[--sp]!;
      list.push(i);
      const y = (i / w) | 0;
      const x = i - y * w;
      if (x > 0 && fireState[i - 1] === state && label[i - 1] === -1) { label[i - 1] = lab; stack[sp++] = i - 1; }
      if (x < w - 1 && fireState[i + 1] === state && label[i + 1] === -1) { label[i + 1] = lab; stack[sp++] = i + 1; }
      if (y > 0 && fireState[i - w] === state && label[i - w] === -1) { label[i - w] = lab; stack[sp++] = i - w; }
      if (y < h - 1 && fireState[i + w] === state && label[i + w] === -1) { label[i + w] = lab; stack[sp++] = i + w; }
    }
    list.sort((a, b) => a - b); // row-major
    members.push(list);
  }
  // Labels are numbered by each component's row-major-first cell, so sorting by
  // size with the label as tie-break gives the top-left tie-break.
  const order = members.map((_, k) => k).sort((a, b) => members[b]!.length - members[a]!.length || a - b);
  return order.map((lab, idx) => buildRegion(name, idx, members[lab]!, label, lab, w, h));
}

export function singleCell(name: Region["name"], index: number, x: number, y: number): Region {
  return {
    name,
    index,
    cellCount: 1,
    bounds: { minX: x, maxX: x, minY: y, maxY: y },
    centroid: { x, y },
    cells: [{ x, y }],
    boundary: [{ x, y }],
  };
}

// The region a reference names, or null when it does not currently exist.
// An omitted index means index 0 (the largest component for burned/burning).
export function findRegion(regions: readonly Region[], ref: RegionRef): Region | null {
  const wanted = ref.index ?? 0;
  for (const r of regions) {
    if (r.name === ref.name && r.index === wanted) return r;
  }
  return null;
}

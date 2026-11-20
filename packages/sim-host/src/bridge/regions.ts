// Pure derivation of named regions from a cell-state snapshot (K2, K12).
// No DOM, no window, no iframe access: plain data in, plain data out.

import type { CellBounds, CellRef, CellStateSnapshot, Region, RegionRef } from "@hazbot/contracts";

// Local copies of the simulation's FireState numbers. Source (read-only
// upstream): upstream/wildfire-model/src/models/cell.ts, lines 4-8,
// `export enum FireState { Unburnt = 0, Burning = 1, Burnt = 2 }`.
export const FIRE_STATE = { Unburnt: 0, Burning: 1, Burnt: 2 } as const;

function buildRegion(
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

// 4-neighbour connected components of cells whose fireState === state,
// largest first, ties by top-left-most cell (row-major).
function components(
  name: "burned" | "burning",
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

function singleCell(name: "spark" | "town", index: number, x: number, y: number): Region {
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

// All regions present in a snapshot, in a stable order:
// burned, burning, zone, spark, town.
export function deriveRegions(snapshot: CellStateSnapshot): Region[] {
  const w = snapshot.grid.gridWidth;
  const h = snapshot.grid.gridHeight;
  const out: Region[] = [];
  if (w > 0 && h > 0) {
    out.push(...components("burned", snapshot.fireState, FIRE_STATE.Burnt, w, h));
    out.push(...components("burning", snapshot.fireState, FIRE_STATE.Burning, w, h));

    const zones = new Map<number, number[]>();
    const zlabel = new Int32Array(w * h).fill(-1);
    for (let i = 0; i < w * h; i++) {
      const z = snapshot.zoneIndex[i];
      if (z === undefined || !Number.isInteger(z) || z < 0) continue;
      zlabel[i] = z;
      let l = zones.get(z);
      if (!l) zones.set(z, (l = []));
      l.push(i);
    }
    for (const z of [...zones.keys()].sort((a, b) => a - b)) {
      out.push(buildRegion("zone", z, zones.get(z)!, zlabel, z, w, h));
    }
  }
  snapshot.sparks.forEach((s, i) => out.push(singleCell("spark", i, s.x, s.y)));
  snapshot.towns.forEach((t, i) => out.push(singleCell("town", i, t.x, t.y)));
  return out;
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

// Wildfire's region locator (plan 004, unit S7; AUDIT §1.3 rows `reach-in.ts`
// and `regions.ts`): its cell-state reader, its FireState numbers and the
// regions it names (burned, burning, zone, spark, town). Moved here unchanged
// from `../../bridge/reach-in.ts` (`readCellState`, `regionsKey`) and
// `../../bridge/regions.ts` (`FIRE_STATE`, `deriveRegions`).
//
// Reaches the frame only through `ReachIn.model()` (plain-data.test.ts: only
// reach-in.ts touches the frame's window or document). Returns plain data
// only. Importable in node: nothing here touches `window` when loaded.

import type { CellRef, CellStateSnapshot, Region } from "@hazbot/contracts";
import type { GridInfo } from "@hazbot/contracts";
import type { Reach, ReachIn } from "../../bridge/reach-in";
import { buildRegion, components, singleCell, type SimRegionLocator } from "../../bridge/regions";

// Local copies of the simulation's FireState numbers. Source (read-only
// upstream): upstream/wildfire-model/src/models/cell.ts, lines 4-8,
// `export enum FireState { Unburnt = 0, Burning = 1, Burnt = 2 }`.
export const FIRE_STATE = { Unburnt: 0, Burning: 1, Burnt: 2 } as const;

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));

// Model feet -> cell, as upstream's `cellAt` does, kept inside the grid.
const feetToCell = (x: unknown, y: unknown, cellSize: number, grid: GridInfo): CellRef => ({
  x: Math.min(grid.gridWidth - 1, Math.max(0, Math.floor(num(x) / cellSize))),
  y: Math.min(grid.gridHeight - 1, Math.max(0, Math.floor(num(y) / cellSize))),
});

// The fire state, zone and elevation of every cell, row-major (index =
// y * gridWidth + x); sparks and towns as cells.
export function readCellState(reach: ReachIn): Reach<CellStateSnapshot> {
  const s = reach.model();
  if (!s.ok) return s;
  const { sim: m, grid, cellSize } = s.value;
  const count = grid.gridWidth * grid.gridHeight;
  const fireState = new Array<number>(count);
  const zoneIndex = new Array<number>(count);
  const elevation = new Array<number>(count);
  // Cells are a flat array, index = y * gridWidth + x.
  for (let i = 0; i < count; i++) {
    const cell = m.cells[i];
    fireState[i] = num(cell.fireState);
    zoneIndex[i] = num(cell.zoneIdx ?? 0);
    elevation[i] = num(cell.elevation);
  }
  const sparks: CellRef[] = [];
  for (const spark of Array.from((m.sparks ?? []) as ArrayLike<{ x: number; y: number }>)) {
    sparks.push(feetToCell(spark.x, spark.y, cellSize, grid));
  }
  const towns: { name: string; x: number; y: number }[] = [];
  for (const town of Array.from((m.townMarkers ?? []) as ArrayLike<{ name: unknown; position: { x: number; y: number } }>)) {
    const at = feetToCell(town.position.x, town.position.y, cellSize, grid);
    towns.push({ name: String(town.name), x: at.x, y: at.y });
  }
  return { ok: true, value: { grid, cellsStateFlag: num(m.cellsStateFlag), fireState, zoneIndex, elevation, sparks, towns } };
}

// A cheap string that changes whenever what the regions are derived from may
// have changed: `cellsStateFlag`, the grid size, the sparks and the towns.
// (Upstream bumps the flag whenever it changes cells, but not for a spark.)
export function regionsKey(reach: ReachIn): Reach<string> {
  const s = reach.model();
  if (!s.ok) return s;
  const { sim: m, grid } = s.value;
  const points: string[] = [];
  for (const p of Array.from((m.sparks ?? []) as ArrayLike<{ x: number; y: number }>)) points.push(`${num(p.x)},${num(p.y)}`);
  points.push("|");
  for (const t of Array.from((m.townMarkers ?? []) as ArrayLike<{ position: { x: number; y: number } }>)) {
    points.push(`${num(t.position.x)},${num(t.position.y)}`);
  }
  return { ok: true, value: `${num(m.cellsStateFlag)}/${grid.gridWidth}x${grid.gridHeight}/${points.join(";")}` };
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

// Wildfire's region locator, as the adapter's `regions` member carries it
// (apps/activity/src/sims/wildfire-model/layout.ts) and the bridge uses it.
export const wildfireRegionLocator: SimRegionLocator = {
  key(reach) {
    const k = regionsKey(reach);
    return k.ok ? k.value : null;
  },
  locate(reach) {
    const state = readCellState(reach);
    return state.ok ? deriveRegions(state.value) : null;
  },
  cellState(reach) {
    const state = readCellState(reach);
    return state.ok ? state.value : null;
  },
};

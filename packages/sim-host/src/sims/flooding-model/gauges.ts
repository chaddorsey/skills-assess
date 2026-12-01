// Flood's gauge locator (plan 004, unit S9): the map's gauge markers as
// regions `gauge-1`..`gauge-3`, so that `pointAt`/`lookAt`/`moveTo` a region
// reach them through the page's existing region path (the bridge projects a
// region's centroid with the simulation's camera).
//
// Where upstream draws a marker (`src/components/view-3d/gauges.tsx` and
// `marker.tsx` at 083868b): only when the page's `tabs` include that gauge
// (`gauge1`..`gauge3`), and only once `simulation.dataReady`. Its centre, in
// flood's world (plane width 1, up +z):
//
//   x = riverGauge.x * modelWidth  / modelWidth + (0.5 - anchorX) * size
//   y = riverGauge.y * modelHeight / modelWidth + (0.5 - anchorY) * size
//   size = (marker.scale || 1) * 0.08
//
// The bridge's projection (`../../bridge/projection.ts`, `cellToWorld`) maps a
// cell (x, y) to world (x / (gridWidth-1), y / (gridHeight-1) * planeHeight,
// elevation * ftToViewUnit). The centroid below is that marker centre written
// in the bridge's cell coordinates — a fractional cell — so x and y project
// exactly. The height does not: the bridge takes the elevation of the rounded
// cell times 1/modelWidth, while flood draws the marker at
// (elevation - minElevation) / modelWidth * view3dElevationMult (0 without
// view3d). Plan 004 amendment 94(e) accepts that error; S9 measures it
// (docs/completion/S9.md). `cells`, `bounds` and `boundary` are the rounded
// cell.
//
// Reaches the frame only through `ReachIn.model()`. Plain data out. Importable
// in node.

import type { Region } from "@hazbot/contracts";
import type { ReachIn } from "../../bridge/reach-in";
import type { SimRegionLocator } from "../../bridge/regions";

const num = (v: unknown): number => (typeof v === "number" ? v : Number(v));
const finite = (v: number): boolean => Number.isFinite(v);

export const FLOOD_GAUGE_NAMES = ["gauge-1", "gauge-2", "gauge-3"] as const;

// The marker centres drawn now, in flood's world, by gauge number (1-based).
export interface GaugeMarker {
  readonly gauge: 1 | 2 | 3;
  readonly world: { readonly x: number; readonly y: number };
}

function markers(sim: any): GaugeMarker[] {
  const config = sim?.config;
  const tabs: unknown = config?.tabs;
  const sections: unknown = sim?.crossSections ?? config?.crossSections;
  if (!Array.isArray(tabs) || !Array.isArray(sections)) return [];
  const modelWidth = num(config.modelWidth);
  const modelHeight = num(config.modelHeight);
  if (!(modelWidth > 0 && modelHeight > 0)) return [];
  const out: GaugeMarker[] = [];
  sections.slice(0, 3).forEach((cs: any, i: number) => {
    if (!tabs.includes(`gauge${i + 1}`)) return;
    const size = (num(cs?.marker?.scale) || 1) * 0.08;
    const anchorX = cs?.marker?.anchorX === undefined ? 0.5 : num(cs.marker.anchorX);
    const anchorY = cs?.marker?.anchorY === undefined ? 0.5 : num(cs.marker.anchorY);
    const x = (num(cs?.riverGauge?.x) * modelWidth) / modelWidth + (0.5 - anchorX) * size;
    const y = (num(cs?.riverGauge?.y) * modelHeight) / modelWidth + (0.5 - anchorY) * size;
    if (finite(x) && finite(y)) out.push({ gauge: (i + 1) as 1 | 2 | 3, world: { x, y } });
  });
  return out;
}

// The markers drawn now, in flood's world; [] while the model is not ready.
export function readGaugeMarkers(reach: ReachIn): GaugeMarker[] {
  const m = reach.model();
  return m.ok ? markers(m.value.sim) : [];
}

export const floodGaugeLocator: SimRegionLocator = {
  // The markers move only when the page's tabs or the preset's cross-sections
  // change (a Past/Present/Future switch swaps them).
  key(reach) {
    const m = reach.model();
    if (!m.ok) return null;
    return JSON.stringify([m.value.grid, markers(m.value.sim)]);
  },
  locate(reach) {
    const m = reach.model();
    if (!m.ok) return null;
    const { grid } = m.value;
    const clampX = (x: number): number => Math.min(grid.gridWidth - 1, Math.max(0, Math.round(x)));
    const clampY = (y: number): number => Math.min(grid.gridHeight - 1, Math.max(0, Math.round(y)));
    return markers(m.value.sim).map((marker): Region => {
      const cx = (marker.world.x / grid.planeWidth) * (grid.gridWidth - 1);
      const cy = (marker.world.y / grid.planeHeight) * (grid.gridHeight - 1);
      const cell = { x: clampX(cx), y: clampY(cy) };
      return {
        name: FLOOD_GAUGE_NAMES[marker.gauge - 1]!,
        index: 0,
        cellCount: 1,
        bounds: { minX: cell.x, maxX: cell.x, minY: cell.y, maxY: cell.y },
        centroid: { x: cx, y: cy },
        cells: [cell],
        boundary: [cell],
      };
    });
  },
};

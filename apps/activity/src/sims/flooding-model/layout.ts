// Flood's layout and the surface capabilities S9 builds (plan 004, unit S9).
// S3 made this file as an empty slot so that S9 does not edit adapter.ts; the
// adapter spreads `floodSurface`, so a member absent here is absent from the
// adapter (K7).
//
// - `floodLayout`: the bottom bar and the side panel. Flood's panel is a
//   fixed right half that does not slide (FLOOD §5, §9; S3 measured it); its
//   tabs are ordinary anchors (found by role and text, or by class for the
//   three gauge tabs), so the panel names no tab of its own. Every id named
//   here is in `FLOOD_ANCHORS` (K3; the page checks at start-up, and
//   adapter.test.ts checks too). The bar is the contracts table's
//   `FLOOD_BAR_ANCHORS`; with no `barTopControls`, the whole bar counts for
//   the bar's top edge. Standing spots are computed by the page from these
//   controls' rectangles in the running simulation (features/actions.ts,
//   `standingSpot`), never hard-coded.
// - `floodSurface`: the optional adapter members, from
//   `@hazbot/sim-host/sims/flooding-model`:
//   - `graphRead`: the Graph tab's chart.js chart, looked up on every read;
//   - `regions`: the gauge markers as regions `gauge-1..3`;
//   - `camera`: the live camera through patch 0001, READ-ONLY (plan 004,
//     amendment 94(d)): it serves projection, and the page refuses `view` and
//     `restoreView` on it;
//   - `scripts`: `scripts.ts`.
//   Never present: graphControl, highlight, predicates, engine.
//
// S3's measurements of A1P7 and A3P4 at 1440x900 are in
// docs/completion/S3.md ("For S9"); S9's in docs/completion/S9.md.

import { FLOOD_BAR_ANCHORS, type SimLayout, type SimScripts } from "@hazbot/contracts";
import { floodCamera, floodGaugeLocator, floodGraphRead } from "@hazbot/sim-host/sims/flooding-model";
import { floodScripts } from "./scripts";

// Contracts' `SimLayout` plus the page surface's optional standing rule
// (features/actions.ts, `SurfaceLayout`; plan 004 amendment 94(c)).
export interface FloodLayout extends SimLayout {
  // Stand so the pointing hand reaches a point on the map (a gauge marker)
  // rather than standing STAND_OFF to its left. Measured need: S9.md.
  readonly reachPoints: true;
}

export const floodLayout: FloodLayout = {
  barControls: Object.keys(FLOOD_BAR_ANCHORS),
  panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null },
  reachPoints: true,
};

export interface FloodSurface {
  readonly graphRead?: unknown;
  readonly regions?: unknown;
  readonly camera?: unknown;
  readonly scripts?: SimScripts;
}

export const floodSurface: FloodSurface = {
  graphRead: floodGraphRead,
  regions: floodGaugeLocator,
  camera: floodCamera,
  scripts: floodScripts,
};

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
//   - `regions`: the gauge markers as regions `gauge-1..3`, then (plan 013,
//     unit N1) the named places on the map: `river-at-gauge-1..3` and the
//     period's points of interest `poi-*` (`floodMapLocator`);
//   - `camera`: the live camera through patch 0001, READ-ONLY (plan 004,
//     amendment 94(d)): it serves projection, and the page refuses `view` and
//     `restoreView` on it;
//   - `scripts`: `scripts.ts`.
//   Never present: graphControl, highlight, predicates, engine.
//
// S3's measurements of A1P7 and A3P4 at 1440x900 are in
// docs/completion/S3.md ("For S9"); S9's in docs/completion/S9.md.

import { FLOOD_BAR_ANCHORS, type SimLayout, type SimScripts } from "@hazbot/contracts";
import { floodCamera, floodGraphRead, floodMapLocator } from "@hazbot/sim-host/sims/flooding-model";
import { floodScripts } from "./scripts";

// Contracts' `SimLayout` plus the page surface's optional standing rule
// (features/actions.ts, `SurfaceLayout`; plan 004 amendment 94(c)).
export interface FloodLayout extends SimLayout {
  // Stand so the pointing hand reaches a point on the map (a gauge marker)
  // rather than standing STAND_OFF to its left. Measured need: S9.md.
  readonly reachPoints: true;
  // Stand so the pointing hand reaches a bar control, Hazbot's body over the
  // bar while it points (plan 004 amendment 97, the owner's ruling of
  // 2026-12-01: "Allow covering for now"). The rule is amendment 95(b)'s,
  // built for Connected Bio. Without it the hand ended 57.9-72.8 px from a
  // bar control (S9.md, "pointAt each bar control").
  readonly reachControls: true;
  // Plan 012, unit FP (owner ruling 17 of 2026-12-04, "4) agreed", option 1 of
  // docs/completion/012-FP-flood-placement.md): for a BAR control, stand above
  // the bar as on wildfire (features/bar-spot.ts), body clear of every bar
  // control, hand above the control rather than at it. It takes precedence
  // over `reachControls` for bar controls; `reachControls` still applies to
  // flood's other controls (its tabs).
  readonly standAboveBar: true;
  // Plan 024, unit CM1 (CM-D9; plan 021's Amendment 4 item 3: "centred, it covers the lower-left of flood's graph
  // panel"): the "Change my mind" table stands in the frame's left half, centred at a quarter of its width, and the
  // whole set-up (sibling, table, sign) is kept left of the frame's middle, where flood's side panel (the graph) begins
  // (the panel is a fixed right half, FLOOD section 5). A constant: the owner may change it (CM-Q4).
  readonly familyTable: { readonly centre: number; readonly right: number };
  // Plan 031, unit T (T2; features/tour-stops.ts `endOnPlay`): the Play/Start control a page tour ends on (tour=1 only;
  // the simulation's scripts are unchanged).
  readonly playControl: string;
}

export const floodLayout: FloodLayout = {
  barControls: Object.keys(FLOOD_BAR_ANCHORS),
  panel: { slides: false, panelAnchor: "side-panel", tabAnchor: null },
  reachPoints: true,
  reachControls: true,
  standAboveBar: true,
  familyTable: { centre: 0.25, right: 0.5 },
  playControl: "start-stop-button",
};

export interface FloodSurface {
  readonly graphRead?: unknown;
  readonly regions?: unknown;
  readonly camera?: unknown;
  readonly scripts?: SimScripts;
}

export const floodSurface: FloodSurface = {
  graphRead: floodGraphRead,
  regions: floodMapLocator,
  camera: floodCamera,
  scripts: floodScripts,
};

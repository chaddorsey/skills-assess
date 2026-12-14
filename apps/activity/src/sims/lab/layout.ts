// The Lab water model's layout and its surface member (plan 016, unit L1; L0 kept the layout in adapter.ts).
//
// - `labLayout`: no bottom bar of wildfire's and flood's kind and no panel: the controls sit under the model view in
//   the shell (docs/sims/lab/INVENTORY.md section 3), as Connected Bio's sit under its spaces. With an empty bar and no
//   panel every anchor is a control to `standingSpot` (features/actions.ts); `reachControls` (plan 004 amendment
//   95(b)) makes Hazbot stand so its hand ends beside the control's edge. Every id named here must be in
//   `LAB_ANCHORS` (K3); there are none.
// - `labSurface`: the optional adapter member L1 adds, from `@hazbot/sim-host/sims/lab`: `regions`, the templates'
//   named places (river and banks on a2p5, farm and pavement on a3p2), projected through the water page's patch grid.
//   Never present: graphRead, graphControl, highlight, camera, predicates, engine (the model has no graph, and its
//   view is a fixed 2D drawing).

import type { SimLayout } from "@hazbot/contracts";
import { labRegionLocator } from "@hazbot/sim-host/sims/lab";

export const labLayout: SimLayout & { readonly reachControls: true; readonly playControl: string } = {
  barControls: [],
  panel: null,
  reachControls: true,
  // Plan 031, unit T (T2; features/tour-stops.ts `endOnPlay`): the Play/Start control a page tour ends on (tour=1 only;
  // the simulation's scripts are unchanged).
  playControl: "start-pause",
};

export interface LabSurface {
  readonly regions?: unknown;
}

export const labSurface: LabSurface = {
  regions: labRegionLocator,
};

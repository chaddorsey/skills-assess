// Flood's layout and the surface capabilities S9 builds: an empty slot made
// by S3 and filled by S9, so that S9 does not edit adapter.ts.
//
// - `floodLayout`: the bar controls and the side panel. Flood's panel does
//   not slide (FLOOD §5, §9); its tabs are found by role and text. Every id
//   named here must be in `FLOOD_ANCHORS` (K3; adapter.test.ts checks).
// - `floodSurface`: the optional adapter members S9 supplies (graph reader,
//   gauge regions, camera, authored scripts). The adapter spreads it, so a
//   member absent here is absent from the adapter (K7).
//
// S3's measurements of A1P7 and A3P4 at 1440x900 are in
// docs/completion/S3.md ("For S9").

import type { SimLayout, SimScripts } from "@hazbot/contracts";

export const floodLayout: SimLayout = { barControls: [], panel: null };

export interface FloodSurface {
  readonly graphRead?: unknown;
  readonly regions?: unknown;
  readonly camera?: unknown;
  readonly scripts?: SimScripts;
}

export const floodSurface: FloodSurface = {};

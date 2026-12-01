// Wildfire's page-surface tables (plan 004, unit S6; AUDIT §1.1,
// `features/actions.ts`): where its controls sit, and which surface
// capabilities it has. `features/actions.ts` reads these through the adapter
// and names no wildfire control itself.
//
// Every anchor id here must be in the adapter's vocabulary and every region
// name in its region names (K3); the page checks at start-up and shows a
// stated error naming the id otherwise (features/actions.ts, surfaceTables).

import type { SimLayout } from "@hazbot/contracts";
import { wildfireRegionLocator } from "@hazbot/sim-host/sims/wildfire-model";

// The layout, with one wildfire-measured addition to contracts' `SimLayout`.
export interface WildfireLayout extends SimLayout {
  // The bar controls whose top edge is the bar's top: Hazbot's feet stay
  // above the highest of them (owner report after M2; commit 43f5c45, "never
  // over Restart"). Five of the seven: Fireline and Helitack are icon buttons
  // in their own widget groups (upstream bottom-bar.scss), and the page has
  // never counted their tops. Kept as measured rather than merged into
  // `barControls`, because merging would move Hazbot's feet on any page where
  // those two stand taller (not measured; see docs/completion/S6.md).
  readonly barTopControls: readonly string[];
}

export const wildfireLayout: WildfireLayout = {
  // The simulation's bottom bar, left to right as `barOverlaps` listed it:
  // Hazbot is kept from standing over any of these.
  barControls: [
    "restart-button",
    "clear-all-button",
    "terrain-button",
    "spark-button",
    "start-button",
    "fireline-button",
    "helitack-button",
  ],
  barTopControls: ["restart-button", "clear-all-button", "terrain-button", "spark-button", "start-button"],
  // The graph panel slides in from the right by its own width, and its tab
  // moves with it (upstream right-panel.scss).
  panel: { slides: true, panelAnchor: "right-panel", tabAnchor: "right-panel-tab" },
};

// The surface capabilities wildfire has (K7: a member present is a capability
// the page uses; absent, the page refuses the actions that need it).
//
// - `graphControl` and `highlight` are supplied by wildfire's own patches,
//   which put a hook on the simulation's window; the bridge reads the hook
//   (packages/sim-host/src/bridge/reach-in.ts), and S7 moves that
//   per-simulation code beside the adapter. The realisers' own words and echo
//   names stay in `realisers/graph.ts` and `realisers/highlight.ts`
//   (docs/completion/S6.md, "Rejected options").
// - `regions` are derived by the bridge from the cell state. `standBeside`
//   names the regions Hazbot stands beside as a whole, rather than at the
//   point it attends to (a burn). Since plan 004 S7 (amendment 91(a)) the
//   member also carries wildfire's region locator (`key`, `locate`,
//   `cellState`: the cell-state reader and FIRE_STATE regions, in
//   packages/sim-host/src/sims/wildfire-model/regions.ts), which the bridge
//   is made with (`createBridge(frame, adapter)`).
export const wildfireSurface = {
  graphControl: { patch: "patches/wildfire-model/0003-graph-hook.patch", hook: "hazbotGraph" },
  highlight: { patch: "patches/wildfire-model/0002-highlight-hook.patch", hook: "hazbotHighlight" },
  regions: { standBeside: ["burned", "burning"], ...wildfireRegionLocator },
} as const;

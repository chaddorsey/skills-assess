// Plan 019, unit A7: flood's gloss table (K7) and its types, moved here VERBATIM from features/glosses.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).

// ---- The table ---------------------------------------------------------------------------------------------------

// One line of a gloss: a W row's one string, one of its parts, or a part chosen by the triggering event's value.
export type GlossLine =
  | { readonly row: string }
  | { readonly row: string; readonly part: number }
  | { readonly row: string; readonly partByValue: { readonly [value: string]: number } }
  | { readonly row: string; readonly allParts: true };

// Plan 019, unit F3: `field` (optional, absent in every flood entry): the event's data must carry this key, and then
// `values` (if given), the line's `partByValue` and an anchor by value read that key's value instead of `value`. Wildfire
// logs one event name for several controls (ZoneUpdated with `moisture`, `vegetation` or `terrain`; WindUpdated with
// `speed` or `angle`), so the key says which control was used.
export type GlossWhen =
  | { readonly event: string; readonly values?: readonly string[]; readonly reason?: string; readonly field?: string }
  | { readonly seenFlooded: true };

export interface GlossSpec {
  readonly id: string;
  readonly lines: readonly GlossLine[];
  // The anchor id, or one per event value (the gauge tabs).
  readonly anchor: string | { readonly [value: string]: string };
  readonly when: GlossWhen;
}

export const FLOOD_GLOSSES: readonly GlossSpec[] = [
  { id: "amount-of-rain", lines: [{ row: "W4-amount-of-rain" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated" } },
  { id: "extreme", lines: [{ row: "W4-extreme" }], anchor: "rain-intensity", when: { event: "RainIntensityUpdated", values: ["Ext"] } },
  { id: "storm-duration", lines: [{ row: "W4-storm-duration" }], anchor: "rain-duration", when: { event: "StormDurationUpdated" } },
  { id: "starting-water-level", lines: [{ row: "W4-starting-water-level" }], anchor: "starting-water-level", when: { event: "StartingWaterLevelUpdated" } },
  { id: "levee", lines: [{ row: "W4-levee-word" }, { row: "W4-levee-tool" }], anchor: "levees-button", when: { event: "AddRemoveLeveeModeEnabled" } },
  // Plan 019, unit W1m: W4-read-graph's words now show in their own place, the key under the graph (the owner's choice
  // b; flood's display mark, sims/flooding-model/marks.ts), so this gloss no longer carries them (was: lines
  // [{ row: "W4-read-graph" }, { row: "W4-flood-size" }], the place 018-W1 used while the key was not built).
  { id: "graph", lines: [{ row: "W4-flood-size" }], anchor: "graph-tab", when: { event: "SimulationStarted" } },
  { id: "graph-end", lines: [{ row: "W4-graph-hover" }], anchor: "graph-tab", when: { event: "SimulationEnded", reason: "ByItself" } },
  {
    id: "gauge",
    lines: [{ row: "W4-river-stage" }, { row: "W4-cross-section", allParts: true }],
    anchor: { gauge1: "gauge-1-tab", gauge2: "gauge-2-tab", gauge3: "gauge-3-tab" },
    when: { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
  },
  { id: "topographic", lines: [{ row: "W4-topographic" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["topo"] } },
  { id: "permeability", lines: [{ row: "W12-permeability" }], anchor: "maps-tab", when: { event: "MapLayerChanged", values: ["permeability"] } },
  {
    id: "map-title",
    lines: [{ row: "W4-map-title", partByValue: { past: 0, present: 1, future: 2 } }, { row: "W4-map-title", part: 3 }],
    anchor: "maps-tab",
    when: { event: "TimePeriodChanged", values: ["past", "present", "future"] },
  },
  { id: "floodplain", lines: [{ row: "W10-floodplain" }], anchor: "side-panel", when: { seenFlooded: true } },
];

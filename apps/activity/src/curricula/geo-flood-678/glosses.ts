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
// Plan 020, unit FR2 (G-3 A, round 3; the F1 sheet docs/pedagogy/review/framing-flood-2026-12-09.md section 10, the
// invitations): `runEnded`, a page's invitation. It falls due at the student's run that ends by itself
// (`SimulationEnded`, reason `ByItself`) on the map `period` (the end's `outcome.activeTimePeriod`), on one of `pages`,
// when the record holds no run (`SimulationStarted` with `activeTimePeriod`) on the map `unlessRunOn` on that page. Once
// per page visit, as every gloss; never during a run (a run has just ended); it ends at the student's next act.
export type GlossWhen =
  | { readonly event: string; readonly values?: readonly string[]; readonly reason?: string; readonly field?: string }
  | { readonly seenFlooded: true }
  | { readonly runEnded: { readonly period: string; readonly unlessRunOn: string; readonly pages: readonly string[] } };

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
  // Plan 020, unit FR2 (G-3 A): the invitations, each an approved W-FR row (FLOOD_FRAMING_WORDS), beside the Maps tab,
  // where the time-period buttons are drawn (since plan 020 PA2). I-a3p4 (CG-03): after a present-map run, the Past
  // line. I-a5p4: a5p4 is retired into a5p5 (plan 020 PA3), so on a5p5, after a future-map run, the Present line.
  { id: "invite-past", lines: [{ row: "W-FR-a3p4-aff-1" }], anchor: "maps-tab", when: { runEnded: { period: "present", unlessRunOn: "past", pages: ["a3p4"] } } },
  { id: "invite-present", lines: [{ row: "W-FR-a5p4-aff-1" }], anchor: "maps-tab", when: { runEnded: { period: "future", unlessRunOn: "present", pages: ["a5p5"] } } },
];

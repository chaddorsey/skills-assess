// Wildfire (`wildfire-model`): its closed lists and its vocabulary object
// (plan 004, unit S7; K3, K4). Types and constant tables only.
//
// The tables keep the names and values they had in `../actions.ts` before
// S7, which re-exports this file, so every existing import of them (the
// engine's included) compiles unchanged. `PredicateName`, `PREDICATE_NEEDS`
// and the predicate implementations stay where they were (`../actions.ts`,
// `apps/activity/src/actions/predicates.ts`); only the list of names moved
// here, so that the vocabulary object can carry it without an import cycle
// between this file and `../actions.ts`.

import type { AnchorLocator, SimVocabulary } from "../sim";

// The interactive's name in the LARA `initInteractive` message, and the page
// title (`apps/activity/index.html` had it before plan 004).
export const WILDFIRE_INTERACTIVE_NAME = "Wildfire";

// Concord's ten anchor test ids, verbatim from
// wildfire-model/src/hazbot/wildfire/anchor-testids.ts at the pin.
// "terrain-button" is the button labelled Setup.
export const ANCHOR_IDS = [
  "restart-button",
  "clear-all-button",
  "terrain-button",
  "spark-button",
  "start-button",
  "fireline-button",
  "helitack-button",
  "terrain-panel-container",
  "terrain-next",
  "terrain-wind",
] as const;

// Controls of the simulation that are NOT among Concord's ten (plan KE3 of
// docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md), kept apart so
// ANCHOR_IDS stays verbatim Concord's list. All three are upstream test ids:
// "right-panel" is the panel holding the graph, "right-panel-tab" the tab
// that opens and closes it (upstream src/components/right-panel*.tsx), and
// "vegetation-key-switch" the bottom bar's Vegetation Key switch (upstream
// src/components/vegetation-key-switch.tsx; found by Unit E1).
export const EXTRA_ANCHOR_IDS = ["right-panel-tab", "right-panel", "vegetation-key-switch"] as const;

// Every anchor Hazbot may attend to: Concord's ten, then the extras. Which
// actions accept which list is decided in `../actions.ts` (ACTION_SPECS).
export const ANY_ANCHOR_IDS = [...ANCHOR_IDS, ...EXTRA_ANCHOR_IDS] as const;

// Named regions the bridge derives from cell state. `zone`, `spark` and `town`
// take an index; `burned` and `burning` take an optional component index
// (components are ordered largest first; omitted means the largest).
export const REGION_NAMES = ["burned", "burning", "zone", "spark", "town"] as const;

// A line on the simulation's own graph (plan KE3): one zone's series.
export const GRAPH_SERIES = ["zone1", "zone2", "zone3"] as const;

// Predicates over the event stream. A hold's `until` and a script's
// `wait for` name one of these; the implementations are registered in
// apps/activity/src/actions/predicates.ts. Release is always decided by code
// reading the stream, never by a model call (R18).
export const PREDICATE_NAMES = [
  "sim.runStarted",
  "sim.runEnded",
  "sim.restarted",
  "sim.sparkPlaced",
  "sim.setupChanged",
  "sim.setupChangedThenRun",
] as const;

// Every wildfire anchor is found by its `data-testid`, which is its id. In
// ANY_ANCHOR_IDS order: the page's list of controls is this table's key order
// (apps/activity/src/features/actions.ts, `surfaceTables`), and that order
// matters (`terrain-panel-container` encloses `terrain-next`).
export const WILDFIRE_ANCHORS = {
  "restart-button": { by: "testId", testId: "restart-button" },
  "clear-all-button": { by: "testId", testId: "clear-all-button" },
  "terrain-button": { by: "testId", testId: "terrain-button" },
  "spark-button": { by: "testId", testId: "spark-button" },
  "start-button": { by: "testId", testId: "start-button" },
  "fireline-button": { by: "testId", testId: "fireline-button" },
  "helitack-button": { by: "testId", testId: "helitack-button" },
  "terrain-panel-container": { by: "testId", testId: "terrain-panel-container" },
  "terrain-next": { by: "testId", testId: "terrain-next" },
  "terrain-wind": { by: "testId", testId: "terrain-wind" },
  "right-panel-tab": { by: "testId", testId: "right-panel-tab" },
  "right-panel": { by: "testId", testId: "right-panel" },
  "vegetation-key-switch": { by: "testId", testId: "vegetation-key-switch" },
} as const satisfies { readonly [id: string]: AnchorLocator };

// Wildfire's vocabulary (K3): what its validator, script parser, schema
// builder and bridge accept. `gateAnchors` are the anchors that may be
// covered, uncovered, held or operated: Concord's ten, as before.
export const WILDFIRE_VOCABULARY = {
  anchors: WILDFIRE_ANCHORS,
  gateAnchors: { ids: ANCHOR_IDS, name: "Concord's ten anchors" },
  regions: REGION_NAMES,
  graphSeries: GRAPH_SERIES,
  predicates: PREDICATE_NAMES,
} as const satisfies SimVocabulary;

// Plan 019, unit M2 (the owner's G2 mark 3c, 2026-12-07): wildfire's student acts (the adapter member `studentActs`),
// moved unchanged from apps/activity/src/features/tour.ts ACT_EVENTS, where it was the one list for every simulation.
// The simulation's events that are the student acting on it (wildfire's, from upstream LOGGED-EVENTS.md). Every press
// is logged as `…Clicked` (a tour counts those without a list); the rest are acts logged under their effect. Not acts:
// the pointer entering or leaving the model, a run ending by itself, the simulation's own engine and coach-mark notices.
export const WILDFIRE_STUDENT_ACTS = [
  "SimulationStarted",
  "SimulationStopped",
  "SimulationRestarted",
  "SimulationReloaded",
  "SparkPlaced",
  "ZoneUpdated",
  "WindUpdated",
  "ZonesCountChanged",
  "TerrainPanelZoneChanged",
  "TerrainPanelSettingsSaved",
  "TerrainPanelClosed",
  "ChartTabShown",
  "ChartTabHidden",
  "GraphDataRangeToggled",
  "SpeedChanged",
  "FireLineAdded",
  "FireLineFirstEndPlaced",
  "FireLineUpdated",
  "FireLineCanceled",
  "Helitack",
  "VegetationKeyShown",
  "VegetationKeyHidden",
  "FullscreenEnabled",
  "FullscreenDisabled",
  "AboutDialogOpened",
  "ShareDialogOpened",
] as const;

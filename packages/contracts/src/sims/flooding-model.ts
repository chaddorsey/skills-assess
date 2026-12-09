// Flood (`flooding-model`, pin 083868b, v2.6.1): its key, its page type and
// ids, and its vocabulary (plan 004, unit S3; K3, K4). Types and constant
// tables only.
//
// The vocabulary tables were empty in S3; S9 filled them (anchors, regions and
// graph series, below). They are literal (`as const`) so that the shared
// unions in `actions.ts` (`AnyAnchorId`, `RegionName`, `GraphSeries`) include
// them (S7, K3).

import type { AnchorLocator, SimPage } from "../sim";

export const FLOOD_KEY = "flooding-model";

// The nine pages of sequence 678 that embed the Flood Explorer, in the
// curriculum's order (docs/sims/flooding-model/CURRICULUM.md §1). An id is
// activity and page, as wildfire's rung ids are.
export const FLOOD_PAGE_IDS = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a4p7", "a5p2", "a5p4", "a5p5"] as const;
export type FloodPageId = (typeof FLOOD_PAGE_IDS)[number];

// Plan 020, unit PA3 (the owner, 2026-12-08, verbatim: "Also agree on the combines and keep separates"; the PA0 audit's
// "Combining pages", docs/completion/020-PA0-path-audit.md section 7; the completion note docs/completion/020-PA3.md):
// two pairs of pages become one page each. THE ONE ALIAS TABLE: a retired page id -> the page that now serves it.
//  - a4p7 -> a4p5: identical parameters; a4p5 survives (the replay's flood fixtures are on a4p5).
//  - a5p4 -> a5p5: one URL (a5p5's, with a5p4's timePeriodButtons=true from PA2) serves both; the map layer is the
//    student's to switch in the Maps tab. a5p5 survives because its URL is the one kept.
// FLOOD_PAGE_IDS above stays the nine ids a flood RECORD may carry (Concord's pages: records written before PA3 name
// a4p7 and a5p4), so every reader that validates a record's page still accepts them; the pages the product SERVES are
// FLOOD_LIVE_PAGE_IDS (pages.json, the curriculum's page order). A reader that keys content by page reads a retired id
// as its survivor (adapter `pages.retired`, the reporting offers, the statement and triad generators).
export const FLOOD_RETIRED_PAGES = { a4p7: "a4p5", a5p4: "a5p5" } as const satisfies Readonly<Partial<Record<FloodPageId, FloodPageId>>>;
export type FloodRetiredPageId = keyof typeof FLOOD_RETIRED_PAGES;
// The seven pages the product serves, in Concord's order (FLOOD_PAGE_IDS without the retired ids).
export const FLOOD_LIVE_PAGE_IDS = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"] as const satisfies readonly Exclude<FloodPageId, FloodRetiredPageId>[];

// One embedding page. `params` are the embed URL's parameters as the
// simulation reads them (`getURLParam` in upstream `src/config.ts`): key and
// value strings, in the URL's order, before the simulation converts a value
// to a boolean, number or array. The rules that produced them are in
// docs/completion/S3.md.
export interface FloodPage extends SimPage {
  readonly id: FloodPageId;
  readonly title: string;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  // The embed's `ref_id` in sequence 678, without "-MwInteractive".
  readonly embedRef: string;
  readonly params: { readonly [key: string]: string };
}

// ---- Vocabulary (plan 004, unit S9; K3) ---------------------------------------

// The controls in flood's bottom bar, left to right (FLOOD §5; S3's
// measurements in docs/completion/S3.md). Each has a test id. `levees-button`
// is drawn only on pages with `maxLevees > 0` (A4P5, A4P7, A5P5). Hazbot
// presses none of them (plan 004, Boundaries).
export const FLOOD_BAR_ANCHORS = {
  "rain-intensity": { by: "testId", testId: "rain-intensity" },
  "rain-duration": { by: "testId", testId: "rain-duration" },
  "starting-water-level": { by: "testId", testId: "starting-water-level" },
  "levees-button": { by: "testId", testId: "levees-button" },
  "reload-button": { by: "testId", testId: "reload-button" },
  "restart-button": { by: "testId", testId: "restart-button" },
  "start-stop-button": { by: "testId", testId: "start-stop-button" },
  "time-slider": { by: "testId", testId: "time-slider" },
} as const satisfies { readonly [id: string]: AnchorLocator };

// Every anchor, in the order the page walks its controls (an enclosing
// container before what it contains):
//  - the side panel, a fixed right half that does not slide (CSS-module class,
//    unhashed: `[name]--[local]--__flooding-v1__`, FLOOD §1);
//  - its tabs. Maps and Graph by role and visible text. The three gauge tabs
//    all read "Gauge" (the number is an SVG icon; S3 measured), so each is
//    found by its own border class instead; the tab panels carry the same
//    class, hence `[role="tab"]`. Gauge tabs exist only on pages whose `tabs`
//    list them (A3P4 and others; not A1P7 or A2P1);
//  - the camera buttons over the top left of the map;
//  - the bottom bar (FLOOD_BAR_ANCHORS).
export const FLOOD_ANCHORS = {
  "side-panel": { by: "css", selector: '[class*="app--sideContainer--"]' },
  "maps-tab": { by: "role", role: "tab", text: "Maps" },
  "graph-tab": { by: "role", role: "tab", text: "Graph" },
  "gauge-1-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge1Border--"]' },
  "gauge-2-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge2Border--"]' },
  "gauge-3-tab": { by: "css", selector: '[role="tab"][class*="side-container--gauge3Border--"]' },
  "zoom-in": { by: "testId", testId: "zoom-in" },
  "zoom-out": { by: "testId", testId: "zoom-out" },
  "reset-camera": { by: "testId", testId: "reset-camera" },
  ...FLOOD_BAR_ANCHORS,
} as const satisfies { readonly [id: string]: AnchorLocator };

// The map's gauge markers, as regions (one each; drawn only when the page has
// that gauge's tab). Located by `packages/sim-host/src/sims/flooding-model/`.
// Plan 013, unit N1 (the owner's answers m1 and m2 of 2026-12-05): then the
// river at each gauge's site (`river-at-gauge-N`, the preset's own
// `riverGauge` point, on every page), then the eleven points of interest drawn
// on the period maps (`poi-<label>`, each id from its pin's own label, measured
// in `docs/completion/013-N0.md`). Located by `places.ts` in that folder.
// Names are appended only; an approved id never changes.
export const FLOOD_REGION_NAMES = [
  "gauge-1", "gauge-2", "gauge-3",
  "river-at-gauge-1", "river-at-gauge-2", "river-at-gauge-3",
  "poi-general-store",
  "poi-brookside-university", "poi-retirement-village", "poi-bend-elementary", "poi-grocery-store", "poi-hospital", "poi-airport",
  "poi-3d-movie-theater", "poi-silver-high-school", "poi-riverdale-mall", "poi-amusement-park",
] as const;

// The Graph tab's one line, "Total Flood Area vs. Time" (FLOOD §5). Its zone
// is its position here, from 1.
export const FLOOD_GRAPH_SERIES = ["flood-area"] as const;

// Plan 019, unit M2 (the owner's G2 mark 3c, 2026-12-07, verbatim "3c=A": "add flood's acts (a setting or tab change,
// the Time slider, placing a levee) to the tour stop list"): flood's student acts (the adapter member `studentActs`).
// Every event of flood's LOGGED-EVENTS.md (docs/sims/flooding-model/INVENTORY.md, "Every event in LOGGED-EVENTS.md",
// 31 events) that the student's act logs, except the presses named `…Clicked` (TopBarReloadButtonClicked,
// SimulationClicked, ZoomInClicked, ZoomOutClicked, CameraResetClicked), which a tour counts without a list. Not acts:
// SimulationMouseEnter and SimulationMouseLeave (the pointer), SimulationEnded (a run ending by itself, or the end
// logged before a Reload or Restart, which have their own events).
//  - Acts before M2 too (the names were in the one common list, wildfire's): SimulationStarted, SimulationStopped,
//    SimulationRestarted, SimulationReloaded, FullscreenEnabled, FullscreenDisabled, ShareDialogOpened, AboutDialogOpened.
//  - Added by M2 (3c): the settings (RainIntensityUpdated, StormDurationUpdated, StartingWaterLevelUpdated, and the Maps
//    tab's settings MapLayerChanged, PlacesLayerShow, PlacesLayerHidden, POILayerShown, POILayerHidden,
//    TimePeriodChanged), the tab change (SidePanelTabChanged), the Time slider (TimeSliderChanged) and the levee tool
//    (LeveeAdded, LeveeRemoved, AddRemoveLeveeModeEnabled, AddRemoveLeveeModeDisabled).
export const FLOOD_STUDENT_ACTS = [
  "SimulationStarted",
  "SimulationStopped",
  "SimulationRestarted",
  "SimulationReloaded",
  "RainIntensityUpdated",
  "StormDurationUpdated",
  "StartingWaterLevelUpdated",
  "MapLayerChanged",
  "PlacesLayerShow",
  "PlacesLayerHidden",
  "POILayerShown",
  "POILayerHidden",
  "TimePeriodChanged",
  "SidePanelTabChanged",
  "TimeSliderChanged",
  "LeveeAdded",
  "LeveeRemoved",
  "AddRemoveLeveeModeEnabled",
  "AddRemoveLeveeModeDisabled",
  "FullscreenEnabled",
  "FullscreenDisabled",
  "ShareDialogOpened",
  "AboutDialogOpened",
] as const;

// Flood's bridge readers (plan 004, unit S9): the graph reader, the gauge
// locator and the read-only camera access its adapter carries
// (`apps/activity/src/sims/flooding-model/layout.ts`) and the bridge uses
// (`../../bridge/index.ts`, `createBridge`). Imported as
// `@hazbot/sim-host/sims/flooding-model` (package.json `exports`).
//
// Nothing here touches `window` or the frame when it is loaded; at call time
// everything goes through `ReachIn` (../../bridge/reach-in.ts).

export { floodGraphRead, readFloodGraph, openTab } from "./graph";
export { floodGaugeLocator, readGaugeMarkers, FLOOD_GAUGE_NAMES, type GaugeMarker } from "./gauges";
// Plan 013, unit N1: the named places (river at each gauge, points of interest)
// and the adapter's region locator (gauge markers, then places).
export { floodMapLocator, floodPlaceLocator, isFloodPlace, FLOOD_PLACE_TABLE, FLOOD_RIVER_NAMES, type FloodPeriod, type PlaceImage, type PlacePin } from "./places";
export { floodCamera, floodControls, FLOOD_CAMERA_LIMITS, FLOOD_CAMERA_READ_ONLY_REASON, type FloodCamera } from "./camera";
// Plan 011, unit F7: the run's time course from the simulation's own datasets (read only).
export { readFloodTimeCourse, readFloodTimeCourseSince, type FloodTimeCourseRead, type FloodTimeCourseRefusal, type FloodTimeCourseSinceRead } from "./time-course";
// Plan 018, unit RR1: the run hook (patch 0002) and the packing of its record.
export {
  floodRunHook,
  packFloodRun,
  unpackFloodRun,
  toFloodModelState,
  toFloodRunRead,
  toFloodRunRecord,
  FLOOD_CELL_VALUES,
  FLOOD_RUN_HOOK_FORMAT,
  type FloodModelState,
  type FloodRunInput,
  type FloodRunRead,
  type FloodRunRecord,
  type FloodRunStart,
  type PackedFloodRunRecord,
} from "./run-hook";

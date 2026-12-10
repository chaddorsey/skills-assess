// The Evolution Readiness bridge readers (plan 022, unit ER3): the state reader over the shell's hook (K10).
// Imported as `@hazbot/sim-host/sims/evolution-readiness` (package.json `exports`). Plan 022, unit ER4 adds the graph
// reader (`graph.ts`, the adapter's `graphRead`) and the region locator (`regions.ts`, the adapter's `regions`).
//
// Nothing here touches `window` or the frame when it is loaded.
export {
  ER_DIGEST_TICKS,
  ER_RUN_HOOK_FORMAT,
  readErState,
  toErDigests,
  toErModelState,
  toErRunCurrent,
  type ErDigests,
  type ErModelState,
  type ErRunCurrent,
  type ErSpeciesCount,
  type ErStateRead,
} from "./read";
// Plan 022, unit ER4: the graph read over the shell's `window.hazbotGraph` (K7, K11) and the named places (K11).
export {
  ER_GRAPH_FORMAT,
  erGraphRead,
  readErGraph,
  readErGraphSnapshot,
  toErGraph,
  type ErGraph,
  type ErGraphAxis,
  type ErGraphBar,
  type ErGraphChart,
  type ErGraphSeries,
  type ErGraphSeriesName,
} from "./graph";
export {
  ER_CELL_PX,
  ER_ENVIRONMENTS,
  ER_ENVIRONMENT_OF,
  envSize,
  envToPage,
  erPlaceRegion,
  erPlaces,
  erRegionLocator,
  erRegions,
  isErIncarnation,
  type ErEnvironmentId,
  type ErPlace,
} from "./regions";
// Plan 025, unit RP6: the run hook (the shell's hazbotRun.record() and hazbotReplay) the adapter carries as `runCapture`.
export {
  ER_RECORD_FORMAT,
  erHashCount,
  erRunHook,
  packErRun,
  toErRunRead,
  toErRunRecord,
  unpackErRun,
  type ErReplayOwnRead,
  type ErRunInput,
  type ErRunRead,
  type ErRunRecord,
  type ErRunStart,
  type PackedErRunRecord,
} from "./run-hook";
// Plan 028, unit GR: the graph control over the shell's `window.hazbotGraph.highlight` and the model's own "Show Graph"
// button (reverses plan 022 K11's "Graph control, highlight: absent").
export { ER_CHART_TOGGLE, ER_GRAPH_ALWAYS_SHOWN, erGraphControl, erGraphHighlight, erGraphHighlighted, erGraphOpen, type ErGraphControl } from "./graph-control";

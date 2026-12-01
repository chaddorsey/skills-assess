// Wildfire behind the simulation adapter (plan 004, unit S1). It wraps the
// existing modules and changes none of them. Later units route consumers
// through it one group at a time (K2): since S4 the live record reads
// `runLifecycle` and the inspector reads `runLifecycle`, `runData` and
// whether `engine` is present; since S6 the page surface reads `layout`,
// `vocabulary`, `graphControl`, `regions`, `highlight`, `predicates`,
// `scripts`, `engine` and `interactiveName` (features/actions.ts,
// features/script.ts, features/engine.ts, main.ts).
//
// Present: pages (the rungs), layout (`layout.ts`, S6), the run lifecycle
// (the existing run tracker, `run-lifecycle.ts`), run data (`run-data.ts`,
// S4), graphControl, regions and highlight (`layout.ts`, S6), predicates
// (built from `predicates.ts`, S6), scripts (`scripts.ts`, S6) and the
// engine. Not yet supplied, though wildfire has them: graphRead and camera,
// whose per-simulation code S7 moves into
// `packages/sim-host/src/sims/wildfire-model/`. Until then no consumer reads
// those two members, so nothing is refused for their absence.
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import {
  ANY_ANCHOR_IDS,
  GRAPH_SERIES,
  REGION_NAMES,
  type AnchorLocator,
  type Rung,
  type SimAdapter,
  type SimParts,
  type SimVocabulary,
} from "@hazbot/contracts";
import { PREDICATES } from "../../actions/predicates";
import { RUNGS, rungQuery } from "../../rungs/rungs";
import { SIM_TITLE } from "../../sim-frame";
import { wildfireLayout, wildfireSurface, type WildfireLayout } from "./layout";
import { wildfireRunData } from "./run-data";
import { wildfireRunLifecycle } from "./run-lifecycle";
import { wildfireScripts } from "./scripts";

export const WILDFIRE_KEY = "wildfire-model";

// Every wildfire anchor is found by its `data-testid`, which is its id
// (`packages/sim-host/src/bridge/anchors.ts`).
const anchors: { readonly [id: string]: AnchorLocator } = Object.fromEntries(
  ANY_ANCHOR_IDS.map((id) => [id, { by: "testId", testId: id } as const]),
);

const vocabulary: SimVocabulary = {
  anchors,
  regions: REGION_NAMES,
  graphSeries: GRAPH_SERIES,
};

// The engine is the existing causal engine, constructed by `features/engine.ts`
// when the page's `engine` parameter names it (`engine=causal`). The adapter
// names it rather than imports it: only `features/engine.ts` may import
// `engine/index` (import-graph test).
export interface WildfireEngine {
  readonly name: "causal";
}

export interface WildfireParts extends SimParts {
  readonly page: Rung;
  readonly layout: WildfireLayout;
  readonly runData: typeof wildfireRunData;
  readonly graphControl: typeof wildfireSurface.graphControl;
  readonly regions: typeof wildfireSurface.regions;
  readonly highlight: typeof wildfireSurface.highlight;
  readonly predicates: typeof PREDICATES;
  readonly engine: WildfireEngine;
}

export const wildfireAdapter: SimAdapter<WildfireParts> = {
  key: WILDFIRE_KEY,
  title: SIM_TITLE,
  // `initInteractive` in `packages/sim-host/src/lara/messages.ts`; also the
  // page's title (main.ts), as `index.html` had it.
  interactiveName: "Wildfire",
  vocabulary,
  pages: { list: RUNGS, query: rungQuery },
  layout: wildfireLayout,
  runLifecycle: wildfireRunLifecycle,
  runData: wildfireRunData,
  graphControl: wildfireSurface.graphControl,
  regions: wildfireSurface.regions,
  highlight: wildfireSurface.highlight,
  predicates: PREDICATES,
  scripts: wildfireScripts,
  engine: { name: "causal" },
};

// Wildfire behind the simulation adapter (plan 004, unit S1). It wraps the
// existing modules and changes none of them. Later units route consumers
// through it one group at a time (K2); since S4 the live record reads
// `runLifecycle` and the inspector reads `runLifecycle`, `runData` and
// whether `engine` is present.
//
// Present: pages (the rungs), layout, the run lifecycle (the existing run
// tracker, `run-lifecycle.ts`), run data (`run-data.ts`, S4), predicates,
// scripts and the engine. Not yet supplied, though wildfire has them:
// graphRead, graphControl, regions, highlight and camera, whose
// per-simulation code S7 moves into `packages/sim-host/src/sims/wildfire-model/`.
// Until then no consumer reads those members, so nothing is refused for their
// absence.
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import {
  ANY_ANCHOR_IDS,
  GRAPH_SERIES,
  REGION_NAMES,
  type AnchorLocator,
  type Rung,
  type SimAdapter,
  type SimLayout,
  type SimParts,
  type SimVocabulary,
} from "@hazbot/contracts";
import { PREDICATES } from "../../actions/predicates";
import { RUNGS, rungQuery } from "../../rungs/rungs";
import { SIM_TITLE } from "../../sim-frame";
import fixtureCross from "../../scripts/fixture-cross.hazbot?raw";
import { wildfireRunData } from "./run-data";
import { wildfireRunLifecycle } from "./run-lifecycle";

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

// A copy of the tables inside `features/actions.ts` (`barOverlaps`'s seven
// controls; the graph panel and its tab in `graphSideAt`, which slides in by
// its own width). Not read by anything yet: S6 extracts the tables into
// `sims/wildfire-model/layout.ts` and makes `features/actions.ts` read them.
const layout: SimLayout = {
  barControls: [
    "restart-button",
    "clear-all-button",
    "terrain-button",
    "spark-button",
    "start-button",
    "fireline-button",
    "helitack-button",
  ],
  panel: { slides: true, panelAnchor: "right-panel", tabAnchor: "right-panel-tab" },
};

// The engine is the existing causal engine, constructed by `features/engine.ts`
// when the page has `engine=causal`. The adapter names it rather than imports
// it: only `features/engine.ts` may import `engine/index` (import-graph test).
export interface WildfireEngine {
  readonly name: "causal";
}

export interface WildfireParts extends SimParts {
  readonly page: Rung;
  readonly layout: SimLayout;
  readonly runData: typeof wildfireRunData;
  readonly predicates: typeof PREDICATES;
  readonly engine: WildfireEngine;
}

export const wildfireAdapter: SimAdapter<WildfireParts> = {
  key: WILDFIRE_KEY,
  title: SIM_TITLE,
  // `initInteractive` in `packages/sim-host/src/lara/messages.ts`.
  interactiveName: "Wildfire",
  vocabulary,
  pages: { list: RUNGS, query: rungQuery },
  layout,
  runLifecycle: wildfireRunLifecycle,
  runData: wildfireRunData,
  predicates: PREDICATES,
  scripts: { "fixture-cross": fixtureCross },
  engine: { name: "causal" },
};

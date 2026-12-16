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
// (built from `predicates.ts`, S6), scripts (`scripts.ts`, S6), the engine,
// and since S7 graphRead and camera (wildfire's readers in
// `packages/sim-host/src/sims/wildfire-model/`; `regions` carries its region
// locator from there too). Since S7 the vocabulary is the contracts' object
// (`packages/contracts/src/sims/wildfire-model.ts`, K3), and the page makes
// the bridge from this adapter (`createBridge(frame, adapter)`, main.ts), the
// dispatcher's validator from its vocabulary (features/actions.ts) and the
// LARA host's `initInteractive` name from `interactiveName`.
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import {
  WILDFIRE_INTERACTIVE_NAME,
  WILDFIRE_STUDENT_ACTS,
  WILDFIRE_VOCABULARY,
  type Rung,
  type SimAdapter,
  type SimParts,
} from "@hazbot/contracts";
import { wildfireCamera, wildfireGraphRead, wildfireRunHook } from "@hazbot/sim-host/sims/wildfire-model";
import { PREDICATES } from "../../actions/predicates";
import { RUNGS, rungQuery } from "../../rungs/rungs";
import { SIM_TITLE } from "../../sim-frame";
import { wildfireLayout, wildfireSurface, type WildfireLayout } from "./layout";
import { wildfireRunData } from "./run-data";
import { wildfireRunLifecycle, wildfireRunPhases } from "./run-lifecycle";
import { wildfireRunRecord } from "./run-record";
import { WILDFIRE_TOUR_CUES, wildfireScripts } from "./scripts";
import { wildfireCurriculum } from "../../curricula/wildfire-830/index";
import { wildfireFacts } from "./facts/index";
import { WILDFIRE_STARTER_VOCABULARY } from "./starter-vocabulary";

export const WILDFIRE_KEY = "wildfire-model";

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
  readonly graphRead: typeof wildfireGraphRead;
  readonly graphControl: typeof wildfireSurface.graphControl;
  readonly regions: typeof wildfireSurface.regions;
  readonly highlight: typeof wildfireSurface.highlight;
  readonly camera: typeof wildfireCamera;
  readonly predicates: typeof PREDICATES;
  readonly engine: WildfireEngine;
  readonly runCapture: typeof wildfireRunHook;
  readonly runRecord: typeof wildfireRunRecord;
  // Plan 019, unit F2b: wildfire's facts member (S8).
  readonly facts: typeof wildfireFacts;
}

export const wildfireAdapter: SimAdapter<WildfireParts> = {
  key: WILDFIRE_KEY,
  title: SIM_TITLE,
  // `initInteractive` (the LARA host, main.ts); also the page's title
  // (main.ts), as `index.html` had it.
  interactiveName: WILDFIRE_INTERACTIVE_NAME,
  vocabulary: WILDFIRE_VOCABULARY,
  pages: { list: RUNGS, query: rungQuery },
  layout: wildfireLayout,
  runLifecycle: wildfireRunLifecycle,
  // Plan 005, V1 (K5): the run's phase and the save window. The picture
  // (K8) is V2's, behind the bridge (`bridge.capture`).
  runPhase: wildfireRunPhases,
  // Plan 005, V7 (K9, K12): patch 0005's run hook, which the bridge reads as
  // `bridge.run` (the live run's record) and uses to drive a replay frame.
  runCapture: wildfireRunHook,
  // Plan 018, RR1: saved runs, the shelf and the replay viewer read only this
  // member (features/run-record.ts); it wraps plan 005's functions unchanged.
  runRecord: wildfireRunRecord,
  runData: wildfireRunData,
  graphRead: wildfireGraphRead,
  graphControl: wildfireSurface.graphControl,
  regions: wildfireSurface.regions,
  highlight: wildfireSurface.highlight,
  camera: wildfireCamera,
  predicates: PREDICATES,
  scripts: wildfireScripts,
  // Plan 019, unit M2: wildfire's student acts (contracts WILDFIRE_STUDENT_ACTS, the list features/tour.ts held for every
  // simulation before M2, unchanged).
  studentActs: WILDFIRE_STUDENT_ACTS,
  // Plan 031, unit S (S4): after two sparks on a2p3, Hazbot rings Start (./scripts.ts WILDFIRE_TOUR_CUES; tour=1 only).
  tourCues: WILDFIRE_TOUR_CUES,
  engine: { name: "causal" },
  // Plan 019, unit A1 (section 3.2, S11): the curriculum this simulation's pages belong to.
  curriculum: wildfireCurriculum,
  // Plan 019, unit F2b (F2's amendment of 2026-12-07): wildfire's facts member (S8; facts/index.ts, OD9 PROVISIONAL),
  // read by the engine's card (features/statement.ts: ask=1, revisit=1). It is not the causal engine's facts
  // (engine/facts). The features that read a facts member on a page no engine poses (the statements=1 card, facts=1,
  // the words box, the situations and the recorded chooser) refuse here by the curriculum's engine
  // (curricula/parts.ts `engineFreeFacts`), not by this member's absence.
  facts: wildfireFacts,
  // Plan 019, unit A6 (section 3.2, S9): the ids a sentence starter can name, wrapping the thinking frame's own lists
  // (contracts FRAME_VARIABLES, FRAME_OUTCOMES, FRAME_DIRECTIONS). Each variable's setting is its own id: the frame's
  // variable ids are the settings the engine's facts read (engine/facts).
  // Plan 020, unit WF7 (docs/completion/020-WF7.md; the starter words sheet's D-3 B, approved by the owner's "build it",
  // plan 020's section "The owner approves building wildfire's starter (WE-4) on the best guesses (2026-12-11,
  // verbatim)"): "wind direction" and "the fire's intensity" are left out (was: the three lists whole). The order is the
  // frame's. The old thinking box (features/thinking.ts) keeps its own lists and is unchanged.
  starterVocabulary: WILDFIRE_STARTER_VOCABULARY,
};

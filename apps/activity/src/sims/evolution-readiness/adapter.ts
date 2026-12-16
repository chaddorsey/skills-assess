// The Evolution Readiness simulations behind the simulation adapter (plan 022, unit ER2; K2, K5, K8).
// One key, 24 pages: each page is one incarnation of the populations model, loaded by our shell
// (`./shell/`, the bundle's index.html) as /sim/evolution-readiness/index.html?model=<id>. The
// student's moves reach the evidence record as the events the shell logs (contracts ER_EVENTS, K8;
// `./shell/log.js`), posted over the iframe-phone endpoint the library opens, through the existing
// LARA host. Hazbot presses nothing in it.
//
// Present (ER2): pages (the 24 incarnations of plan 022 section 1.1, in its order), vocabulary
// (contracts ER_ANCHORS, ER_REGION_NAMES, ER_GRAPH_SERIES), layout (no bar, no panel; the anchors of
// each incarnation, `./layout.ts`).
// Present since ER3 (K11): runLifecycle, runData, runPhase (`./run-lifecycle.ts`, `./run-data.ts`,
// `./run-phase.ts`: a run opens at the first ModelStarted after a load or reset and completes on
// ModelStopped {by: "model"} or ModelReset) and studentActs (contracts ER_STUDENT_ACTS). The seed and
// the state hook are the shell's (`./shell/random.js`, `./shell/run.js`), read in the frame by
// sim-host's `readErState` (`@hazbot/sim-host/sims/evolution-readiness`).
// Present since ER4 (K11): graphRead (the shell's charts through `window.hazbotGraph`) and regions (the
// named places of contracts ER_REGION_NAMES, projected in 2D through the field's canvas), both from
// `@hazbot/sim-host/sims/evolution-readiness` by way of `./layout.ts` (`erSurface`); the layout's
// `reachControls`; and the toolbar's add, remove and tool buttons as anchors (contracts ER_ANCHORS).
// Absent (plan 004 K7: absent, not stubbed), so the page refuses every action that needs one, naming
// it: highlight, camera (never: plan 022 K11); predicates, engine, facts, curriculum,
// starterVocabulary, scripts (the parallel session's, plan 022 section 6). Plan 025, unit RP6 (was: "runCapture,
// runRecord (not in plan 022, K11)." in this Absent list): both are present now, see below.
// Present since plan 025, unit RP6 (K9): runCapture (sim-host's `erRunHook`: the shell's episode record,
// `window.hazbotRun.record()`, and in a replay frame `window.hazbotReplay`) and runRecord (`./run-record.ts`,
// `erRunRecord`, with its replay view `./replay-view.ts`): saved runs, the shelf and the replay viewer.
// Plan 028, unit GR (the owner's D-graph = yes, 2026-12-10; was "graphControl, highlight, camera (never: plan 022 K11;
// so `openGraph` is refused)" in the Absent list above): graphControl is present (`./graph-control.ts`,
// `erGraphControlMember`): openGraph, closeGraph, highlightGraph and clearGraphHighlight act on the shell's charts on
// the pages whose model draws one, and are refused, saying why, on the pages whose model draws none; setGraphRange is
// refused on every page (no range control). The region `highlight` and `camera` stay absent (K11).

import { ER_ANCHORS, ER_GRAPH_SERIES, ER_KEY, ER_PAGE_ORDER, ER_REGION_NAMES, ER_STUDENT_ACTS, type ErPage, type SimAdapter, type SimLayout, type SimParts, type SimVocabulary } from "@hazbot/contracts";
import data from "./pages.json";
import { erLayout, erSurface } from "./layout";
import { erRunLifecycle } from "./run-lifecycle";
import { erRunData } from "./run-data";
import { erRunPhases } from "./run-phase";
// Plan 023, unit EC9 (plan 023 section 6.3, edit 1): the curriculum session's members (curriculum, facts, starterVocabulary, scripts).
import { erCurriculumMembers } from "./curriculum-members";
// Plan 025, unit RP6: the run hook and the saved-runs member.
import { erRunHook } from "@hazbot/sim-host/sims/evolution-readiness";
import { erRunRecord } from "./run-record";
// Plan 028, unit GR: the graph control.
import { erGraphControlMember } from "./graph-control";

export { ER_KEY };

// Cast: TypeScript infers `params.model` as string. adapter.test.ts checks the data against the
// manifest (incarnations.json) and ER_INCARNATION_IDS.
export const ER_PAGES: readonly ErPage[] = data as unknown as readonly ErPage[];

// The shell's query string for a page: `model=<incarnation id>`. No leading "?".
export function erQuery(page: ErPage): string {
  return new URLSearchParams({ model: page.params.model }).toString();
}

const vocabulary: SimVocabulary = {
  anchors: ER_ANCHORS,
  regions: ER_REGION_NAMES,
  graphSeries: ER_GRAPH_SERIES,
};

export interface ErParts extends SimParts {
  readonly page: ErPage;
  readonly layout: SimLayout;
  readonly runData: typeof erRunData;
}

export const erAdapter: SimAdapter<ErParts> = {
  key: ER_KEY,
  // The iframe's title, and the interactive's name in `initInteractive` (the shell does not read it).
  title: "Evolution Readiness simulation",
  interactiveName: "Evolution Readiness",
  vocabulary,
  // Plan 031, unit S (S3; docs/completion/031-S.md): `first`, the page an address that names none opens: the curriculum's
  // first page (contracts ER_PAGE_ORDER[0], a1p3, the page of the opening and of the first tour). Was absent, so such an
  // address (the landing page's Explore link, /?sim=evolution-readiness&defaults=on&users=1) opened the first listed
  // page, plan 022's bare model "five-sunlight-one-plant": no opening, no tour.
  pages: { list: ER_PAGES, query: erQuery, first: ER_PAGE_ORDER[0]! },
  layout: erLayout,
  // Plan 022, unit ER4 (K11): graphRead and regions.
  ...erSurface,
  // Plan 022, unit ER3 (K11): runs from the shell's events, their (empty) setup and how they ended, and the phase.
  runLifecycle: erRunLifecycle,
  runData: erRunData,
  runPhase: erRunPhases,
  // Plan 022, unit ER3: the shell's events that are the student acting on the simulation (contracts ER_STUDENT_ACTS).
  studentActs: ER_STUDENT_ACTS,
  // Plan 025, unit RP6 (K9): saved runs and replay. The run hook is the shell's (`./shell/run.js`, `./shell/record.js`,
  // `./shell/replay.js`; sim-host's `erRunHook`); the member reads its record (`./run-record.ts`).
  runCapture: erRunHook,
  runRecord: erRunRecord,
  // Plan 028, unit GR: Hazbot opens, closes and highlights the graph (reverses plan 022 K11's "absent").
  graphControl: erGraphControlMember,
  // Plan 023, unit EC9 (plan 023 section 6.3, edit 1): after plan 022's members.
  ...erCurriculumMembers,
};

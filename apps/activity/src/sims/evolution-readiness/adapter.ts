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
// Absent (plan 004 K7: absent, not stubbed), so the page refuses every action that needs one, naming
// it: runLifecycle, runData, runPhase, studentActs (ER3); graphRead, regions, reachControls (ER4);
// graphControl, highlight, camera (never: plan 022 K11); predicates, engine, facts, curriculum,
// starterVocabulary, scripts (the parallel session's, plan 022 section 6); runCapture, runRecord
// (not in plan 022, K11).

import { ER_ANCHORS, ER_GRAPH_SERIES, ER_KEY, ER_REGION_NAMES, type ErPage, type SimAdapter, type SimLayout, type SimParts, type SimVocabulary } from "@hazbot/contracts";
import data from "./pages.json";
import { erLayout } from "./layout";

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
}

export const erAdapter: SimAdapter<ErParts> = {
  key: ER_KEY,
  // The iframe's title, and the interactive's name in `initInteractive` (the shell does not read it).
  title: "Evolution Readiness simulation",
  interactiveName: "Evolution Readiness",
  vocabulary,
  pages: { list: ER_PAGES, query: erQuery },
  layout: erLayout,
};

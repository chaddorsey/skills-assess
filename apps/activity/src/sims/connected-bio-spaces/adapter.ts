// Connected Bio behind the simulation adapter (plan 004, unit S12; milestone
// M3b). It loads Connected Bio by key and page, gets the student's moves into
// the evidence record, and gives Hazbot five anchors to look at, ring and
// point at. Hazbot presses nothing in Connected Bio (plan 004, Boundaries).
//
// Present: pages (the 21 embedding pages of sequence 573), vocabulary (five
// anchors, no regions, no graph series), layout (no bar, no panel), scripts.
// Absent (K7: absent, not stubbed), so the page refuses every action that
// needs one, naming it (features/actions.ts, `capabilityRefusals`):
// runLifecycle, runData (Connected Bio has no run in this plan: CBIO §5, K6),
// graphRead, graphControl, regions, highlight, camera, predicates and engine
// (no graph, region or highlight actions and no pedagogy: plan 004, Scope
// boundaries).
//
// The student's moves arrive as LARA `log` messages
// `{action: "<store>.<name>", data: {path, args}}`, posted by patch
// `patches/connected-bio-spaces/0002-log-student-actions.patch` for an
// allow-list of state-tree actions. The allow-list is where noise (chart
// ticks, view heights, hovers, consequences) is dropped, before the page sees
// it (docs/completion/S11.md); the page records every event it receives, as
// for wildfire and flood.
//
// Nothing here realises an action (`actions/import-graph.test.ts`).

import { CBIO_ANCHORS, CBIO_GRAPH_SERIES, CBIO_KEY, CBIO_REGION_NAMES, type CbioPage, type SimAdapter, type SimLayout, type SimParts, type SimVocabulary } from "@hazbot/contracts";
import data from "./pages.json";
import { cbioLayout } from "./layout";
import { cbioScripts } from "./scripts";
import { cbioCurriculum } from "../../curricula/connected-bio-573/index";

export { CBIO_KEY };

// Cast: TypeScript infers the JSON's params as a union of per-page shapes and
// `id` as string. adapter.test.ts checks the data against sequence 573 and
// CURRICULUM.md.
export const CBIO_PAGES: readonly CbioPage[] = data as unknown as readonly CbioPage[];

// The simulation's query string for a page: the whole query is one
// URL-encoded JSON object, which the simulation reads with
// `JSON.parse(decodeURIComponent(location.search.substring(1)))` (upstream
// `src/utilities/url-params.ts`). No leading "?".
export function cbioQuery(page: CbioPage): string {
  return encodeURIComponent(JSON.stringify(page.params));
}

const vocabulary: SimVocabulary = {
  anchors: CBIO_ANCHORS,
  regions: CBIO_REGION_NAMES,
  graphSeries: CBIO_GRAPH_SERIES,
};

export interface CbioParts extends SimParts {
  readonly page: CbioPage;
  readonly layout: SimLayout;
}

export const cbioAdapter: SimAdapter<CbioParts> = {
  key: CBIO_KEY,
  // The iframe's title, and the interactive's name in `initInteractive`: the
  // built page's own title (`<title>Connected Bio</title>` in the bundle's
  // index.html). The simulation does not read the name.
  title: "Connected Bio simulation",
  interactiveName: "Connected Bio",
  vocabulary,
  pages: { list: CBIO_PAGES, query: cbioQuery },
  layout: cbioLayout,
  scripts: cbioScripts,
  // Plan 019, unit A1 (section 3.2, S11): the curriculum this simulation's pages belong to.
  curriculum: cbioCurriculum,
};

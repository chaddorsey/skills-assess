// The Lab water model behind the simulation adapter (plan 016, unit L0,
// option A). It loads the model by key and page, and the student's moves
// reach the evidence record as the events Lab logged (`StartedModel`,
// `StoppedModel`, `ReloadedModel`, `SliderChanged`, `PulldownChanged`,
// `ButtonClicked`), posted by our shell (`./shell/`, the bundle's index.html)
// over the existing LARA host. Hazbot presses nothing in it.
//
// Present: pages (a2p5 and a3p2 of sequence 678), vocabulary (empty at L0),
// layout (no bar, no panel). Absent (plan 004 K7: absent, not stubbed), so the
// page refuses every action that needs one: runLifecycle (unit L1: observation
// spans), runData, graphRead, graphControl, regions, highlight, camera,
// predicates, engine, scripts.

import { LAB_ANCHORS, LAB_GRAPH_SERIES, LAB_KEY, LAB_REGION_NAMES, type LabPage, type SimAdapter, type SimLayout, type SimParts, type SimVocabulary } from "@hazbot/contracts";
import data from "./pages.json";
import { floodCurriculum } from "../../curricula/geo-flood-678/index";

export { LAB_KEY };

// Cast: TypeScript infers `id` as string. adapter.test.ts checks the data.
export const LAB_PAGES: readonly LabPage[] = data as unknown as readonly LabPage[];

// The shell's query string for a page: `interactive=<name>`. No leading "?".
export function labQuery(page: LabPage): string {
  return new URLSearchParams({ interactive: page.params.interactive }).toString();
}

const vocabulary: SimVocabulary = {
  anchors: LAB_ANCHORS,
  regions: LAB_REGION_NAMES,
  graphSeries: LAB_GRAPH_SERIES,
};

// No bottom bar of wildfire's and flood's kind and no panel: the controls sit
// under the model view in the shell (docs/sims/lab/INVENTORY.md section 3).
export const labLayout: SimLayout & { readonly reachControls: true } = {
  barControls: [],
  panel: null,
  reachControls: true,
};

export interface LabParts extends SimParts {
  readonly page: LabPage;
  readonly layout: SimLayout;
}

export const labAdapter: SimAdapter<LabParts> = {
  key: LAB_KEY,
  // The iframe's title, and the interactive's name in `initInteractive`: the
  // curriculum's name for both embeds ("Water Model"). The shell does not read it.
  title: "Water Model simulation",
  interactiveName: "Water Model",
  vocabulary,
  pages: { list: LAB_PAGES, query: labQuery },
  layout: labLayout,
  // Plan 019, unit A1 (section 3.2, S11): the Lab model's two pages belong to flood's curriculum (sequence 678).
  curriculum: floodCurriculum,
};

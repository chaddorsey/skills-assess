// The Lab water model behind the simulation adapter (plan 016, unit L0,
// option A). It loads the model by key and page, and the student's moves
// reach the evidence record as the events Lab logged (`StartedModel`,
// `StoppedModel`, `ReloadedModel`, `SliderChanged`, `PulldownChanged`,
// `ButtonClicked`), posted by our shell (`./shell/`, the bundle's index.html)
// over the existing LARA host. Hazbot presses nothing in it.
//
// Present: pages (a2p5 and a3p2 of sequence 678), layout (no bar, no panel),
// and since plan 016 unit L1 (section 6b.3): the vocabulary (six anchors, five
// regions; contracts `LAB_ANCHORS`, `LAB_REGION_NAMES`), `regions`
// (`layout.ts`, sim-host's Lab region locator), `runLifecycle`, `runData` and
// `runPhase` (observation spans: `run-lifecycle.ts`, `run-data.ts`,
// `run-phase.ts`), and the curriculum's Lab face (`labFace`). Absent (plan 004
// K7: absent, not stubbed), so the page refuses every action that needs one:
// graphRead, graphControl, highlight, camera, predicates, engine.
// Plan 016, unit L7 declares `scripts` (S10: the two page tours, `./scripts.ts`).
// Plan 016, unit L6a declares `runCapture` and `runRecord` (S7). Plan 016, unit L4 declares `facts` (S8, `./facts/`)
// and `starterVocabulary` (S9).

import { FRAME_DIRECTIONS, LAB_ANCHORS, LAB_GRAPH_SERIES, LAB_KEY, LAB_REGION_NAMES, LAB_STUDENT_ACTS, type LabPage, type SimAdapter, type SimLayout, type SimParts, type SimVocabulary, type StarterVocabulary } from "@hazbot/contracts";
import data from "./pages.json";
import { labFace } from "../../curricula/geo-flood-678/lab";
import { labLayout, labSurface } from "./layout";
import { labRunLifecycle } from "./run-lifecycle";
import { labRunData } from "./run-data";
import { labRunPhases } from "./run-phase";
import { labFacts, type LabFactsMember } from "./facts/index";
import { labRunHook } from "@hazbot/sim-host/sims/lab";
import { labRunRecord } from "./run-record";
import { labScripts } from "./scripts";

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

export { labLayout };

export interface LabParts extends SimParts {
  readonly page: LabPage;
  readonly layout: SimLayout;
  readonly runData: typeof labRunData;
  readonly facts: LabFactsMember;
}

// Plan 016, unit L4 (S9; plan 019 OD3's pattern, after plan 019 F1): the ids a sentence starter can name on a Lab page.
// Each variable is tied to the setting id the Lab's run data reads (`StartedModel`'s `template` and `rainProbability`).
// The words are the curriculum's (`labFace.starters`, draft rows W-ST-lab-*, the owner's alone: OL5).
export const LAB_STARTER_VOCABULARY: StarterVocabulary = {
  variables: [
    { id: "starting-water-level", setting: "template" },
    { id: "rain", setting: "rainProbability" },
  ],
  outcomes: ["water-table", "standing-water"],
  directions: FRAME_DIRECTIONS,
};

export const labAdapter: SimAdapter<LabParts> = {
  key: LAB_KEY,
  // The iframe's title, and the interactive's name in `initInteractive`: the
  // curriculum's name for both embeds ("Water Model"). The shell does not read it.
  title: "Water Model simulation",
  interactiveName: "Water Model",
  vocabulary,
  pages: { list: LAB_PAGES, query: labQuery },
  layout: labLayout,
  ...labSurface,
  // Plan 016, unit L1 (S5): observation spans, their setup, and the run's phase (the save window).
  runLifecycle: labRunLifecycle,
  runData: labRunData,
  runPhase: labRunPhases,
  // Plan 016, unit L1 (S11; 6b.2 Addition 1): the flood curriculum's face for the Lab (sequence 678, its two Lab pages).
  // Plan 019 A1 named flood's own curriculum here, which reached none of the Lab's pages.
  curriculum: labFace,
  // Plan 016, unit L4 (S8, S9): the facts member (fold, runOpen, seen-enough, the in-frame state reader) and the
  // starter vocabulary.
  facts: labFacts,
  starterVocabulary: LAB_STARTER_VOCABULARY,
  // Plan 016, unit L6a (S7): saved runs and replay. The run hook is the shell's (`./shell/run.js`, sim-host's
  // `labRunHook`); the member reads its record (`./run-record.ts`, with the replay view `./replay-view.ts`).
  runCapture: labRunHook,
  runRecord: labRunRecord,
  // Plan 016, unit L7 (S10): the page tours `tour-a2p5`, `tour-a3p2` (wordless; played with tour=1; PROPOSED, APPROVED
  // since plan 019 unit M2, the owner's G2 mark 4=A).
  scripts: labScripts,
  // Plan 019, unit M2: the Lab's student acts (contracts LAB_STUDENT_ACTS): Start, Pause, Reset, the slider and the
  // menu stop a tour (before M2 only the follow button did).
  studentActs: LAB_STUDENT_ACTS,
};

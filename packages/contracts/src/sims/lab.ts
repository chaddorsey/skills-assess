// The Lab water model (`lab`: concord-consortium/agentscript-models `water/`,
// pin bf713f1, run inside our shell; plan 016, unit L0, option A): its key,
// its page type and ids, its vocabulary, and the names of the events its
// shell logs. Types and constant tables only.
//
// The vocabulary was empty at L0 (plan 016, L0 "Files": "empty vocabulary to
// start"); plan 016 unit L1 (section 6b.3) adds the anchors L0 located
// (docs/sims/lab/INVENTORY.md section 3) and the regions named from the
// templates' coordinates (INVENTORY.md section 5).

import type { AnchorLocator, SimPage } from "../sim";

export const LAB_KEY = "lab";

// The two curriculum pages of sequence 678 that embed the Lab water model
// (docs/sims/flooding-model/CURRICULUM.md rows A2P5, A3P2).
export const LAB_PAGE_IDS = ["a2p5", "a3p2"] as const;
export type LabPageId = (typeof LAB_PAGE_IDS)[number];

// The interactive definition each page loads (lab-interactives-site
// `src/interactives/water/<name>.json`, carried verbatim in
// `docs/sims/lab/inputs/interactives/` and copied into the bundle).
export const LAB_INTERACTIVES = ["water-table", "water-permeability"] as const;
export type LabInteractiveName = (typeof LAB_INTERACTIVES)[number];

export interface LabPage extends SimPage {
  readonly id: LabPageId;
  readonly title: string;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  // The embed's `ref_id` in sequence 678, without "-MwInteractive".
  readonly embedRef: string;
  readonly params: { readonly interactive: LabInteractiveName };
}

// The events the shell logs, with Lab's names (the Activity Player logs of
// interactives 103720 and 103723 hold these; B4 section 2).
export const LAB_EVENTS = ["StartedModel", "StoppedModel", "ReloadedModel", "SliderChanged", "PulldownChanged", "ButtonClicked"] as const;
export type LabEventName = (typeof LAB_EVENTS)[number];

// Plan 019, unit M2 (the owner's G2 mark 3c, 2026-12-07, for flood; the same gap on the Lab's tours sheet,
// affordance-tours-lab.md general question gen-lab-stop): the Lab's student acts (the adapter member `studentActs`).
// Every event of LAB_EVENTS but the press ButtonClicked (a tour counts every `…Clicked` without a list): Start
// (StartedModel), Pause (StoppedModel), Reset or a Starting Water Level change (ReloadedModel; docs/sims/lab/INVENTORY.md:
// "Reset, or a template change"), the rain slider (SliderChanged) and the menu (PulldownChanged). Before M2 only
// ButtonClicked stopped a Lab tour (none of these names was in the one common list, wildfire's).
export const LAB_STUDENT_ACTS = ["StartedModel", "StoppedModel", "ReloadedModel", "SliderChanged", "PulldownChanged"] as const;

// Plan 016, unit L1: the six anchors, each found by CSS in the shell's
// document (the simulation frame), as Connected Bio's are. Each is an element
// our shell draws (apps/activity/src/sims/lab/shell/shell.js) inside the
// component Lab gave the same id (INVENTORY.md section 3). The table's key
// order is the page's list of controls (features/actions.ts, `surfaceTables`);
// none of the six encloses another (`#model-container` holds only the model's
// frame; the controls sit in `#bottom`).
//
//  - `template-pulldown`: the "Starting Water Level" menu. Page a2p5 only: on
//    a3p2 it is not drawn, so it does not currently exist there.
//  - `rain-slider`: the rain slider's input (not its title and icons).
//  - `reset`, `start-pause`: the two buttons of the `playback` component.
//  - `follow-droplet`: the "Follow water droplet" button (disabled while the
//    model is not running; pointing at it presses nothing).
//  - `model-view`: the box the water page's frame fills.
export const LAB_ANCHORS = {
  "template-pulldown": { by: "css", selector: "#templatePulldown select" },
  "rain-slider": { by: "css", selector: "#rainSlider input" },
  reset: { by: "css", selector: "#playback .reset" },
  "start-pause": { by: "css", selector: "#playback .play-pause" },
  "follow-droplet": { by: "css", selector: "#followRainButton button" },
  "model-view": { by: "css", selector: "#model-container" },
} as const satisfies { readonly [id: string]: AnchorLocator };

// Plan 016, unit L1: the named places of the two templates (INVENTORY.md
// section 5), located by sim-host's Lab region locator
// (packages/sim-host/src/sims/lab/regions.ts), which holds their coordinates.
// a2p5 (the water-table templates): `river` (the valley, x -60 to 80),
// `left-bank`, `right-bank`. a3p2 (the permeability template): `farm` (x -167
// to 3), `pavement` (x 4 to 153). A region of the other page's template does
// not currently exist.
export const LAB_REGION_NAMES = ["river", "left-bank", "right-bank", "farm", "pavement"] as const;
export const LAB_GRAPH_SERIES: readonly string[] = [];

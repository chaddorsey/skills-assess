// The Lab water model (`lab`: concord-consortium/agentscript-models `water/`,
// pin bf713f1, run inside our shell; plan 016, unit L0, option A): its key,
// its page type and ids, its vocabulary, and the names of the events its
// shell logs. Types and constant tables only.
//
// The vocabulary is empty at L0 (plan 016, L0 "Files": "empty vocabulary to
// start"); unit L1 adds the anchors L0 located (docs/sims/lab/INVENTORY.md
// section 3). With no anchors, every pointing action on a Lab page is refused
// as an unknown target.

import type { AnchorLocator, SimPage } from "../sim";

export const LAB_KEY = "lab";

// The two curriculum pages of sequence 678 that embed the Lab water model
// (docs/sims/flooding-model/CURRICULUM.md rows A2P5, A3P2).
export const LAB_PAGE_IDS = ["a2p5", "a3p2"] as const;
export type LabPageId = (typeof LAB_PAGE_IDS)[number];

// The interactive definition each page loads (lab-interactives-site
// `src/interactives/water/<name>.json`, carried verbatim in the shell).
export const LAB_INTERACTIVES = ["water-table", "water-permeability"] as const;
export type LabInteractiveName = (typeof LAB_INTERACTIVES)[number];

export interface LabPage extends SimPage {
  readonly id: LabPageId;
  readonly title: string;
  readonly sourceActivity: number;
  readonly sourcePage: number;
  // The embed's `ref_id` in sequence 678, without "-MwInteractive".
  readonly embedRef: string;
  // The URL the curriculum embeds (Concord's Lab host); not fetched.
  readonly curriculumUrl: string;
  readonly params: { readonly interactive: LabInteractiveName };
}

// The events the shell logs, with Lab's names (the Activity Player logs of
// interactives 103720 and 103723 hold these; B4 section 2).
export const LAB_EVENTS = ["StartedModel", "StoppedModel", "ReloadedModel", "SliderChanged", "PulldownChanged", "ButtonClicked"] as const;
export type LabEventName = (typeof LAB_EVENTS)[number];

export const LAB_ANCHORS = {} as const satisfies { readonly [id: string]: AnchorLocator };
export const LAB_REGION_NAMES: readonly string[] = [];
export const LAB_GRAPH_SERIES: readonly string[] = [];

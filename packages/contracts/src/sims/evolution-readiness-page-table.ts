// Evolution Readiness's page table: one row per curriculum page (21), PROVISIONAL. Plan 023, unit EC2
// (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md, section 2.1 and decisions D1, D7, D11).
// Types and const data only (the package exports no function).
//
// Plan 028 RN: the ids, the activity titles and the page titles are now the real curriculum's; `provisional` and
// `confidence` still describe the activity -> model mapping as plan 023 guessed it, and were not re-judged here.
// PROVISIONAL (plan 023 D11): no Concord export of the curriculum is on this machine. The sequence is reconstructed
// from Horwitz et al. (2013), "Teaching 'Evolution readiness' to fourth graders" (the ten activities, in its order)
// and the pinned models' own index (`interactives/index.jade` at pin 867018e: the order of the models within an
// activity). Which model each activity embeds is INFERRED (plan 023 section 1.2, best guesses BG1 to BG4). A later
// export is reconciled by `node scripts/er-curriculum-reconcile.mjs` (D12): a `moved` page changes one row here and
// the `pages` of the statements that name it; ids are not renumbered.
//
// - `id`: `a<activity>p<page>`, the REAL Concord page number (plan 028 RN renamed the provisional ids; the mapping is in
//   docs/sims/evolution-readiness/PAGE-IDS.json). A model may stand on two pages (three-sunlight on a2p7 and a3p2,
//   super-model-foxes-open on a10p8 and a10p9).
// - `incarnation`: the model the page embeds, one of contracts `ER_INCARNATION_IDS` (the page's `params.model`).
// - `investigation`: `i1` to `i4` (the four central questions, section 2.1), or `open` (the curriculum's last
//   activity, "Experiment with Ecosystems": the two open models, where the student writes or chooses the question).
// - `confidence`: of the activity -> model mapping, as section 1.2's table gives it.
// - The three incarnations outside the fourth-grade sequence (`dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown`)
//   have no curriculum page (BG4); they stay plan 022's simulation pages.
//
// Plan 022 owns apps/activity/src/sims/evolution-readiness/pages.json; these rows are appended there only by plan 023
// unit EC9 (section 6.3). Until then nothing reads this table at run time.

import type { ErIncarnationId } from "./evolution-readiness";

// The ten activities of the 2013 paper, in its order (the paper's titles).
export const ER_ACTIVITY_TITLES = {
  1: "Evolution: Variation in Plants",
  2: "Evolution: Changes over Generations",
  3: "Evolution: Plant Adaptations",
  4: "Evolution: Changes in the Environment",
  5: "Evolution: Variation and Inheritance",
  6: "Evolution: A Virtual Ecosystem",
  7: "Evolution: Variations and Adaptations",
  8: "Evolution: Natural Selection",
  9: "Evolution: Predators and Prey",
  10: "Evolution: Experiment with Ecosystems",
} as const;
export type ErActivityNumber = keyof typeof ER_ACTIVITY_TITLES;

// The four investigations (one central question each) and the open pages. The questions' words are authored in
// docs/pedagogy/store/authored/questions-evo.json (PROPOSED), not here.
export const ER_INVESTIGATION_IDS = ["i1", "i2", "i3", "i4"] as const;
export type ErInvestigationId = (typeof ER_INVESTIGATION_IDS)[number];
export type ErPageInvestigation = ErInvestigationId | "open";
export const ER_INVESTIGATION_TITLES: { readonly [I in ErPageInvestigation]: string } = {
  i1: "Right plant, right place",
  i2: "Parents and young",
  i3: "Eat and be eaten",
  i4: "When a place changes",
  open: "Open exploration",
};

export interface ErPageRow {
  readonly id: string;
  readonly incarnation: ErIncarnationId;
  readonly sourceActivity: ErActivityNumber;
  readonly activityTitle: (typeof ER_ACTIVITY_TITLES)[ErActivityNumber];
  // The real Concord page title (plan 028 RN; docs/sims/evolution-readiness/REAL-PAGES.json).
  readonly pageTitle: string;
  readonly investigation: ErPageInvestigation;
  readonly provisional: true;
  readonly confidence: "high" | "medium";
}

export const ER_PAGE_TABLE = [
  { id: "a1p3", incarnation: "five-sunlight-one-plant", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Growing healthy plants", investigation: "i1", provisional: true, confidence: "high" },
  { id: "a1p4", incarnation: "five-sunlight-three-plants-graph", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Flower box challenge", investigation: "i1", provisional: true, confidence: "high" },
  { id: "a2p2", incarnation: "field-three-plants-breed-true", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Growing seeds in a field", investigation: "i2", provisional: true, confidence: "high" },
  { id: "a2p7", incarnation: "three-sunlight", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Variations: Mystery plants", investigation: "i2", provisional: true, confidence: "high" },
  { id: "a3p2", incarnation: "three-sunlight", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "The Virtual Greenhouse", investigation: "i2", provisional: true, confidence: "high" }, // copied from a2p7 by plan 028 RN; needs its own content
  { id: "a3p5", incarnation: "field-one-plant-variation", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "Variation Experiment: Can offspring survive in different environments?", investigation: "i2", provisional: true, confidence: "medium" },
  { id: "a4p2", incarnation: "field-one-plant-one-sunlight", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Virtual Field: Same level of sunlight", investigation: "i2", provisional: true, confidence: "medium" },
  { id: "a4p3", incarnation: "mountain-sunlight-variation", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Experiment: Mountain range", investigation: "i4", provisional: true, confidence: "high" },
  { id: "a5p2", incarnation: "five-water-three-plants", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Greenhouse: Experiment", investigation: "i1", provisional: true, confidence: "high" },
  { id: "a5p4", incarnation: "field-water-one-plant-variation", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Field: Research challenge", investigation: "i2", provisional: true, confidence: "high" },
  { id: "a6p2", incarnation: "rabbit-controllable", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Feeding your rabbit", investigation: "i3", provisional: true, confidence: "high" },
  { id: "a6p4", incarnation: "rabbit-controllable-multi", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Competition for resources", investigation: "i3", provisional: true, confidence: "high" },
  { id: "a7p3", incarnation: "grass-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Rainfall and plant growth", investigation: "i3", provisional: true, confidence: "high" },
  { id: "a7p5", incarnation: "grass-rabbits-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Feeding rabbits", investigation: "i3", provisional: true, confidence: "high" },
  { id: "a8p4", incarnation: "dam-plants-rabbits", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Building a dam", investigation: "i4", provisional: true, confidence: "high" },
  { id: "a8p6", incarnation: "dam-plants-rabbits-reverse", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Removing the dam", investigation: "i4", provisional: true, confidence: "high" },
  { id: "a9p4", incarnation: "hawk-controllable", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting for prey", investigation: "i3", provisional: true, confidence: "high" },
  { id: "a9p5", incarnation: "hawk-rabbit-evolution", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting in a changing environment", investigation: "i4", provisional: true, confidence: "high" },
  { id: "a10p5", incarnation: "super-model-no-foxes", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The missing grass experiment", investigation: "open", provisional: true, confidence: "high" },
  { id: "a10p8", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The fox experiment", investigation: "open", provisional: true, confidence: "high" },
  { id: "a10p9", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "Your own experiment", investigation: "open", provisional: true, confidence: "high" }, // copied from a10p8 by plan 028 RN; needs its own content
] as const satisfies readonly ErPageRow[];

export type ErCurriculumPageId = (typeof ER_PAGE_TABLE)[number]["id"];

// The 21 curriculum page ids, in the table's order (the paper's order of activities, then the ordinal).
export const ER_CURRICULUM_PAGE_IDS: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.map((r) => r.id);

// K12, "Next page": the paper's order, the two open pages left out (flood's rule: an open page stands alone, reached by
// a link; plan 021 OX-D11). Plan 023 section 2.1.
export const ER_PAGE_ORDER: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.filter((r) => r.investigation !== "open").map((r) => r.id);

// The open pages (the curriculum's `questions.open`; plan 023 D7: no `openPages` member).
export const ER_OPEN_PAGE_IDS: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.filter((r) => r.investigation === "open").map((r) => r.id);

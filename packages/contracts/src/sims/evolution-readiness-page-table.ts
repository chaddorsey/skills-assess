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
// - `open`: plan 028 SQ (docs/completion/028-SQ.md; was `investigation`, one of plan 023's four invented
//   "investigations" i1 to i4 or "open"). The central question of a page is its real activity's (`a<sourceActivity>`,
//   docs/pedagogy/store/authored/questions-evo.json), except on an open page, where the student writes a question or
//   chooses one: a10p9 "Your own experiment", the real free play page. a10p5 and (plan 028 AP, the orchestrator's
//   structure call; was open) a10p8 "The fox experiment", whose real page sets a fixed challenge, carry activity 10's
//   own question.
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

// Plan 028 SQ: the activity key of a page (`a<sourceActivity>`), the key of its central question
// (docs/pedagogy/store/authored/questions-evo.json; evidence/question.ts accepts a<n>). Was: ER_INVESTIGATION_IDS
// ["i1","i2","i3","i4"], ER_INVESTIGATION_TITLES and the types ErInvestigationId, ErPageInvestigation (plan 023's four
// invented investigations, withdrawn by the owner's ruling of 2026-12-10, plan 028 section 8a point 2).
export const ER_ACTIVITY_IDS = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "a10"] as const;
export type ErActivityId = (typeof ER_ACTIVITY_IDS)[number];

export interface ErPageRow {
  readonly id: string;
  readonly incarnation: ErIncarnationId;
  readonly sourceActivity: ErActivityNumber;
  readonly activityTitle: (typeof ER_ACTIVITY_TITLES)[ErActivityNumber];
  // The real Concord page title (plan 028 RN; docs/sims/evolution-readiness/REAL-PAGES.json).
  readonly pageTitle: string;
  // Plan 028 SQ (was `investigation`): an open page has no fixed question (see the header).
  readonly open: boolean;
  readonly provisional: true;
  readonly confidence: "high" | "medium";
}

export const ER_PAGE_TABLE = [
  { id: "a1p3", incarnation: "five-sunlight-one-plant", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Growing healthy plants", open: false, provisional: true, confidence: "high" },
  { id: "a1p4", incarnation: "five-sunlight-three-plants-graph", sourceActivity: 1, activityTitle: "Evolution: Variation in Plants", pageTitle: "Flower box challenge", open: false, provisional: true, confidence: "high" },
  { id: "a2p2", incarnation: "field-three-plants-breed-true", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Growing seeds in a field", open: false, provisional: true, confidence: "high" },
  { id: "a2p7", incarnation: "three-sunlight", sourceActivity: 2, activityTitle: "Evolution: Changes over Generations", pageTitle: "Variations: Mystery plants", open: false, provisional: true, confidence: "high" },
  { id: "a3p2", incarnation: "three-sunlight", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "The Virtual Greenhouse", open: false, provisional: true, confidence: "high" }, // copied from a2p7 by plan 028 RN; its own page records since plan 028 SQ (docs/completion/028-SQ.md, part 6)
  { id: "a3p5", incarnation: "field-one-plant-variation", sourceActivity: 3, activityTitle: "Evolution: Plant Adaptations", pageTitle: "Variation Experiment: Can offspring survive in different environments?", open: false, provisional: true, confidence: "medium" },
  { id: "a4p2", incarnation: "field-one-plant-one-sunlight", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Virtual Field: Same level of sunlight", open: false, provisional: true, confidence: "medium" },
  { id: "a4p3", incarnation: "mountain-sunlight-variation", sourceActivity: 4, activityTitle: "Evolution: Changes in the Environment", pageTitle: "Experiment: Mountain range", open: false, provisional: true, confidence: "high" },
  { id: "a5p2", incarnation: "five-water-three-plants", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Greenhouse: Experiment", open: false, provisional: true, confidence: "high" },
  { id: "a5p4", incarnation: "field-water-one-plant-variation", sourceActivity: 5, activityTitle: "Evolution: Variation and Inheritance", pageTitle: "The Virtual Field: Research challenge", open: false, provisional: true, confidence: "high" },
  { id: "a6p2", incarnation: "rabbit-controllable", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Feeding your rabbit", open: false, provisional: true, confidence: "high" },
  { id: "a6p4", incarnation: "rabbit-controllable-multi", sourceActivity: 6, activityTitle: "Evolution: A Virtual Ecosystem", pageTitle: "Competition for resources", open: false, provisional: true, confidence: "high" },
  { id: "a7p3", incarnation: "grass-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Rainfall and plant growth", open: false, provisional: true, confidence: "high" },
  { id: "a7p5", incarnation: "grass-rabbits-variation", sourceActivity: 7, activityTitle: "Evolution: Variations and Adaptations", pageTitle: "Experiment: Feeding rabbits", open: false, provisional: true, confidence: "high" },
  { id: "a8p4", incarnation: "dam-plants-rabbits", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Building a dam", open: false, provisional: true, confidence: "high" },
  { id: "a8p6", incarnation: "dam-plants-rabbits-reverse", sourceActivity: 8, activityTitle: "Evolution: Natural Selection", pageTitle: "Experiment: Removing the dam", open: false, provisional: true, confidence: "high" },
  { id: "a9p4", incarnation: "hawk-controllable", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting for prey", open: false, provisional: true, confidence: "high" },
  { id: "a9p5", incarnation: "hawk-rabbit-evolution", sourceActivity: 9, activityTitle: "Evolution: Predators and Prey", pageTitle: "Hunting in a changing environment", open: false, provisional: true, confidence: "high" },
  { id: "a10p5", incarnation: "super-model-no-foxes", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The missing grass experiment", open: false, provisional: true, confidence: "high" },
  // Plan 028, unit AP (the orchestrator's structure call under the owner's delegation of plan 028 section 8e; was
  // `open: true`): the real page A10P8 sets a fixed challenge ("Your challenge: Determine if both hawks and foxes can
  // survive in the field together.", docs/pedagogy/evolution-readiness/PAGES.md), so it is an ORDERED page carrying
  // CQ-E-a10; only a10p9 "Your own experiment" is open.
  { id: "a10p8", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "The fox experiment", open: false, provisional: true, confidence: "high" },
  { id: "a10p9", incarnation: "super-model-foxes-open", sourceActivity: 10, activityTitle: "Evolution: Experiment with Ecosystems", pageTitle: "Your own experiment", open: true, provisional: true, confidence: "high" }, // copied from a10p8 by plan 028 RN; its own page records since plan 028 SQ (docs/completion/028-SQ.md, part 6)
] as const satisfies readonly ErPageRow[];

export type ErCurriculumPageId = (typeof ER_PAGE_TABLE)[number]["id"];

// The 21 curriculum page ids, in the table's order (the paper's order of activities, then the ordinal).
export const ER_CURRICULUM_PAGE_IDS: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.map((r) => r.id);

// K12, "Next page": the paper's order, the open page left out (plan 028 AP: a10p9; plan 028 SQ: a10p8, a10p9; was a10p5 too) (flood's rule: an open page stands alone, reached by
// a link; plan 021 OX-D11). Plan 023 section 2.1.
export const ER_PAGE_ORDER: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.filter((r) => !r.open).map((r) => r.id);

// The open pages (the curriculum's `questions.open`; plan 023 D7: no `openPages` member).
export const ER_OPEN_PAGE_IDS: readonly ErCurriculumPageId[] = ER_PAGE_TABLE.filter((r) => r.open).map((r) => r.id);

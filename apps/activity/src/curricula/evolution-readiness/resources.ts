// Plan 028, unit RC (docs/plans/2026-12-10-028-feat-evolution-readiness-parity-plan.md, section 8 point 6;
// docs/completion/028-RC.md): the Evolution Readiness resource table (K8), on the same mechanism as flood's and
// wildfire's (features/resources.ts; types ../resource-types.ts). PROPOSED, NOT APPROVED: the member is in the
// curriculum's `drafts` (./index.ts ER_DRAFT_MEMBERS), and every card and note line is a DRAFT row of the curriculum's
// wording table (EVO_SCAFFOLD_WORDS, generated from docs/pedagogy/store/authored/scaffold-wording-evo.json, sections W5
// and W6), so with resources=1 alone nothing renders; only resources=1 with drafts=1 shows the cards, marked [draft].
//
// The cards are cut from the real Concord reading pages (docs/pedagogy/evolution-readiness/PAGES.md; a card's comment
// names its real page `A<activity>P<page>`, which is NOT our page id) and placed on our pages by
// docs/sims/evolution-readiness/RECONCILE.md. Plan 028 INT2: our page ids are now the real page numbers
// (scripts/er-028-rename-pages.mjs; docs/sims/evolution-readiness/PAGE-IDS.json), so a card's real page and its
// trigger pages are in one numbering; triggers on the two dropped pages (provisional a1p2, provisional a4p2) were
// removed, the cards still showing on their surviving pages.
//
// Triggers need no facts member: the first run that ends (a Reset or the model's own stop; ../../sims/evolution-
// readiness/run-lifecycle.ts) on one of the card's pages, or a Wonder on a statement the card speaks to. A card falls
// due only between runs (features/resources.ts holds an offer while a run is open), once per student.
//
// Pictures: none. Every real picture is on the Concord Evolution Readiness site with no licence stated, and some are stock photos; plan 022
// K12 forbids copying them. Each card's `pictures` entry names an openly licensed picture that would suit, for the
// owner; nothing was fetched and no `media` is listed, so pictures=1 changes nothing here.
//
// The note's `tray` is left out, so the surface's `data-tray` reads "flood", the name index.html lays the tray column
// out by (resource-types.ts: absent means "flood"). A tray named for this curriculum would need one more selector in
// apps/activity/index.html (shared code this unit does not edit).
//
// Data only: imports nothing but the common resource types (sims/ may import the curricula).
import type { PictureNote, ResourceOffer } from "../resource-types";

const suggested = (what: string): PictureNote => ({ ref: `suggested, not held: ${what}`, licence: "none chosen; nothing fetched", established: false });
const TEXT_ONLY = "no picture is held: the real pages' pictures carry no stated licence and none is copied (plan 022 K12); the row names one that would suit";
const WONDER = ["wonder"] as const;

export const ER_RESOURCES: readonly ResourceOffer[] = [
  {
    kind: "card",
    id: "shade-and-sun",
    titleRow: "W5-evo-shade-and-sun-title",
    textRows: ["W5-evo-shade-and-sun-1", "W5-evo-shade-and-sun-2"],
    // Real page A1P2. R1P2 comes just before R1P3, which is our a1p3; the page after it with a model is our a1p4 (the dropped provisional a1p2 had no real page).
    pictures: [suggested("An openly licensed photo of a hosta in shade beside one of artemisia in sun (for example from Wikimedia Commons, CC BY or CC BY-SA, credit kept). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a1p3", "a1p4"] } }, { answer: { statements: ["ST-E-006", "ST-E-007"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "passed-down",
    titleRow: "W5-evo-passed-down-title",
    textRows: ["W5-evo-passed-down-1", "W5-evo-passed-down-2"],
    // Real page A2P4. R2P4 follows R2P2, which is our a2p2 (same model, field-three-plants-breed-true).
    pictures: [suggested("An openly licensed photo of a parent plant beside its seedlings, the same leaf shape on both. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a2p2"] } }, { answer: { statements: ["ST-E-012"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "puppies",
    titleRow: "W5-evo-puppies-title",
    textRows: ["W5-evo-puppies-1", "W5-evo-puppies-2"],
    // Real page A2P5. R2P5 comes just before R2P7, which is our a2p7 (three-sunlight).
    pictures: [suggested("An openly licensed photo of one litter of puppies of different colours (the real page shows one; its file has no stated licence). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a2p7"] } }, { answer: { statements: ["ST-E-015"], responses: WONDER } }],
    contradicts: [{ statement: "ST-E-015", response: "agree" }],
  },
  {
    kind: "card",
    id: "red-lettuce",
    titleRow: "W5-evo-red-lettuce-title",
    textRows: ["W5-evo-red-lettuce-1", "W5-evo-red-lettuce-2"],
    // Real page A2P6. R2P6 comes just before R2P7, which is our a2p7. Big idea 7, bullet 3 (people choosing which plants have young); no model shows it.
    pictures: [suggested("An openly licensed photo of red leaf lettuce beside green lettuce. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a2p7"] } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "cactus-flytrap",
    titleRow: "W5-evo-cactus-flytrap-title",
    textRows: ["W5-evo-cactus-flytrap-1", "W5-evo-cactus-flytrap-2"],
    // Real page A3P3. R3P3 sits between R3P2 (the second use of three-sunlight, which we have no page for) and R3P5, which is our a3p5 (field-one-plant-variation).
    pictures: [suggested("Openly licensed photos of a cactus and of a Venus flytrap (Wikimedia Commons has both under CC licences). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a3p5"] } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "deep-wide-roots",
    titleRow: "W5-evo-deep-wide-roots-title",
    textRows: ["W5-evo-deep-wide-roots-1", "W5-evo-deep-wide-roots-2"],
    // Real page A5P3. R5P3 sits between R5P2 (our a5p2, five-water-three-plants) and R5P4 (our a5p4, field-water-one-plant-variation).
    pictures: [suggested("An openly licensed drawing or photo of a desert plant's long taproot beside a wetland plant's shallow spreading roots. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a5p2", "a5p4"] } }, { answer: { statements: ["ST-E-027"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "darwins-finches",
    titleRow: "W5-evo-darwins-finches-title",
    textRows: ["W5-evo-darwins-finches-1", "W5-evo-darwins-finches-2"],
    // Real page A3P6. R3P6 follows R3P5, which is our a3p5.
    pictures: [suggested("The finch heads from Darwin's Journal of Researches (1845), public domain by age (Wikimedia Commons). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a3p5"] } }, { answer: { statements: ["ST-E-020"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "slow-and-fast",
    titleRow: "W5-evo-slow-and-fast-title",
    textRows: ["W5-evo-slow-and-fast-1", "W5-evo-slow-and-fast-2"],
    // Real page A4P1. R4P1 opens "Changes in the Environment": its next pages are R4P2 (our a4p2, moved there by RECONCILE.md) and R4P3 (our a4p3, the mountains); the dropped provisional a4p2 was the mountains again with a chart.
    pictures: [suggested("An openly licensed photo of a desert or a mountain range, and one of a river in flood. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a4p2", "a4p3"] } }, { answer: { statements: ["ST-E-021"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "dinosaurs",
    titleRow: "W5-evo-dinosaurs-title",
    textRows: ["W5-evo-dinosaurs-1", "W5-evo-dinosaurs-2"],
    // Real page A4P9. R4P9 closes the activity whose model page R4P3 is our a4p3; it is the real case of a place changing too fast.
    pictures: [suggested("A public-domain painting of the meteor impact (NASA has published such artwork). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a4p3"] } }, { answer: { statements: ["ST-E-021"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "elephants-manatees",
    titleRow: "W5-evo-elephants-manatees-title",
    textRows: ["W5-evo-elephants-manatees-1", "W5-evo-elephants-manatees-2"],
    // Real page A4P8. R4P7 and R4P8 follow R4P3 (our a4p3): after the mountains split the field, the real unit names the middle plant as the common ancestor of two new plants, then gives elephants and manatees.
    pictures: [suggested("Openly licensed photos of an elephant's foot and a manatee's flipper with its nails (the real page pairs them). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a4p3"] } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "living-nonliving",
    titleRow: "W5-evo-living-nonliving-title",
    textRows: ["W5-evo-living-nonliving-1", "W5-evo-living-nonliving-2"],
    // Real page A7P1. R6P7 follows R6P4 (our a6p4); R7P1 opens the activity whose model page R7P3 is our a7p3 (the rain levels).
    pictures: [suggested("An openly licensed photo of animals at a waterhole (the real page shows one), so living and nonliving parts can be pointed to. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a6p4", "a7p3"] } }, { answer: { statements: ["ST-E-033"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "why-dams",
    titleRow: "W5-evo-why-dams-title",
    textRows: ["W5-evo-why-dams-1", "W5-evo-why-dams-2"],
    // Real page A8P4. R8P4 is our a8p4 (dam-plants-rabbits) and R8P6 our a8p6 (dam-plants-rabbits-reverse). The lesson plan adds that dams are not bad in themselves.
    pictures: [suggested("A public-domain photo of a hydroelectric dam (United States government photos, such as the Bureau of Reclamation's, are public domain). Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a8p4", "a8p6"] } }, { answer: { statements: ["ST-E-039"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "food-energy",
    titleRow: "W5-evo-food-energy-title",
    textRows: ["W5-evo-food-energy-1", "W5-evo-food-energy-2", "W5-evo-food-energy-3"],
    // Real page A9P2. R9P2 comes before R9P4 (our a9p4); the food chain is the frame of every later page (R9P5 our a9p5, R10P5 our a10p5, R10P8 our a10p8).
    pictures: [suggested("A plain sun, grass, rabbit, hawk chain drawn in our own flat style from our models' art (no outside picture needed), or openly licensed photos of each. Not fetched.")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a9p4", "a9p5", "a10p5", "a10p8"] } }, { answer: { statements: ["ST-E-048"], responses: WONDER } }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "camouflage",
    titleRow: "W5-evo-camouflage-title",
    textRows: ["W5-evo-camouflage-1", "W5-evo-camouflage-2"],
    // Real page A9P3. R9P3 comes just before R9P4 (our a9p4, hawk-controllable) and R9P5 (our a9p5, hawk-rabbit-evolution).
    pictures: [suggested("An openly licensed photo of a snowshoe hare in its white winter coat on snow. Not fetched (the real page's \"Can you find the rabbit\" photo has no stated licence).")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a9p4", "a9p5"] } }, { answer: { statements: ["ST-E-042", "ST-E-043"], responses: WONDER } }],
    contradicts: [{ statement: "ST-E-043", response: "agree" }],
  },
  {
    kind: "card",
    id: "more-eaten-than-hunters",
    titleRow: "W5-evo-more-eaten-than-hunters-title",
    textRows: ["W5-evo-more-eaten-than-hunters-1", "W5-evo-more-eaten-than-hunters-2"],
    // Real page A10P8. R10P8 is our a10p8 (super-model-foxes-open).
    pictures: [suggested("An openly licensed photo of a red fox. Not fetched (the real page's fox is an iStock photo, which must not be used).")],
    textOnlyBecause: TEXT_ONLY,
    triggers: [{ runCompleted: { pages: ["a10p8"] } }],
    contradicts: [],
  },
  // Last, as flood's and wildfire's: the "About this model" note (features/resources.ts needs one note in a table).
  {
    kind: "note",
    id: "about-model",
    titleRow: "W6-evo-title",
    lineRows: ["W6-evo-intro", "W6-evo-no-decomposers", "W6-evo-one-parent", "W6-evo-leaf-size", "W6-evo-few-left", "W6-evo-chance"],
    triggers: [],
    contradicts: [],
  },
];

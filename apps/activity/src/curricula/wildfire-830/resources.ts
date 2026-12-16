// Plan 019, unit R2 (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "R2"): the wildfire
// resource table (K8), the cards and the "About this model" note the owner marked in R1 (docs/completion/019-R1.md),
// on the same mechanism as flood's (features/resources.ts; types curricula/resource-types.ts). Every card and note
// line is a row of the wildfire wording table (WILDFIRE_SCAFFOLD_WORDS, generated from
// docs/pedagogy/store/authored/scaffold-wording-wildfire.json), shown only as its status allows: the approved rows
// without drafts=1. (Amended 2026-12-07, the owner, plan 019 section 6e: the draft card W5-W-risk-words, shown only
// with drafts=1, is now three approved cards, W5-W-hazard, W5-W-impact and W5-W-risk; no row of the table is draft.)
//
// The form: a typed table in the curriculum's folder, as unit A7 chose for flood (019-A7.md: the words are already
// wording rows; the table holds only ids, triggers and picture notes), not the authored `resources-wildfire.json` the
// plan's Files list names: a JSON copy would need a schema and a generator for no gain, and flood's member would then
// have one form and wildfire's another.
//
// Triggers are R0's (docs/pedagogy/review/wildfire-resources.md, each row's "Where"), read with the wildfire record
// only (no facts member is needed): a run's natural end on a page (`runCompleted`), an answer on a statement, a
// simulation event. Our activity has three wildfire pages (a2p3, a2p4, a2p5; src/rungs/rungs.json). A trigger naming
// another of the module's pages (a3p3, a4p1, a4p4, a4p6, a5p5) never fires here; it is kept so the table says what
// the owner reviewed. Halves of R0's triggers that need what this table cannot read are left out, each said below.
//
// Pictures: the module's own (R0's `pictures`, the review sheet's `CI-...` items), downloaded by the orchestrator
// (/Users/chaddorsey/hazbot-data/wildfire-media/, manifest.tsv), shown only with pictures=1.
// Plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the owner cleared
// the module's pictures for product use, 2026-12-08; docs/completion/019-AM1.md): the files are COMMITTED under
// apps/activity/public/resource-media/wildfire/ (SOURCES.md there gives each one's source and how it was made),
// pictures=1 is in wildfire's profile, and every module picture is "cleared", none internal-test-only. Three files are
// re-encoded copies: 2typesofforest and firefighting3 are now JPEG (`.jpg`, was `.png`), and the matchstick video is a
// smaller copy under the same name. The note's picture is our own capture of the model (below, `about-model`). Was:
// "for internal testing only ..., copied by scripts/copy-resource-media.mjs into the gitignored
// apps/activity/public/resource-media/wildfire/ ... None has an established licence ... "not-established"".
//
// Data only: imports nothing but contracts types and the common resource types (sims/ may import the curricula).
import type { ResourceMedia, ResourceOffer, ResourceTrigger } from "../resource-types";

const media = (ref: string, file: string, kind: ResourceMedia["kind"] = "picture"): ResourceMedia => ({
  ref,
  src: `wildfire/${file}`,
  kind,
  // AM1: was "not-established" and internalTestOnly true.
  licence: "cleared",
  internalTestOnly: false,
});
const note = (ref: string) => ({ ref, licence: "licence not established", established: false });
const TEXT_ONLY_WITHOUT_PICTURES = "without pictures=1 the card is its words only; with it, its pictures are shown (internal testing only)";
const WONDER = ["wonder"] as const;
const STANCE = ["agree", "disagree"] as const;
// The pages with a wildfire run in our activity (R0: "the module teaches the triangle on a2p2, before these pages").
const OUR_PAGES = ["a2p3", "a2p4", "a2p5"] as const;
const RISK_PAGES = ["a4p1", "a4p4", "a4p6", "a5p5"] as const;
// W5-W-risk-words' trigger, shared by its three cards (amendment 2026-12-07).
const RISK_WORDS_TRIGGERS: readonly ResourceTrigger[] = [{ runCompleted: { pages: ["a4p1"] } }, { answer: { statements: ["ST-W-033"], responses: STANCE } }];

export const WILDFIRE_RESOURCES: readonly ResourceOffer[] = [
  {
    kind: "card",
    id: "fire-triangle",
    titleRow: "W5-W-fire-triangle",
    textRows: ["W5-W-fire-triangle"],
    pictures: [note("CI-a2p2-369406 (FireTriangle.png, credit Wikipedia Commons)")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered after the first run that ends on a2p3, a2p4 or a2p5 ..., or on a Wonder on ST-W-007 or ST-W-038."
    triggers: [{ runCompleted: { pages: OUR_PAGES } }, { answer: { statements: ["ST-W-007", "ST-W-038"], responses: WONDER } }],
    contradicts: [],
    media: [media("CI-a2p2-369406", "FireTriangle.png")],
    // Plan 031, unit V (V3; docs/completion/031-V.md). The owner (2026-12-16, verbatim): "After the first wildfire run,
    // Hazbot moved to the about this model and celebrated -- that celebration shouldn't happen, and if the fire triangle is
    // slated to appear that early, we should change it to appear later." and (the amendment, same day) "Fire triangle
    // after the triads and a pinned claim have resulted in at least one run." This card WAS what that move presented: at
    // the first run that ended on a2p3 it arrived in the tray beside the "About this model" note and Hazbot walked to the
    // tray and pointed at it (features/resources.ts, the usher). Now none of its triggers counts until the intro triad
    // has been put up, the student has a pinned claim, and a run has been started after that pin. Was: no hold.
    holdUntil: "intro-triad-pinned-run",
  },
  {
    kind: "card",
    id: "fire-natural",
    titleRow: "W5-W-fire-natural",
    textRows: ["W5-W-fire-natural"],
    pictures: [{ ref: "CI-a1p3-369378 (Fire_scars_in_Pinus_ponderosa_crosscut.jpg)", licence: "stated by the source credit (CC BY 3.0 US); not checked (offline)", established: false }],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered on a Wonder on ST-W-046, or when ST-W-046 is posed on a5p5 and the student has not agreed with it.
    // Never while the student's latest stance on ST-W-046 is agree." The posing is read on any page (ST-W-046 is not
    // posed on our three pages); "not agreed" is the contradicts row.
    triggers: [{ answer: { statements: ["ST-W-046"], responses: WONDER } }, { posed: ["ST-W-046"] }],
    contradicts: [{ statement: "ST-W-046", response: "agree" }],
    media: [media("CI-a1p3-369378", "Fire_scars_in_Pinus_ponderosa_crosscut.jpg")],
  },
  {
    kind: "card",
    id: "how-fires-start",
    titleRow: "W5-W-how-fires-start",
    textRows: ["W5-W-how-fires-start"],
    pictures: [],
    textOnlyBecause: "the row has no picture",
    // "As W5-W-fire-natural (ST-W-046), offered with it or alone."
    triggers: [{ answer: { statements: ["ST-W-046"], responses: WONDER } }, { posed: ["ST-W-046"] }],
    contradicts: [{ statement: "ST-W-046", response: "agree" }],
  },
  {
    kind: "card",
    id: "suppression",
    titleRow: "W5-W-suppression",
    textRows: ["W5-W-suppression"],
    pictures: [note("CI-a1p4-369383 (Wallace_Idaho_1910_fire.jpg)"), note("CI-a3p3-369441 (2typesofforest.png)")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered the first time a zone is set to Forest with Suppression (a3p3, a3p5), or on a Wonder on ST-W-021 or
    // ST-W-022." The owner's B: withheld while the student's latest stance on ST-W-022 is agree.
    triggers: [{ event: "ZoneUpdated", field: "vegetation", values: ["Forest With Suppression"] }, { answer: { statements: ["ST-W-021", "ST-W-022"], responses: WONDER } }],
    contradicts: [{ statement: "ST-W-022", response: "agree" }],
    // AM1: the committed copy of 2typesofforest is JPEG (SOURCES.md). Was "2typesofforest.png".
    media: [media("CI-a1p4-369383", "Wallace_Idaho_1910_fire.jpg"), media("CI-a3p3-369441", "2typesofforest.jpg")],
  },
  {
    kind: "card",
    id: "hazard-word",
    titleRow: "W5-W-hazard",
    trayRow: "W5-W-hazard-label",
    textRows: [],
    pictures: [],
    textOnlyBecause: "the row has no picture",
    // Amended 2026-12-07 (the owner, plan 019 section 6e: "go with three cards and we'll see how that looks"): the draft
    // card risk-words (rows W5-W-risk-words, A's words, drafts=1 only) is three approved cards, one per word, in flood's
    // W9 form (hazard-word, impact-word, risk-word in FLOOD_RESOURCES: one string, its own title, textRows []). Not
    // onlyWithPictures: they have no picture (flood's do, answer d1). The trigger is W5-W-risk-words' own, unchanged:
    // "Offered after the first run that ends on a4p1 (Estimating risk), or on a stance on ST-W-033."
    // Unit M1 (the owner's G2 answer 10a=A, 2026-12-07: the tray labels become "Hazard", "Impact", "Risk"): each of the
    // three cards names a trayRow (W5-W-<word>-label), so its tray item shows the one word; the larger view keeps the
    // card's own approved string as its title (was: the tray item showed that whole string).
    triggers: RISK_WORDS_TRIGGERS,
    contradicts: [],
  },
  {
    kind: "card",
    id: "impact-word",
    titleRow: "W5-W-impact",
    trayRow: "W5-W-impact-label",
    textRows: [],
    pictures: [],
    textOnlyBecause: "the row has no picture",
    triggers: RISK_WORDS_TRIGGERS,
    contradicts: [],
  },
  {
    kind: "card",
    id: "risk-word",
    titleRow: "W5-W-risk",
    trayRow: "W5-W-risk-label",
    textRows: [],
    pictures: [],
    textOnlyBecause: "the row has no picture",
    triggers: RISK_WORDS_TRIGGERS,
    contradicts: [],
  },
  {
    kind: "card",
    id: "smoke",
    titleRow: "W5-W-smoke",
    textRows: ["W5-W-smoke"],
    pictures: [note("CI-a4p3-369485 (WildfireSmoke.png)")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered after W5-W-risk-words has been offered, at the next run end on a risk page (a4p1, a4p4, a4p6, a5p5)."
    // Left out: "after W5-W-risk-words has been offered" (the reader has no ordering between offers; since 2026-12-07
    // W5-W-risk-words is the three cards hazard-word, impact-word and risk-word, and the half stays left out); none of
    // the pages is ours.
    triggers: [{ runCompleted: { pages: RISK_PAGES } }],
    contradicts: [],
    media: [media("CI-a4p3-369485", "WildfireSmoke.png")],
  },
  {
    kind: "card",
    id: "impacts",
    titleRow: "W5-W-impacts",
    textRows: ["W5-W-impacts"],
    pictures: [note("CI-a4p3-369484 (Witch_Creek_Fire_at_night.jpg)"), note("CI-a1p4-369383 (Wallace_Idaho_1910_fire.jpg)")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered after the first run whose outcome has a town burned (a4p1, a4p4, a4p6, a5p5), or on a stance on
    // ST-W-033." Left out: "a town burned" (an outcome only facts could read; wildfire has no facts member yet, F2).
    triggers: [{ answer: { statements: ["ST-W-033"], responses: STANCE } }],
    contradicts: [],
    media: [media("CI-a4p3-369484", "Witch_Creek_Fire_at_night.jpg"), media("CI-a1p4-369383", "Wallace_Idaho_1910_fire.jpg")],
  },
  {
    kind: "card",
    id: "containment",
    titleRow: "W5-W-containment",
    textRows: ["W5-W-containment"],
    pictures: [note("CI-a4p4-369492 (firefighting3.png)")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered the first time a Fireline or a Helitack is used (events FireLineAdded, Helitack) on a4p4, a4p6 or a5p5."
    // Our pages offer neither tool (rungs.json: fireLineAvailable and helitackAvailable "false").
    triggers: [{ event: "FireLineAdded" }, { event: "Helitack" }],
    contradicts: [],
    // AM1: the committed copy is JPEG (SOURCES.md). Was "firefighting3.png".
    media: [media("CI-a4p4-369492", "firefighting3.jpg")],
  },
  {
    kind: "card",
    id: "warming",
    titleRow: "W5-W-warming",
    textRows: ["W5-W-warming"],
    pictures: [note("CI-a5p1-369502"), note("CI-a5p1-369503"), note("CI-a5p2-369513")],
    textOnlyBecause: TEXT_ONLY_WITHOUT_PICTURES,
    // "Offered the first time a zone is set to Severe Drought (a5p5), or on a stance on ST-W-044."
    // Plan 019, unit G2b (docs/completion/019-G2b.md, fault 2), measured: the current build
    // (apps/activity/public/sim/wildfire-model) logs a drought change as ZoneUpdated {zone, moisture: <label>} (its
    // DroughtSelector's onChangeCommitted; spec e2e/g2b-drought-key.spec.ts records `moisture` and no `droughtLevel`),
    // and `droughtLevel` occurs only inside SimulationStarted's zones (fixtures/wildfire-model/*.jsonl). Both keys are
    // read, so an older capture that logged `droughtLevel` still triggers. Was: `field: "droughtLevel"` only, which the
    // current build never logs on ZoneUpdated. (Our pages a2p3 to a2p5 set severeDroughtAvailable=false, so this half
    // fires only on a page that offers Severe Drought; the stance half is unchanged.)
    triggers: [
      { event: "ZoneUpdated", field: "moisture", values: ["Severe Drought"] },
      { event: "ZoneUpdated", field: "droughtLevel", values: ["Severe Drought"] },
      { answer: { statements: ["ST-W-044"], responses: STANCE } },
    ],
    contradicts: [],
    media: [
      media("CI-a5p1-369502", "2021SummerPackage_Map_en_notitle_lg.png"),
      media("CI-a5p1-369503", "usdroughtmonitor-weekly-ndmc--1000x704--2021-06-15.png"),
      media("CI-a5p2-369513", "FutureVeryLargeFires_620.png"),
    ],
  },
  {
    kind: "card",
    id: "uphill-why",
    titleRow: "W5-W-uphill-why",
    textRows: ["W5-W-uphill-why"],
    pictures: [note("CI-a2p6-369424 (Matchstick-slope.mp4, credit FRAMES.gov)")],
    textOnlyBecause: "its words ask about its video, so without pictures=1 it is not offered",
    // "Offered after the first run that ends on a2p5 ..., or on a Wonder on a slope statement. Never as a reply to a
    // stance." Left out: "a Wonder on a slope statement" (which statements are slope statements is not written down;
    // R2 does not choose them). Its words ("Watch which way each match's flame goes at first") point at the video, so
    // it is offered only with pictures=1.
    triggers: [{ runCompleted: { pages: ["a2p5"] } }],
    contradicts: [],
    media: [media("CI-a2p6-369424", "Matchstick-slope.mp4", "video")],
    onlyWithPictures: true,
  },
  // The note: in the tray from the start; never ushered (R0 gives it no trigger: "The note is openable from the page
  // from the start").
  {
    kind: "note",
    id: "about-model",
    tray: "wildfire",
    titleRow: "W6-W-title",
    lineRows: ["W6-W-intro", "W6-W-no-smoke", "W6-W-no-damage", "W6-W-from-above", "W6-W-wind-steady"],
    triggers: [],
    contradicts: [],
    // Plan 019, unit AM1 (the owner, 2026-12-11, verbatim: "Also, the About this model modals can be smaller but they
    // need images."): the model itself, from above, as the note's lines say it ("how a fire spreads across the land",
    // "It shows the land from above"). No module picture shows the Wildfire Explorer (the held module pictures are
    // photographs, maps and the fire triangle), so this is our own capture of the simulation (e2e/am1-capture.skip.ts;
    // public/resource-media/SOURCES.md). Its alt text is a new DRAFT row, W6-W-picture-alt (the wildfire wording
    // table), shown only with drafts=1, marked, until the owner approves it.
    media: [{ ref: "own-capture:wildfire-fire-spreading", src: "wildfire/model-fire-spreading.jpg", kind: "picture", licence: "own-capture", internalTestOnly: false, alt: { row: "W6-W-picture-alt" } }],
  },
];

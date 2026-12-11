// Plan 019, unit A7: flood's resource table (K8) and its types, moved here VERBATIM from features/resources.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).
import { FLOOD_STATEMENTS } from "@hazbot/contracts";

// ---- The table ---------------------------------------------------------------------------------------------------

// Plan 019, unit R2: the types moved to curricula/resource-types.ts (shared with the wildfire curriculum's table) and
// re-exported here unchanged.
import type { PictureNote, ResourceCard, ResourceDispute, ResourceMedia, ResourceNoteSpec, ResourceOffer, ResourceTrigger } from "../resource-types";
export type { PictureNote, ResourceCard, ResourceDispute, ResourceMedia, ResourceNoteSpec, ResourceOffer, ResourceTrigger };

// Plan 019, unit R2 (plan 018's amendment "(owner: flood's module pictures for internal testing; the held flood cards
// built)"): flood's module pictures, held outside the repository (/Users/chaddorsey/hazbot-data/flood-media/, its
// manifest.tsv). Shown only with pictures=1.
// Plan 019, unit AM1 (the plan's amendment "(the owner, 2026-12-11): the "About this model" modals"; the owner cleared
// the module's pictures for product use, 2026-12-08; docs/completion/019-AM1.md): the files are COMMITTED under
// apps/activity/public/resource-media/flood/ (SOURCES.md there gives each one's source), pictures=1 is in flood's
// profile, and no picture is internal-test-only: a module picture is "cleared" (CI-a2p5-22294 stays "established").
// Was: copied for internal testing only by scripts/copy-resource-media.mjs, `licence` "not-established" by default and
// `internalTestOnly: true`. The note's picture is our own crop of the model's map (below, `about-model`).
const media = (ref: string, file: string, licence: ResourceMedia["licence"] = "cleared"): ResourceMedia => ({
  ref,
  src: `flood/${file}`,
  kind: "picture",
  licence,
  internalTestOnly: false,
});

// The four factor claims (plan 018 D19: "the four factor claims (ST-F-001, 008, 011, 014)").
export const FACTOR_CLAIMS = ["ST-F-001", "ST-F-008", "ST-F-011", "ST-F-014"] as const;
const RISK_STATEMENTS = ["ST-F-012", "ST-F-013", "ST-F-016"] as const;
const ST_F_016_PAGES = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-016")!.pages as readonly string[];

export const FLOOD_RESOURCES: readonly ResourceOffer[] = [
  {
    kind: "card",
    id: "water-table",
    titleRow: "W5-water-table",
    textRows: ["W5-water-table"],
    pictures: [{ ref: "CI-a2p5-22294 (watertablediagram.png, credit The Concord Consortium)", licence: "module's own, non-commercial attribution (CC BY-NC 4.0)", established: true }],
    textOnlyBecause: "the picture's licence is established, but the file is not in the repository and nothing is fetched",
    // R2: shown with pictures=1 (internal testing).
    media: [media("CI-a2p5-22294", "watertablediagram.png", "established")],
    triggers: [
      { event: "SidePanelTabChanged", values: ["gauge1", "gauge2", "gauge3"] },
      { event: "StartingWaterLevelUpdated" },
      { answer: { statements: ["ST-F-011", "ST-F-034"], responses: ["wonder"] } },
    ],
    contradicts: [],
  },
  {
    kind: "card",
    id: "levees",
    titleRow: "W5-levees",
    textRows: ["W5-levees"],
    pictures: [
      { ref: "CI-a4p4-22352 (credit Roy Arrigo, Greater Greater Washington)", licence: "third-party: not established", established: false },
      { ref: "CI-a4p4-22353 (credit Army Corps of Engineers)", licence: "third-party: not established", established: false },
    ],
    textOnlyBecause: "no picture's licence is established; the row says \"Without an established licence the card is text only\"",
    // R2: shown with pictures=1 (internal testing).
    media: [media("CI-a4p4-22352", "Twall-Iwall-2.jpg"), media("CI-a4p4-22353", "190620-A-A1408-000.jpeg")],
    // The row's second trigger, "a stance on a levee claim", is not built: which levee stances the card's second
    // sentence bears against is a reading of content, and the card must never be offered in reply to one.
    triggers: [{ event: "AddRemoveLeveeModeEnabled" }],
    contradicts: [],
  },
  {
    kind: "card",
    id: "flood-diamond",
    titleRow: "W5-flood-diamond",
    textRows: ["W5-flood-diamond", "W11-precipitation", "W11-topography", "W11-permeability", "W11-water-table"],
    pictures: [{ ref: "CI-a1p4-22235 (flood-diamond.png, credit Ethan McElroy)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "the picture's licence is not established; the row says \"The card works without it\"",
    // R2: shown with pictures=1 (internal testing).
    media: [media("CI-a1p4-22235", "flood-diamond.png")],
    triggers: [{ exposed: { claims: FACTOR_CLAIMS, atLeast: 2 } }],
    contradicts: [],
  },
  {
    kind: "dispute",
    id: "risk-claims",
    signs: [
      { statement: "ST-F-013", row: "W13-risk-013" },
      { statement: "ST-F-012", row: "W13-risk-012" },
      { statement: "ST-F-016", row: "W13-risk-016", pages: ST_F_016_PAGES },
    ],
    // "When the student's path reaches risk (first risk card)" (W13-risk-013's where).
    triggers: [{ posed: RISK_STATEMENTS }],
    card: null,
  },
  // Plan 019, unit R2: the cards plan 018 P4 held for want of pictures (its NOT_BUILT): the three risk words with a
  // picture each (answer d1; rows W9-hazard, W9-impact, W9-risk, approved by the owner's W1 marks) and the impacts
  // gallery (E1b: "a small openable gallery of the module's photos"; row W5-impacts, approved). Each is defined by its
  // pictures, so it is offered only with pictures=1 (`onlyWithPictures`), internal testing only; without the switch it
  // is never due and the page is as before. The W9 rows' "where": "First risk card on the page, beside it" (the risk
  // dispute's trigger); W5-impacts's: "Offered on the first risk card ..., or a stance on ST-F-017, ST-F-022 or
  // ST-F-033". W9-risk's picture (a still of the simulation's own map) was not downloaded: its card shows its words only.
  {
    kind: "card",
    id: "hazard-word",
    titleRow: "W9-hazard",
    textRows: [],
    pictures: [{ ref: "CI-a4p2-22345 (flooded neighbourhood, weather.gov)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "without pictures=1 it is not offered (answer d1: the word with a picture)",
    triggers: [{ posed: RISK_STATEMENTS }],
    contradicts: [],
    media: [media("CI-a4p2-22345", "Inundation.png")],
    onlyWithPictures: true,
  },
  {
    kind: "card",
    id: "impact-word",
    titleRow: "W9-impact",
    textRows: [],
    pictures: [{ ref: "CI-a2p2-22274 (Elkader town, NWS)", licence: "third-party: not established", established: false }],
    textOnlyBecause: "without pictures=1 it is not offered (answer d1: the word with a picture)",
    triggers: [{ posed: RISK_STATEMENTS }],
    contradicts: [],
    media: [media("CI-a2p2-22274", "TurkeyRiverCityFlood.jpg")],
    onlyWithPictures: true,
  },
  {
    kind: "card",
    id: "risk-word",
    titleRow: "W9-risk",
    textRows: [],
    pictures: [{ ref: "a still of the simulation's own Silver City street map (not downloaded)", licence: "not established", established: false }],
    textOnlyBecause: "without pictures=1 it is not offered (answer d1: the word with a picture); its picture is not held, so with pictures=1 it shows its words only",
    triggers: [{ posed: RISK_STATEMENTS }],
    contradicts: [],
    media: [],
    onlyWithPictures: true,
  },
  {
    kind: "card",
    id: "impacts",
    titleRow: "W5-impacts",
    textRows: ["W5-impacts"],
    pictures: [
      { ref: "CI-a2p2-22274 (National Weather Service, Elkader 2016)", licence: "third-party: not established", established: false },
      { ref: "CI-a2p2-22275 (National Weather Service, Elkader 2016)", licence: "third-party: not established", established: false },
      { ref: "CI-a4p2-22345 (weather.gov)", licence: "third-party: not established", established: false },
    ],
    textOnlyBecause: "without pictures=1 it is not offered (E1b: a small openable gallery of the module's photos)",
    triggers: [{ posed: RISK_STATEMENTS }, { answer: { statements: ["ST-F-017", "ST-F-022", "ST-F-033"], responses: ["agree", "disagree"] } }],
    contradicts: [],
    media: [media("CI-a2p2-22274", "TurkeyRiverCityFlood.jpg"), media("CI-a2p2-22275", "TurkeyRiverRuralFlood.jpeg"), media("CI-a4p2-22345", "Inundation.png")],
    onlyWithPictures: true,
  },
  // Last, so that at one entry the family raises a dispute before it looks at the note.
  {
    kind: "note",
    id: "about-model",
    tray: "flood",
    titleRow: "W6-title",
    // Plan 018 unit W1: W6-one-storm is left out, the owner's choice B "(omit the line)" (docs/completion/018-W1-marks.md;
    // the row is withdrawn).
    lineRows: ["W6-intro", "W6-no-damage", "W6-levees-hold", "W6-no-rain-on-land", "W6-no-upstream"],
    triggers: [{ stanceNoRunCanShow: true }],
    contradicts: [],
    // Plan 019, unit AM1 (the owner, 2026-12-11, verbatim: "Also, the About this model modals can be smaller but they
    // need images."): the model itself, as the note's first line says it ("This model shows where water goes"). No
    // module picture shows the Flood Explorer (the held module pictures are photographs, maps of Elkader and diagrams),
    // so this is our own: a 640x320 band cut from plan 020 CX2's committed capture of the model's map near a flood's
    // peak (public/context/flood/model-past-flood-peak.jpg; public/resource-media/SOURCES.md gives the command). Its
    // alt text reuses the approved row written for that same picture's slide, W-CX-a2p1-4-alt (the context wording);
    // the new place is not confirmed by the owner, so it shows only with drafts=1, marked (ResourceMedia `alt.reuse`).
    media: [{ ref: "own-capture:flood-map-at-peak", src: "flood/model-flood-band.jpg", kind: "picture", licence: "own-capture", internalTestOnly: false, alt: { row: "W-CX-a2p1-4-alt", reuse: true } }],
  },
];

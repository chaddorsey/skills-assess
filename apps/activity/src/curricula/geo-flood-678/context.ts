// Plan 020, unit CX1: the flood curriculum's context member (K16; contracts context.ts), read by features/context.ts
// only with `context=1`. Data only. Each deck, slide, word and picture is the review sheet's
// (docs/pedagogy/review/activity-context-flood-2026-12-08.md), at its best guess, with the owner's answers of
// 2026-12-08 (module pictures cleared; on a1p7 the slides come before know/wonder). Every title and sentence is a row of
// FLOOD_CONTEXT_WORDS (W-CX-*; approved by the owner's review of 2026-12-09, plan 020 unit CX2; the one draft,
// W-CX-a2p1-4-alt, approved by plan 020's round 2, unit AP2) or an approved row reused by id (W4-acre, W4-levee-word, W12-permeability,
// W6-no-damage); the last card of each activity deck is its approved central question, named by activity and read from the
// curriculum's questions member (CQ1's FLOOD_QUESTIONS).
//
// Pictures are served from apps/activity/public/context/flood/ (sources in public/context/SOURCES.md) or the opening's
// own folder. Every slide with a picture names its alt text row (W-CX-<slide>-alt). The four pictures the
// module could not supply are openly licensed (source "open"; downloading approved by the owner, 2026-12-08).
import { FLOOD_CONTEXT_WORDS, FLOOD_FRAMING_WORDS, type ContextDeck, type ContextFraming, type ContextPicture, type CurriculumContext } from "@hazbot/contracts";

const D = "/context/flood/";
const module_ = (...files: string[]): ContextPicture => ({ source: "module", images: files.map((f) => D + f) });
const model = (...files: string[]): ContextPicture => ({ source: "model", images: files.map((f) => D + f) });

const s = (page: string, n: number) => ({ id: `${page}-${n}`, title: `W-CX-${page}-${n}-title`, alt: `W-CX-${page}-${n}-alt` });

// The attribution lines the CC BY pictures' licences require (fixed source text, SOURCES.md).
const NASA_LANDSAT = "Image: NASA Goddard Space Flight Center (Landsat 8), CC BY 2.0";
const GRCA_TATAHATSO = "Photo: Grand Canyon National Park, CC BY 2.0";

export const FLOOD_CONTEXT_DECKS: readonly ContextDeck[] = [
  {
    id: "flood-a1",
    kind: "activity",
    page: "a1p7",
    slides: [
      // Shown only when the opening clip is not in the same modal (the sheet's best guess for Activity 1).
      { ...s("a1p7", 1), sentences: ["W-CX-a1p7-1-body"], picture: { source: "clip", images: ["/opening/flood-opening.jpg"] }, withoutClip: true },
      // Openly licensed in place of the module's CI-a1p3-22234 (not held): the same reach of the Missouri River, March
      // 2018 and March 16, 2019 (Landsat 8; SOURCES.md).
      { ...s("a1p7", 2), sentences: ["W-CX-a1p7-2-body"], picture: { source: "open", images: [D + "missouri-2018-2019.jpg"], credit: NASA_LANDSAT } },
      { ...s("a1p7", 3), sentences: ["W-CX-a1p7-3-body"], picture: model("model-past-topo.jpg") },
      { ...s("a1p7", 4), sentences: ["W-CX-a1p7-4-body"], picture: model("model-past-3d.jpg") },
    ],
    question: "a1",
    reopenOn: ["a1p7"],
  },
  {
    id: "flood-a2",
    kind: "activity",
    page: "a2p1",
    slides: [
      { ...s("a2p1", 1), sentences: ["W-CX-a2p1-1-body"], picture: model("model-past-topo.jpg") },
      // CX2 (the owner, 2026-12-09: "Cut the image -- use the same image as the previous slide but this new text."):
      // a2p1-1's picture, and its alt text row now holds a2p1-1's alt text.
      { ...s("a2p1", 2), sentences: ["W-CX-a2p1-2-body"], picture: model("model-past-topo.jpg") },
      { ...s("a2p1", 3), sentences: ["W-CX-a2p1-3-body"], picture: module_("elkader-10yr.jpg", "elkader-500yr.jpg") },
      // CX2 (the owner, 2026-12-09: "Maybe a screenshot of the model map at high flood stage?"): the past map near the
      // flood's peak, in place of CX1's graph picture (SOURCES.md). Its alt text (W-CX-a2p1-4-alt) was the one draft; approved by plan 020's round 2 (unit AP2).
      { ...s("a2p1", 4), sentences: ["W-CX-a2p1-4-body", "W4-acre"], picture: model("model-past-flood-peak.jpg") },
    ],
    question: "a2",
    reopenOn: ["a2p1", "a2p6"],
  },
  {
    id: "flood-a2p6-card",
    kind: "page-card",
    page: "a2p6",
    slides: [{ id: "a2p6-card", title: "W-CX-a2p6-card-title", alt: "W-CX-a2p6-card-alt", sentences: ["W-CX-a2p6-card-body"], picture: model("model-gauges.jpg") }],
    // Plan 020, unit FR2 (G-4 A, round 3: "Page cards gain the activity's question card"): Activity 2's question card,
    // with a2p6's frame line under it (FLOOD_FRAMING.cards). Was null.
    question: "a2",
  },
  {
    id: "flood-a3",
    kind: "activity",
    page: "a3p4",
    slides: [
      // Public domain in place of the module's CI-a3p1-22310 and -22311 (not held): Kansas City in 1869 (Library of
      // Congress) and in 2008 (SOURCES.md).
      { ...s("a3p4", 1), sentences: ["W-CX-a3p4-1-body"], picture: { source: "open", images: [D + "kansas-city-1869.jpg", D + "kansas-city-2008.jpg"] } },
      { ...s("a3p4", 2), sentences: ["W-CX-a3p4-2-body"], picture: model("model-past-street.jpg", "model-present-street.jpg") },
      { ...s("a3p4", 3), sentences: ["W-CX-a3p4-3-body", "W-CX-a3p4-3-word", "W12-permeability"], picture: model("model-present-permeability.jpg") },
    ],
    question: "a3",
    reopenOn: ["a3p4"],
  },
  {
    id: "flood-a4",
    kind: "activity",
    page: "a4p5",
    slides: [
      // The sheet's best guess drops slide 1 (Living by the river), so the slides keep their numbers 2 to 5.
      { ...s("a4p5", 2), sentences: ["W-CX-a4p5-2-body"], picture: module_("inundation.jpg") },
      // Openly licensed: a flash flood in Tatahatso Wash, Grand Canyon National Park (SOURCES.md); the module's only
      // footage is an iStock clip (the sheet: treat as unusable).
      { ...s("a4p5", 3), sentences: ["W-CX-a4p5-3-body"], picture: { source: "open", images: [D + "fast-water.jpg"], credit: GRCA_TATAHATSO } },
      { ...s("a4p5", 4), sentences: ["W4-levee-word", "W-CX-a4p5-4-body"], picture: module_("levee-concrete.jpg") },
      { ...s("a4p5", 5), sentences: ["W-CX-a4p5-5-body"], picture: model("model-present-street.jpg") },
    ],
    question: "a4",
    // Plan 020, unit PA3: a4p7 is retired into a4p5 (contracts FLOOD_RETIRED_PAGES). Was ["a4p5", "a4p7"].
    reopenOn: ["a4p5"],
  },
  {
    id: "flood-a5",
    kind: "activity",
    page: "a5p2",
    slides: [
      { ...s("a5p2", 1), sentences: ["W-CX-a5p2-1-body"], picture: model("model-present-street.jpg") },
      // CC0: a downpour on a river (SOURCES.md); no module picture shows heavy rain.
      { ...s("a5p2", 2), sentences: ["W-CX-a5p2-2-body"], picture: { source: "open", images: [D + "heavy-rain.jpg"] } },
      { ...s("a5p2", 3), sentences: ["W-CX-a5p2-3-body"], picture: model("model-extreme-controls.jpg") },
    ],
    question: "a5",
    // Plan 020, unit PA3: a5p4 is retired into a5p5. Was ["a5p2", "a5p4", "a5p5"].
    reopenOn: ["a5p2", "a5p5"],
  },
  {
    // Plan 020, unit PA3: a5p4 is retired into a5p5 (one URL serves both, opening on the future map), so a5p4's card
    // (Silver Metropolis, the future map) is put up on entering a5p5, which had no deck. The deck id and its word rows
    // keep their a5p4 names, so a `dismissed` entry already in a record still matches. Was page "a5p4".
    id: "flood-a5p4-card",
    kind: "page-card",
    page: "a5p5",
    slides: [{ id: "a5p4-card", title: "W-CX-a5p4-card-title", alt: "W-CX-a5p4-card-alt", sentences: ["W-CX-a5p4-card-body"], picture: model("model-future-map.jpg") }],
    // Plan 020, unit FR2 (G-4 A, round 3): Activity 5's question card, with the combined page's lines under it
    // (FLOOD_FRAMING.cards a5p5). Was null.
    question: "a5",
  },
  {
    id: "flood-open",
    kind: "open",
    page: "open",
    slides: [
      { ...s("open", 1), sentences: ["W-CX-open-1-body"], picture: model("model-past-street.jpg", "model-present-street.jpg", "model-future-street.jpg") },
      // CX2 (the owner, 2026-12-09, on open-3: "Use this text on the previous slide"; the orchestrator's best guess):
      // open-3's sentences follow open-2's own, and the open-3 slide is gone (its title row is withdrawn).
      // Plan 020, unit FR2 (round 3: the owner approved the three lines on this slide, and W-CX-open-2-body's new words,
      // "To explore your question, you can change ..."): W-FR-open-aff-1 and -2 after the slide's sentences, and
      // W-FR-open-aff-3 ("try the Lab tab") only where companion= gives the page a Lab tab. Was sentences
      // ["W-CX-open-2-body", "W-CX-open-3-body", "W6-no-damage"].
      {
        ...s("open", 2),
        sentences: ["W-CX-open-2-body", "W-CX-open-3-body", "W6-no-damage", "W-FR-open-aff-1", "W-FR-open-aff-2"],
        companionSentences: ["W-FR-open-aff-3"],
        picture: model("model-controls.jpg"),
      },
    ],
    question: null,
    reopenOn: ["open"],
  },
];

// Plan 020, unit FR2 (docs/completion/020-FR2.md; plan 020, "Owner's decisions review, round 3 (2026-12-09,
// verbatim)"; the F1 sheet docs/pedagogy/review/framing-flood-2026-12-09.md): the framing lines, every one an approved
// W-FR-* row (FLOOD_FRAMING_WORDS).
//  - cards (G-1 A): under the central question on the question card of the deck shown on the page, the page's frame,
//    then its invitation line (G-3 A: a3p4's Past line; on a5p5 a5p4's Present line). The combined pages (plan 020 unit
//    PA3) carry both pages' lines: a4p5 then a4p7's frame (H-a4 A); a5p5: a5p4's frame, a5p4's invitation line, then
//    a5p5's frame (the order the round-3 answer lists them).
//  - tourCaptions (G-2 B, the owner's change): each affordance line at the step of the page's tour that rings its
//    control. Only the four pages with a tour (a1p7, a2p6, a4p5, a5p5) can have one, and only lines whose control a step
//    rings. Approved but NOT shown, for want of such a step (listed in docs/completion/020-FR2.md): W-FR-a1p7-aff-1 (no
//    step rings Start; shown since plan 031 unit T, below), W-FR-a2p6-aff-1 (Starting Water Level is not new on a2p6), W-FR-a4p5-aff-2 (the a4p5 tour rings
//    only Levees), and every affordance line of a2p1, a3p4 and a5p2 (no tour) but a3p4's invitation line, which is on
//    the card.
//  - Plan 024, round 4, FR-a4p7 (unit AP4; the owner, 2026-12-09, verbatim: "FR-a4p7: CHANGED to \"Put it on the Levees
//    caption\""; docs/completion/024-AP4.md): W-FR-a4p7-aff-1 ("To try another plan, press Restart and move your
//    levees.") is a SECOND caption on the combined a4p5 tour's Levees step, after W-FR-a4p5-aff-1: two rows on one
//    anchor are drawn together in the one caption box, in table order (features/tour-captions.ts). Was: listed above as
//    not shown ("the a4p5 tour rings only Levees, which carries W-FR-a4p5-aff-1").
export const FLOOD_FRAMING: ContextFraming = {
  cards: {
    a1p7: ["W-FR-a1p7-frame"],
    a2p1: ["W-FR-a2p1-frame"],
    a2p6: ["W-FR-a2p6-frame"],
    a3p4: ["W-FR-a3p4-frame", "W-FR-a3p4-aff-1"],
    a4p5: ["W-FR-a4p5-frame", "W-FR-a4p7-frame"],
    a5p2: ["W-FR-a5p2-frame"],
    a5p5: ["W-FR-a5p4-frame", "W-FR-a5p4-aff-1", "W-FR-a5p5-frame"],
  },
  tourCaptions: {
    // Plan 031, unit T (T2; docs/completion/031-T.md): the a1p7 tour now ends on Start (features/tour-stops.ts
    // `endOnPlay`, tour=1 only), so W-FR-a1p7-aff-1 ("Start the storm and watch the map as the water
    // spreads."), approved and until now "not shown: no tour step rings Start" (docs/completion/020-FR2.md), is shown on
    // that step. Listed for the owner (031-T-rows.json, T-a1p7-start-caption). Was: maps-tab and time-slider only.
    // Plan 031, unit S (S1; the owner, 2026-12-15, answer 4: "Use \"The graph shows the number of acres of land submerged
    // during a flood.\""; docs/completion/031-S.md): the Graph tab's caption row W-FR-a1p7-aff-graph (approved, the
    // owner's sentence). Was: no row for graph-tab, so unit Q gave that stop the first-use gloss wording W4-flood-size.
    a1p7: [
      { anchor: "graph-tab", row: "W-FR-a1p7-aff-graph" },
      { anchor: "maps-tab", row: "W-FR-a1p7-aff-3" },
      { anchor: "time-slider", row: "W-FR-a1p7-aff-2" },
      { anchor: "start-stop-button", row: "W-FR-a1p7-aff-1" },
    ],
    a2p6: [{ anchor: "gauge-1-tab", row: "W-FR-a2p6-aff-2" }],
    // Plan 024, round 4, FR-a4p7 (unit AP4; was [W-FR-a4p5-aff-1 alone]): a4p7's line second, on the same Levees step.
    a4p5: [
      { anchor: "levees-button", row: "W-FR-a4p5-aff-1" },
      { anchor: "levees-button", row: "W-FR-a4p7-aff-1" },
    ],
    a5p5: [{ anchor: "levees-button", row: "W-FR-a5p5-aff-1" }],
  },
};

export const FLOOD_CONTEXT: CurriculumContext = {
  decks: FLOOD_CONTEXT_DECKS,
  // Plan 020, unit FR2: and the framing rows (W-FR-*), read after the W-CX rows. Was FLOOD_CONTEXT_WORDS.
  wording: [...FLOOD_CONTEXT_WORDS, ...FLOOD_FRAMING_WORDS],
  framing: FLOOD_FRAMING,
  controls: { back: "W-CX-back", next: "W-CX-next", dot: "W-CX-dot", reopen: "W-CX-reopen", questionTitle: "W-CX-question-title" },
};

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
import { FLOOD_CONTEXT_WORDS, type ContextDeck, type ContextPicture, type CurriculumContext } from "@hazbot/contracts";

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
    question: null,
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
    question: null,
  },
  {
    id: "flood-open",
    kind: "open",
    page: "open",
    slides: [
      { ...s("open", 1), sentences: ["W-CX-open-1-body"], picture: model("model-past-street.jpg", "model-present-street.jpg", "model-future-street.jpg") },
      // CX2 (the owner, 2026-12-09, on open-3: "Use this text on the previous slide"; the orchestrator's best guess):
      // open-3's sentences follow open-2's own, and the open-3 slide is gone (its title row is withdrawn).
      { ...s("open", 2), sentences: ["W-CX-open-2-body", "W-CX-open-3-body", "W6-no-damage"], picture: model("model-controls.jpg") },
    ],
    question: null,
    reopenOn: ["open"],
  },
];

export const FLOOD_CONTEXT: CurriculumContext = {
  decks: FLOOD_CONTEXT_DECKS,
  wording: FLOOD_CONTEXT_WORDS,
  controls: { back: "W-CX-back", next: "W-CX-next", dot: "W-CX-dot", reopen: "W-CX-reopen", questionTitle: "W-CX-question-title" },
};

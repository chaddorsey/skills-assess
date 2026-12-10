// The pre-simulation opening (plan 010, unit C11; docs/completion/C11.md): a
// short captioned clip, then two open questions, before the simulation's first
// page is explored. Behind the page switch `opening=modal|beside` (form A: a
// modal over the page; form B: beside the simulation in the page's own
// column). Shown only on the first page of each simulation's first activity.
//
// Const data only (contracts exports no function, K4). The wording is the
// owner's and is fixed (C11.md, "The owner's answers to the four open points"
// and "The clips and their captions"): one table per simulation, never varied.
// The captions are burned into each clip and are carried here as text for
// assistive technology. The credits list the footage in each clip, from
// apps/activity/public/opening/SOURCES.md; three wildfire shots are CC BY 2.0
// (Bureau of Land Management) and one flood shot CC BY 4.0, whose licences
// require the attribution shown.

export const OPENING_FORMS = ["modal", "beside"] as const;
export type OpeningForm = (typeof OPENING_FORMS)[number];

// Plan 028, unit OP (docs/completion/028-OP.md): "evo-opening" appended last, so the two existing ids keep their places.
export const OPENING_IDS = ["wildfire-opening", "flood-opening", "evo-opening"] as const;
export type OpeningId = (typeof OPENING_IDS)[number];

// `know`: "What do you know about … and what causes them?"; `wonder`: "What
// are some things you wonder about or would like to know about …?" (the two
// questions the opening page asks, OpeningContent.questions). `connect`: the
// system-view question of plan 012 unit G16 (claims/claim-reading.ts,
// SYSTEM_VIEW_QUESTIONS; its wording approved by the owner on 2026-12-04, ruling 18), recorded as an
// answer in a showing of the simulation's opening; no page asks it yet.
export const OPENING_QUESTION_IDS = ["know", "wonder", "connect"] as const;
export type OpeningQuestionId = (typeof OPENING_QUESTION_IDS)[number];

// The three kinds of `opening` record entry (evidence.ts, OpeningEntry).
export const OPENING_PHASES = ["shown", "answer", "dismissed"] as const;
export type OpeningPhase = (typeof OPENING_PHASES)[number];

export interface OpeningCredit {
  // The source's own title.
  readonly title: string;
  readonly author: string;
  readonly licence: string;
  // The licence's deed, for a Creative Commons licence; null for public domain.
  readonly licenceUrl: string | null;
  readonly sourceUrl: string;
}

export interface OpeningContent {
  readonly id: OpeningId;
  // The simulation's key and the one page the opening is shown on.
  readonly sim: string;
  readonly page: string;
  readonly clip: {
    // Served by the page from apps/activity/public/opening/.
    readonly src: string;
    readonly poster: string;
    // Burned into the clip, in this order; also the page's text for assistive technology.
    readonly captions: readonly [string, string, string];
  };
  readonly questions: readonly [
    { readonly id: "know"; readonly text: string },
    { readonly id: "wonder"; readonly text: string },
  ];
  readonly credits: readonly OpeningCredit[];
}

const CC_BY_2 = "https://creativecommons.org/licenses/by/2.0/";
const CC_BY_4 = "https://creativecommons.org/licenses/by/4.0/";

// Wildfire: Activity 2 page 3 ("Not all wildfires behave the same way"), the
// first page with the simulation in the first activity that has one (Activity
// 1 has no simulation page: docs/pedagogy/wildfire-model/PAGES.md).
export const WILDFIRE_OPENING = {
  id: "wildfire-opening",
  sim: "wildfire-model",
  page: "a2p3",
  clip: {
    src: "/opening/wildfire-opening.mp4",
    poster: "/opening/wildfire-opening.jpg",
    captions: [
      "Wildfires affect people all over the world.",
      "They can damage homes and change landscapes.",
      "Wildfires may have affected you or people you know.",
    ],
  },
  questions: [
    { id: "know", text: "What do you know about wildfires and what causes them?" },
    { id: "wonder", text: "What are some things you wonder about or would like to know about wildfires?" },
  ],
  credits: [
    {
      title: "Perry Fire Video",
      author: "BLM Nevada, Bureau of Land Management",
      licence: "CC BY 2.0",
      licenceUrl: CC_BY_2,
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Perry_Fire_Video_(43953516241).webm",
    },
    {
      title: "Tanker drops on central Washington wildfire",
      author: "Richard Parrish, Bureau of Land Management",
      licence: "CC BY 2.0",
      licenceUrl: CC_BY_2,
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tanker_drops_on_central_Washington_wildfire_(35722492706).webm",
    },
    {
      title: "Helicopter water drop on the Boxcar Fire",
      author: "Lisa McNee, Bureau of Land Management",
      licence: "CC BY 2.0",
      licenceUrl: CC_BY_2,
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Helicopter_water_drop_on_the_Boxcar_Fire_(28105829357).webm",
    },
    {
      title: "California Army National Guard Members View Wildfire Devastation",
      author: "Sgt. 1st Class Whitney Hughes, National Guard Bureau",
      licence: "Public domain",
      licenceUrl: null,
      sourceUrl: "https://www.dvidshub.net/video/949649/california-army-national-guard-members-view-wildfire-devastation",
    },
  ],
} as const satisfies OpeningContent;

// Flood: Activity 1 page 7 ("Flood Explorer"), the first page of the first
// activity, and the only one of Activity 1 with the simulation
// (apps/activity/src/sims/flooding-model/pages.json).
export const FLOOD_OPENING = {
  id: "flood-opening",
  sim: "flooding-model",
  page: "a1p7",
  clip: {
    src: "/opening/flood-opening.mp4",
    poster: "/opening/flood-opening.jpg",
    captions: [
      "Floods affect people all over the world.",
      "They can damage homes and change landscapes.",
      "Floods may have affected you or people you know.",
    ],
  },
  questions: [
    { id: "know", text: "What do you know about floods and what causes them?" },
    { id: "wonder", text: "What are some things you wonder about or would like to know about floods?" },
  ],
  credits: [
    {
      title: "Bright Angel Flash Flood",
      author: "Grand Canyon NPS, K. Hensel",
      licence: "CC BY 4.0",
      licenceUrl: CC_BY_4,
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Bright_Angel_Flash_Flood_(55504573056).webm",
    },
    {
      title: "Texas Army National Guard Soldiers Rescue Residents of Flooded Areas",
      author: "Texas Army National Guard",
      licence: "Public domain",
      licenceUrl: null,
      sourceUrl: "https://www.dvidshub.net/video/546806/texas-army-national-guard-soldiers-rescue-residents-flooded-areas",
    },
    {
      title: "U.S. Coast Guard Flood PUNT Team Rescue Hurricane Harvey",
      author: "Alana Miller, U.S. Coast Guard",
      licence: "Public domain",
      licenceUrl: null,
      sourceUrl: "https://www.dvidshub.net/video/546166/us-coast-guard-flood-punt-team-rescue-hurricane-harvey",
    },
    {
      title: "Hurricane Harvey Relief",
      author: "Staff Sgt. Rion Ehrman, Air Force Public Affairs Agency",
      licence: "Public domain",
      licenceUrl: null,
      sourceUrl: "https://www.dvidshub.net/video/547414/hurricane-harvey-relief",
    },
  ],
} as const satisfies OpeningContent;

// Evolution Readiness: plan 028, unit OP (docs/completion/028-OP.md). Activity 1 page 1 ("Flowerpots with one plant
// (sunlight)"), the first page of the first activity and the simulation's default page
// (apps/activity/src/sims/evolution-readiness/pages.json). The captions and the two questions are the owner's exact
// words, approved on 2026-12-10 (docs/completion/028-OWNER-ANSWERS-2026-12-10.md, rows D-opening-captions,
// D-opening-know, D-opening-wonder: "approve as drafted"); like wildfire's and flood's they are fixed, not wording-table
// rows, and need no drafts=1. The clip and its poster are NOT yet on disk: the footage awaits the owner's look at each
// candidate (D-opening-footage; docs/completion/028-OP-candidates.md), so `credits` is empty until the clip is built,
// and the clip's `error` handler (features/opening.ts buildOpening) takes the student straight to the questions.
export const EVO_OPENING = {
  id: "evo-opening",
  sim: "evolution-readiness",
  page: "a1p1",
  clip: {
    src: "/opening/evo-opening.mp4",
    poster: "/opening/evo-opening.jpg",
    captions: [
      "Plants and animals live almost everywhere on Earth.",
      "Some do well in one place and poorly in another.",
      "You may have noticed this where you live.",
    ],
  },
  questions: [
    { id: "know", text: "What do you know about how plants and animals survive in the places they live?" },
    { id: "wonder", text: "What are some things you wonder about or would like to know about how living things survive when a place changes?" },
  ],
  credits: [],
} as const satisfies OpeningContent;

// Plan 018, unit I3 (the owner's answer c5: the opening names the river town and the coming storm): an opening's
// scenario caption, as the id of a row of the flood scaffolding wording table (FLOOD_SCAFFOLD_WORDS, W7). Its words
// come only through features/scaffold-words.ts (TD5): shown when the row is approved, or marked as a draft with
// `drafts=1`, else not drawn at all. Kept apart from FLOOD_OPENING so its approved captions and questions are not
// touched. The "Why?" plan 018 I3 also named is withdrawn by the owner (D16: "If we already have three questions in
// the opening, we don't need a "Why?" there."): nothing here asks it.
export const OPENING_SCENARIO_CAPTIONS: { readonly [id in OpeningId]?: string } = {
  "flood-opening": "W7-caption",
};

// One table per simulation, by simulation key. A simulation not listed has no opening.
export const OPENINGS: { readonly [sim: string]: OpeningContent } = {
  "wildfire-model": WILDFIRE_OPENING,
  "flooding-model": FLOOD_OPENING,
  // Plan 028, unit OP.
  "evolution-readiness": EVO_OPENING,
};

// The opening's other words (C11: "Start Exploring" is the owner's; the rest
// are minimal and listed in docs/completion/C11.md for the owner's review).
export const OPENING_WORDS = {
  startExploring: "Start Exploring",
  toQuestions: "Go to the questions",
  watchAgain: "Watch again",
  credits: "Credits",
  creditsChanged: "The clips were cut, scaled and captioned from these sources.",
  creditsDod: "The appearance of U.S. Department of Defense visual information does not imply or constitute DoD endorsement.",
} as const;

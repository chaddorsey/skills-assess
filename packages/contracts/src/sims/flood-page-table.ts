// Flood's page table: one row per Flood Explorer page, authored from the mined
// curriculum, as facts about what each page asks and offers. Plan 011, unit F1.
// Types and const data only (the package exports no function).
//
// What this table is not: it holds no rule about what a student should have
// done. `prescribed` is what the page's own text tells the student to set,
// recorded as a fact (plan 011, decision D5), never as a requirement. `targets`
// is what the page's text asks the student to vary. Both are authored by the
// orchestrator and are for the owner to review as a sheet
// (docs/pedagogy/review/flood-page-table.md) before unit F3 reads them (D4).
//
// Sources, cited per row as `file:line` (line of the item's heading line):
//   PAGES  = docs/pedagogy/flooding-model/PAGES.md
//   PAGEJ  = apps/activity/src/sims/flooding-model/pages.json (the parameters)
//   INV    = docs/sims/flooding-model/INVENTORY.md (what each parameter does)
//   LESSON = docs/pedagogy/store/lesson.json (inquiry type, per page)
// Where two sources disagree, both are recorded in the row's `flags`.

import type { FloodPageId } from "./flooding-model";

// Page ids are `FloodPageId` in ./flooding-model.
// The five settings, spelled as the reporting layer names them. Since plan 011
// unit F2 this is the one list: apps/activity/src/sims/flooding-model/facts/settings.ts
// FLOOD_SETTINGS is this constant, and the reporting layer re-exports that.
export const FLOOD_PAGE_SETTING_IDS = ["rain-amount", "storm-length", "starting-water-level", "time-period", "levees"] as const;
export type FloodPageSettingId = (typeof FLOOD_PAGE_SETTING_IDS)[number];


// Value spellings as a run's set-up carries them (`SimulationStarted.data`, INV
// lines 187-192): rainIntensity light/medium/heavy/extreme; startingWaterLevel
// low/medium/high; activeTimePeriod past/present/future; stormDuration is a
// number of days. Levees are recorded as positions, not as a count.
export type FloodRainAmount = "light" | "medium" | "heavy" | "extreme";
export type FloodWaterLevel = "low" | "medium" | "high";
export type FloodTimePeriod = "past" | "present" | "future";
// The page's word for a storm length (the menu's Short / Medium / Long / Very Long).
export type FloodStormWord = "short" | "medium" | "long" | "very long";
export type FloodDisplay = "maps" | "graph" | "gauge1" | "gauge2" | "gauge3";
export type FloodInquiry = "causal" | "forecasting" | "mitigation";

// D1: the order of each ordered setting, lowest first. A direction ("more
// rain") may be said only along these lists. Levees have no order here (D3:
// any change in positions is a difference). Storm length is ordered by days;
// the words' order below is the menu's order, and every word's days are
// established (see FLOOD_STORM_LENGTHS: short 1 and very long 4 were measured
// in plan 011 unit F6).
export const FLOOD_SETTING_ORDER = {
  "rain-amount": ["light", "medium", "heavy", "extreme"],
  "storm-length": ["short", "medium", "long", "very long"],
  "starting-water-level": ["low", "medium", "high"],
  "time-period": ["past", "present", "future"],
} as const satisfies { readonly [S in Exclude<FloodPageSettingId, "levees">]: readonly string[] };

// A storm length's days, as a run's set-up records it (`stormDuration`).
// Established: medium is 2 (INV line 82: `rainDuration` default 2 days, and INV
// line 213 calls the default "medium storm"); long is 3 (captured records:
// fixtures/flooding-model/log-stream-a2p1.jsonl lines 3 and 5, a
// `StormDurationUpdated` of "Long" followed by a `SimulationStarted` with
// `stormDuration` 3). Short is 1 and very long is 4: measured in plan 011 unit
// F6 (docs/completion/011-F6.md, section 6(b)) on a5p4, choosing each word as
// the student: the simulation's `rainDurationInDays` and the run's
// `SimulationStarted.stormDuration` were 1 and 4 (and the menu items'
// `data-value` attributes are 1, 2, 3, 4). Until F6 they were `null`
// (INV line 82 gives only the clamp 1..4).
// Rain timing (plan 012 unit G7c, from the probe of unit G7b,
// docs/completion/012-G7b.md, "The measurements" and "Proposal"): on every page
// and every rain amount measured, the rain starts at simulated hour 24 (day 1,
// the simulation's `rainStartDay` 1) and stops at hour 24 + 24 x the storm's
// days. The rain covers hours [rainStartHour, rainStopHour). Hours are simulated
// hours from the run's start, the index of the time-course entry's `area` series
// (one point per hour). A sibling table was not needed: the timing is a pure
// function of the storm length, so it sits in the entry for that length.
// `apps/activity/src/sims/flooding-model/pages.json` sets no timing key on any
// page (a test holds that), so the table holds for every page.
export const FLOOD_STORM_LENGTHS = [
  { word: "short", days: 1, daysNote: "measured in F6 (rainDurationInDays and SimulationStarted.stormDuration, a5p4): docs/completion/011-F6.md 6(b)", rainStartHour: 24, rainStopHour: 48 },
  { word: "medium", days: 2, daysNote: "INV:82 (default rainDuration 2) and INV:213 (default is the medium storm)", rainStartHour: 24, rainStopHour: 72 },
  { word: "long", days: 3, daysNote: "fixtures/flooding-model/log-stream-a2p1.jsonl:3,5 (Long, then stormDuration 3); docs/completion/S3.md:360-361", rainStartHour: 24, rainStopHour: 96 },
  { word: "very long", days: 4, daysNote: "measured in F6 (rainDurationInDays and SimulationStarted.stormDuration, a5p4): docs/completion/011-F6.md 6(b)", rainStartHour: 24, rainStopHour: 120 },
] as const satisfies readonly { readonly word: FloodStormWord; readonly days: number | null; readonly daysNote: string; readonly rainStartHour: number; readonly rainStopHour: number }[];

export interface FloodPageSource {
  // `file:line (item)` of where the page's text says it.
  readonly ref: string;
  // A short verbatim passage from that item (checked against PAGES.md by a test).
  readonly quote: string;
}

export interface FloodPrescribed {
  readonly setting: FloodPageSettingId;
  // Values the page tells the student to set, in a run's spelling (storm
  // length: the page's word). More than one when the page names several (a2p6's
  // three water levels; a5p2's two runs). Empty for levees.
  readonly values: readonly string[];
  // storm-length only: the days for each word in `values`, same order; null where not established.
  readonly days?: readonly (number | null)[];
  // levees only: the number of levees the page tells the student to place. A run records positions.
  readonly leveeCount?: number;
  readonly source: string;
}

export type FloodFlagKind = "disagreement" | "unknown" | "note";
export interface FloodPageFlag {
  readonly kind: FloodFlagKind;
  // The row field the flag is about.
  readonly field: "asks" | "targets" | "prescribed" | "offered" | "leveesAvailable" | "displays" | "comparesWith" | "inquiry";
  readonly text: string;
}

export interface FloodPageOffered {
  // Values available on the page, from its parameters and the upstream defaults.
  readonly "rain-amount": readonly FloodRainAmount[];
  readonly "storm-length": readonly FloodStormWord[];
  readonly "starting-water-level": readonly FloodWaterLevel[];
  readonly "time-period": readonly FloodTimePeriod[];
}

export interface FloodPageRow {
  readonly id: FloodPageId;
  readonly title: string;
  // What the page asks the student to investigate, paraphrased from `askSources`.
  readonly asks: string;
  readonly askSources: readonly FloodPageSource[];
  // Settings the page asks the student to vary. May be empty.
  readonly targets: readonly FloodPageSettingId[];
  // Settings the page tells the student to set, and the values (a fact, D5).
  readonly prescribed: readonly FloodPrescribed[];
  readonly offered: FloodPageOffered;
  readonly leveesAvailable: boolean;
  readonly leveesMax: number;
  readonly displays: readonly FloodDisplay[];
  // D7: "a-given-picture" means the comparison target is a picture the page
  // shows, outside the record; its numbers are not typed in anywhere here.
  readonly comparesWith: "runs" | "a-given-picture";
  readonly inquiry: FloodInquiry;
  readonly flags: readonly FloodPageFlag[];
}

const PAGES = "docs/pedagogy/flooding-model/PAGES.md";

// Plan 011, unit F7: the one entry (the days for Short and Very Long) is
// removed; F6 measured them (FLOOD_STORM_LENGTHS). The list is kept, empty, so
// a later unknown has its place and the review sheet still prints one.
export const FLOOD_PAGE_TABLE_UNKNOWNS: readonly string[] = [];

export const FLOOD_PAGE_TABLE = [
  {
    id: "a1p7",
    title: "Flood Explorer",
    asks: "Set up one large storm (Amount of Rain heavy, Storm Duration long, Starting Water Level medium), start the run, and watch the area along the river; the questions then compare the run with the prediction made on the previous page and read the graph.",
    askSources: [
      { ref: `${PAGES}:381 (Text 161031)`, quote: "adjusting the Amount of Rain to heavy and the Storm Duration to long. The Starting Water Level should stay set at medium." },
      { ref: `${PAGES}:361 (Text 161030)`, quote: "On the previous page, you made a prediction about which areas would flood first" },
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:381` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:381` },
      { setting: "starting-water-level", values: ["medium"], source: `${PAGES}:381` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: "Closed by measurement (docs/completion/011-F6.md, 6(a)): on our page Very Long is not offered. The embed URL in PAGES.md:387 spells the key `&?veryLongStorm=false` (a question mark inside the name), but our page does not load that URL: it passes pages.json's clean keys, and in the running simulation config.veryLongStorm was false and the storm menu offered Short, Medium and Long only." },
    ],
  },
  {
    id: "a2p1",
    title: "Let it Rain",
    asks: "Run the model with several different rain storms, adjusting both Amount of Rain and Storm Duration, with Starting Water Level kept at medium, and keep track of the runs; the size of flooding is the total flooded area on the graph.",
    askSources: [
      { ref: `${PAGES}:567 (Text 161035)`, quote: "run the model with several different types of rain storms. You can adjust both the Amount of Rain and the Storm Duration. (The Starting Water Level should stay set at medium.)" },
    ],
    targets: ["rain-amount", "storm-length"],
    prescribed: [{ setting: "starting-water-level", values: ["medium"], source: `${PAGES}:567` }],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "prescribed", text: "One question on this page (PAGES.md:587, Multiple Choice 22266) says to run heavy rain and a long storm with the water level at medium. The page's own investigation asks for several different storms, so heavy and long are not recorded as prescribed; the owner may want them recorded as a second, question-level set of values." },
    ],
  },
  {
    id: "a2p6",
    title: "Starting Water Level",
    asks: "Set Amount of Rain to heavy and Storm Duration to medium, run the model three times with a different Starting Water Level for each run (low, medium, high), and examine the three stream gauges under all three conditions.",
    askSources: [
      { ref: `${PAGES}:917 (Text 161043)`, quote: "set the Amount of Rain to heavy and the Storm Duration to medium." },
      { ref: `${PAGES}:917 (Text 161043)`, quote: "run the model three times with a different Starting Water Level for each run: low, medium, and high." },
    ],
    targets: ["starting-water-level"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:917` },
      { setting: "storm-length", values: ["medium"], days: [2], source: `${PAGES}:917` },
      { setting: "starting-water-level", values: ["low", "medium", "high"], source: `${PAGES}:917` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: "Closed by measurement (docs/completion/011-F6.md, 6(a)): on our page Very Long is not offered and this page's rainStrength applies. The embed URL in PAGES.md:927 spells `&?veryLongStorm=false`, `&?view3d=true` and `&?rainStrength= [...]`, but our page passes pages.json's clean keys: config.veryLongStorm was false, the menu offered Short, Medium and Long, and config.rainStrength was [0.0025, 0.005, 0.009, 0.02]." },
      { kind: "note", field: "offered", text: "rainStrength is the river rise per rain level (INV:94, default [0.0025,0.005,0.0075,0.02]); this page's value for the third level (heavy) is 0.009 instead of 0.0075. It changes what heavy does, not which values are offered." },
    ],
  },
  {
    id: "a3p4",
    title: "Local effects",
    asks: "Look at a given snapshot of a flood in Silverton (past map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for Silver City (present map) under the same conditions (rain heavy, storm long, water level high) and compare the two floods using the map and the graph.",
    askSources: [
      { ref: `${PAGES}:1213 (Text 161052)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:1213 (Text 161052)`, quote: "run the Flood Explorer for Silver City under the same conditions." },
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1213` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1213` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:1213` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "a-given-picture",
    inquiry: "causal",
    flags: [
      { kind: "note", field: "comparesWith", text: "The page's comparison is with a given snapshot of Silverton in the past (D7). That picture is outside the record; no number from it is typed into this table. The page's questions name its conditions as heavy, long, high (PAGES.md:1193, Text 161050)." },
      { kind: "note", field: "offered", text: "Plan 020 unit PA2 (the owner, 2026-12-08: \"Turn on the past/present for 2.\"): pages.json adds timePeriodButtons=true, so the simulation's own Past / Present / Future buttons show on the Maps tab (the URL wins over the present preset's timePeriodButtons: false, INV section 2) and the student can run the past map beside the present one; the Future button shows too (the simulation has no way to hide one button). The page opens on the present map (preset=present). The URL's permeabilityValues [0.004,0.002,0.0008] and maxLevees 0 stay in force on every map (measured, docs/completion/020-PA2.md). Was: time period fixed to present by the preset." },
    ],
  },
  {
    id: "a4p5",
    title: "Levees",
    // Plan 020, unit PA3: a4p5 is the combined page of a4p5 and a4p7 (a4p7 retired into it, FLOOD_RETIRED_PAGES), so
    // its asks, sources, prescribed values and flags are the union of the two rows (a4p7's row below is kept unchanged,
    // as the facts of the retired page that old records name). Was a4p5's own. The parameters are identical, so offered,
    // levees and displays are unchanged.
    asks: "Find which areas flood when the model is set for heavy rain, a long storm and a high starting water level; then place levees along the river (up to 10) to protect the hospital, run the model, and explain how the levees' location affected the hospital and the area across the river. Then (a4p7, combined here): run several experiments with Amount of Rain heavy, Storm Duration long and Starting Water Level medium, placing levees around the river (on one or both banks) to minimize flood damage risks.",
    askSources: [
      { ref: `${PAGES}:1655 (Text 165708)`, quote: "investigate which areas are prone to flood when the Flood Explorer is set for a heavy rain, long duration storm when the starting water level is high." },
      { ref: `${PAGES}:1663 (Text 161062)`, quote: "The Mayor of Silver City is planning to build levees to protect the hospital." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Run several experiments with the Amount of Rain set to heavy, the Storm Duration to long, and the Starting Water Level at medium." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Place levees around the river to minimize flood damage risks." },
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1655; ${PAGES}:1789` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1655; ${PAGES}:1789` },
      { setting: "starting-water-level", values: ["medium", "high"], source: `${PAGES}:1655 (high); ${PAGES}:1789 (medium)` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"],
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "The page does not use the word vary for levees; it asks the student to place them. Levees are listed as the target because placing them is the page's investigation (the inquiry type is mitigation). The owner may rule it is not a target." },
      { kind: "note", field: "targets", text: "As on a4p5, levees are listed as the target because the page asks for several experiments that place levees; the page does not say vary." },
      { kind: "note", field: "prescribed", text: "Plan 020 unit PA3 (the owner, 2026-12-08: \"Also agree on the combines and keep separates\"): a4p7 (\"Can you protect everyone?\") is combined into this page, whose parameters are identical. The prescribed values are the union of the two pages' instruction runs: a4p5's heavy, long, high (PAGES.md:1655) and a4p7's heavy, long, medium (PAGES.md:1789); the starting water level lists both. a4p7's own row is kept as the retired page's facts." },
    ],
  },
  {
    id: "a4p7",
    title: "Can you protect everyone?",
    asks: "Run several experiments with Amount of Rain heavy, Storm Duration long and Starting Water Level medium, placing levees around the river (on one or both banks) to minimize flood damage risks.",
    askSources: [
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Run several experiments with the Amount of Rain set to heavy, the Storm Duration to long, and the Starting Water Level at medium." },
      { ref: `${PAGES}:1789 (Text 161066)`, quote: "Place levees around the river to minimize flood damage risks." },
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:1789` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:1789` },
      { setting: "starting-water-level", values: ["medium"], source: `${PAGES}:1789` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy"],
      "storm-length": ["short", "medium", "long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"],
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "As on a4p5, levees are listed as the target because the page asks for several experiments that place levees; the page does not say vary." },
      { kind: "note", field: "asks", text: "Plan 020 unit PA3: RETIRED. This page is combined into a4p5 (contracts FLOOD_RETIRED_PAGES) and is no longer served or in pages.json; the row is kept unchanged as the facts of the page that records written before PA3 name." },
    ],
  },
  {
    id: "a5p2",
    title: "Extreme Rainfall",
    asks: "Run two experiments and record the maximum acres flooded in each: first Amount of Rain heavy, Storm Duration long, Starting Water Level high; then Amount of Rain extreme, Storm Duration very long, Starting Water Level high.",
    askSources: [
      { ref: `${PAGES}:1907 (Text 161069)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:1907 (Text 161069)`, quote: "Now, set the Amount of Rain to extreme, the Storm Duration to very long, and the Starting Water Level to high." },
    ],
    targets: ["rain-amount", "storm-length"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy", "extreme"], source: `${PAGES}:1907` },
      { setting: "storm-length", values: ["long", "very long"], days: [3, 4], source: `${PAGES}:1907` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:1907` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["present"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "forecasting",
    flags: [
      { kind: "note", field: "targets", text: "The page's two experiments differ in both rain amount and storm length at once (heavy and long, then extreme and very long), with the water level held at high. Both are listed as targets; the page itself changes them together." },
      { kind: "note", field: "offered", text: "pages.json has no extremeRain or veryLongStorm for this page; the upstream defaults are true for both (INV:84-85), so Extreme and Very Long are offered. They are derived from the defaults, not from a stated parameter." },
    ],
  },
  {
    id: "a5p4",
    title: "Future problems",
    asks: "Look at a given snapshot of a flood in Silver City (present map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for the Silver Metropolis map (future) with the same conditions (rain heavy, storm long, water level high) and compare using the graphs.",
    askSources: [
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "It shows a flood in Silver City for a heavy, long rainstorm with a high starting water level." },
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
    ],
    targets: [],
    prescribed: [
      { setting: "rain-amount", values: ["heavy"], source: `${PAGES}:2031` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:2031` },
      { setting: "starting-water-level", values: ["high"], source: `${PAGES}:2031` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"],
    },
    leveesAvailable: false,
    leveesMax: 0,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "a-given-picture",
    inquiry: "forecasting",
    flags: [
      { kind: "note", field: "comparesWith", text: "The page's comparison is with a given snapshot of Silver City now (D7). That picture is outside the record; no number from it is typed into this table." },
      { kind: "note", field: "asks", text: "Plan 020 unit PA3: RETIRED. This page is combined into a5p5 (contracts FLOOD_RETIRED_PAGES; a5p5's URL, with this page's timePeriodButtons=true) and is no longer served or in pages.json; the row is kept unchanged as the facts of the page that records written before PA3 name." },
      { kind: "note", field: "offered", text: "Plan 020 unit PA2 (the owner, 2026-12-08: \"Add a Present for 3.\"): pages.json adds timePeriodButtons=true, so a Present button shows beside Future on the Maps tab (the Past button shows too; the simulation has no way to hide one button). The page opens on the future map (preset=future). This page's rainStrength [0.0025,0.005,0.0125,0.01] and permeabilityValues [0.009,0.0009,0.0001] are URL values, so they stay in force on the present map too (measured, docs/completion/020-PA2.md): the present map here is not a3p4's present map. Was: time period fixed to future by the preset." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): pages.json has extremeRain=true and no veryLongStorm; in the running simulation config.veryLongStorm was true (the upstream default, INV:85) and the storm menu offered Very Long (4 days)." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): this page's rainStrength=[0.0025,0.005,0.0125,0.01] applies on our page (config.rainStrength had these values; PAGES.md:2093's `&?rainStrength=...` is not what our page loads). So heavy (0.0125) raises the river more than extreme (0.01). Rain amount is still ordered by name, light < medium < heavy < extreme (D1; the owner's ruling, 011-F1.md review item 5)." },
    ],
  },
  {
    id: "a5p5",
    title: "Future floods",
    // Plan 020, unit PA3: a5p5 is the combined page of a5p4 and a5p5 (a5p4 retired into it, FLOOD_RETIRED_PAGES): its
    // asks, sources, prescribed values and flags are the union of the two rows, a5p4's first (its page came first). The
    // URL is a5p5's plus a5p4's timePeriodButtons=true, so every map is offered. a5p4's row below is kept unchanged.
    asks: "(a5p4, combined here) Look at a given snapshot of a flood in Silver City (present map) for a heavy, long storm with a high starting water level; then run the Flood Explorer for the Silver Metropolis map (future) with the same conditions (rain heavy, storm long, water level high) and compare using the graphs. Then place 10 levees on the future map to minimize the impacts of flooding for as many people as possible, with Amount of Rain extreme, Storm Duration long and Starting Water Level medium, run the model, and say whether the levees were effective for the most people.",
    askSources: [
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "It shows a flood in Silver City for a heavy, long rainstorm with a high starting water level." },
      { ref: `${PAGES}:2031 (Text 161072)`, quote: "Set the Amount of Rain to heavy, the Storm Duration to long, and the Starting Water Level to high." },
      { ref: `${PAGES}:2099 (Text 161075)`, quote: "Add 10 levees to minimize the impacts of flooding for as many people as possible. Set the Amount of Rain to extreme, the Storm Duration to long, and the Starting Water level to medium." },
    ],
    targets: ["levees"],
    prescribed: [
      { setting: "rain-amount", values: ["heavy", "extreme"], source: `${PAGES}:2031 (heavy); ${PAGES}:2099 (extreme)` },
      { setting: "storm-length", values: ["long"], days: [3], source: `${PAGES}:2031; ${PAGES}:2099` },
      { setting: "starting-water-level", values: ["medium", "high"], source: `${PAGES}:2031 (high); ${PAGES}:2099 (medium)` },
      { setting: "levees", values: [], leveeCount: 10, source: `${PAGES}:2099` },
    ],
    offered: {
      "rain-amount": ["light", "medium", "heavy", "extreme"],
      "storm-length": ["short", "medium", "long", "very long"],
      "starting-water-level": ["low", "medium", "high"],
      "time-period": ["past", "present", "future"],
    },
    leveesAvailable: true,
    leveesMax: 10,
    displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
    comparesWith: "runs",
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "The page asks the student to place 10 levees in one scenario; levees are listed as the target because placing them is the page's investigation. The number 10 is recorded in prescribed as a count; a run records levee positions, so the count compares with the number of positions at Start (plus any placed mid-run)." },
      { kind: "note", field: "prescribed", text: "Plan 020 unit PA3 (the owner, 2026-12-08: \"Also agree on the combines and keep separates\"): a5p4 (\"Future problems\") is combined into this page. The prescribed values are the union of the two pages' instruction runs: a5p4's heavy, long, high on the future map (PAGES.md:2031) and a5p5's extreme, long, medium with 10 levees (PAGES.md:2099). a5p4's own row is kept as the retired page's facts." },
      { kind: "note", field: "comparesWith", text: "Plan 020 unit PA3: a5p4's comparison was with a given snapshot of Silver City now (D7); on the combined page the Present button (PA2's timePeriodButtons=true, now on this URL) lets the student run the present map instead, so the combined page compares runs. The snapshot is still in a5p4's text, outside the record." },
      { kind: "note", field: "offered", text: "Plan 020 unit PA3 (with PA2's fix 3, the owner: \"Add a Present for 3.\"): pages.json adds timePeriodButtons=true to this page's URL, as PA2 did on a5p4, so the Past / Present / Future buttons show on the Maps tab; the page opens on the future map (preset=future). This page's rainStrength and permeabilityValues are URL values and stay in force on every map, as measured on a5p4 (docs/completion/020-PA2.md). The URL's maxLevees 10 is in force on every map, as a5p4's maxLevees 0 was (PA2's measurement); where the simulation lets a levee be placed on the past and present maps was not measured by PA3. Was: time period fixed to future by the preset." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): pages.json has no veryLongStorm; in the running simulation config.veryLongStorm was true (the upstream default, INV:85) and the storm menu offered Very Long (4 days)." },
      { kind: "note", field: "offered", text: "Measured (docs/completion/011-F6.md, 6(a)): this page's rainStrength=[0.0025,0.005,0.0125,0.01] applies on our page (config.rainStrength had these values; PAGES.md:2119's `&?rainStrength=...` is not what our page loads). So heavy (0.0125) raises the river more than extreme (0.01). Rain amount is still ordered by name (D1; the owner's ruling, 011-F1.md review item 5)." },
    ],
  },
] as const satisfies readonly FloodPageRow[];

// ---- Plan 018, unit P2: the open flood page (decision D15) ---------------------
//
// One page for our own environment, not a curriculum page, so it has no row in
// FLOOD_PAGE_TABLE (whose rows are the nine pages of sequence 678, each cited to
// PAGES.md) and no entry in pages.json (which five generators read as the
// curriculum's page list: adding it there changes the reveal store's
// `availableOn` for every flood claim; docs/completion/018-P2.md, "Where the page
// lives"). Its parameters are apps/activity/src/sims/flooding-model/open-page.json;
// it exists only when the URL carries `open=1` (SimPages.behindSwitch).
// Nothing here prescribes or targets anything: the page asks nothing of its own.

export const FLOOD_OPEN_PAGE_ID = "open";
export type FloodOpenPageId = typeof FLOOD_OPEN_PAGE_ID;
// The page switch, off by default (plan 018 TD4's proposed name).
export const FLOOD_OPEN_PAGE_SWITCH = "open";

export interface FloodOpenPageRow {
  readonly id: FloodOpenPageId;
  readonly title: string;
  // The URL parameter that must be "1" for the page to exist.
  readonly switch: typeof FLOOD_OPEN_PAGE_SWITCH;
  // The owner's decision the page is built from, verbatim where quoted.
  readonly source: string;
  // The map the page opens on.
  readonly startPeriod: FloodTimePeriod;
  // Values the student can choose; for time-period, through the simulation's own
  // Time Period buttons, between runs only.
  readonly offered: FloodPageOffered;
  readonly leveesAvailable: boolean;
  // The most levees on the map the page opens on.
  readonly leveesMax: number;
  // The most levees per map: the simulation's own presets (presets.ts
  // `getSilverCityPreset`: `maxLevees: time === "past" ? 0 : 10`), which the
  // page leaves in force by setting no `maxLevees` (a URL value would override
  // every map's).
  readonly leveesMaxByPeriod: { readonly [P in FloodTimePeriod]: number };
  readonly displays: readonly FloodDisplay[];
  readonly flags: readonly FloodPageFlag[];
}

export const FLOOD_OPEN_PAGE_ROW = {
  id: FLOOD_OPEN_PAGE_ID,
  title: "Flood Explorer",
  switch: FLOOD_OPEN_PAGE_SWITCH,
  source: "plan 018 decision D15, approved as recommended by the owner on 2026-12-05 (docs/completion/OWNER-ANSWERS-2026-12-05.md, row i1-open-page: \"One open page: present map first; rain, storm length, starting water level free; up to 10 levees; graph and three gauges; map switching only when no run is running\")",
  startPeriod: "present",
  offered: {
    "rain-amount": ["light", "medium", "heavy", "extreme"],
    "storm-length": ["short", "medium", "long", "very long"],
    "starting-water-level": ["low", "medium", "high"],
    "time-period": ["past", "present", "future"],
  },
  leveesAvailable: true,
  leveesMax: 10,
  leveesMaxByPeriod: { past: 0, present: 10, future: 10 },
  displays: ["maps", "graph", "gauge1", "gauge2", "gauge3"],
  flags: [
    { kind: "note", field: "offered", text: "\"Free\" (D15) is read as every value the simulation has: open-page.json sets no extremeRain or veryLongStorm, so the upstream defaults (true, INV:84-85) offer Extreme and Very Long. a4p5 does not offer them; D15 names a4p5 only for its 10 levees." },
    { kind: "note", field: "offered", text: "The map is switched with the simulation's own Time Period buttons (open-page.json `timePeriodButtons=true`; the named presets hide them). The simulation refuses a switch once a run has started, until Restart or Reload (docs/completion/018-M0.md section 3; docs/completion/018-P2.md)." },
    { kind: "note", field: "leveesAvailable", text: "Levees: 10 on the present and future maps, none on the past map (the simulation's own presets). A map switch removes every placed levee (docs/completion/018-P2.md, measured)." },
  ],
} as const satisfies FloodOpenPageRow;

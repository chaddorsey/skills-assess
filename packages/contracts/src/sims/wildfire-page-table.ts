// Wildfire's page table: one row per Wildfire Explorer simulation page (the
// eleven in apps/activity/src/rungs/rungs.json), authored from the mined
// curriculum as facts about what each page asks and offers. Plan 012, decision
// D7, unit D7. Types and const data only (the package exports no function).
//
// It follows the flood table (plan 011, FLOOD_PAGE_TABLE) so the two read
// alike. What this table is not: it holds no rule about what a student should
// have done. `prescribed` is what the page's own text tells the student to set,
// recorded as a fact, never as a requirement. `targets` is what the page's text
// asks the student to investigate. Both are drafted by the orchestrator and are
// for the owner to review as a sheet (docs/pedagogy/review/wildfire-page-table.md)
// before anything reads them.
//
// Sources, cited per row as `file:line` (line of the item's heading line):
//   PAGES   = docs/pedagogy/wildfire-model/PAGES.md (the page text)
//   RUNGS   = apps/activity/src/rungs/rungs.json (each page's URL parameters)
//   PRESETS = docs/research/pedagogy/12-presets.md (what each preset and
//             parameter does, upstream defaults; written from upstream's
//             source, not run in a browser, see its lines 3-5)
//   FACTS   = apps/activity/src/engine/facts/pages.ts (the two pages the
//             reporting layer already knows: a2p3 and a2p5)
//   LESSON  = docs/pedagogy/store/lesson.json (inquiry type, per page)
// Where two sources disagree, both are recorded in the row's `flags`.
//
// Vocabulary. Variables are the engine's FRAME_VARIABLES (drought, wind-speed,
// wind-direction, terrain, vegetation, spark-position). Zone values are spelled
// as a run's set-up spells them (apps/activity/src/engine/facts/setup.ts:
// "Plains", "Forest With Suppression", "Mild Drought"...). Zones are numbered
// as the page and the screen number them, from 1 ("Zone 1"); a run's own
// zoneIndex is 0-based. Wind speed is in miles per hour as the screen shows it
// (a run also records the model unit, which is one fifth: PRESETS 486-499).
// `offered` lists vegetation as the union over the page's zones; where the
// choices differ between zones (Forest with Suppression is offered on a
// Mountains zone only) PRESETS 300-312 holds the per-zone detail.

import type { FrameVariable } from "../engine";

export type WildfirePageId =
  | "a2p3"
  | "a2p4"
  | "a2p5"
  | "a3p2"
  | "a3p3"
  | "a3p4"
  | "a3p5"
  | "a4p1"
  | "a4p4"
  | "a4p6"
  | "a5p5";

// Things a page names that are not frame variables (flagged on each row that has one).
export const WILDFIRE_EXTRA_TARGETS = ["fire-line", "helitack"] as const;
export type WildfireExtraTarget = (typeof WILDFIRE_EXTRA_TARGETS)[number];

export type WildfireTerrain = "Plains" | "Foothills" | "Mountains";
export type WildfireVegetation = "Grass" | "Shrub" | "Forest" | "Forest With Suppression";
export type WildfireDrought = "No Drought" | "Mild Drought" | "Medium Drought" | "Severe Drought";
// What a page shows on screen, beyond the controls every page has (the bottom
// bar: Setup, Spark, Start, Restart, Clear All, Speed; PRESETS 269).
export type WildfireDisplay = "graph" | "vegetation-key" | "zone-lines" | "burn-index" | "town-markers";
export type WildfireComparison = "zones" | "runs" | "given-picture";
export type WildfireInquiry = "causal" | "forecasting" | "mitigation";

export interface WildfirePageSource {
  // `file:line (item)` of where the page's text says it.
  readonly ref: string;
  // A short verbatim passage from that item (checked against PAGES.md by a test).
  readonly quote: string;
}

export interface WildfirePrescribed {
  readonly variable: FrameVariable;
  // Which zone the page says it for (1-based, as the page numbers them);
  // "each" when it names a value per zone, "all" when every zone gets the
  // same one. Absent for wind and sparks that are not tied to a zone.
  readonly zone?: 1 | 2 | 3 | "each" | "all";
  // Values the page tells the student to set, in a run's spelling. Wind speed:
  // miles per hour on the screen. Spark position: "bottom" or "top" (the
  // words the reporting layer uses). Empty when the page names no value (a
  // spark "in each zone").
  readonly values: readonly (string | number)[];
  // Whether the instruction is in the page's instructions or in one of its questions.
  readonly scope: "instructions" | "question";
  readonly note?: string;
  readonly source: string;
}

export type WildfireFlagKind = "disagreement" | "unknown" | "note";
export interface WildfirePageFlag {
  readonly kind: WildfireFlagKind;
  // The row field the flag is about.
  readonly field: "asks" | "targets" | "prescribed" | "offered" | "start" | "tools" | "displays" | "comparesWith" | "inquiry";
  readonly text: string;
}

export interface WildfireStartZone {
  readonly terrain: WildfireTerrain;
  readonly vegetation: WildfireVegetation;
  readonly drought: WildfireDrought;
}

export interface WildfirePageStart {
  readonly zones: readonly WildfireStartZone[];
  // Wind as the preset or URL gives it: model units, degrees the wind blows
  // from, and the miles per hour the screen shows (model units times five).
  readonly wind: { readonly speed: number; readonly direction: number; readonly mph: number };
  // Sparks the page places before the student does (preset or URL).
  readonly presetSparks: number;
}

export interface WildfirePageOffered {
  // Drought levels the Setup slider offers.
  readonly drought: readonly WildfireDrought[];
  // true: Setup lets the student change each zone's terrain; false: locked,
  // and `terrain` is what the zones are.
  readonly terrainEditable: boolean;
  readonly terrain: readonly WildfireTerrain[];
  readonly vegetation: readonly WildfireVegetation[];
  // Wind is never locked (PRESETS 168, 265): speed 0 to 30 miles per hour in
  // steps of 1, direction any angle.
  readonly "wind-speed": { readonly min: 0; readonly max: 30; readonly step: 1; readonly unit: "mph" };
  readonly "wind-direction": "any-angle";
  // Sparks may go in any cell of any zone. `sparksMax` is the cap on sparks in
  // all, which is the zone count (PRESETS 262); the student can place that
  // many less the page's preset sparks (`start.presetSparks`).
  readonly "spark-position": "any-cell";
  readonly sparksMax: number;
}

export interface WildfirePageRow {
  readonly id: WildfirePageId;
  readonly title: string;
  readonly preset: string;
  // What the page asks the student to investigate, paraphrased from `askSources`.
  readonly asks: string;
  readonly askSources: readonly WildfirePageSource[];
  // Variables the page asks the student to investigate. May be empty.
  readonly targets: readonly FrameVariable[];
  // Named things that are not frame variables (fire lines, helitack).
  readonly extraTargets: readonly WildfireExtraTarget[];
  // The target's values the page offers or compares, where the page names them.
  readonly targetValues: { readonly [V in FrameVariable]?: readonly string[] };
  // Settings the page tells the student to set, and the values (a fact).
  readonly prescribed: readonly WildfirePrescribed[];
  // Parts of the set-up the page tells the student to leave alone. The
  // simulation does not enforce this (PRESETS 317-326).
  readonly leaveAlone: readonly ("zones" | "whole-setup")[];
  readonly start: WildfirePageStart;
  readonly offered: WildfirePageOffered;
  readonly zoneCount: 2 | 3;
  readonly tools: { readonly fireLine: boolean; readonly helitack: boolean };
  readonly displays: readonly WildfireDisplay[];
  // Names of the towns drawn on the map (a town is drawn only when the zone
  // under it has its terrain type, PRESETS 112). Empty when there are none.
  readonly towns: readonly string[];
  // "zones": two or more zones within one run; "runs": the student's runs with
  // each other; "given-picture": a picture the page gives, outside the record.
  readonly comparesWith: readonly WildfireComparison[];
  readonly inquiry: WildfireInquiry;
  readonly flags: readonly WildfirePageFlag[];
}

const PAGES = "docs/pedagogy/wildfire-model/PAGES.md";
const PRESETS = "docs/research/pedagogy/12-presets.md";

export const WILDFIRE_PAGE_TABLE_UNKNOWNS = [
  "Measured in the running simulation on 2026-12-03 (docs/completion/012-G5b.md; data in docs/completion/012-G5b-data/): zones, wind, preset sparks, Setup's vegetation, drought, terrain and wind offers, tools, displays and drawn towns equal this table on all eleven pages (13 fields each, 0 differences). Outcomes, colours and the graph's drawing were not measured.",
] as const;

const SPARK_NOTE: WildfirePageFlag = {
  kind: "note",
  field: "offered",
  text: "Measured with a mouse (012-G5b, docs/completion/012-G5b.md section 2): the preset sparks could not be dragged, before Start or after Restart (8 press points per page); a spark the student places can be dragged before Start. Why the preset sparks do not move is not established; the code gives both kinds of marker the same drag handler.",
};

const WIND_DEFAULTS = { min: 0, max: 30, step: 1, unit: "mph" } as const;
const MILD_PLAINS_SHRUB = { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" } as const;
const MILD_MOUNTAIN_SHRUB = { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" } as const;
const CALM = { speed: 0, direction: 0, mph: 0 } as const;
const NO_DROUGHT_SHRUB_3 = [
  { terrain: "Mountains", vegetation: "Shrub", drought: "No Drought" },
  { terrain: "Foothills", vegetation: "Shrub", drought: "No Drought" },
  { terrain: "Plains", vegetation: "Shrub", drought: "No Drought" },
] as const;
const DROUGHT_0_2 = ["No Drought", "Mild Drought", "Medium Drought"] as const;
const ALL_TERRAINS = ["Mountains", "Foothills", "Plains"] as const;
const VEG_G_S_F = ["Grass", "Shrub", "Forest"] as const;
const VEG_ALL = ["Grass", "Shrub", "Forest", "Forest With Suppression"] as const;
const SETUP_TERRAINS = ["Plains", "Foothills", "Mountains"] as const;

export const WILDFIRE_PAGE_TABLE = [
  {
    id: "a2p3",
    title: "Not all wildfires behave the same way",
    preset: "plainsTwoZone",
    asks: "Compare how drought level affects wildfire spread: set up two zones to match two photos (Photo 1 dry hills, Photo 2 green hills), place one spark in each zone, start the model, and compare the spread in the two zones.",
    askSources: [
      { ref: `${PAGES}:497 (Text 175359)`, quote: "Your first investigation with Wildfire Explorer will compare how drought level, like in the photos above, may affect wildfire spread." },
      { ref: `${PAGES}:505 (Text 174906)`, quote: "Adjust the terrain type, vegetation type, and drought index to match Photo 1." },
      { ref: `${PAGES}:505 (Text 174906)`, quote: "Adjust the terrain type, vegetation type, and drought index to match Photo 2." },
      { ref: `${PAGES}:505 (Text 174906)`, quote: "Place one Spark in each zone." },
    ],
    targets: ["drought"],
    extraTargets: [],
    targetValues: { drought: DROUGHT_0_2 },
    prescribed: [
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES}:505` },
    ],
    leaveAlone: [],
    start: { zones: [MILD_PLAINS_SHRUB, MILD_PLAINS_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page tells the student to adjust terrain type, vegetation type and drought index in each zone to match two photos, and says the investigation compares drought level. Drought is the target here, as in apps/activity/src/engine/facts/pages.ts (a2p3: target drought). The page's wording would also allow terrain and vegetation to differ between the zones; they are not listed as targets because the page names drought as what is compared." },
      { kind: "unknown", field: "prescribed", text: "The values to match the photos are not in the page text: the photos are images (PAGES.md:493, 520 are empty in the mined text). The page's words say Photo 1 shows mostly hills with dry vegetation and Photo 2 mostly hills with green vegetation (PAGES.md:509). Terrain, vegetation and drought values are therefore not recorded as prescribed. Note that the page's start state is Plains (preset plainsTwoZone) while the photos are described as hills (Foothills is shown on screen as Hills, PRESETS:458-462)." },
      { kind: "note", field: "offered", text: `Severe drought is off (severeDroughtAvailable=false), so the slider stops at Medium Drought; terrain is editable (two zones, no fixed elevation) and Forest With Suppression is off (${PRESETS}:300-303). Values agree with the existing facts table (a2p3 targetValues: No, Mild, Medium Drought).` },
    ],
  },
  {
    id: "a2p4",
    title: "Red Flag Warning",
    preset: "plainsTwoZone",
    asks: "Investigate how the speed and the direction of wind affect wildfire spread: leave the zones as they are, set the wind speed with the slider and the wind direction with the compass arrow, place sparks, and run; then set the wind speed to 20 mph with a spark in the same area as a given 0 mph snapshot and compare the acres burned.",
    askSources: [
      { ref: `${PAGES}:568 (Text 176057)`, quote: "Use the Wildfire Explorer to investigate how the speed and the direction of wind can affect wildfire spread." },
      { ref: `${PAGES}:574 (Text 174423)`, quote: "Leave the zones as they are and click Next." },
      { ref: `${PAGES}:574 (Text 174423)`, quote: "Use the slider to change the wind speed." },
      { ref: `${PAGES}:574 (Text 174423)`, quote: "Rotate the arrow in the compass to set the wind direction." },
      { ref: `${PAGES}:616 (Image Question 370876)`, quote: "Go back to the model and set the wind speed to 20 mph and place a spark in the same area as the snapshot to the left." },
    ],
    targets: ["wind-speed", "wind-direction"],
    extraTargets: [],
    targetValues: {},
    prescribed: [
      { variable: "wind-speed", values: [20], scope: "question", note: "one image question; the page's instructions name no wind value", source: `${PAGES}:616` },
    ],
    leaveAlone: ["zones"],
    start: { zones: [MILD_PLAINS_SHRUB, MILD_PLAINS_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["runs", "given-picture"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "prescribed", text: "The 20 mph is stated in one image question, not in the page's instructions, which only say to use the slider. It is recorded as a question-level value (scope question), as the flood table treated its a2p1 question. The page's multiple-choice items also name 0, 10, 20 and 30 mph (PAGES.md:646-658); those are options in a question, not settings the page tells the student to make." },
      { kind: "note", field: "comparesWith", text: "The page compares the student's run with a given snapshot of a 0 mph fire (PAGES.md:608, Text 174907). That picture is outside the record; no number from it is typed into this table. The lesson store also describes the comparison as trial to trial with one reference image supplied." },
      { kind: "note", field: "targets", text: "The page names speed and direction together ('the speed and the direction of wind'). Its two guided questions are about speed (acres burned at 0 against 20 mph) and direction (which way the fire spreads). Both are listed as targets." },
      { kind: "note", field: "offered", text: `Wind is the one variable a run records as a single value for the whole map; zones are not compared on it (${PRESETS}:538-541). Terrain is editable and Forest With Suppression is off.` },
    ],
  },
  {
    id: "a2p5",
    title: "The lay of the land",
    preset: "mountainTwoZoneFixedTerrain",
    asks: "Compare how the starting location of a fire affects wildfire spread on mountain terrain: place a spark at the bottom of a mountain in Zone 1 and a spark at the top of a mountain in Zone 2, start the model and observe the spread.",
    askSources: [
      { ref: `${PAGES}:684 (Text 176059)`, quote: "Use the Wildfire Explorer to compare how the starting location of a fire affects wildfire spread in mountain terrains." },
      { ref: `${PAGES}:690 (Text 174424)`, quote: "In Zone 1, place a spark at the bottom of a mountain." },
      { ref: `${PAGES}:690 (Text 174424)`, quote: "In Zone 2, place a spark at the top of a mountain." },
    ],
    targets: ["spark-position"],
    extraTargets: [],
    targetValues: { "spark-position": ["bottom", "top"] },
    prescribed: [
      { variable: "spark-position", zone: 1, values: ["bottom"], scope: "instructions", source: `${PAGES}:690` },
      { variable: "spark-position", zone: 2, values: ["top"], scope: "instructions", source: `${PAGES}:690` },
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Mountains"],
      vegetation: ["Shrub", "Forest"],
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "Agrees with apps/activity/src/engine/facts/pages.ts (a2p5: target spark-position, values bottom and top, two Mountains/Shrub/Mild Drought zones, wind 0 from 0 degrees)." },
      { kind: "note", field: "prescribed", text: "'Bottom' and 'top' are the page's words. A run does not record them: the reporting layer classifies each spark as top, bottom, neither or unknown from its position on the land (engine/facts/setup.ts sparkPosition), so a spark the student places 'at the bottom' may be classified otherwise. Nothing here decides that." },
      { kind: "note", field: "offered", text: `Terrain is locked (a fixed elevation map is set) and Forest With Suppression is off, so a Mountains zone offers Shrub and Forest; Grass is not offered on Mountains (${PRESETS}:304,167).` },
    ],
  },
  {
    id: "a3p2",
    title: "Natural Vegetation",
    preset: "threeGreenZonePlains",
    asks: "Investigate how vegetation affects wildfire spread in a three-zone model: set each zone to a different vegetation type (Grass, Forest or Shrub) with all other conditions the same, leave the wind at 0 mph, add one spark to each zone and start the model.",
    askSources: [
      { ref: `${PAGES}:1008 (Text 175360)`, quote: "Use the Wildfire Explorer to investigate how vegetation can affect wildfire spread!" },
      { ref: `${PAGES}:1008 (Text 175360)`, quote: "Leaving all other conditions the same, set each zone to a different vegetation type: Grass, Forest or Shrub." },
      { ref: `${PAGES}:1008 (Text 175360)`, quote: "Leave the wind speed at 0 mph and click OK!" },
      { ref: `${PAGES}:1008 (Text 175360)`, quote: "Add one Spark to each zone and Start the model!" },
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Grass", "Shrub", "Forest"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Grass", "Forest", "Shrub"], scope: "instructions", note: "a different one in each zone; the page does not say which zone gets which", source: `${PAGES}:1008` },
      { variable: "wind-speed", values: [0], scope: "instructions", note: "the page's preset already starts at 0", source: `${PAGES}:1008` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES}:1008` },
    ],
    leaveAlone: [],
    start: {
      zones: [
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" },
        { terrain: "Plains", vegetation: "Grass", drought: "Mild Drought" },
      ],
      wind: CALM,
      presetSparks: 0,
    },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Plains"],
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3,
    },
    zoneCount: 3,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: `Terrain is locked (three zones); all three are Plains. The Forest With Suppression flag is on by default but unreachable, because no zone is Mountains (${PRESETS}:305).` },
      { kind: "note", field: "prescribed", text: "'Leaving all other conditions the same' is recorded only as the instruction it is. It names no variable to hold, so no drought or terrain value is recorded as prescribed; the preset starts all three zones at Plains, Grass, Mild Drought." },
    ],
  },
  {
    id: "a3p3",
    title: "Back to Suppression",
    preset: "mountainTwoZone",
    asks: "Compare the spread of wildfire in a forest with suppression with a forest that might have had small fires in the past: set one zone to Forest with Suppression and the other to regular Forest, add a spark to each zone, start the model and watch the graph.",
    askSources: [
      { ref: `${PAGES}:1128 (Text 176060)`, quote: "In this investigation, you will compare the spread of wildfire in a forest with suppression to a forest that might have had small fires in the past." },
      { ref: `${PAGES}:1134 (Text 174909)`, quote: "Set up one zone to Forest with Suppression and the other zone to regular Forest." },
      { ref: `${PAGES}:1134 (Text 174909)`, quote: "Add a Spark to each zone." },
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Forest", "Forest With Suppression"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Forest With Suppression", "Forest"], scope: "instructions", note: "one zone each; the page does not say which zone gets which", source: `${PAGES}:1134` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES}:1134` },
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "offered", text: `Terrain is editable on this page. Forest With Suppression is offered only while a zone is Mountains; changing a zone's terrain away from Mountains turns it into Forest (${PRESETS}:177-179). The offered vegetation list is the union over the zones.` },
    ],
  },
  {
    id: "a3p4",
    title: "Fire Intensity",
    preset: "shrubThreeZone",
    asks: "Experiment with different types of fuel to see which burns the most and least intensely: run the model using various settings, pause and zoom in to see the fire intensity, and try to create the highest intensity fire possible.",
    askSources: [
      { ref: `${PAGES}:1254 (Text 176061)`, quote: "Now is your chance to experiment with different types of fuel to see which type of fuel burns the most and least intensely." },
      { ref: `${PAGES}:1260 (Text 175074)`, quote: "Run the model using various settings to experiment with Fire Intensity." },
      { ref: `${PAGES}:1282 (Image Question 369445)`, quote: "Try to create the highest intensity fire that you can!" },
    ],
    targets: [],
    extraTargets: [],
    targetValues: {},
    prescribed: [],
    leaveAlone: [],
    start: { zones: [
      { terrain: "Mountains", vegetation: "Shrub", drought: "Mild Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Mild Drought" },
      { terrain: "Plains", vegetation: "Shrub", drought: "Mild Drought" },
    ], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3,
    },
    zoneCount: 3,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index"],
    towns: [],
    comparesWith: [],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page is open: it asks the student to try 'various settings' and to make the most intense fire they can. It names no variable to vary, so targets is empty. The lesson store makes the same point (no single target variable)." },
      { kind: "note", field: "comparesWith", text: "The page names no comparison. Its questions ask about one zone that produced a high intensity fire (PAGES.md:1288)." },
      { kind: "note", field: "inquiry", text: "lesson.json types this page causal and records that earlier files classed it as explanatory or forecasting; the table copies lesson.json." },
      { kind: "note", field: "offered", text: `Terrain is locked (three zones: Mountains, Foothills, Plains). The burn index (Fire Intensity scale) is shown. Forest With Suppression is offered in the Mountains zone only (${PRESETS}:307).` },
    ],
  },
  {
    id: "a3p5",
    title: "Standing through fire",
    preset: "mountainTwoZone",
    asks: "Investigate whether trees can survive after a wildfire by comparing Forest with Forest with Suppression in a two-zone model: set one zone to each, place a spark in each zone, start the model, zoom in and examine the burned areas.",
    askSources: [
      { ref: `${PAGES}:1326 (Text 176062)`, quote: "Use the Wildfire Explorer to investigate whether trees can survive after a wildfire." },
      { ref: `${PAGES}:1326 (Text 176062)`, quote: "Compare Forest to Forest with Supression in this 2 zone model!" },
      { ref: `${PAGES}:1332 (Text 175072)`, quote: "Set one zone to Forest with Suppression. Set the other zone to Forest." },
      { ref: `${PAGES}:1332 (Text 175072)`, quote: "Place a Spark in each zone and Start the model." },
    ],
    targets: ["vegetation"],
    extraTargets: [],
    targetValues: { vegetation: ["Forest", "Forest With Suppression"] },
    prescribed: [
      { variable: "vegetation", zone: "each", values: ["Forest With Suppression", "Forest"], scope: "instructions", note: "one zone each; the page does not say which zone gets which", source: `${PAGES}:1332` },
      { variable: "spark-position", zone: "each", values: [], scope: "instructions", note: "one spark in each zone; no position is named", source: `${PAGES}:1332` },
    ],
    leaveAlone: [],
    start: { zones: [MILD_MOUNTAIN_SHRUB, MILD_MOUNTAIN_SHRUB], wind: CALM, presetSparks: 0 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: true,
      terrain: SETUP_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index"],
    towns: [],
    comparesWith: ["zones"],
    inquiry: "causal",
    flags: [
      { kind: "note", field: "targets", text: "The page's setup instruction is the same as a3p3's (Forest with Suppression against Forest), so the target is the same; what the page asks about is tree survival, which is an outcome and not a setting. The word 'Supression' is spelled so in the page text and is quoted as it stands." },
      { kind: "note", field: "offered", text: `Terrain is editable, the burn index is shown, and only Forest cells can be drawn as surviving; Forest With Suppression cells never are (${PRESETS}:546).` },
    ],
  },
  {
    id: "a4p1",
    title: "Estimating risk",
    preset: "defaultTwoZoneFixedTerrain",
    asks: "Determine the wildfire risk for three towns without changing the model setup: observe the starting conditions, run the model, restart it without changing the setup and run it again, and compare the results of the runs.",
    askSources: [
      { ref: `${PAGES}:1544 (Text 174437)`, quote: "In this activity, you will determine wildfire risks for three towns (Hillsborough, Rolling Rock, and Sunrise) in the Wildfire Explorer model." },
      { ref: `${PAGES}:1552 (Text 175884)`, quote: "In this investigation, you will NOT change the model setup*." },
      { ref: `${PAGES}:1552 (Text 175884)`, quote: "Each of the three towns is a similar distance away from the spark." },
      { ref: `${PAGES}:1604 (Image Question 371808)`, quote: "Restart the model without changing the setup." },
    ],
    targets: [],
    extraTargets: [],
    targetValues: {},
    prescribed: [],
    leaveAlone: ["whole-setup"],
    start: { zones: [
      { terrain: "Foothills", vegetation: "Grass", drought: "Medium Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Mild Drought" },
    ], wind: { speed: 2, direction: 270.5, mph: 10 }, presetSparks: 2 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ["Foothills"],
      vegetation: VEG_G_S_F,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 2,
    },
    zoneCount: 2,
    tools: { fireLine: false, helitack: false },
    displays: ["graph", "vegetation-key", "zone-lines", "town-markers"],
    towns: ["Rolling Rock", "Sunrise", "Hillsboro"],
    comparesWith: ["runs"],
    inquiry: "forecasting",
    // Owner ruling 22 of 2026-12-04 ("d) Go with the simulation in both cases, spelling and distances";
    // docs/completion/OWNER-RULINGS-2026-12-04.md row 22): where the page text and the simulation disagree
    // (the two disagreements below), the simulation's version governs: the town is "Hillsboro", and the
    // towns are at the preset's computed distances from the spark, about 14,635 ft (Rolling Rock),
    // 26,452 ft (Sunrise) and 32,733 ft (Hillsboro) (docs/research/pedagogy/12-presets.md:352-354, computed,
    // not measured), not "a similar distance". The `askSources` quotes above and the flags' texts are kept
    // verbatim as sources and as the record of the disagreement; no field of this row states the page's
    // version as the table's own.
    flags: [
      { kind: "note", field: "targets", text: "The page asks the student to change nothing: it repeats an unchanged run and reads the spread of results. targets is empty and the setup is recorded as left alone. The simulation does not enforce this: the student can still open Setup and change the zones and wind (" + PRESETS + ":317-326)." },
      { kind: "disagreement", field: "asks", text: "The page text spells the town 'Hillsborough' (PAGES.md:1550); the simulation's town, and the page's own question options, spell it 'Hillsboro' (PAGES.md:1624; " + PRESETS + ":354). The table uses the simulation's spelling for the towns drawn." },
      { kind: "disagreement", field: "asks", text: "The page says each of the three towns is a similar distance from the spark (PAGES.md:1566). " + PRESETS + ":352-354 computes (not measured in a browser) 14,635 ft to Rolling Rock, 26,452 ft to Sunrise and 32,733 ft to Hillsboro. Both are recorded; nothing here resolves them." },
      { kind: "note", field: "start", text: `The preset is defaultTwoZoneFixedTerrain with sparks [[74500,34420],[74500,34420]] from RUNGS; upstream's own URL table gives preset defaultTwoZone with no sparks, which ${PRESETS}:425-431 reads as stale. The embed URL in PAGES.md:1588 agrees with RUNGS. Zone 1 is Foothills/Grass/Medium Drought and zone 2 Foothills/Shrub/Mild Drought; wind is 10 mph from the west (model 2, 270.5 degrees).` },
      { kind: "note", field: "displays", text: `Nine towns are in the preset's set; only the three whose terrain type matches a zone (Foothills) are drawn: Rolling Rock, Sunrise, Hillsboro. A run's outcome still reports all nine (${PRESETS}:362-365).` },
      { kind: "note", field: "asks", text: "Measured (012-G5b section 4): eight runs of this page as it loads, nothing changed, did not agree. Sunrise was reached in 6 of 8 runs, Rolling Rock in 2, Hillsboro in 0; Zone 2 burned between 7,260 and 49,133 acres. A run's outcome also reports undrawn towns burned: Peaksburg and Evensville in 6 of 8." },
      SPARK_NOTE,
    ],
  },
  {
    id: "a4p4",
    title: "Fighting fires",
    preset: "townsThreeZone",
    asks: "Use helitacks and firelines to try to stop, slow or redirect the fire without changing the model setup, running the model several times and trying out the different fire containment features.",
    askSources: [
      { ref: `${PAGES}:1827 (Text 174440)`, quote: "Two methods to contain wildfires are helitacks and firelines." },
      { ref: `${PAGES}:1841 (Text 174441)`, quote: "In the Wildfire Explorer below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several times, trying out the different fire containment features." },
      { ref: `${PAGES}:1841 (Text 174441)`, quote: "Don't change the model setup." },
    ],
    targets: [],
    extraTargets: ["fire-line", "helitack"],
    targetValues: {},
    prescribed: [],
    leaveAlone: ["whole-setup"],
    start: { zones: NO_DROUGHT_SHRUB_3, wind: { speed: 4, direction: 100, mph: 20 }, presetSparks: 3 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3,
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "town-markers"],
    towns: ["Skyview", "Rolling Rock", "Evensville"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "Fire lines and helitack are not frame variables. They are listed as named extras because the page's investigation is to use them. The page's text compares nothing explicitly; it asks the student to run several times trying the different features, so runs are listed as the comparison." },
      { kind: "note", field: "tools", text: `The fire line and the helitack become clickable after Start. One fire line at a time (1,500 to 15,000 ft), then a one-day wait; one helitack drop at a time, then a 240-minute wait (${PRESETS}:328-336). The page's last question is about that limitation (PAGES.md:1929).` },
      { kind: "note", field: "start", text: "The page says not to change the setup; the simulation does not enforce it (" + PRESETS + ":317-326). Wind is 20 mph from 100 degrees (model 4); three sparks at one point in the Foothills zone; all zones No Drought." },
      SPARK_NOTE,
    ],
  },
  {
    id: "a4p6",
    title: "The Concord Wildfire",
    preset: "dryTownsThreeZone",
    asks: "Run the model to see which towns the Concord Wildfire will reach, then run it again using firelines and helitacks to find the best way to protect one of the towns, restarting and running as many times as wanted.",
    askSources: [
      { ref: `${PAGES}:1981 (Text 176063)`, quote: "In the Wildfire Explorer below, the Concord Wildfire has just started at the spark location on the map and wind is blowing to the east." },
      { ref: `${PAGES}:1987 (Text 174443)`, quote: "Run the model to see which towns the wildfire will reach." },
      { ref: `${PAGES}:1987 (Text 174443)`, quote: "Run the model again using firelines and helitacks, to find the best way to protect one of the towns." },
    ],
    targets: [],
    extraTargets: ["fire-line", "helitack"],
    targetValues: {},
    prescribed: [],
    leaveAlone: [],
    start: { zones: [
      { terrain: "Mountains", vegetation: "Forest", drought: "Mild Drought" },
      { terrain: "Foothills", vegetation: "Shrub", drought: "Medium Drought" },
      { terrain: "Plains", vegetation: "Shrub", drought: "Medium Drought" },
    ], wind: { speed: 6, direction: 265, mph: 30 }, presetSparks: 3 },
    offered: {
      drought: DROUGHT_0_2,
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3,
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index", "town-markers"],
    towns: ["Hillsboro", "Peaksburg", "Meadowland"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "As on a4p4, fire lines and helitack are named extras, not frame variables. The page asks the student to run first without them and then with them to protect one town; the comparison is between those runs." },
      { kind: "disagreement", field: "start", text: PRESETS + ":317-318 says that on rungs 8, 9 and 10 the page tells the student not to change the setup. The page text read here (PAGES.md:1977-2050) has no such instruction on a4p6; its instructions say only to run the model, then run it again with firelines and helitacks. The table records leaveAlone as empty. Both are recorded; nothing here resolves them." },
      { kind: "note", field: "displays", text: "The burn index is shown because the page's URL does not set showBurnIndex and the upstream default is on (" + PRESETS + ":311). Of the nine towns in the preset's set, three are drawn: Hillsboro, Peaksburg, Meadowland." },
      { kind: "note", field: "start", text: "Wind is 30 mph from 265 degrees (model 6), the top of the slider; three sparks at one point in the Mountains zone; zone 1 Mountains/Forest/Mild Drought, zone 2 Foothills/Shrub/Medium Drought, zone 3 Plains/Shrub/Medium Drought." },
      SPARK_NOTE,
    ],
  },
  {
    id: "a5p5",
    title: "Future wildfire risk",
    preset: "fiveTownsThreeZone",
    asks: "Explore how wildfires can be contained in severely dry conditions: set all the zones to Severe Drought, place one spark anywhere, run the model once without firelines and helitacks and observe the towns impacted, then run it again using firelines and helitacks to try to save the towns.",
    askSources: [
      { ref: `${PAGES}:2285 (Text 174448)`, quote: "In this investigation, you will explore how wildfires can be contained in severely dry conditions." },
      { ref: `${PAGES}:2291 (Text 175998)`, quote: "Set all the zones to the new drought setting: Severe Drought." },
      { ref: `${PAGES}:2291 (Text 175998)`, quote: "Place one spark anywhere you want." },
      { ref: `${PAGES}:2291 (Text 175998)`, quote: "Run the model once without firelines and helitacks and observe the towns that are impacted by the fire." },
      { ref: `${PAGES}:2291 (Text 175998)`, quote: "Run the model again using firelines and helitacks to try to save the towns." },
    ],
    targets: ["drought"],
    extraTargets: ["fire-line", "helitack"],
    targetValues: { drought: ["Severe Drought"] },
    prescribed: [
      { variable: "drought", zone: "all", values: ["Severe Drought"], scope: "instructions", source: `${PAGES}:2291` },
      { variable: "spark-position", values: [], scope: "instructions", note: "one spark, anywhere", source: `${PAGES}:2291` },
    ],
    leaveAlone: [],
    start: { zones: NO_DROUGHT_SHRUB_3, wind: { speed: 2, direction: 165, mph: 10 }, presetSparks: 0 },
    offered: {
      drought: ["No Drought", "Mild Drought", "Medium Drought", "Severe Drought"],
      terrainEditable: false,
      terrain: ALL_TERRAINS,
      vegetation: VEG_ALL,
      "wind-speed": WIND_DEFAULTS,
      "wind-direction": "any-angle",
      "spark-position": "any-cell",
      sparksMax: 3,
    },
    zoneCount: 3,
    tools: { fireLine: true, helitack: true },
    displays: ["graph", "vegetation-key", "zone-lines", "burn-index", "town-markers"],
    towns: ["Skyview", "Happy Valley", "Rolling Rock", "Evensville", "River Run"],
    comparesWith: ["runs"],
    inquiry: "mitigation",
    flags: [
      { kind: "note", field: "targets", text: "Drought is listed as a target because the page changes it from the preset (No Drought) to Severe Drought in every zone and its investigation is about severe drought; the comparison the page then asks for is between a run without the tools and a run with them. Fire lines and helitack are named extras. The owner may rule drought is a prescribed setting and not a target." },
      { kind: "note", field: "offered", text: `This is the only page that offers Severe Drought: the URL has severeDroughtAvailable with no value, which reads as true (${PRESETS}:67-70). The slider runs No Drought to Severe Drought.` },
      { kind: "note", field: "asks", text: `RUNGS records ruleSet "54" for this page; that rule set does not exist upstream, which removed Hazbot's analysis from this page by curriculum decision (${PRESETS}:419-424). The page's own text says the same: 'Note: There is no Hazbot Analysis in this Investigation.' (PAGES.md:2303).` },
      { kind: "note", field: "start", text: "Wind is 10 mph from 165 degrees (model 2); no preset spark, so the student places up to three; all zones start No Drought. Five of the five towns in the preset's set are drawn." },
    ],
  },
] as const satisfies readonly WildfirePageRow[];

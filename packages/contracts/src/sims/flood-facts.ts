// Flood's facts (plan 011, unit F3): what a student ran, varied and consulted
// on one flood page, derived from the evidence record alone by the page-side
// fold `deriveFloodFacts(entries, page)`
// (apps/activity/src/sims/flooding-model/facts/fold.ts). Types and const data
// only (the package exports no function).
//
// Rules every field keeps (plan 011, "Boundaries"):
//  - plain JSON data;
//  - no score, level, percentage, average or verdict: every number is a seq, a
//    run number, a count of levees or of runs in a row, days, a river depth in
//    metres or an area in acres as the record holds it (the list, with each
//    field's meaning, is pinned by facts/no-score.test.ts in the app);
//  - "not observed" is absence (an empty list, a null), never a low value;
//  - what the record cannot show is named in `notObservable` with its reason;
//  - nothing says what the student should have done. `prescribed` records
//    whether a run used the values the page's own text names (decision D5),
//    as a fact, never as a requirement.
//
// Wildfire's `Facts` (engine.ts) is a different type and is not touched.

import type { FloodPageId } from "./flooding-model";
import type { FloodPageSettingId, FloodStormWord } from "./flood-page-table";

// ---- A run's settings and what differs between two runs (decisions D1 to D3).
// Moved here from the app's facts/settings.ts and facts/difference.ts (unit F2)
// so FloodFacts can name them; those files re-export them unchanged.

// Where a levee stands. Two levees are the same levee when x and y are equal;
// segmentIndex is carried for reading only.
export interface FloodLeveePosition {
  readonly segmentIndex: number | null;
  readonly x: number | null;
  readonly y: number | null;
}

export interface FloodRunSettings {
  readonly "rain-amount": string | null;
  // Days, as the run's set-up records them (stormDuration).
  readonly "storm-length": number | null;
  readonly "starting-water-level": string | null;
  readonly "time-period": string | null;
  // D3: the set of positions (no duplicates), in a fixed order (x, then y,
  // a missing coordinate first). No order of placement is kept.
  readonly levees: readonly FloodLeveePosition[];
}

export type FloodDirection = "more" | "less" | null;

export type FloodOrderedSetting = "rain-amount" | "starting-water-level" | "time-period";

export interface FloodWordDifference {
  readonly setting: FloodOrderedSetting;
  readonly from: string | null;
  readonly to: string | null;
  readonly direction: FloodDirection;
}

export interface FloodStormLengthDifference {
  readonly setting: "storm-length";
  // Days.
  readonly from: number | null;
  readonly to: number | null;
  readonly direction: FloodDirection;
}

export interface FloodLeveeSet {
  readonly count: number;
  readonly positions: readonly FloodLeveePosition[];
}

export interface FloodLeveeDifference {
  readonly setting: "levees";
  readonly from: FloodLeveeSet;
  readonly to: FloodLeveeSet;
  readonly direction: null;
}

export type FloodDifference = FloodWordDifference | FloodStormLengthDifference | FloodLeveeDifference;

// ---- What the record cannot show.

export interface FloodNotObservable {
  readonly what: string;
  readonly reason: string;
}

// A run's time course (flooded area and gauge depths hour by hour, and so the
// peak) is not in the record: flood logs nothing between Start and End but the
// student's own actions, and the end payload carries the state AT THE END
// only. Tier 2 of plan 011 (units F6, F7) may add it.
export const FLOOD_TIME_COURSE_NOT_IN_RECORD = {
  inRecord: false,
  reason:
    "The record holds a run's set-up at Start and its state at the end (day 14) only; flood logs no flooded area or gauge depth between them, so no peak, day of peak or time course is known (plan 011, finding 4; tier 2, units F6 and F7).",
} as const;

// Things the facts cannot say from the record, for every flood record.
// Sources: docs/sims/flooding-model/INVENTORY.md "Real gaps" and "What defines
// a run"; docs/completion/S5.md.
export const FLOOD_FACTS_NOT_OBSERVABLE = [
  { what: "time-course", reason: FLOOD_TIME_COURSE_NOT_IN_RECORD.reason },
  {
    what: "gauge-opened-from-the-map",
    reason: "Clicking a gauge marker on the map changes the side tab without logging SidePanelTabChanged (INVENTORY.md, real gap 1), so a gauge opened that way is not in the record.",
  },
  {
    what: "display-on-screen-without-an-event",
    reason: "A display counts only when the student's own event opened or moved it. What was on screen without such an event (the tab or map layer showing at load, the graph left open) is not in the record.",
  },
  {
    what: "pause-by-scrubbing",
    reason: "A scrub with the time slider pauses the simulation without SimulationStopped (INVENTORY.md, real gap 5); it is recorded as a time-slider move, not as a pause.",
  },
  {
    what: "when-a-levee-changed",
    reason: "LeveeAdded and LeveeRemoved carry no simulation time (INVENTORY.md, real gap 4); a levee placed mid-run is known only from the end payload, and a levee removed mid-run is not known from the end payload at all.",
  },
  {
    what: "statements-and-thinking",
    reason: "Statement answers are not in these facts (the flood snapshot reads them from their own entries, F4). Nor are the student's words: `thinking` holds only the seqs and version numbers of the versions written (F8).",
  },
] as const satisfies readonly FloodNotObservable[];

// ---- Runs.

export interface FloodGaugeFacts {
  // flood's own index for the gauge (0, 1, 2; the tabs say gauge1..gauge3).
  readonly gaugeIndex: number | null;
  // River depth in metres, as recorded at the run's start and at its end.
  readonly riverDepthAtStart: number | null;
  readonly riverDepthAtEnd: number | null;
}

// ---- A run's time course (plan 011, unit F7; decision D6). Present only when
// the record holds a `time-course` entry for the run (written by our page at
// the run's natural end with the page switch `facts=1`; evidence.ts,
// TimeCourseEntry). A run without one keeps `FLOOD_TIME_COURSE_NOT_IN_RECORD`.
//
// Every number is read from the entry's stored (rounded) series. Hours are the
// series' index (simulated hours since Start); a day is hours / 24, rounded to
// four decimal places. Nothing here is a score, level or verdict.

// One gauge's highest reading in the series.
export interface FloodGaugePeakFacts {
  // The series' place in the gauge dataset (0, 1, 2).
  readonly gaugeIndex: number;
  // River depth in feet, the highest stored value; null when the series has no value.
  readonly peakFeet: number | null;
  // The first hour holding it, and that hour in days.
  readonly peakHour: number | null;
  readonly peakDay: number | null;
}

// D6, between two completed runs that both have a time course. The compared
// quantities are exactly two: the peak area in whole acres, and the number of
// hours with area above 1 acre. `same` is true only when both are equal. A
// difference names its direction; it is never merged with the settings
// differences (`differsFromPrevious`), which sit beside it.
export type FloodOutcomeDifference =
  | { readonly quantity: "peak-acres"; readonly from: number; readonly to: number; readonly direction: "higher" | "lower" }
  | { readonly quantity: "hours-flooded"; readonly from: number; readonly to: number; readonly direction: "longer" | "shorter" };

export interface FloodOutcomeComparison {
  // The previous COMPLETED run on the page (as `differsFromPrevious`).
  readonly run: number;
  readonly same: boolean;
  readonly differences: readonly FloodOutcomeDifference[];
}

export interface FloodTimeCourseFacts {
  readonly inRecord: true;
  // Seq of the run's `time-course` entry.
  readonly entrySeq: number;
  // Points per series, and points stored as null (holes and non-finite values).
  readonly points: number;
  readonly holes: number;
  readonly nonFinite: number;
  // The highest area in the series, in WHOLE acres (D6's resolution), and the
  // first hour holding the highest stored value; null when the series has no value.
  readonly peakAcres: number | null;
  readonly peakHour: number | null;
  readonly peakDay: number | null;
  // D6: hours whose stored area is above 1 acre, counted (resolution one hour),
  // and that count in days (hours / 24, four decimals).
  readonly hoursFlooded: number;
  readonly daysFlooded: number;
  // The first and last such hour, and those hours in days; null when none.
  readonly firstFloodedHour: number | null;
  readonly firstFloodedDay: number | null;
  readonly lastFloodedHour: number | null;
  readonly lastFloodedDay: number | null;
  readonly gauges: readonly FloodGaugePeakFacts[];
  // Against the previous completed run; null when there is none, or when it
  // has no time course.
  readonly comparedWithPrevious: FloodOutcomeComparison | null;
}

export type FloodRunTimeCourse = typeof FLOOD_TIME_COURSE_NOT_IN_RECORD | FloodTimeCourseFacts;

// The outcome as the record holds it: the state at the end, and (unit F7) the
// time course where the record has one.
export interface FloodRunOutcomeFacts {
  // Days, as recorded (14 at a natural end).
  readonly endedAtDay: number | null;
  // Flooded area in acres AT THE END (0 once the water has drained); not a peak.
  readonly floodAreaAcresAtEnd: number | null;
  readonly gauges: readonly FloodGaugeFacts[];
  readonly timeCourse: FloodRunTimeCourse;
}

export interface FloodRunFacts {
  // 1-based, among the page's completed runs, in order of completion.
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  // D3's settings: levees are the Start list plus any present at the end.
  readonly settings: FloodRunSettings;
  // Levees present at the end that were not in the Start list (placed mid-run).
  readonly leveesAddedDuringRun: readonly FloodLeveePosition[];
  // Seqs of the student's LeveeAdded / LeveeRemoved between start and end.
  readonly leveeEventSeqsDuringRun: readonly number[];
  // What differs from the previous COMPLETED run; null for the first run.
  readonly differsFromPrevious: readonly FloodDifference[] | null;
  readonly repeatOfPrevious: boolean;
  // How many identical runs end here, this one included (1 when it repeats nothing).
  readonly identicalInARow: number;
  readonly outcome: FloodRunOutcomeFacts;
}

export interface FloodAbandonedRunFacts {
  readonly startedSeq: number;
  // Seq of the entry that cut it short.
  readonly endedSeq: number;
  // The SimulationEnded reason, or the event's name.
  readonly endedBy: string;
  // Settings at Start (the run has no end payload).
  readonly settings: FloodRunSettings;
}

export interface FloodOpenRunFacts {
  readonly startedSeq: number;
  readonly settings: FloodRunSettings;
}

// ---- Coverage against the page's row of FLOOD_PAGE_TABLE.

export interface FloodWordCoverage {
  readonly setting: FloodOrderedSetting;
  // The page's text asks the student to vary it (the row's `targets`).
  readonly isTarget: boolean;
  // Values used by completed runs, in the setting's order, then any unknown word.
  readonly used: readonly string[];
  // Values the page offers (null when the page has no row).
  readonly offered: readonly string[] | null;
}

export interface FloodStormLengthCoverage {
  readonly setting: "storm-length";
  readonly isTarget: boolean;
  // Days used by completed runs, ascending.
  readonly usedDays: readonly number[];
  // Words the page offers with their days (null where not established).
  readonly offered: readonly { readonly word: FloodStormWord; readonly days: number | null }[] | null;
}

export interface FloodLeveeCoverage {
  readonly setting: "levees";
  readonly isTarget: boolean;
  // Distinct numbers of levees (D3's set) among completed runs, ascending.
  readonly countsUsed: readonly number[];
  readonly available: boolean | null;
  // The most levees the page allows (null when the page has no row).
  readonly max: number | null;
}

export type FloodSettingCoverage = FloodWordCoverage | FloodStormLengthCoverage | FloodLeveeCoverage;

export interface FloodOneSettingChange {
  readonly run: number;
  readonly change: FloodDifference;
}

export interface FloodSeveralSettingsChange {
  readonly run: number;
  readonly settings: readonly FloodPageSettingId[];
}

// D5: whether a run used the values the page's text names. `true` / `false`
// when known; "unknown" when it cannot be told (a prescribed storm word whose
// days are not established). Never a requirement.
export type FloodAtPrescribed = boolean | "unknown";

export interface FloodPrescribedSettingFacts {
  readonly setting: FloodPageSettingId;
  // The values the page names (words; for storm length, their days alongside).
  readonly prescribedValues: readonly string[];
  readonly prescribedDays?: readonly (number | null)[];
  readonly prescribedLeveeCount?: number;
  // What the run had: a word, days, or (levees) the number of levees.
  readonly ran: string | number | null;
  readonly at: FloodAtPrescribed;
}

export interface FloodPrescribedRunFacts {
  readonly run: number;
  // false if any setting is false; else "unknown" if any is unknown; else true.
  readonly at: FloodAtPrescribed;
  readonly bySetting: readonly FloodPrescribedSettingFacts[];
}

// D7: the comparison the page asks for.
export type FloodComparisonFacts =
  | { readonly with: "runs" }
  | { readonly with: "a-given-picture"; readonly inRecord: false; readonly reason: string };

export interface FloodCoverageFacts {
  // The page's row exists in FLOOD_PAGE_TABLE.
  readonly pageInTable: boolean;
  readonly targets: readonly FloodPageSettingId[];
  readonly settings: readonly FloodSettingCoverage[];
  // Runs that changed exactly one setting from the previous completed run.
  readonly oneSettingChanged: readonly FloodOneSettingChange[];
  // Runs that changed two or more.
  readonly severalSettingsChanged: readonly FloodSeveralSettingsChange[];
  readonly prescribed: {
    readonly settings: readonly FloodPageSettingId[];
    readonly runs: readonly FloodPrescribedRunFacts[];
    readonly runsAt: readonly number[];
    readonly runsUnknown: readonly number[];
  } | null;
  readonly comparison: FloodComparisonFacts | null;
}

// ---- Displays consulted: each counted only from the STUDENT's own event
// (actor "student"); an event our own action caused (actor "hazbot") never counts.

export type FloodConsultedKind =
  | "graph-tab"
  | "gauge-tab"
  | "time-slider"
  | "map-layer"
  | "places-layer"
  | "points-of-interest-layer"
  | "levee-mode"
  | "pause-mid-run";

export interface FloodConsultedFact {
  readonly kind: FloodConsultedKind;
  // The gauge tab ("gauge1".."gauge3") or map layer ("street", "topo",
  // "permeability"); null for the others.
  readonly which: string | null;
  readonly firstSeq: number;
  // Every seq of the student's events that consulted it, ascending.
  readonly seqs: readonly number[];
  // The run number of the last completed run that ended before `firstSeq`;
  // null when no run had completed yet ("before any run").
  readonly followsRun: number | null;
  // Seq of the SimulationStarted of the run open at `firstSeq` (completed
  // later or not); null when no run was open.
  readonly whileRunOpenFromSeq: number | null;
}

export interface FloodFacts {
  readonly sim: "flooding-model";
  // The page asked about (an entry's `rung`); only its entries are read.
  readonly page: string;
  readonly pageId: FloodPageId | null;
  readonly runs: readonly FloodRunFacts[];
  readonly abandoned: readonly FloodAbandonedRunFacts[];
  readonly inProgress: FloodOpenRunFacts | null;
  readonly coverage: FloodCoverageFacts;
  readonly consulted: readonly FloodConsultedFact[];
  // Plan 011, F8: the versions written in the free-text box, as seqs (see FloodThinkingFact).
  readonly thinking: FloodThinkingFact;
  readonly notObservable: readonly FloodNotObservable[];
}

// ---- The student's words on one flood page (plan 011, unit F8).
//
// Derived from the record's `thinking` entries (box "think") of the page, by
// floodThinkingFact (apps/activity/src/sims/flooding-model/facts/thinking.ts),
// which the fold calls. It holds seqs and a version number only: never the
// words. It is the `thinking` field of FloodFacts (the owner's amendment to
// plan 011 unit F8; docs/completion/011-F8.md, "Follow-up").
export interface FloodThinkingFact {
  // Seqs of the page's written or revised versions, oldest first.
  readonly versionSeqs: readonly number[];
  // Seq and version number of the latest version; null when nothing is written.
  readonly latestSeq: number | null;
  readonly latestVersion: number | null;
}

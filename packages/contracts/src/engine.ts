// The pedagogical engine's contract (plan
// docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md, KE2): types and
// constant tables only — no behaviour lives here. The code is in
// apps/activity/src/engine/ (facts/, state/, ladder/, policy/, external/).
// Names and values come from
// docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md ("REQ §n").
//
// TWO THINGS ARE CALLED "RUNG" IN THIS REPOSITORY. `Rung` (rung.ts) and the
// `rung` field stamped on every evidence entry mean one of Concord's eleven
// simulation configurations — a page. A LADDER rung (`LadderRung`, below) is a
// step on the support ladder of REQ §5. Wherever both could appear together
// (an evidence entry), the ladder's is spelled `ladderRung`.

// ---- Who did it (REQ §4.1, owner decision 11) --------------------------------

// `student`: the student acted. `hazbot`: an action dispatched for Hazbot
// caused it (the simulation logs a Hazbot-opened graph exactly as if the
// student had opened it; see EvidenceRecord.expectEcho in
// apps/activity/src/evidence/record.ts). `activity`: our own page caused it.
export const ACTORS = ["student", "hazbot", "activity"] as const;
export type Actor = (typeof ACTORS)[number];

// ---- Assistance states (REQ §4.1 as amended by REQ §7.1 rule 6) -----------------

// The help a piece of evidence was produced under. Exactly seven. There is no
// "not observed" value: not observed is the ABSENCE of evidence (plan KE4).
//  - `prompted-neutral`: a question that names no content ("What were you
//    trying to find out?"). No ladder rung records it; it is the state of an
//    answer to an elicitation, which is diagnosis and not a rung (REQ §5 rule 1).
//  - `prompted-content`: a question about a named feature (ladder rung 6).
//  - `unaided-after-support`: done at rung 0 on a target that needed support
//    in an earlier episode (REQ §5 rule 5).
export const ASSISTANCE_STATES = [
  "unaided",
  "cued",
  "revealed",
  "prompted-neutral",
  "prompted-content",
  "told",
  "unaided-after-support",
] as const;
export type AssistanceState = (typeof ASSISTANCE_STATES)[number];

// ---- The support ladder (REQ §5, plan KE7) ----------------------------------------

// Rungs 0–7, in order; the array index IS the rung number. `records` is the
// assistance state stamped on evidence that follows when this is the highest
// rung reached for the target in the episode (REQ §5 rule 4). `wordless` is
// true where the rung shows the student no words (REQ §5 rule 3 names 1–3;
// rung 0 does nothing at all, and 4–5 act through the view and the avatar).
//
// Rung 8, "show" (Hazbot does it, operate tier), is ON HOLD by owner decision
// 4 and is DELIBERATELY ABSENT from this table: the `operate` tier is off for
// every source. Do not add it without a new owner decision.
export const LADDER_RUNGS = [
  { rung: 0, name: "wait", records: "unaided", wordless: true },
  { rung: 1, name: "glance", records: "cued", wordless: true },
  { rung: 2, name: "indicate", records: "cued", wordless: true },
  { rung: 3, name: "emphasise", records: "cued", wordless: true },
  { rung: 4, name: "reveal", records: "revealed", wordless: true },
  { rung: 5, name: "focus", records: "revealed", wordless: true },
  { rung: 6, name: "ask", records: "prompted-content", wordless: false },
  { rung: 7, name: "tell", records: "told", wordless: false },
] as const satisfies readonly {
  readonly rung: number;
  readonly name: string;
  readonly records: AssistanceState;
  readonly wordless: boolean;
}[];
export type LadderRung = (typeof LADDER_RUNGS)[number]["rung"];
export type LadderRungName = (typeof LADDER_RUNGS)[number]["name"];
// The top rung that exists (see the note on rung 8 above).
export const LADDER_TOP_RUNG = 7 satisfies LadderRung;

// ---- Intents (REQ §4.4; closed list, in the table's order) -------------------------

export const INTENT_NAMES = [
  "elicit",
  "predict",
  "notice",
  "orient",
  "compare",
  "nameGap",
  "reason",
  "returnToSim",
  "seekEvidence",
  "rival",
  "backFromOutcome",
  "limits",
  "affirm",
  "encourage",
  "holdBack",
] as const;
export type IntentName = (typeof INTENT_NAMES)[number];

// ---- What an intent can be about (REQ §5 "Targets, first list") ----------------------

export const ENGINE_TARGET_KINDS = ["control", "phenomenon", "representation", "page-element", "idea"] as const;
export type EngineTargetKind = (typeof ENGINE_TARGET_KINDS)[number];

// The first closed list. These are the ENGINE's targets — things a student
// can notice or use — not the dispatcher's `Target` (actions.ts), which is a
// place on screen. The ladder (Unit E6) maps one of these to dispatcher
// targets per rung. No target of kind `idea` exists yet.
export const ENGINE_TARGET_IDS = [
  "graph-tab",
  "graph-line",
  "thinking-box",
  "setup-button",
  "burned-region",
  "instructions",
] as const;
export type EngineTargetId = (typeof ENGINE_TARGET_IDS)[number];

export const ENGINE_TARGETS: { readonly [T in EngineTargetId]: { readonly kind: EngineTargetKind } } = {
  "graph-tab": { kind: "control" },
  "graph-line": { kind: "representation" },
  "thinking-box": { kind: "page-element" },
  "setup-button": { kind: "control" },
  "burned-region": { kind: "phenomenon" },
  instructions: { kind: "page-element" },
};

// What the policy chooses and the ladder realises (REQ §4.4: "every intent
// takes a target and a starting rung"). `rung` here is a LADDER rung.
export interface Intent {
  readonly name: IntentName;
  readonly target: EngineTargetId;
  readonly rung: LadderRung;
}

// ---- Budget (plan KE9) ------------------------------------------------------------

// Limits on what the engine starts of its own accord. A guess (plan "Known
// risks"); nothing here measures whether pushed support irritates.
export const ENGINE_BUDGET = {
  // Engine-initiated interventions per visit to a page.
  maxInterventionsPerPageVisit: 6,
  // The least time between two of them.
  minQuietIntervalMs: 20_000,
  // While a run is in progress only rungs 1..this may be used (wordless).
  maxRungDuringRun: 2,
} as const satisfies {
  readonly maxInterventionsPerPageVisit: number;
  readonly minQuietIntervalMs: number;
  readonly maxRungDuringRun: LadderRung;
};

// ---- Inquiry types (REQ §4.4, owner decision 8) -------------------------------------

// One policy per type. Only `causal` is built in this pass.
export const INQUIRY_TYPES = ["causal", "forecasting", "mitigation"] as const;
export type InquiryType = (typeof INQUIRY_TYPES)[number];

// ---- The thinking box (REQ §7.2, plan KE6) -------------------------------------------

// "Right now, I think ____ because ____" is the `think` box; `maybe` holds
// ideas not committed to.
export const THINKING_BOXES = ["think", "maybe"] as const;
export type ThinkingBox = (typeof THINKING_BOXES)[number];

// The fill-in frame: "If I increase VARIABLE, then OUTCOME will DIRECTION".
export const FRAME_VARIABLES = [
  "drought",
  "wind-speed",
  "wind-direction",
  "terrain",
  "vegetation",
  "spark-position",
] as const;
export type FrameVariable = (typeof FRAME_VARIABLES)[number];

export const FRAME_OUTCOMES = ["spread", "burned-area", "intensity"] as const;
export type FrameOutcome = (typeof FRAME_OUTCOMES)[number];

export const FRAME_DIRECTIONS = ["increase", "decrease", "stay-the-same"] as const;
export type FrameDirection = (typeof FRAME_DIRECTIONS)[number];

export interface ThinkingFrame {
  readonly variable: FrameVariable;
  readonly outcome: FrameOutcome;
  readonly direction: FrameDirection;
}

// Where an idea came from (REQ §7.1 rule 3): the student, a sibling's sign,
// or a sign the student edited. Only `student` can occur in this pass.
export const IDEA_SOURCES = ["student", "sibling", "student-edited"] as const;
export type IdeaSource = (typeof IDEA_SOURCES)[number];

// ---- Evidence references (REQ §7.2: typed slots that may stay empty) ------------------

export const EVIDENCE_REF_KINDS = ["run", "runPoint", "graph", "snapshot"] as const;
export type EvidenceRefKind = (typeof EVIDENCE_REF_KINDS)[number];

// In this pass only `run` can be filled (plan KE6). `run` is the 1-based run
// number of RunRecord.run (evidence.ts). The other three kinds are reserved:
// they carry no fields yet, and whichever unit first fills one defines them.
export type EvidenceRef =
  | { readonly kind: "run"; readonly run: number }
  | { readonly kind: "runPoint" }
  | { readonly kind: "graph" }
  | { readonly kind: "snapshot" };

// ---- Elicitation (REQ §7) --------------------------------------------------------------

// The formats of REQ §7's table, in its order. The open "because ____" that
// may follow any of them is not a format of its own.
export const ELICITATION_FORMATS = [
  "statements",
  "short-question",
  "sentence-starter",
  "fill-in-frame",
  "chained-frame",
  "interaction-frame",
] as const;
export type ElicitationFormat = (typeof ELICITATION_FORMATS)[number];

// What the student answered. `choice` is the id of the statement or option
// picked, if the format offers any; `text` is what they wrote, if anything.
// Stored, never interpreted (plan "Scope": no model reads free text).
export interface ElicitationResponse {
  readonly choice: string | null;
  readonly text: string | null;
}

// ---- Uptake (REQ §5 rule 2) --------------------------------------------------------------

// How a support ended: the target's uptake test came true; the wait ran out;
// or another support replaced it first.
export const UPTAKE_OUTCOMES = ["taken", "timed-out", "superseded"] as const;
export type UptakeOutcome = (typeof UPTAKE_OUTCOMES)[number];

// ---- Facts (REQ §4.2, plan KE5; filled in by Unit E3) ---------------------------------------
//
// What the record says happened on one page, folded by deriveFacts(entries,
// rung) in apps/activity/src/engine/facts/. Field-by-field reasons and the
// mapping to the researchers' run codes are in docs/completion/E3.md.
//
// Rules for every field below: plain JSON data (round-trips through
// JSON.stringify/parse unchanged); every number is a count, an index, a
// sequence number (`seq`), a run number, or a measurement copied from the
// simulation's own payload — NEVER a score, a mean or a weighted sum. Where a
// fact cannot be determined from the record it is `null`, and a neighbouring
// `undetermined` string says why; `false` always means "determined, and no".
//
// Labels (terrain, vegetation, drought) are the simulation's logged strings,
// e.g. "Plains", "Shrub", "Mild Drought" (docs/research/pedagogy/12-presets.md §4).

// The three variables a zone has, in the order of the researchers' zone code
// (terrain letter, vegetation letter, drought digit). Wind is one value for
// the whole map, so it can never differ between zones.
export const ZONE_VARIABLES = ["terrain", "vegetation", "drought"] as const satisfies readonly FrameVariable[];
export type ZoneVariable = (typeof ZONE_VARIABLES)[number];

// The researchers' level-2 letter for one run (docs/research/pedagogy/
// 2-island-derivations.md §3 D2.2; port of rules.py `letter`), made relative to
// the page's target variable:
//   N  no zone variable differs between the zones
//   O  exactly one differs and it is the page's target variable
//   I  exactly one differs and it is another variable
//   M  more than one differs
// Upper case: one spark in each zone ("sparks good"); lower case: not.
// On a page whose target is not a zone variable (rung 3, spark position) `O`
// cannot occur.
export type Level2Letter = "N" | "O" | "I" | "M" | "n" | "o" | "i" | "m";
// Relative to the previous completed run (rules.py `marker`):
//   =  exactly the same setting (zones, wind, sparks)
//   *  zones the same; wind or sparks changed
//   +  zones changed, the same variables still differ between the zones, and
//      the spark state (good / not good) is unchanged — "a productive tweak"
export type Level2Marker = "=" | "*" | "+";
// The researchers' level-3 streak classes: C = an O followed by at least one
// `+` (control of variables on the target); c = an I followed by at least one
// `+` (control of variables on another variable); E = anything else
// (exploration).
export type StreakKind = "E" | "C" | "c";

// Where a spark sits on the land, by Concord's SparksAtTopAndBottom
// classification of its `tpi` array (upstream sim-props.ts): "top" or
// "bottom" of its surroundings by at least tpiMarginFraction ×
// heightmapMaxElevation; "neither" inside that margin; "unknown" when the
// payload carries no usable `tpi` or no heightmapMaxElevation.
export type SparkPosition = "top" | "bottom" | "neither" | "unknown";

// How an outcome moved as a variable rose. `mixed`: some comparisons went one
// way and some the other (or some were equal).
export type ObservedDirection = "increase" | "decrease" | "stay-the-same" | "mixed";

// Whether something was brought into view, and by whom first.
export interface SeenFact {
  readonly seen: boolean;
  readonly firstBy: Actor | null;
  // The entry that shows it; null when not seen.
  readonly firstSeq: number | null;
}

// ---- One run's setup, as the simulation logged it at Start ----

export interface ZoneSetupFacts {
  // 0-based, as in the payload.
  readonly zoneIndex: number;
  readonly terrain: string | null;
  readonly vegetation: string | null;
  readonly drought: string | null;
  // The researchers' three-character zone code: terrain P/F/M, vegetation
  // g/s/f/e (e = Forest With Suppression), drought 0–3. A label the scheme
  // does not know is "?" in its place.
  readonly code: string;
  // How many of the run's sparks are in this zone (a count).
  readonly sparks: number;
}

export interface SparkFacts {
  // Fractions of model width and height, 0–1, as logged.
  readonly x: number;
  readonly y: number;
  // The payload's `zoneIdx`; when absent, the zone of `x` in equal-width
  // strips (the researchers' rule). Null only if neither is available.
  readonly zoneIndex: number | null;
  readonly position: SparkPosition;
}

export interface WindFacts {
  // `SimulationStarted.wind.speed`: MODEL units (screen MPH × scaleFactor).
  readonly speed: number;
  // Degrees the wind blows FROM, 0 = north.
  readonly direction: number;
  // What the student saw: round(speed ÷ scaleFactor); null when the payload
  // carries no positive scale factor.
  readonly mph: number | null;
}

export interface RunSetupFacts {
  readonly zones: readonly ZoneSetupFacts[];
  // The researchers' level-1 tuple: one zone code per zone, in zone order.
  readonly codes: readonly string[];
  readonly wind: WindFacts;
  // In the payload's order (placement order).
  readonly sparks: readonly SparkFacts[];
  // Exactly one spark in every zone, at least two zones (the researchers'
  // "sparks good"; Concord's OneSparkPerZone).
  readonly oneSparkPerZone: boolean;
}

// ---- Is the run a fair test of the page's target variable? ----

export interface FairTestFacts {
  // The page's target variable (copied from Facts.targetVariable).
  readonly target: FrameVariable | null;
  // For a zone variable: the zones differ on it. For `spark-position`:
  // exactly two sparks, one "top" and one "bottom". Null when the page names
  // no target or it cannot be determined (see `undetermined`).
  readonly targetVaried: boolean | null;
  // The OTHER zone variables that differ between the zones (confounds). For
  // `spark-position` every differing zone variable is one.
  readonly alsoVaried: readonly ZoneVariable[];
  // targetVaried, nothing else varied, and one spark per zone. Null when
  // targetVaried is null.
  readonly fair: boolean | null;
  readonly undetermined: string | null;
}

// ---- What the simulation reported at the end ----

export interface ZoneOutcomeFacts {
  readonly zoneIndex: number;
  // Acres ignited in the zone.
  readonly burnedAcres: number;
  // Percent of the zone's cells ignited (the simulation's own figure).
  readonly burnPercentage: number;
  // Thousands of acres burned in each model hour; index 0 = hour 1.
  readonly burnRates: readonly number[];
  // The largest entry of burnRates, and the hour the simulation says it
  // occurred (both copied, not recomputed).
  readonly maxBurnRate: number;
  readonly timeOfMaxBurnRate: number;
}

export interface RunOutcomeFacts {
  // SimulationEnded.reason: "ByItself" for a completed run; for an abandoned
  // run, how it was cut short.
  readonly reason: string;
  // Model time the run lasted.
  readonly durationMinutes: number;
  readonly durationHours: number;
  readonly zones: readonly ZoneOutcomeFacts[];
  // How many towns the payload reports (every town in the config, drawn or
  // not), and the names of those it reports burned.
  readonly towns: number;
  readonly townsBurned: readonly string[];
  // The zone with strictly the most burnedAcres / the highest maxBurnRate;
  // null on a tie for the top or with fewer than two zones.
  readonly mostBurnedZone: number | null;
  readonly fastestZone: number | null;
}

// ---- One completed run, coded ----

export interface RunFacts {
  // RunRecord.run: 1-based, in order of completion.
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly setup: RunSetupFacts;
  // Within the run: the zone variables on which its zones are not all equal,
  // in ZONE_VARIABLES order. Empty means the zones were identical and the run
  // compares nothing between zones.
  readonly zonesDifferOn: readonly ZoneVariable[];
  readonly fairTest: FairTestFacts;
  // Zones and wind exactly the page's starting state (sparks are not part of
  // it: rungs 1 and 3 start with none). Null when the page has no entry in
  // the starting-state table.
  readonly atStartingState: boolean | null;
  // Between runs: the variables on which this run's setup differs from the
  // previous completed run's — zone variables if any zone's value changed,
  // `wind-speed`, `wind-direction` (only when either speed is non-zero),
  // `spark-position` if any spark moved, was added or removed. In
  // FRAME_VARIABLES order. Null for the first run.
  readonly differsFromPreviousOn: readonly FrameVariable[] | null;
  // The setting is exactly the previous run's (level-2 marker "=").
  readonly repeatOfPrevious: boolean;
  // How many completed runs in a row, ending with this one, had this exact
  // setting (1 when it is not a repeat).
  readonly identicalInARow: number;
  readonly level2: {
    readonly letter: Level2Letter;
    readonly marker: Level2Marker | null;
    // What the researchers write for the run: the marker if any, else the letter.
    readonly symbol: string;
  };
  readonly outcome: RunOutcomeFacts;
  // Whether the graph was in view after the run: open when it ended, or
  // shown before the next run started. `firstBy`/`firstSeq` name the
  // ChartTabShown entry that put it in view.
  readonly graphAfter: SeenFact;
}

// A run started and then cut short (Restart, Clear All, top-bar reload)
// before it burned out.
export interface AbandonedRunFacts {
  readonly startedSeq: number;
  // The entry that ended it.
  readonly endedSeq: number;
  // SimulationEnded's `reason` when that ended it, else the event's name.
  readonly endedBy: string;
  readonly setup: RunSetupFacts;
  // The truncated outcome, when the ending event carried one.
  readonly outcome: RunOutcomeFacts | null;
}

// A streak of level-3 coding: consecutive units of one class.
export interface StreakFacts {
  readonly kind: StreakKind;
  // The run numbers it spans, in order.
  readonly runs: readonly number[];
}

// The researchers' codes for the page's completed runs (rules.py `code`).
// `simGroup` and `ecGroup` are the researchers' CATEGORY labels 0–4, not
// scores: simGroup 4 = some O, 3 = else some I, 2 = else some M, 1 = else
// ran, 0 = never ran (upper-case letters only); ecGroup 0 = no runs, 1 = no
// C, 2 = C only, 3 = C first then E or c, 4 = E or c first then C.
export interface RunCodesFacts {
  readonly level2: string;
  readonly level3: string;
  readonly streaks: readonly StreakFacts[];
  readonly simGroup: 0 | 1 | 2 | 3 | 4;
  readonly ecGroup: 0 | 1 | 2 | 3 | 4;
}

// What values the completed runs used.
export interface CoverageFacts {
  readonly target: FrameVariable | null;
  // Values of the target seen in any zone of any completed run (labels; for
  // `spark-position`, the SparkPositions of any spark), in enumeration order.
  readonly targetValuesUsed: readonly string[];
  // The values the page offers for the target; null when the page is not in
  // the table or names no target. For `spark-position`: ["bottom", "top"].
  readonly targetValuesAvailable: readonly string[] | null;
  // Every available value was used (the researchers' `all_droughts`).
  readonly allTargetValuesUsed: boolean | null;
  // Run numbers that were fair tests of the target (cf. `drought_covs`).
  readonly fairTestRuns: readonly number[];
  // Run numbers where the target varied together with another variable.
  readonly confoundedRuns: readonly number[];
  // Run numbers whose setup was the page's starting state.
  readonly runsAtStartingState: readonly number[];
  // Every label used per zone variable, in enumeration order.
  readonly valuesUsed: { readonly [V in ZoneVariable]: readonly string[] };
}

// A panel that can be shown and hidden (graph, vegetation key).
export interface PanelFacts {
  readonly first: SeenFact;
  // The first time the STUDENT showed it; null if they never did.
  readonly firstByStudentSeq: number | null;
  // How many times it was shown, by who caused it.
  readonly shownBy: { readonly [A in Actor]: number };
  readonly hidden: number;
  // Open after the last entry (panels start closed).
  readonly open: boolean;
  // Who caused the show that is still open; null when closed.
  readonly openedBy: Actor | null;
}

export interface ViewFacts {
  readonly graph: PanelFacts & {
    // The last GraphDataRangeToggled value; null if never toggled (the
    // graph starts on recent data).
    readonly showAllData: boolean | null;
    readonly showAllToggles: number;
  };
  readonly vegetationKey: PanelFacts;
  // Terrain Setup. `opened` counts Setup clicks that opened it (a click on
  // the already-open button logs too and is not counted); `cancelled` counts
  // TerrainPanelClosed, `cancelledWithChanges` those with `changed: true`.
  readonly setup: {
    readonly opened: number;
    readonly saved: number;
    readonly cancelled: number;
    readonly cancelledWithChanges: number;
    readonly open: boolean;
  };
  // Speed control. `changes` counts gestures: consecutive SpeedChanged events
  // with no other stream event between them fold into one. `label` and
  // `multiplier` are the last values; null if never changed.
  readonly speed: {
    readonly changes: number;
    readonly label: string | null;
    readonly multiplier: number | null;
  };
  // NOT AVAILABLE: the simulation logs no camera event (LOGGED-EVENTS.md),
  // so whether the camera moved cannot be known. Always null.
  readonly camera: null;
}

// One support given, and how it ended (null while it is still open).
export interface SupportFact {
  readonly supportSeq: number;
  readonly intent: IntentName;
  readonly target: EngineTargetId;
  readonly ladderRung: LadderRung;
  readonly source: string;
  readonly outcome: UptakeOutcome | null;
  // The `uptake` entry that closed it; null while open.
  readonly uptakeSeq: number | null;
}

// One question put to the student (the asking entry and, if any, the answer).
export interface ElicitationFact {
  readonly questionId: string;
  readonly askedSeq: number;
  readonly answeredSeq: number | null;
  // The `support` entry that asked.
  readonly supportSeq: number | null;
}

// How one comparison (between the zones of a run, or between a run and the
// one before it) bears on a frame "If I increase VARIABLE, OUTCOME will
// DIRECTION".
export interface OutcomeComparison {
  // Other variables that varied in the same comparison; empty = the
  // comparison held everything else equal.
  readonly alsoVaried: readonly FrameVariable[];
  // How OUTCOME moved as VARIABLE rose; null when undetermined.
  readonly observed: ObservedDirection | null;
  // observed equals the frame's direction ("mixed" never agrees); null when
  // observed is null.
  readonly agrees: boolean | null;
  readonly undetermined: string | null;
}

export interface FrameBearing {
  // The last completed run on the page.
  readonly run: number;
  // That run ended after this version of the box was saved.
  readonly endedAfterSave: boolean;
  // within != null || fromPrevious != null: the run varied the frame's variable.
  readonly bears: boolean;
  // The run's zones differ on the variable; null when they do not.
  readonly within: OutcomeComparison | null;
  // The run differs from the previous completed run on the variable; null
  // when it does not, or it is the first run.
  readonly fromPrevious: OutcomeComparison | null;
}

// The latest version of one box of the thinking box.
export interface ThinkingFacts {
  readonly seq: number;
  readonly version: number;
  readonly text: string;
  readonly because: string;
  readonly frame: ThinkingFrame | null;
  readonly evidence: readonly EvidenceRef[];
  readonly ideaSource: IdeaSource;
  readonly assistance: AssistanceState;
  // Completed runs that ended after this version was saved (a count).
  readonly completedRunsSince: number;
  // Null when the version has no frame or the page has no completed run.
  readonly bearing: FrameBearing | null;
}

export interface Facts {
  // The simulation rung (page) these facts are about; see the note at the
  // top. Only entries stamped with this rung are read (all entries if null).
  readonly rung: string | null;
  // The variable the page asks about; null when the page names none.
  readonly targetVariable: FrameVariable | null;
  // Completed runs, in order of completion.
  readonly runs: readonly RunFacts[];
  readonly abandoned: readonly AbandonedRunFacts[];
  // A run started and not yet ended (or paused) after the last entry.
  readonly inProgress: { readonly startedSeq: number; readonly setup: RunSetupFacts } | null;
  readonly codes: RunCodesFacts;
  readonly coverage: CoverageFacts;
  readonly view: ViewFacts;
  readonly supports: readonly SupportFact[];
  readonly elicitations: readonly ElicitationFact[];
  readonly thinking: { readonly [B in ThinkingBox]: ThinkingFacts | null };
}

// ---- Learner state (REQ §4.3) ------------------------------------------------------------------
//
// PROVISIONAL, as above: Unit E5 (apps/activity/src/engine/state/) fills this
// in and may extend it. Process and reasoning are reported separately and
// never averaged; no field is a score.

// The process axis: generating evidence, transforming it, arguing from it.
export const PROCESS_PHASES = ["generating", "transforming", "arguing"] as const;
export type ProcessPhase = (typeof PROCESS_PHASES)[number];

// The reasoning axis, part one: the dimensions a student links.
export const REASONING_DIMENSIONS = ["materials", "space", "time"] as const;
export type ReasoningDimension = (typeof REASONING_DIMENSIONS)[number];

// The reasoning axis, part two: the kind of warrant.
export const WARRANT_KINDS = [
  "controlled-comparison",
  "converging-evidence",
  "back-from-outcome",
  "analogy-and-limits",
] as const;
export type WarrantKind = (typeof WARRANT_KINDS)[number];

// The student's current claim: the latest version of the `think` box.
export interface CurrentClaim {
  // The `thinking` entry it was read from.
  readonly seq: number;
  readonly version: number;
  readonly text: string;
  readonly because: string;
  readonly frame: ThinkingFrame | null;
  readonly ideaSource: IdeaSource;
}

// What is known about one target: the help its latest evidence had, and the
// highest ladder rung that was needed last time (fading starts one below it,
// REQ §5 rule 5). A target with no evidence has no entry at all.
export interface NoticingState {
  readonly assistance: AssistanceState;
  readonly evidenceSeq: number;
  readonly lastRungNeeded: LadderRung;
}

export interface LearnerState {
  readonly inquiry: InquiryType;
  // Per phase, the entries that are evidence of it. Empty = not observed.
  readonly process: { readonly [P in ProcessPhase]: readonly number[] };
  readonly reasoning: {
    readonly dimensionsLinked: readonly ReasoningDimension[];
    readonly warrants: readonly WarrantKind[];
  };
  // Null until the student has saved the `think` box.
  readonly claim: CurrentClaim | null;
  readonly noticing: { readonly [T in EngineTargetId]?: NoticingState };
}

// ---- The snapshot an external source reads (REQ §4.6, plan Unit E8) -----------------------------

// The same facts and state the policy reads, plus what is left of the budget.
// Holds no name; Unit E8 enforces the limits on free text.
export interface EngineSnapshot {
  readonly facts: Facts;
  readonly state: LearnerState;
  readonly budget: {
    // Of ENGINE_BUDGET.maxInterventionsPerPageVisit, for the current page visit.
    readonly interventionsRemaining: number;
  };
}

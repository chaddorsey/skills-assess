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

// ---- Facts (REQ §4.2, plan KE5) ------------------------------------------------------------
//
// PROVISIONAL. Unit E3 (apps/activity/src/engine/facts/) fills these in and
// may extend them; Unit E5 does the same for LearnerState below. What is
// fixed: both are plain JSON data (they must round-trip through JSON), and
// every number is a count, an index, a sequence number or a measurement from
// the simulation — never a score or an average.

// One completed run, coded. Zones are compared on the variables of
// FRAME_VARIABLES that a zone has (drought, terrain, vegetation).
export interface RunFacts {
  // RunRecord.run: 1-based, in order of completion.
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  // Within the run: the variables on which its zones differ. Empty means the
  // zones were identical and the run compares nothing.
  readonly zonesDifferOn: readonly FrameVariable[];
  // Between runs: the variables on which this run's setup differs from the
  // run before it. Null for the first run.
  readonly differsFromPreviousOn: readonly FrameVariable[] | null;
  // True when the setup is exactly the previous run's.
  readonly repeatOfPrevious: boolean;
}

// Whether something was brought into view, and by whom first.
export interface SeenFact {
  readonly seen: boolean;
  readonly firstBy: Actor | null;
  // The entry that shows it; null when not seen.
  readonly firstSeq: number | null;
}

// One support given, and how it ended (null while it is still open).
export interface SupportFact {
  readonly supportSeq: number;
  readonly intent: IntentName;
  readonly target: EngineTargetId;
  readonly ladderRung: LadderRung;
  readonly outcome: UptakeOutcome | null;
}

export interface Facts {
  // The simulation rung (page) these facts are about; see the note at the top.
  readonly rung: string | null;
  // The variable the page asks about; null when the page names none.
  readonly targetVariable: FrameVariable | null;
  readonly runs: readonly RunFacts[];
  readonly graph: SeenFact;
  readonly supports: readonly SupportFact[];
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

// The pedagogical engine's contract (plan
// docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md, KE2): types and
// constant tables only — no behaviour lives here. The code is in
// apps/activity/src/engine/ (facts/, state/, ladder/, policy/, external/).
// Names and values come from
// docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md ("REQ §n").
//
import type { GraphSeries, Source } from "./actions";
import type { EvidenceKind } from "./evidence";
import type { ClaimsSnapshot } from "./claims/claim-snapshot";
import { FLOOD_STATEMENT_IDS } from "./statements/flood";
import { WILDFIRE_STATEMENT_IDS } from "./statements/wildfire";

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
// `presenter` is who the student sees giving the support: Hazbot for 1–5, the
// page for 0 (nothing shown), 6 and 7 (plan amendment 46: the page asks).
//
// Rung 8, "show" (Hazbot does it, operate tier), is ON HOLD by owner decision
// 4 and is DELIBERATELY ABSENT from this table: the `operate` tier is off for
// every source. Do not add it without a new owner decision.
export const LADDER_RUNGS = [
  { rung: 0, name: "wait", records: "unaided", wordless: true, presenter: "activity" },
  { rung: 1, name: "glance", records: "cued", wordless: true, presenter: "hazbot" },
  { rung: 2, name: "indicate", records: "cued", wordless: true, presenter: "hazbot" },
  { rung: 3, name: "emphasise", records: "cued", wordless: true, presenter: "hazbot" },
  { rung: 4, name: "reveal", records: "revealed", wordless: true, presenter: "hazbot" },
  { rung: 5, name: "focus", records: "revealed", wordless: true, presenter: "hazbot" },
  { rung: 6, name: "ask", records: "prompted-content", wordless: false, presenter: "activity" },
  { rung: 7, name: "tell", records: "told", wordless: false, presenter: "activity" },
] as const satisfies readonly {
  readonly rung: number;
  readonly name: string;
  readonly records: AssistanceState;
  readonly wordless: boolean;
  // `sibling` (plan 008, amendment 5; finding 10): the ask rung's support may
  // be posed by a sibling. Type only; no rung here names it.
  readonly presenter: "hazbot" | "activity" | "sibling";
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

// Idea targets (plan 007, amendment 15): one per approved statement, the id
// being the statement's own. A SEPARATE list from ENGINE_TARGET_IDS on purpose:
// they are not noticing targets and have no ladder realisation. An external
// source may propose one (plan 009, unit M1) only when it is given the
// statement table, and then only by id, at the ask rung, with no words.
// Derived from the generated statement table.
export const IDEA_TARGET_IDS = WILDFIRE_STATEMENT_IDS;
export type IdeaTargetId = (typeof IDEA_TARGET_IDS)[number];
export const IDEA_TARGET_KIND = "idea" as const satisfies EngineTargetKind;

// Flood's idea targets (plan 010, unit C13): one per approved flood statement
// (unit C12's generated table), the id being the statement's own. A SEPARATE
// list again, following amendment 15: IDEA_TARGET_IDS stays wildfire's (its
// tests pin it to the wildfire table, and the external proposer and snapshot
// schema read it), so nothing that reads it changes. Flood has no engine, no
// ladder and no external proposer: nothing proposes these; they name what a
// flood posing is about.
export const FLOOD_IDEA_TARGET_IDS = FLOOD_STATEMENT_IDS;
export type FloodIdeaTargetId = (typeof FLOOD_IDEA_TARGET_IDS)[number];

// Plan 018, unit L2 (plan 014 "Step 3 without step 4", L2; the owner's answers
// e6, e7 and D14): the flood ladder's targets, one per affordance of the
// approved flood table (claim-affordances.ts FLOOD_AFFORDANCES) that has an
// anchor and an observable use, the id being `flood-<affordance id>`. A
// SEPARATE list from ENGINE_TARGET_IDS on purpose: wildfire's snapshot schema
// enumerates that list, and nothing that reads it changes. Realised only by
// apps/activity/src/engine/ladder/flood-targets.ts (wordless rungs 1 to 3),
// and only behind `flood-ladder=1`. `time-period` and `map` are left out (no
// anchor; not observable).
export const FLOOD_LADDER_TARGET_IDS = [
  "flood-rain-amount",
  "flood-storm-length",
  "flood-starting-water-level",
  "flood-levees",
  "flood-graph",
  "flood-gauge1",
  "flood-gauge2",
  "flood-gauge3",
  "flood-maps",
  "flood-time-slider",
] as const;
export type FloodLadderTargetId = (typeof FLOOD_LADDER_TARGET_IDS)[number];

// Plan 016, unit L8 (section 6b.3 L8: "labFace.ladder (wordless targets from L7)"): the Lab water model's ladder
// targets, one per affordance of the Lab's table (claims/claim-affordances-lab.ts LAB_AFFORDANCES, generated from
// docs/pedagogy/store/authored/affordances-lab.json, PROPOSED) that has an anchor and an observable use, the id being
// `lab-<affordance id>`. `model-view` is left out (its use is not observable). A SEPARATE list again, as
// FLOOD_LADDER_TARGET_IDS is: nothing that reads ENGINE_TARGET_IDS or the flood list changes. Realised only by
// apps/activity/src/engine/ladder/lab-targets.ts (wordless rungs 1 to 3); PROPOSED with the Lab's tours (the owner's
// sheet docs/pedagogy/review/affordance-tours-lab.md). Type only on the record (SupportEntry.target).
export const LAB_LADDER_TARGET_IDS = ["lab-starting-water-level", "lab-rain"] as const;
export type LabLadderTargetId = (typeof LAB_LADDER_TARGET_IDS)[number];

// What the policy chooses and the ladder realises (REQ §4.4: "every intent
// takes a target and a starting rung"). `rung` here is a LADDER rung.
// `series` (added by Unit E6, as plan amendment 6 allows) names the zone's
// line for the targets that need one: `graph-line` at every rung, `graph-tab`
// at rung 5 (focus). Absent, the ladder has no realisation at those rungs.
export interface Intent {
  readonly name: IntentName;
  readonly target: EngineTargetId;
  readonly rung: LadderRung;
  readonly series?: GraphSeries;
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

// ---- The engine's own timing and thresholds (Unit E7) ---------------------------------
//
// GUESSES, like the budget: nothing has been measured with students.
export const ENGINE_TIMING = {
  // After a relevant record entry the engine waits this long before it
  // re-evaluates, so a burst of entries is read once.
  debounceMs: 250,
  // An elicitation card with no answer after this long lapses (plan amendment 43).
  elicitTimeoutMs: 45_000,
} as const;

// Plan amendment 29: the graph "has something to show" for a run when some
// zone's final burned area is at least this many acres — about 15 px of rise
// on the graph's fixed 0–100 thousand acre axis (docs/completion/E1.md).
export const GRAPH_WORTH_SHOWING_ACRES = 6_000;

// ---- The ladder's timing and refusals (Unit E6; docs/completion/E6.md) -------------
//
// How long the ladder waits for uptake after a rung's actions have finished
// (the walk has arrived, the line has been spoken) before it climbs to the
// next rung or, at the top available rung, ends the episode `timed-out`.
// Indexed by LADDER rung. GUESSES: nothing has been measured with students.
//  - 0 (wait): the watching period before anything is shown.
//  - 1–3 (wordless cues): short; a cue that is not taken up soon is not seen.
//  - 4–5 (reveal, focus): a little longer; the student has something new to look at.
//  - 6–7 (ask, tell): longest; words must be read and an answer may be written.
// Wordless rungs are shorter than worded ones (asserted in the ladder tests).
export const LADDER_WAIT_MS = {
  0: 15_000,
  1: 8_000,
  2: 10_000,
  3: 10_000,
  4: 12_000,
  5: 12_000,
  6: 30_000,
  7: 30_000,
} as const satisfies { readonly [R in LadderRung]: number };

export const LADDER_TIMING = {
  // A student act that satisfies a target's uptake test this soon after an
  // episode on that target ended (timed out, superseded or cancelled) is
  // stamped with that episode's assistance, not `unaided-after-support`: the
  // support was plausibly still working. A guess.
  uptakeGraceMs: 10_000,
  // Plan amendment 48: an episode that is the routed reply to a question is
  // part of the same intervention only if it starts this soon after the
  // question's answering entry (or, when nobody answered, its asking entry —
  // so this must exceed ENGINE_TIMING.elicitTimeoutMs). A guess.
  continuationWindowMs: 60_000,
} as const;

// Why the ladder refused to start an episode. The CALLER records a refusal
// (the ladder writes nothing for one).
//   budget          ENGINE_BUDGET.maxInterventionsPerPageVisit episodes already started on this page visit
//   quiet-interval  less than ENGINE_BUDGET.minQuietIntervalMs since the last episode ended
//   run-in-progress a run is in progress and the start rung is above ENGINE_BUDGET.maxRungDuringRun
//   episode-open    an episode is open and the start did not ask to supersede it
//   invalid-request not something the ladder can realise (unknown target, no
//                   realisation at or above the start rung within the ceiling,
//                   words missing or too long, an intent that is not a rung)
export const LADDER_START_REFUSALS = [
  "budget",
  "quiet-interval",
  "run-in-progress",
  "episode-open",
  "invalid-request",
] as const;
export type LadderStartRefusal = (typeof LADDER_START_REFUSALS)[number];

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

// Plan 020, unit WF1 (docs/completion/020-WF1.md): the variables one run cannot test, because each is one value for
// the whole map; a page with one as its target compares RUNS (the wind page, a2p4). Read by the facts' fair test
// (apps/activity/src/engine/facts/compare.ts) and the causal policy's rows 2–4.
export const ACROSS_RUN_TARGETS: readonly FrameVariable[] = ["wind-speed"];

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

export const EVIDENCE_REF_KINDS = ["run", "runPoint", "graph", "snapshot", "item"] as const;
export type EvidenceRefKind = (typeof EVIDENCE_REF_KINDS)[number];

// In this pass only `run` can be filled (plan KE6). `run` is the 1-based run
// number of RunRecord.run (evidence.ts). `runPoint`, `graph` and `snapshot` are
// reserved: they carry no fields yet, and whichever unit first fills one
// defines them. (`runPoint` is defined by plan 020 PA4: below.)
//
// Plan 016, unit L6c (b) (the owner, 2026-12-07: "yes on evidence as pointing to saved item (this will include
// annotated snapshots from runs among other things)"): `item` names a SAVED item by its id (`saved` entry `item`,
// apps/activity/src/evidence/saved.ts `itemIdOf`), whatever simulation or frame it came from. It is general on
// purpose: a saved item is today a run or a moment (SAVED_ITEM_KINDS), and later may be an annotated snapshot; the
// reference stays `{kind, item}` and the record's check decides, per item kind, what may be cited
// (apps/activity/src/evidence/statement.ts). Flood's and wildfire's own runs are still cited as `run`, unchanged.
//
// Plan 020, unit PA4 (plan 018 D2, approved: "A run cut or paused after a seen-enough moment for the statement's claim
// may be cited, labelled differently (W15), recorded with the reserved `EvidenceRef` kind `runPoint`"; the owner's
// answer of 2026-12-08: the picker "offers the paused or cut run that raised the card, labelled unfinished"): PA4 is
// the first unit to fill `runPoint`, so it defines it. An UNFINISHED run of the page's own simulation, which has no run
// number (run numbers are given in order of completion, apps/activity/src/evidence/runs.ts `deriveRunCores`):
// `startedSeq` is the seq of the entry that opened the run (as a saved item's), `atSeq` the seq of the entry the cited
// point is read from: the pause the card was posed at while the run stays open, or the entry that ended the run when it
// was cut (Restart, Reload, a load of the page). A run that later completes is cited as `run`, never as `runPoint`.
export type EvidenceRef =
  | { readonly kind: "run"; readonly run: number }
  | { readonly kind: "runPoint"; readonly startedSeq: number; readonly atSeq: number }
  | { readonly kind: "graph" }
  | { readonly kind: "snapshot" }
  | { readonly kind: "item"; readonly item: string };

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

// ---- Statements (plan 007, unit T2) -------------------------------------------------------

// The responses a student may give to a posed statement (plan 006, FRAMEWORK
// part 5): agree and support it, disagree and refute it, or wonder and test
// it; and (plan 012, unit G15, on the owner's instruction of 2026-12-03) say it
// cannot be tested because it is an opinion: `opinion`, the button "Can't test
// -- this statement is an opinion." A card offers `opinion` only for a
// statement whose table row lists it in `responses`. A response is evidence of
// what the student said, never a verdict on it: no response is "correct" and
// nothing here scores one (choosing `opinion`, or not choosing it, included).
export const STATEMENT_RESPONSES = ["agree", "disagree", "wonder", "opinion"] as const;
export type StatementResponse = (typeof STATEMENT_RESPONSES)[number];

// What a student who wonders expects to happen, written before testing it.
// `text` is what they wrote (stored, never interpreted; never empty); `frame`
// is the fill-in frame when the prediction was built with it, null for free
// text (as ThinkingEntry.frame).
export interface StatementPrediction {
  readonly text: string;
  readonly frame: ThinkingFrame | null;
}

// How sure the student says they are (plan 010, unit C10, under its own
// amendment in plan 010's "Approval and rulings"; ORCHESTRATOR'S DRAFT, the
// owner has not reviewed the question, its scale or its placement). Asked only
// with the page switch `certainty=1`, beside a Wonder prediction (before a
// run) and beside an Agree or Disagree answer (after a run); always skippable.
// A closed set, least sure first. It is the student's own report: nothing in
// the page, the engine or the reporting layer compares it with an outcome, and
// no value is better than another.
export const CERTAINTIES = ["not-sure", "a-little-sure", "fairly-sure", "very-sure"] as const;
export type Certainty = (typeof CERTAINTIES)[number];

// ---- Idea state (plan 007, unit T4) -------------------------------------------------------
//
// What the record says a student has said and seen about each idea, kept as
// the items themselves. Nothing here is a score, a level, a verdict or a count
// standing for one: an idea is "not observed" or observed with the items that
// show it, and the only numbers are seqs (as everywhere in LearnerState).
// Agreeing with a statement that states a misconception is evidence of the
// response, never a diagnosis: no field says a student "holds" an idea.

// A node of the pedagogy graph that statements are about: a piece of
// knowledge, or a misconception. (A node's id, e.g. "MC-W-gravity", is data
// in the statement table, not a type.)
export const IDEA_NODE_KINDS = ["knowledge", "misconception"] as const;
export type IdeaNodeKind = (typeof IDEA_NODE_KINDS)[number];

// One row of the statement table (generated by unit T1 into
// packages/contracts/src/statements/; this is its shape). `pages` are the
// rungs the statement may be posed on; `responses` the responses a card may
// offer for it.
export interface StatementRow {
  readonly id: string;
  readonly words: string;
  readonly nodeId: string;
  readonly nodeKind: IdeaNodeKind;
  readonly pages: readonly string[];
  readonly responses: readonly StatementResponse[];
}

// What plan 006's stores say about one node of the statement table (plan 007,
// unit T5), generated by scripts/pedagogy-statement-nodes-table.mjs into
// packages/contracts/src/statements/wildfire-nodes.ts. Data, never a score.
//
// `test` is the node's `tested_by` for the wildfire simulation (the store keeps
// it per simulation, not per page): `usable` names actions and targets (an
// experiment the page can support), `needs` names something not built yet,
// `none_possible` says the model cannot settle it, and `none` means the node
// has no wildfire `tested_by` at all (every knowledge node).
export const IDEA_TEST_STATUSES = ["usable", "needs", "none_possible", "none"] as const;
export type IdeaTestStatus = (typeof IDEA_TEST_STATUSES)[number];

// One `shown-by` edge of the node on a wildfire page (`page` is the rung id).
// `predicate` names the engine-facts predicate that realises it
// (apps/activity/src/engine/state/shown-by.ts), or is null when the edge's
// observable is something the facts cannot see; `skipped` then says why.
export interface ShownByEdgeRow {
  readonly page: string;
  readonly observable: string;
  readonly predicate: string | null;
  readonly skipped: string | null;
}

export interface IdeaNodeRow {
  readonly nodeId: string;
  readonly nodeKind: IdeaNodeKind;
  readonly test: IdeaTestStatus;
  // The nodes joined to this one by `competes-with` (either direction), sorted.
  readonly competesWith: readonly string[];
  // A node about procedure (how to compare, how many runs are enough): plan 007
  // amendment 18, from docs/pedagogy/store/authored/statement-kinds.json. Its
  // statements are posed only after the student has signalled a wish to test.
  readonly procedure: boolean;
  readonly shownBy: readonly ShownByEdgeRow[];
}

// How an item bears on its idea: the student agreed with the statement as
// posed (`supports`), disagreed (`refutes`), wondered and predicted
// (`prediction`), or said it cannot be tested because it is an opinion
// (`opinion`; plan 012, unit G15: its own polarity, never counted as agreeing
// or disagreeing, and no verdict on choosing it); `neither` is for an item that
// is something the student was shown, not something they said.
export const IDEA_POLARITIES = ["supports", "refutes", "prediction", "opinion", "neither"] as const;
export type IdeaPolarity = (typeof IDEA_POLARITIES)[number];

// A `response` item is a student's answer to a posed statement; a `shown-by`
// item is something the student was shown that bears on the idea (derived by
// unit T5, not by T4; the type and the merge carry it already).
export const IDEA_ITEM_KINDS = ["response", "shown-by"] as const;
export type IdeaItemKind = (typeof IDEA_ITEM_KINDS)[number];

interface IdeaItemBase {
  // The record entry that shows it (the answering `statement` entry).
  readonly seq: number;
  // The record's rung id of that entry.
  readonly page: string | null;
  // The entry's assistance stamp.
  readonly assistance: AssistanceState;
}
// `statementId` names the statement answered, so the record can be read back
// from the item (several statements can share a node).
export interface IdeaResponseItem extends IdeaItemBase {
  readonly kind: "response";
  readonly polarity: Exclude<IdeaPolarity, "neither">;
  readonly statementId: string;
}
export interface IdeaShownByItem extends IdeaItemBase {
  readonly kind: "shown-by";
  readonly polarity: "neither";
}
export type IdeaItem = IdeaResponseItem | IdeaShownByItem;

// Per node: not observed (no item anywhere), or observed with at least one
// item, sorted by seq. "Not observed" is a status, never an empty list.
export type IdeaNodeState =
  | { readonly status: "not-observed" }
  | { readonly status: "observed"; readonly items: readonly [IdeaItem, ...IdeaItem[]] };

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

// ---- Learner state (REQ §4.3; filled in by Unit E5) ---------------------------------------------
//
// What the record and the facts say about one student on one page, folded by
// deriveState(entries, facts, rung) in apps/activity/src/engine/state/, and
// what carries from page to page, folded by mergeAcrossPages(states). Field
// reasons, every inference rule and what each rule deliberately does NOT
// infer are in docs/completion/E5.md.
//
// Rules for every field below:
//  - Plain JSON data; round-trips through JSON.stringify/parse unchanged.
//  - NO field is a score, a level, a percentage or an average. Every number
//    is a `seq` (an evidence entry), a run number (RunFacts.run), a version
//    number of the thinking box, or a LADDER rung (a step of support given,
//    not a reading of the student). The list of numeric fields and their
//    meanings is asserted in apps/activity/src/engine/state/no-score.test.ts.
//  - "Not observed" is the ABSENCE of evidence and is never written as a low
//    value: an observation list that is empty, a status "not-observed", or a
//    null. An observed negative (e.g. a confounded run) is written as a named
//    gap with the entries that show it. A thing the record cannot show at all
//    in this pass is status "not-observable" with a reason.
//  - Process and reasoning are reported separately and never combined.
//  - Free text is carried (the current claim's `text`) or reduced to presence
//    (`textPresent`, `becausePresent`); it is never read.
//  - Durable-skill and practice views are NOT computed (REQ §4.3 "views over
//    the same evidence"); evidenceIndex(state) maps every element to its seqs,
//    and `evidence` gives each seq's kind, actor and assistance, so a later
//    unit can build narrow claims with linked evidence.

// The process axis: generating evidence, transforming it, arguing from it.
export const PROCESS_PHASES = ["generating", "transforming", "arguing"] as const;
export type ProcessPhase = (typeof PROCESS_PHASES)[number];

// What can be OBSERVED in each phase, a closed list, in report order. Each
// is listed in a state only when at least one entry shows it.
//  generating:
//   ran                         a completed run (abandoned runs never count)
//   changed-setup               Terrain Setup saved
//   predicted-before-run        a `think` version saved before the page's first completed run
//   varied-target               a completed run whose zones differ on the page's target
//   varied-target-between-runs  a completed run that differs from the previous one on the target
//   fair-test                   a completed run that is a fair test of the target (facts' fairTest.fair)
//   repeated-setup              a completed run with exactly the previous run's setting
//  transforming:
//   graph-seen-after-run        the graph was in view after a completed run (any actor; see `evidence`)
//   graph-range-changed         the graph's all-data / recent-data toggle was used
//  arguing:
//   claim-stated                a version of the `think` box
//   alternative-held            a version of the `maybe` box
//   claim-revised-after-run     a `think` version saved after a run completed since the previous version
//   run-cited                   a `think` version with a filled `run` evidence slot
export const PROCESS_FACTS = {
  generating: [
    "ran",
    "changed-setup",
    "predicted-before-run",
    "varied-target",
    "varied-target-between-runs",
    "fair-test",
    "repeated-setup",
  ],
  transforming: ["graph-seen-after-run", "graph-range-changed"],
  arguing: ["claim-stated", "alternative-held", "claim-revised-after-run", "run-cited"],
} as const satisfies { readonly [P in ProcessPhase]: readonly string[] };
export type ProcessFactName = (typeof PROCESS_FACTS)[ProcessPhase][number];

// One observed process fact and the entries that show it (ascending seqs).
export interface ProcessObservation {
  readonly fact: ProcessFactName;
  readonly seqs: readonly number[];
}

// What a CAUSAL investigation on the page is missing, a closed list, in
// report order, each with the phase it belongs to. A gap is listed only when
// the record shows it; its seqs are the entries that show it (for `not-run`
// the abandoned runs' starts, if any; for `claim-not-stated`, none — it is an
// absence by definition).
//   not-run              no completed run on the page
//   prediction-not-made  runs completed, and no `think` version was saved before the first
//   at-starting-state    no fair test yet; runs at the page's starting state that were not fair
//   target-not-varied    no fair test yet; no completed run varied the target between its zones
//   single-condition     no fair test yet; every completed run used one and the same value of the target
//   confounded           no fair test yet; runs that varied the target together with another variable
//   sparks-missing       no fair test yet; runs that varied only the target without one spark per zone
//   graph-not-seen       a fair test exists; the graph was not in view after any fair run
//   claim-not-stated     no `think` version on the page
//   claim-not-revisited  a fair test and a claim exist; no `think` version was saved after the first
//                        fair run ended. Cleared by a changed version OR by a kept one (plan
//                        amendment 19: "I still think this" writes a version with `kept: true`)
// "no-outcome-compared" is deliberately absent: the map shows both zones' burn
// at the end of every run and nothing logs whether the student compared them;
// the only logged comparing representation is the graph (`graph-not-seen`).
export const INVESTIGATION_GAPS = {
  "not-run": "generating",
  "prediction-not-made": "generating",
  "at-starting-state": "generating",
  "target-not-varied": "generating",
  "single-condition": "generating",
  confounded: "generating",
  "sparks-missing": "generating",
  "graph-not-seen": "transforming",
  "claim-not-stated": "arguing",
  "claim-not-revisited": "arguing",
} as const satisfies { readonly [gap: string]: ProcessPhase };
export type InvestigationGapName = keyof typeof INVESTIGATION_GAPS;

export interface InvestigationGap {
  readonly gap: InvestigationGapName;
  readonly phase: ProcessPhase;
  readonly seqs: readonly number[];
}

// The causal success definition (REQ §4.4) applied to the page.
export interface CausalInvestigationState {
  readonly inquiry: "causal";
  // True: no gap. False: at least one gap. Null: no gap is shown but whether a
  // run was a fair test could not be determined (see `undetermined`).
  readonly wellFormed: boolean | null;
  // Run numbers of the completed fair tests (facts' coverage.fairTestRuns).
  readonly fairTestRuns: readonly number[];
  readonly gaps: readonly InvestigationGap[];
  readonly undetermined: string | null;
}

export interface ProcessState {
  // Only facts that were observed; an empty list = nothing observed in the phase.
  readonly phases: { readonly [P in ProcessPhase]: readonly ProcessObservation[] };
  // Starts (`startedSeq`) of runs cut short. Kept for transparency; NOT
  // evidence generated (plan amendment 16) and read by no other field.
  readonly abandonedRuns: readonly number[];
  // Null when the page's inquiry type is not known (only `causal` is built).
  readonly investigation: CausalInvestigationState | null;
}

// The reasoning axis, part one: the dimensions a student links (Pyle 2008:
// materials, space, time; systems thinking is the linking, not a fourth).
export const REASONING_DIMENSIONS = ["materials", "space", "time"] as const;
export type ReasoningDimension = (typeof REASONING_DIMENSIONS)[number];

// How each frame choice maps to a dimension (docs/completion/E5.md, "Dimensions").
// Null: no single dimension can be claimed without reading what the student
// meant. Drought and vegetation are the fuel (materials); terrain, spark
// position on the slope and wind direction are where (space); wind speed is
// neither by itself. `spread` is read by facts as the steepest hourly burn
// rate, a change over time; `burned-area` is an extent (space); `intensity`
// is not in the simulation's outcome and is not mapped.
export const FRAME_VARIABLE_DIMENSION = {
  drought: "materials",
  "wind-speed": null,
  "wind-direction": "space",
  terrain: "space",
  vegetation: "materials",
  "spark-position": "space",
} as const satisfies { readonly [V in FrameVariable]: ReasoningDimension | null };

export const FRAME_OUTCOME_DIMENSION = {
  spread: "time",
  "burned-area": "space",
  intensity: null,
} as const satisfies { readonly [O in FrameOutcome]: ReasoningDimension | null };

// Where evidence of a dimension came from: the variable of a thinking-box
// frame, its outcome, or a variable the student varied in a completed run
// (between its zones or from the previous run).
export const DIMENSION_SOURCES = ["frame-variable", "frame-outcome", "varied"] as const;
export type DimensionSource = (typeof DIMENSION_SOURCES)[number];

export interface DimensionEvidence {
  readonly source: DimensionSource;
  // The thinking entries (frame-*) or the runs' starts (varied).
  readonly seqs: readonly number[];
}

export interface DimensionState {
  // "observed": some evidence engages the dimension. "not-observed": none does
  // (absence; never a low reading).
  readonly status: "observed" | "not-observed";
  readonly by: readonly DimensionEvidence[];
}

// One statement that links two different dimensions: a framed thinking-box
// version whose variable and outcome map to different dimensions. Varying a
// variable engages a dimension but links nothing.
export interface DimensionLink {
  readonly seq: number;
  readonly box: ThinkingBox;
  readonly version: number;
  readonly dimensions: readonly ReasoningDimension[];
}

// The reasoning axis, part two: the kind of warrant (Ault 1998).
export const WARRANT_KINDS = [
  "controlled-comparison",
  "converging-evidence",
  "back-from-outcome",
  "analogy-and-limits",
] as const;
export type WarrantKind = (typeof WARRANT_KINDS)[number];

// A warrant the student's own evidence on the page can or cannot yet supply.
// "available": the seqs show it. "not-available": determined, and their
// evidence does not supply it yet.
export interface ObservableWarrant {
  readonly status: "available" | "not-available";
  readonly seqs: readonly number[];
}

// Independent sources that can converge on the page's target, each from fair
// runs only (a confounded run cannot warrant a claim about the target):
//   fair-run-on-map      the first completed fair run (its end)
//   graph-after-fair-run the graph in view after a fair run (the showing entry)
//   another-fair-run     every later completed fair run (its end)
export const CONVERGING_SOURCES = ["fair-run-on-map", "graph-after-fair-run", "another-fair-run"] as const;
export type ConvergingSource = (typeof CONVERGING_SOURCES)[number];

export interface ConvergingWarrant extends ObservableWarrant {
  // "available" when two or more different sources are present.
  readonly sources: readonly { readonly source: ConvergingSource; readonly seqs: readonly number[] }[];
}

// A warrant this pass cannot observe: it lives in the student's reasoning
// (free text, or interactions not built), which no code here reads.
export interface UnobservableWarrant {
  readonly status: "not-observable";
  readonly reason: string;
}

export interface ReasoningState {
  readonly dimensions: { readonly [D in ReasoningDimension]: DimensionState };
  readonly links: readonly DimensionLink[];
  readonly warrants: {
    readonly "controlled-comparison": ObservableWarrant;
    readonly "converging-evidence": ConvergingWarrant;
    readonly "back-from-outcome": UnobservableWarrant;
    readonly "analogy-and-limits": UnobservableWarrant;
  };
}

// What happened between two saves of the `think` box (or from the start of
// the page to the first save, or from the latest save to now).
export interface BetweenVersions {
  // Run numbers of runs that completed in the interval.
  readonly runsCompleted: readonly number[];
  // Starts of runs cut short in the interval (not evidence; listed so the
  // interval is fully described).
  readonly runsAbandoned: readonly number[];
  // `support` entries in the interval.
  readonly supports: readonly number[];
  // Answering `elicitation` entries in the interval.
  readonly elicitationsAnswered: readonly number[];
}

// How one completed run bears on a frame, from facts (bearingOf in
// apps/activity/src/engine/facts/thinking.ts). The within-run comparison is
// preferred when the run has both.
export interface RunBearing {
  readonly run: number;
  // That run's SimulationEnded entry.
  readonly endedSeq: number;
  // The run ended after the version in question was saved.
  readonly endedAfterSave: boolean;
  readonly comparison: "within" | "from-previous";
  // Nothing else varied in the comparison.
  readonly controlled: boolean;
  readonly observed: ObservedDirection | null;
  readonly agrees: boolean | null;
  readonly undetermined: string | null;
}

// One saved version of the `think` box.
export interface ClaimVersion {
  readonly seq: number;
  readonly version: number;
  readonly previousSeq: number | null;
  readonly textPresent: boolean;
  readonly becausePresent: boolean;
  readonly frame: ThinkingFrame | null;
  readonly ideaSource: IdeaSource;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
  // Run numbers in the filled `run` evidence slots.
  readonly citedRuns: readonly number[];
  // Saved before the page's first completed run (a prediction, REQ decision 6).
  readonly prediction: boolean;
  // The last run that completed before this save; null if none had.
  readonly savedAfterRun: number | null;
  // Since the previous version on this page (from the page's start for the first).
  readonly between: BetweenVersions;
  // The frame differs from the previous version's; null for the first on the page.
  readonly frameChanged: boolean | null;
  // The latest run, completed before this save, that bore on the PREVIOUS
  // version's frame; null for the first version, or when none did.
  readonly previousTestedBy: RunBearing | null;
}

// The student's current claim: the latest `think` version on the page.
export interface ClaimState {
  // The latest version, with its text carried verbatim (never read).
  readonly current: ClaimVersion & { readonly text: string };
  // The latest completed run that bears on the current frame (whether it
  // ended before or after the save); null with no frame, or when none bears.
  readonly latestRelevantRun: RunBearing | null;
  // What has happened since the current version was saved.
  readonly sinceCurrent: BetweenVersions;
  // Every version on the page, in order; the last is `current`.
  readonly history: readonly ClaimVersion[];
}

// Noticing and instrument fluency are tracked for the engine's targets plus
// the vegetation key, which is a control the ladder cannot target yet
// (KE3: Unit E1 finds its anchor).
export const NOTICING_TARGET_IDS = [...ENGINE_TARGET_IDS, "vegetation-key"] as const;
export type NoticingTargetId = (typeof NOTICING_TARGET_IDS)[number];

// One entry that shows the target found or used, with the help it had (its
// assistance stamp, as written in the record — plan amendment 16).
export interface NoticingObservation {
  readonly seq: number;
  readonly actor: Actor;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// The support ladder on one target. Null when no support was given on it.
// An episode is a run of supports on the target with rising ladder rungs; a
// new one starts after an uptake of `taken`, or when the rung does not rise.
export interface TargetLadder {
  // The highest ladder rung reached on the target in any episode.
  readonly highestRungReached: LadderRung | null;
  // The highest ladder rung reached in the most recent episode (fading
  // starts one below it, REQ §5 rule 5).
  readonly lastRungReached: LadderRung | null;
}

export type NoticingState =
  | (TargetLadder & {
      readonly status: "done";
      // The first entry by anyone, the first by the student themselves (null
      // if only Hazbot or the activity has done it), and the latest by anyone.
      readonly first: NoticingObservation;
      readonly firstByStudent: NoticingObservation | null;
      readonly latest: NoticingObservation;
    })
  | (TargetLadder & { readonly status: "not-observed" })
  | (TargetLadder & { readonly status: "not-observable"; readonly reason: string });

// Supports received and questions put (facts' supports and elicitations).
export interface HelpState {
  readonly supports: readonly SupportFact[];
  readonly elicitations: readonly ElicitationFact[];
}

// Every entry the state refers to, so its help and who caused it can be read
// without the record.
export interface EvidenceItem {
  readonly seq: number;
  readonly kind: EvidenceKind;
  // The stream event's name; null for other kinds.
  readonly name: string | null;
  // Who caused it: a stream event's actor; "student" for a thinking entry
  // and an answering elicitation entry; null for the engine's own entries
  // (support, uptake, an asking elicitation entry).
  readonly actor: Actor | null;
  // The entry's assistance stamp; null for kinds that carry none and for an
  // asking elicitation entry (its stamp describes the answer).
  readonly assistance: AssistanceState | null;
  readonly supportSeq: number | null;
}

export interface LearnerState {
  // The simulation rung (page) this state is about.
  readonly rung: string | null;
  // The page's inquiry type; null when the page is not in the table.
  readonly inquiry: InquiryType | null;
  readonly targetVariable: FrameVariable | null;
  readonly process: ProcessState;
  readonly reasoning: ReasoningState;
  // Null until the student has saved the `think` box on this page.
  readonly claim: ClaimState | null;
  readonly noticing: { readonly [T in NoticingTargetId]: NoticingState };
  readonly help: HelpState;
  // Sorted by seq; one item per seq referred to anywhere above.
  readonly evidence: readonly EvidenceItem[];
  // Present only when the derivation was given a statement table (plan 007
  // amendment 13): one entry for every node the table references, keyed by
  // node id. Absent otherwise, so a state derived without a table is what it
  // was before. Not part of the external snapshot.
  readonly ideas?: { readonly [nodeId: string]: IdeaNodeState };
  // Plan 020, unit WF5 (docs/completion/020-WF5.md): present only when the derivation was given
  // `claimReading: "cards"` AND the page holds a claim-card version (a `thinking` entry with a `claim` id). The page's
  // claim cards read card by card (apps/activity/src/engine/state/cards.ts). Absent otherwise, so every state derived
  // before WF5, and every state of a page without cards, is what it was. Not part of the external snapshot.
  readonly cards?: CardReadingState;
}

// Plan 020, unit WF5: one move on one of the page's cards (apps/activity/src/evidence/claims.ts `cardMoves`, whose
// kinds and descriptors are reporting's, packages/reporting/src/card-moves.ts). `claim` is null for the old thinking
// box's versions (no id), read together as one card; their later versions are "edit", or "kept" for "I still think this".
export type CardMoveFactKind = "new-card" | "make-claim" | "still-investigating" | "edit" | "kept" | "attached";
export interface CardMoveFact {
  readonly seq: number;
  readonly claim: string | null;
  readonly kind: CardMoveFactKind;
  // made-a-claim-after-investigating, marked-a-claim-still-investigating, revised-a-claim-after-new-evidence, or null.
  readonly descriptor: string | null;
  // A revision: the ends of the runs and the attachment entries between it and the previous version. "attached": the
  // end of the run it attached, when that is a run of this page.
  readonly evidenceSeqs: readonly number[];
  // "attached": the completed run of this page the attached saved item is (Facts.runs[].run); null for any other item.
  readonly run: number | null;
}
export interface CardReadingState {
  // The cards first written on this page, each with the seq of its first version, in that order.
  readonly cards: readonly { readonly claim: string | null; readonly firstSeq: number }[];
  // The moves made on this page on those cards, in record order.
  readonly moves: readonly CardMoveFact[];
  // For each completed run of the page (Facts.runs order): the latest move after it ended that looks at the idea again
  // for it (row 5; a return or "Still investigating") and the latest that returns to it (row 7; not "Still
  // investigating"), or null. The rules are in apps/activity/src/engine/state/cards.ts.
  //
  // Plan 020, unit WF7 (docs/completion/020-WF7.md; the starter words sheet's D-7 and D-8, approved by the owner's "build
  // it"): `notAbout`, present ONLY when every card that stood before the run (first written on this page before it
  // ended) is a starter-made card, read as its frame, and the run changed none of their variables (the frame's bearing,
  // engine/facts/thinking.ts `bearingOf`). It names those cards and their variables; row 5 then stays quiet for the run.
  // Absent for any run with a free-text card standing, so a page without starter-made cards reads exactly as WF5 left it.
  readonly byRun: readonly {
    readonly run: number;
    readonly lookedAgain: number | null;
    readonly returned: number | null;
    readonly notAbout?: readonly { readonly claim: string; readonly seq: number; readonly variable: FrameVariable }[];
  }[];
}

// The path of one element of a LearnerState, as evidenceIndex names it.
export type StateElementPath =
  | `process.${ProcessPhase}.${ProcessFactName}`
  | `process.gap.${InvestigationGapName}`
  | `reasoning.dimension.${ReasoningDimension}.${DimensionSource}`
  | `reasoning.link.${number}`
  | `reasoning.warrant.${WarrantKind}`
  | `reasoning.warrant.converging-evidence.${ConvergingSource}`
  | `claim.version.${number}`
  | `claim.latestRelevantRun`
  | `noticing.${NoticingTargetId}.${"first" | "firstByStudent" | "latest"}`
  | `help.support.${number}`
  | `help.elicitation.${string}`;

// evidenceIndex(state): each element with the seqs behind it, in the order
// above. The input to a later unit's narrow claims (6-durable-skills.md §5.3:
// "store evidence items, not skill levels").
export interface EvidenceIndexRow {
  readonly element: StateElementPath;
  readonly seqs: readonly number[];
}

// What carries from page to page (mergeAcrossPages). The PROCESS AXIS DOES
// NOT CARRY: it resets with each page (8-geoscience-reasoning-frame.md §5
// item 6). Noticing and the support history carry (fading depends on them);
// the reasoning record accumulates, page by page.
export interface CarriedState {
  // The pages merged, in the order given.
  readonly pages: readonly (string | null)[];
  // Per target across pages: first and first-by-student are the earliest by
  // seq, latest the latest; ladder rungs over all episodes on all pages.
  readonly noticing: { readonly [T in NoticingTargetId]: NoticingState };
  readonly help: {
    readonly supports: readonly (SupportFact & { readonly rung: string | null })[];
    readonly elicitations: readonly (ElicitationFact & { readonly rung: string | null })[];
  };
  readonly reasoning: {
    // Every dimension observed on any page, in REASONING_DIMENSIONS order.
    readonly dimensionsObserved: readonly ReasoningDimension[];
    readonly pages: readonly {
      readonly rung: string | null;
      readonly reasoning: ReasoningState;
      // The page's `think` versions; empty when none.
      readonly claims: readonly ClaimVersion[];
    }[];
  };
  // The union of the pages' evidence items, sorted by seq.
  readonly evidence: readonly EvidenceItem[];
  // Present only if any merged state has `ideas`: per node, every page's
  // items sorted by seq; not observed only if not observed on every page.
  readonly ideas?: { readonly [nodeId: string]: IdeaNodeState };
}

// ---- The snapshot an external source reads (REQ §4.6, plan Unit E8) -----------------------------

// Bump when a field is removed or changes meaning. Adding a field does not.
export const SNAPSHOT_VERSION = 1;
// The longest a string may be anywhere in a snapshot (student text is cut to
// this, with a `<key>Truncated: true` marker beside it).
export const SNAPSHOT_TEXT_MAX = 280;
// How many recent decisions a snapshot lists.
export const SNAPSHOT_RECENT_MAX = 10;

// One thing decided (by the policy or by an external proposer) on the current
// page, newest last, read from the record. Plain data; holds no text.
export interface RecentDecision {
  readonly seq: number;
  // A ladder rung realised, a refusal, or a question asked.
  readonly kind: "support" | "refused" | "question";
  readonly intent: string | null;
  readonly target: string | null;
  // The LADDER rung of a support; null otherwise.
  readonly ladderRung: number | null;
  // Who chose it (a support); null otherwise.
  readonly source: Source | null;
  // Why a refusal; null otherwise.
  readonly reason: string | null;
}

// The learner state as a snapshot carries it: the same, except that each
// `evidence` item's `name` (a stream event's name, e.g. "SimulationEnded") is
// written as `event`, so that no key in a snapshot is called `name` (the
// snapshot's promise is that it holds no name; a key of that name would be
// indistinguishable, to a checker, from a person's).
// `ideas` (plan 007 T4's idea state) is present only when the snapshot was
// taken with a statement table (plan 009, unit M1, under plan 007 amendment
// 13's pattern): node ids, statuses, and per item a seq, the page, the
// assistance stamp, kind, polarity and the statement id. No student text.
export type SnapshotState = Omit<LearnerState, "evidence" | "ideas"> & {
  readonly evidence: readonly (Omit<EvidenceItem, "name"> & { readonly event: string | null })[];
  readonly ideas?: LearnerState["ideas"];
};

// The same facts and state the policy reads, plus what is left of the budget
// and the menu an outside model may answer from. Plain JSON, versioned, meant
// to be sent to an outside model. Holds no name or account identifier (there
// is none in the engine); no string in it is longer than SNAPSHOT_TEXT_MAX
// (apps/activity/src/engine/external/snapshot.ts; the JSON Schema is
// snapshot.schema.json beside it; field by field in docs/completion/E8.md).
export interface EngineSnapshot {
  readonly schemaVersion: typeof SNAPSHOT_VERSION;
  // The record's clock when the snapshot was taken (ms since the epoch).
  readonly takenAt: number;
  readonly page: {
    // The simulation rung (page) id, e.g. "a2p3"; null before a page is entered.
    readonly rung: string | null;
    readonly inquiry: InquiryType | null;
    // Whether the causal policy supports this page (facts and state are null when not).
    readonly supported: boolean;
  };
  readonly facts: Facts | null;
  readonly state: SnapshotState | null;
  readonly budget: {
    // Of ENGINE_BUDGET.maxInterventionsPerPageVisit, for the current page visit.
    readonly interventionsRemaining: number;
    readonly interventionsStarted: number;
    readonly maxInterventions: number;
    readonly minQuietIntervalMs: number;
    // The record's clock when the last episode ended, or null.
    readonly lastEpisodeEndedAt: number | null;
    readonly runInProgress: boolean;
  };
  // The ladder episode that is open now, or null. At most one at a time.
  readonly openEpisode: {
    readonly id: number;
    readonly intent: IntentName;
    readonly target: string;
    readonly source: Source;
    readonly startRung: LadderRung;
    readonly ceiling: LadderRung;
    readonly rung: LadderRung | null;
    readonly phase: "realising" | "waiting" | "ended";
  } | null;
  // The id of the question card that is open, or null.
  readonly openQuestion: string | null;
  readonly recentDecisions: readonly RecentDecision[];
  // What a proposal may name; the closed menu.
  readonly menu: {
    readonly intents: readonly IntentName[];
    readonly targets: readonly EngineTargetId[];
    readonly rungs: readonly LadderRung[];
    readonly series: readonly GraphSeries[];
  };
  // JSON paths of strings cut to SNAPSHOT_TEXT_MAX; empty when none was.
  readonly truncatedPaths: readonly string[];
  // Plan 012, unit G11: present ONLY when the snapshot is taken with a claim
  // table (createExternal's `claims`): the claim states, the experiences, what
  // is within reach and the menu per claim within reach that the caller names
  // (plan 012, G12: `menusFor`; none named, none carried). Absent otherwise, so
  // the snapshot is byte-identical to what it was before G11.
  readonly claims?: ClaimsSnapshot;
}

// ---- Proposals from an external source (REQ §4.4–4.6, plan Unit E8) ---------------------------------

// An external proposer answers with ONE of these forms, never both.
export const PROPOSAL_FORMS = ["intent", "actions"] as const;
export type ProposalForm = (typeof PROPOSAL_FORMS)[number];

// The most actions one proposal may carry.
export const PROPOSAL_MAX_ACTIONS = 8;

// Why a proposal is rejected BEFORE it reaches the ladder or the dispatcher,
// and the dispatcher's rejection code each is recorded under (a rejected
// proposal is one `action-rejected` entry, source `model`; the reason text
// begins with the code). Everything after these is the ladder's refusal
// (LADDER_START_REFUSALS, recorded as `intent-refused`) or the dispatcher's own
// RejectionCode, except for a proposed statement (plan 009, M1), whose every
// refusal is one `statement-refused` entry.
export const PROPOSAL_REJECTIONS = {
  "not-an-object": "invalid-parameter",
  "unknown-key": "invalid-parameter",
  "both-forms": "invalid-parameter",
  "neither-form": "invalid-parameter",
  "unknown-intent": "unknown-type",
  "invalid-intent": "invalid-parameter",
  "unknown-target": "unknown-target",
  "invalid-words": "invalid-parameter",
  "words-without-intent": "invalid-parameter",
  "no-actions": "invalid-parameter",
  "too-many-actions": "invalid-parameter",
  // Hazbot does not speak (plan amendment 46): no `say` from a proposal.
  "hazbot-speech": "refused",
  // Plan 009, unit M1: a proposal on an idea target (an approved statement's
  // id) names the statement and never its words; one that carries words is
  // rejected whole.
  "statement-words": "invalid-parameter",
  // Plan 009, unit M1: the statement row's rules, the page's budget, the quiet
  // interval or the ladder refused to pose the proposed statement now. Recorded
  // here, not as `intent-refused`, whose target stays an engine target (plan
  // 007 amendment 15).
  "statement-refused": "refused",
  // Plan 012, unit G11: a pick from the claims menu (`pick: { claim, move }`
  // beside an intent or actions), accepted only when the external was given a
  // claim table. Without one `pick` is an `unknown-key`, as before G11.
  //  - invalid-pick: `pick` is not { claim, move } with two strings;
  //  - pick-not-within-reach: the claim is not a claim of the map, or not
  //    within reach on this page now;
  //  - pick-not-on-menu: the move is not on the claim's menu now (G10 never
  //    offers a gate or operate tier move, a hold or a rule);
  //  - pick-not-available: the move is on the menu but cannot be used now (a
  //    `notNow` reason, or no proposal channel);
  //  - pick-mismatch: the intent or actions carried are not that move's (another
  //    ladder target, another statement, an action type the move does not use).
  "invalid-pick": "invalid-parameter",
  "pick-not-within-reach": "refused",
  "pick-not-on-menu": "refused",
  "pick-not-available": "refused",
  "pick-mismatch": "invalid-parameter",
} as const;
export type ProposalRejection = keyof typeof PROPOSAL_REJECTIONS;

// The rules a proposal's words are checked against (the same rules as the
// policy's own, apps/activity/src/engine/policy/words.test.ts).
export const WORDS_RULES = ["empty", "length", "verdict", "steering", "answer"] as const;
export type WordsRule = (typeof WORDS_RULES)[number];

// The events a recorded proposal may wait for (`model=recorded:<name>`).
export const PROPOSAL_TRIGGERS = [
  "run-started",
  "run-ended",
  "spark-placed",
  "thinking-saved",
  "graph-shown",
  "page-entered",
] as const;
export type ProposalTrigger = (typeof PROPOSAL_TRIGGERS)[number];

// Plan 014, unit T1: the events a recorded proposal may wait for on a FLOOD
// page (`claims=1` with `model=recorded:<name>`). A SEPARATE list from
// PROPOSAL_TRIGGERS on purpose: a wildfire file may not name a trigger that
// never fires there, and the wildfire parser's message stays what it is.
// Names are wildfire's where the meaning matches. Read by a stateful reader
// (flood's run lifecycle), apps/activity/src/engine/external/flood-triggers.ts,
// which says exactly what each fires on. `page-entered` and `levee-removed`
// are left out (plan 014, D-B; the owner's answer O3).
export const FLOOD_PROPOSAL_TRIGGERS = [
  "run-started",
  "run-ended",
  "setting-changed",
  "graph-shown",
  "tab-shown",
  "map-layer-shown",
  "levee-added",
  "thinking-saved",
] as const;
export type FloodProposalTrigger = (typeof FLOOD_PROPOSAL_TRIGGERS)[number];

// Plan 018, unit T1 (design section 7, "New triggers"; the owner's answer D11
// of 2026-12-05, approved as named): the flood scaffolding's triggers, a
// SECOND list beside FLOOD_PROPOSAL_TRIGGERS, which is unchanged, so a
// recorded file (parseRecordedFile with FLOOD_PROPOSAL_TRIGGERS) still may not
// name any of these. Fired only by the flood trigger reader made with the
// option `scaffold: true` (apps/activity/src/engine/external/flood-triggers.ts,
// whose header says exactly what each fires on); without it the reader is plan
// 014's. `run-ended` stays in the first list: a natural end that meets a
// seen-enough condition fires `run-ended` and then, on the run's time-course
// entry, `seen-enough` with how "natural end". `page-entered` here is flood's
// (a `rung` entry, for facts and for `returned`; plan 014 D-B rejected it as a
// pointing moment) and is not wildfire's PROPOSAL_TRIGGERS member of that name.
export const FLOOD_SCAFFOLD_TRIGGERS = ["seen-enough", "run-cut", "paused-past-peak", "stance-given", "page-entered", "page-left", "returned"] as const;
export type FloodScaffoldTrigger = (typeof FLOOD_SCAFFOLD_TRIGGERS)[number];

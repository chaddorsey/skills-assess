// Plan 012, units G6 and G7: the claims map as code reads it, and where a
// student stands on each claim and each experience, derived from the record.
// Types only (the package exports no function). The map's data is generated
// into ./claim-map.ts by `node scripts/pedagogy-claims-map-table.mjs` from the
// owner-reviewed authored files (docs/pedagogy/store/authored/claims-*.json,
// reveal-*.json, dependencies-*.json); the folds that read it are
// apps/activity/src/claims/state.ts (G6) and experiences.ts (G7).
//
// Rules every output field keeps (plan 012, "Boundaries"; decision D3):
//  - four headings per claim, kept apart and never combined: predicted,
//    produced runs that could reveal it, consulted what shows it, stated;
//  - no score, level, rank, verdict or weight. Every number is a seq, a run
//    number, a zone index, or a value of a setting as the run recorded it (wind
//    in miles per hour); the list with each number's meaning is pinned by
//    apps/activity/src/claims/no-score.test.ts;
//  - "not observed" is an empty list. Where a heading cannot be derived for a
//    claim, it says so (`derivable: false`, with reasons); where a list can be
//    derived but cannot be complete, `limits` names what it cannot see;
//  - repeats are kept: every qualifying run or pair of runs is listed (the
//    owner's ruling of 2026-12-03, plan 012 G6 amendment). Nothing weighs or
//    counts them;
//  - nothing says what the student should have done.

import type { AssistanceState, IdeaNodeKind, StatementResponse, ThinkingBox, ThinkingFrame } from "../engine";
import type { ClaimOpenAnswerPiece } from "./claim-reading";

// ---- The map (inputs; generated data in ./claim-map.ts) ---------------------------------

// Plan 019, unit A3: any simulation key whose curriculum declares a claims map (was the two keys of wildfire and flood).
export type ClaimMapSim = string;

// A value of a setting or a tool in G3's vocabulary: a label as the run spells
// it, wind speed in miles per hour, or a tool value ("not used", "used", "used
// at another place", or a named time).
export type ClaimValue = string | number;

// G3's `vary` item: a setting (the simulation's id) or a tool (a control id),
// and two or more groups of values (a group with several values means any one
// of them). `together`: changes with the item before it, not crossed with it.
// `either` (plan 012 G10b, the owner's ruling of 2026-12-03 on ST-W-041, 044,
// 045): a tool item that joins the tool item before it, with the same groups;
// a side that used any one of the joined tools is on the used side.
export interface ClaimRevealVary {
  readonly item: "setting" | "tool";
  readonly id: string;
  readonly compare: readonly (readonly ClaimValue[])[];
  readonly together: boolean;
  readonly either: boolean;
}

// G3's `hold` item: the same between the things compared, or at one of the
// values (held the same in every run compared).
export type ClaimRevealHold =
  | { readonly item: "setting" | "tool"; readonly id: string; readonly same: true }
  | { readonly item: "setting" | "tool"; readonly id: string; readonly values: readonly ClaimValue[] };

// G3's `read` item, without its plain words.
export interface ClaimRevealRead {
  readonly display: string;
  readonly outcome: string | null;
  readonly at: readonly string[];
  readonly when: string | null;
}

export interface ClaimRevealOffer {
  readonly page: string;
  readonly offers: "all" | "part";
  readonly missing: readonly string[];
}

export interface ClaimPartCannotShow {
  readonly what: string;
  readonly reason: string;
}

export type ClaimComparison = "zones" | "runs" | "zones-or-runs" | "within-run";

export type ClaimReveal =
  | {
      readonly kind: "conditions";
      readonly comparison: ClaimComparison;
      readonly vary: readonly ClaimRevealVary[];
      readonly hold: readonly ClaimRevealHold[];
      readonly read: readonly ClaimRevealRead[];
      // G3's count of the runs or zones the comparison needs (its arms). Data
      // for later units; the folds here never read it (no threshold).
      readonly minimumRuns: number;
      readonly availableOn: readonly ClaimRevealOffer[];
      readonly partCannotShow: ClaimPartCannotShow | null;
      // Pages of availableOn whose own instruction cannot meet the conditions
      // (plan 015 unit 015-F1, the owner's answer f4-reveal-026 of 2026-12-05:
      // "Record the page as unable to reveal the claim; do not loosen the
      // condition."). Empty for every claim but ST-F-026 (a5p2).
      readonly instructionCannotReveal: readonly string[];
    }
  | { readonly kind: "see-counterpart"; readonly counterpart: string; readonly partCannotShow: ClaimPartCannotShow | null }
  | { readonly kind: "cannot-show"; readonly reason: string };

// Plan 018 unit F1 (the owner's answer D13, 2026-12-05): the moment a run has shown enough of a flood claim
// (design section 4.1): A past the peak; B past the peak and still flooded; C flooded after the rain stopped; D the
// flood came and went; E past the peak with a gauge above its baseline; and the water-table line at the top of the
// ground for ST-F-034. Data for unit F2; nothing reads it yet.
export type SeenEnoughCondition = "A" | "B" | "C" | "D" | "E" | "water-table-at-surface";

// One claim record (G1) with its reveal entry (G3).
export interface ClaimMapRecord {
  readonly id: string;
  readonly nodeId: string;
  readonly nodeKind: IdeaNodeKind;
  readonly claimKind: string;
  // G1's relation: the settings or tools it names as causes, the outcome id
  // (null where the wording names none) and the condition's variable.
  readonly causes: readonly string[];
  readonly outcome: string | null;
  readonly conditionVariable: string | null;
  readonly trueInModel: boolean | "unknown";
  // A misconception statement's counterpart statements (G1); empty otherwise.
  readonly counterparts: readonly string[];
  readonly reveal: ClaimReveal;
  // Plan 018 F1: present only on flood records that have one (absent on the rest and on every wildfire record).
  readonly seenEnough?: SeenEnoughCondition;
}

// One experience (or skill) of G4's vocabulary.
export interface ClaimMapExperience {
  readonly id: string;
  readonly detectable: "today" | "after" | "never";
  readonly affordances: readonly string[];
  readonly shownBy: readonly { readonly kind: string; readonly name: string }[];
  readonly after: { readonly plan: string; readonly unit: string; readonly what: string } | null;
  readonly never: string | null;
}

export interface ClaimMap {
  readonly sim: ClaimMapSim;
  readonly claims: readonly ClaimMapRecord[];
  readonly experiences: readonly ClaimMapExperience[];
  readonly skills: readonly ClaimMapExperience[];
}

// ---- G6: where a student stands on each claim -------------------------------------------

// What a heading cannot see. `seqs` are the record entries the limit is about
// (empty when it is about the record as a whole).
export interface ClaimLimit {
  readonly what: string;
  readonly reason: string;
  readonly seqs: readonly number[];
}

export type ClaimHeading<P> =
  | { readonly derivable: true; readonly pieces: readonly P[]; readonly limits: readonly ClaimLimit[] }
  | { readonly derivable: false; readonly reasons: readonly ClaimLimit[] };

// A completed run, as a piece of evidence rests on it. `assistance` and
// `supportSeq` are the run's SimulationStarted entry's stamp.
export interface ClaimRunRef {
  readonly page: string;
  // 1-based, among the page's completed runs (as the facts number them).
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// One setting or tool on which the two things compared differ, with each side's
// value in G3's vocabulary.
export interface ClaimDifference {
  readonly id: string;
  readonly from: ClaimValue;
  readonly to: ClaimValue;
}

// One setting or tool value of a single run, in G3's vocabulary.
export interface ClaimSettingValue {
  readonly id: string;
  readonly value: ClaimValue;
}

// Produced runs that could reveal the claim. `via` is the counterpart whose
// conditions were evaluated (G3's seeCounterpart), else null.
export type ClaimRunPiece =
  // Two zones of one run (wildfire).
  | {
      readonly kind: "zones";
      readonly via: string | null;
      readonly run: ClaimRunRef;
      readonly zones: readonly [number, number];
      readonly differsOn: readonly ClaimDifference[];
    }
  // Two runs on one page. `zones` (wildfire): the zone indexes on which the
  // zone settings meet the conditions; empty for flood (no zones).
  | {
      readonly kind: "runs";
      readonly via: string | null;
      readonly runs: readonly [ClaimRunRef, ClaimRunRef];
      readonly zones: readonly number[];
      readonly differsOn: readonly ClaimDifference[];
    }
  // One run whose settings meet a within-run comparison. `tools`: the varied
  // tools used during the run (wildfire, ST-W-039); empty otherwise.
  | { readonly kind: "within-run"; readonly via: string | null; readonly run: ClaimRunRef; readonly tools: readonly string[] }
  // One run on one page, kept as its own piece because the comparison needs a
  // setting no single page varies (flood's time period; the owner's ruling 3
  // on G3: runs on two pages are never joined into one revealing comparison).
  // `arm`: the time period the run is in, the arm of the comparison it is
  // (plan 015 unit 015-F1, the owner's answer f5-period-claims of 2026-12-05).
  // Such pieces are listed only once runs in every arm are (see reveal.ts).
  | { readonly kind: "separate-page-run"; readonly via: string | null; readonly run: ClaimRunRef; readonly arm: ClaimValue; readonly values: readonly ClaimSettingValue[] };

export type ClaimPredictionPiece =
  // A thinking-box version built with the fill-in frame (wildfire), whose
  // variable is one of the claim's causes and whose outcome is the claim's.
  | {
      readonly source: "thinking-frame";
      readonly page: string;
      readonly seq: number;
      readonly box: ThinkingBox;
      readonly frame: ThinkingFrame;
      readonly assistance: AssistanceState;
      readonly supportSeq: number | null;
    }
  // A Wonder answer to the claim's own statement (it carries a prediction).
  | {
      readonly source: "wonder";
      readonly page: string;
      readonly seq: number;
      readonly posedSeq: number;
      readonly frame: ThinkingFrame | null;
      readonly assistance: AssistanceState;
      readonly supportSeq: number | null;
    };

// A display the claim's reveal conditions read, opened or moved by the
// student's own event.
export interface ClaimConsultedPiece {
  readonly page: string;
  readonly display: string;
  // A gauge tab or a map layer, as the event names it; null otherwise.
  readonly which: string | null;
  readonly seq: number;
  // The last completed run on the page that ended before it; null when none.
  readonly followsRun: number | null;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// An answer to the claim's own statement. Plan 012, unit G15: an `opinion`
// answer is a piece too (the student answered the claim's statement), with no
// cited runs; it is neither for nor against the claim.
export interface ClaimStatementPiece {
  readonly page: string;
  readonly seq: number;
  readonly posedSeq: number;
  readonly response: StatementResponse;
  // Run numbers the answer cites (runs of the page it was given on).
  readonly citedRuns: readonly number[];
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// Plan 012, unit G16: a "stated" piece is an answer to the claim's own
// statement, or (only after packages/reporting/src/claim-reading.ts adds readings)
// a reading of an answer to the system-view question (claim-reading.ts).
export type ClaimStatedPiece = ClaimStatementPiece | ClaimOpenAnswerPiece;

// `S`: the stated piece. G6's fold (state.ts) gives the default, card answers
// only; withOpenAnswerReadings (packages/reporting/src/claim-reading.ts) gives ClaimStatedPiece.
export interface ClaimEvidenceState<S extends ClaimStatedPiece = ClaimStatementPiece> {
  readonly id: string;
  readonly predicted: ClaimHeading<ClaimPredictionPiece>;
  readonly produced: ClaimHeading<ClaimRunPiece>;
  readonly consulted: ClaimHeading<ClaimConsultedPiece>;
  readonly stated: ClaimHeading<S>;
}

export interface ClaimEvidenceStates<S extends ClaimStatedPiece = ClaimStatementPiece> {
  readonly sim: ClaimMapSim;
  // The simulation pages of the record that were read, in order of first entry.
  readonly pages: readonly string[];
  // Rungs of the record that the simulation's page table does not cover; their
  // runs and displays are not read (each claim's limits name them).
  readonly pagesNotInTable: readonly string[];
  readonly claims: readonly ClaimEvidenceState<S>[];
}

// ---- G7: experiences ----------------------------------------------------------------------

// One observation of an experience: the page, the record seqs it rests on, the
// run it is about (null when none), the assistance state of the entry that
// shows it (null for a derived fact with no single entry), and plain details
// (a setting's id, a gauge tab, a town's name; never the student's words).
export interface ExperiencePiece {
  // The entry's page; null for an entry made before any page was entered.
  readonly page: string | null;
  readonly seqs: readonly number[];
  readonly run: number | null;
  readonly assistance: AssistanceState | null;
  readonly supportSeq: number | null;
  readonly detail: readonly string[];
}

export type ExperienceFact =
  | {
      readonly id: string;
      // G4's marking, as authored.
      readonly detectable: "today" | "after" | "never";
      readonly observable: true;
      readonly pieces: readonly ExperiencePiece[];
      readonly limits: readonly ClaimLimit[];
    }
  | {
      readonly id: string;
      readonly detectable: "today" | "after" | "never";
      readonly observable: false;
      // Why the record cannot show it, and the plan or capture that would.
      readonly reason: string;
      readonly wouldBeDetectableBy: string;
    };

export interface ExperienceFacts {
  readonly sim: ClaimMapSim;
  readonly pages: readonly string[];
  readonly experiences: readonly ExperienceFact[];
  readonly skills: readonly ExperienceFact[];
}

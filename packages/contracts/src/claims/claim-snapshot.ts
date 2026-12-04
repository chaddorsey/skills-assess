// Plan 012, unit G11: the claims part of what a script or a model is shown.
// Types only (the package exports no function). Carried as `claims` in
// wildfire's engine snapshot (EngineSnapshot, ../engine.ts) and in flood's
// snapshot (FloodSnapshot, ../sims/flood-snapshot.ts), and ONLY when the
// caller supplies a claim table (the map and the paths); without one the key
// is absent and each snapshot's bytes are what they were before G11. The
// builder is apps/activity/src/claims/snapshot-part.ts; its JSON Schema
// fragment, exact all the way down, is built there and written into both
// snapshot schemas.
//
// What it holds: the four G6 headings per claim, the G7 experiences, G8's
// facts on what is within reach, and G10's menu for each claim within reach
// THAT THE CALLER NAMES (plan 012, unit G12, the owner's decision of
// 2026-12-03 on G11's size question: "carry menus only for the claims the
// caller names"). With none named no menu is carried, and `reach` still lists
// every claim within reach, so a caller can ask for the menus it wants.
// What it leaves out, so that no text reaches a reader: every `reason` and
// `what` of a limit (authored sentences; `limited: true` says a list may be
// incomplete), an experience's `detail` strings, an unobservable experience's
// reason, an edge's reason. Every string left is an id, a page id, a closed
// word, or a value of a setting as the simulation labels it; every number is a
// seq, a run number, a zone index, a ladder rung or a setting's value. No
// student's typed text, no statement wording, no score.
//
// Stated interest is an input only (`interest`, echoed as supplied, or null):
// nothing derives it from the record (the owner, 2026-12-03: which signals of
// interest the record can detect is to be found by testing as the work goes).

import type { AssistanceState } from "../engine";
import type {
  ClaimConsultedPiece,
  ClaimMapSim,
  ClaimPredictionPiece,
  ClaimRunPiece,
  ClaimStatementPiece,
} from "./claim-state";
import type { AffordanceUseFact } from "./claim-affordance";
import type { ReachEvidence, ReachOutReason, ReachPageFact, TransitionMenu } from "./claim-reach";

// A G6 heading without its sentences: not derivable, or the pieces with
// `limited` true when G6 named something the list cannot see.
export type ClaimSnapshotHeading<P> =
  | { readonly derivable: false }
  | { readonly derivable: true; readonly limited: boolean; readonly pieces: readonly P[] };

export interface ClaimStateSnapshot {
  readonly id: string;
  readonly predicted: ClaimSnapshotHeading<ClaimPredictionPiece>;
  readonly produced: ClaimSnapshotHeading<ClaimRunPiece>;
  readonly consulted: ClaimSnapshotHeading<ClaimConsultedPiece>;
  readonly stated: ClaimSnapshotHeading<ClaimStatementPiece>;
}

// One observation of an experience, without its `detail` strings.
export interface ExperienceSnapshotPiece {
  readonly page: string | null;
  readonly seqs: readonly number[];
  readonly run: number | null;
  readonly assistance: AssistanceState | null;
  readonly supportSeq: number | null;
}

export type ExperienceSnapshot =
  | {
      readonly id: string;
      readonly of: "experience" | "skill";
      readonly detectable: "today" | "after" | "never";
      readonly observable: true;
      readonly limited: boolean;
      readonly pieces: readonly ExperienceSnapshotPiece[];
    }
  | {
      readonly id: string;
      readonly of: "experience" | "skill";
      readonly detectable: "today" | "after" | "never";
      readonly observable: false;
    };

// G8's facts for one claim, without the edges' reasons: whether it is within
// reach, what each heading holds, whether this page can reveal it, and every
// reason it is out of reach (ids and closed words).
export interface ClaimReachSnapshot {
  readonly id: string;
  readonly inReach: boolean;
  readonly evidence: ReachEvidence;
  readonly reveals: ReachPageFact["reveals"];
  readonly outOfReachBecause: readonly ReachOutReason[];
}

export interface ClaimsSnapshotInterest {
  readonly settings: readonly string[];
  readonly statements: readonly string[];
}

export interface ClaimsSnapshot {
  readonly sim: ClaimMapSim;
  // The page the reach and the menus are of (the snapshot's page).
  readonly page: string | null;
  // As supplied by the caller, or null; never derived.
  readonly interest: ClaimsSnapshotInterest | null;
  // G6: one entry per claim record, in the map's order.
  readonly states: readonly ClaimStateSnapshot[];
  // G7: every experience, then every skill, in the map's order.
  readonly experiences: readonly ExperienceSnapshot[];
  // G14: for each affordance of the simulation (claim-affordances.ts order),
  // whether the record shows the student used or consulted it (page and seq
  // of each entry that shows it), or that it cannot show it. The menu offers
  // a tour only for an affordance not shown used.
  readonly affordances: readonly AffordanceUseFact[];
  // G8.
  readonly reach: {
    readonly order: "claims-file";
    readonly withinReach: readonly string[];
    readonly claims: readonly ClaimReachSnapshot[];
  };
  // The claim ids the caller named for menus (plan 012, G12), as supplied, or [].
  readonly menusFor: readonly string[];
  // G10: the menu of each claim within reach that `menusFor` names, in
  // `withinReach` order (a named claim not within reach has none). Never a choice.
  readonly menus: readonly TransitionMenu[];
}

// A recorded proposal's pick from the menu (wildfire; engine/external/propose.ts):
// the claim within reach and the move of its menu. It travels with the
// proposal that carries the move out (an intent or actions), never alone.
export interface MenuPick {
  readonly claim: string;
  readonly move: string;
}

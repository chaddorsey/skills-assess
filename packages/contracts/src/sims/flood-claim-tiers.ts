// Plan 018, unit F4: what the engine may hold about a student's model of each
// flood claim (design sections 6 and 9), as plain data, carried in the flood
// snapshot only under the option `claimTiers: true` (FloodSnapshot.claimTiers;
// its own option beside `tiers`, see docs/completion/018-F4.md).
// Built by apps/activity/src/claims/snapshot-part.ts (`buildClaimTiersPart`)
// from unit F3's tiers (claims/tiers.ts), the stance history
// (claims/stances.ts) and the path positions (claims/path-position.ts).
//
// Per claim: its kind (the claim-kinds table, claims/claim-kinds.ts); its
// stance history, each stance with its rationale links (seqs and versions,
// never the reply's words); its evidence by tier (exposed, attended, attested,
// "cited does not match exposed", stated with nothing behind it), kept side by
// side; and its position on the claim-testing path on the snapshot's page.
//
// No field is a score, a level or a verdict. A position is where the student
// stands on the path to testing the claim, not a grade, and positions are not
// ranked against each other or used to rank reach (plan 018, D17). A stance on
// a rival statement is recorded as the stance it is: there is no field that
// marks a stance right, wrong or a misconception.
import type { AssistanceState, StatementResponse } from "../engine";
import type { NoEvidenceReason } from "../evidence";
import type { ClaimRunPiece, SeenEnoughCondition } from "../claims/claim-state";
import type { StatementClaimKind } from "../claims/claim-kinds";
import type { FloodSeenEnoughHow } from "./flood-seen-enough";

// The path positions of design section 6, P0 to P6. Closed words; their order
// is the path's, not a scale.
export const FLOOD_PATH_POSITIONS = ["P0", "P1", "P2", "P3", "P4", "P5", "P6"] as const;
export type FloodPathPosition = (typeof FLOOD_PATH_POSITIONS)[number];
// Design section 6's last row: a stance with no exposure piece behind it.
export const FLOOD_STATED_NOTHING_BEHIND = "stated-nothing-behind" as const;

// The surface a stance came through. Today every claim stance is a statement
// card's answer (the opening and the thinking box name no claim); later forms
// (a reader of the system-view question, the Lab model's strip) add a word.
export const FLOOD_STANCE_FORMS = ["statement-card"] as const;
export type FloodStanceForm = (typeof FLOOD_STANCE_FORMS)[number];

export interface FloodStanceRationale {
  // The `rationale` entry; the reply's words are never carried.
  readonly seq: number;
  readonly version: number;
}

export interface FloodStance {
  readonly seq: number;
  readonly page: string;
  readonly posedSeq: number;
  // As answered: agree, disagree, wonder, or "can't test: an opinion".
  readonly response: StatementResponse;
  readonly form: FloodStanceForm;
  // The runs an agree or disagree cited (run numbers on its page); empty otherwise.
  readonly citedRuns: readonly number[];
  // An uncited agree or disagree's own reason (unit I1); null otherwise.
  readonly noEvidence: NoEvidenceReason | null;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
  // The previous stance on the same claim (a revision of it), or null for the first.
  readonly revises: number | null;
  // Every "Why?" reply to this stance, in record order; empty when none was written.
  readonly rationales: readonly FloodStanceRationale[];
}

// ---- The tiers (unit F3's ClaimTiers, as the snapshot carries them) ------------------------

export type FloodTierExposedPiece =
  | { readonly source: "produced"; readonly piece: ClaimRunPiece }
  | {
      readonly source: "seen-enough";
      readonly page: string;
      readonly condition: SeenEnoughCondition;
      readonly how: FloodSeenEnoughHow;
      readonly startedSeq: number;
      readonly run: number | null;
      readonly seq: number;
      readonly courseSeq: number;
      readonly hour: number;
      readonly staleHours: number | null;
      readonly with: readonly number[];
      readonly assistance: AssistanceState;
      readonly supportSeq: number | null;
    };

export const FLOOD_ATTENTION_SIGNALS = ["display-opened", "time-slider", "pause-at-state"] as const;

export interface FloodTierAttentionSignal {
  readonly signal: (typeof FLOOD_ATTENTION_SIGNALS)[number];
  readonly seq: number;
  readonly startedSeq: number;
  readonly which: string | null;
  readonly hour: number | null;
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

interface FloodTierAnswer {
  readonly page: string;
  readonly seq: number;
  readonly posedSeq: number;
  readonly response: "agree" | "disagree";
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
}

// Plan 020, unit PA4 (the owner's answer of 2026-12-08, "2) agree - count and unfinished"): a cited run may be
// UNFINISHED (an EvidenceRef `runPoint`), with no record number: `unfinished: true`, its start and the cited point.
export type FloodTierAttested =
  | (FloodTierAnswer & { readonly citedRun: number; readonly citedStartedSeq: number; readonly exposed: readonly FloodTierExposedPiece[] })
  | (FloodTierAnswer & { readonly unfinished: true; readonly citedStartedSeq: number; readonly citedAtSeq: number; readonly exposed: readonly FloodTierExposedPiece[] });

export type FloodTierMismatch =
  | (FloodTierAnswer & { readonly mismatch: "cited does not match exposed"; readonly citedRun: number; readonly citedStartedSeq: number | null })
  | (FloodTierAnswer & { readonly mismatch: "cited does not match exposed"; readonly unfinished: true; readonly citedStartedSeq: number; readonly citedAtSeq: number });

export interface FloodTierStatedNothingBehind extends FloodTierAnswer {
  readonly noEvidence: NoEvidenceReason;
}

// ---- The position -------------------------------------------------------------------------

export interface FloodClaimPosition {
  // The snapshot's page is one of the claim's reveal `availableOn` pages (its
  // counterpart's, for a claim read through its counterpart).
  readonly pageCanReveal: boolean;
  // The path position on the snapshot's page, P0 to P6; null when the page
  // cannot reveal the claim.
  readonly path: FloodPathPosition | null;
  // `path`, except "stated-nothing-behind" when the record holds an agree or
  // disagree on the claim and no exposed piece of it on any page. Null when
  // the page cannot reveal the claim and that does not hold.
  readonly position: FloodPathPosition | typeof FLOOD_STATED_NOTHING_BEHIND | null;
}

export interface FloodClaimTiersRow {
  readonly id: string;
  // The claim-kinds table's row for the claim's statement; null if it has none.
  readonly kind: StatementClaimKind | null;
  readonly stances: readonly FloodStance[];
  readonly exposedDerivable: boolean;
  readonly exposed: readonly FloodTierExposedPiece[];
  readonly attended: readonly { readonly exposed: FloodTierExposedPiece; readonly signals: readonly FloodTierAttentionSignal[] }[];
  readonly attested: readonly FloodTierAttested[];
  readonly mismatches: readonly FloodTierMismatch[];
  readonly statedNothingBehind: readonly FloodTierStatedNothingBehind[];
  readonly position: FloodClaimPosition;
}

export interface FloodClaimTiers {
  readonly page: string;
  readonly claims: readonly FloodClaimTiersRow[];
}

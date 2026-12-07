// Plan 019, unit A7: flood's situations table parameters (K10), the owner's decisions D3 to D10 with their defaults,
// and the rows, moved here VERBATIM from engine/external/flood-situations.ts (which re-exports every name below, so its
// readers and tests are unchanged) so the flood curriculum can carry it as a member. Data only: this file imports
// nothing but contracts (curricula/geo-flood-678/index.ts's rule: sims/ may import it).

// ---- The owner's decisions D3 to D10 as options (plan 018, "Owner decisions needed"; answers of
// 2026-12-05). Each default is the recommendation, or the owner's answer where it differs; the
// other value is the alternative, so a different answer is a configuration change.
export interface FloodScaffoldDecisions {
  // D3 (M1): how picks at a seen-enough moment are checked. "moment" = TD6's moment check
  // (claims/pick.ts checkMomentPick), the owner's (a). "reach" = (c), leave reach as it is: the
  // pick goes to checkPick, which refuses a claim already evidenced. (b), widening reach itself, is
  // not built: it changes reach's rule (a Boundary of plan 018).
  readonly d3: "moment" | "reach";
  // D4: the budget, and whether the interface's prompts count against it.
  readonly d4: { readonly maxMoves: number; readonly maxCards: number; readonly quietMs: number; readonly promptsCount: boolean };
  // D5 (M2): "priority" = revisit, card, S2, S4, S1, P0 among candidates due at one time;
  // "first-come" = by due time only (E2's design as first written).
  readonly d5: "priority" | "first-come";
  // D6 (M3): the evidence request only after a stance on a claim a Flood Explorer run can bear on
  // ("run-can-bear"), or after every agree or disagree ("always").
  readonly d6: "run-can-bear" | "always";
  // D7 (M4, read as a rule by the orchestrator): which side of a pair the card poses, and whether
  // an approved sibling sign pair is preferred over the card where signs can be posed.
  readonly d7: { readonly side: "knowledge" | "rival"; readonly signs: "preferred" | "never" };
  // D8 (M6): a card may be shown while the run is paused past the peak; a card still held by an
  // open run when the student leaves is offered at the next entry to that page.
  readonly d8: { readonly pausedPastPeak: boolean; readonly heldToNextEntry: boolean };
  // D9 (M8): the first-run offer at the first act ("first-act"), or only on a return ("returned-only").
  readonly d9: "first-act" | "returned-only";
  // D10: the new moves (revisit-stance, suggest-comparison, offer-first-run) and the rule
  // channel. "withheld": R-revisit, R-suggest and R-first-run raise nothing.
  readonly d10: "approved" | "withheld";
}

export const FLOOD_SCAFFOLD_DEFAULTS: FloodScaffoldDecisions = {
  d3: "moment",
  d4: { maxMoves: 2, maxCards: 1, quietMs: 20_000, promptsCount: false },
  d5: "priority",
  d6: "run-can-bear",
  d7: { side: "knowledge", signs: "preferred" },
  d8: { pausedPastPeak: true, heldToNextEntry: true },
  d9: "first-act",
  d10: "approved",
};

// ---- The rows (data).

export type FloodSituationRowId = "R-revisit" | "R-card" | "R-suggest" | "R-display" | "R-slider" | "R-first-run";

// Plan 018, unit RC1: a candidate's row is a row of the situations table, or the resource row (FLOOD_RESOURCE_ROW),
// which is not a situation of the table: its candidates come from the resource reader (features/resources.ts),
// handed to the scaffold by the page (flood-scheduler.ts FloodResourceOffers).
export type FloodCandidateRowId = FloodSituationRowId | "R-resource" | "R-triad";

export interface FloodSituationRow {
  readonly id: FloodCandidateRowId;
  // Plan 018 FT2: "route" for a triad at the design's route steps (T1 (c)).
  readonly situation: "S9b" | "S7" | "S2" | "S4" | "S1" | "P0" | "P4" | "route";
  // Situations folded into this row (M7); kept as recorded facts.
  readonly folds: readonly string[];
  // What raises it: trigger names (contracts FLOOD_SCAFFOLD_TRIGGERS, FLOOD_PROPOSAL_TRIGGERS),
  // or "first-act" (the student's first act on a page visit).
  readonly when: readonly string[];
  // The menu move (contracts MOVES or FLOOD_RULE_MOVES).
  readonly move: string;
  // A card (counted against the budget's one card; waits while a run is in progress).
  readonly card: boolean;
  readonly priority: number;
  // How a pick of it is checked: at a moment (D3) or by reach (checkPick).
  readonly check: "moment" | "reach";
  // What the student doing first drops it (a wordless point only).
  readonly dropWhen: "looked" | "run-started" | null;
  // A move the owner approved under D10 (raised only with d10 "approved").
  readonly newMove: boolean;
}

export const FLOOD_SITUATION_ROWS: readonly FloodSituationRow[] = [
  { id: "R-revisit", situation: "S9b", folds: ["S9"], when: ["seen-enough"], move: "revisit-stance", card: true, priority: 1, check: "moment", dropWhen: null, newMove: true },
  { id: "R-card", situation: "S7", folds: [], when: ["seen-enough"], move: "pose:flood-card", card: true, priority: 2, check: "moment", dropWhen: null, newMove: false },
  { id: "R-suggest", situation: "S2", folds: [], when: ["run-ended", "run-cut"], move: "suggest-comparison", card: true, priority: 3, check: "reach", dropWhen: null, newMove: true },
  { id: "R-display", situation: "S4", folds: [], when: ["seen-enough"], move: "attend:hazbot", card: false, priority: 4, check: "moment", dropWhen: "looked", newMove: false },
  { id: "R-slider", situation: "S1", folds: [], when: ["run-cut", "returned"], move: "attend:hazbot", card: false, priority: 5, check: "reach", dropWhen: "run-started", newMove: false },
  { id: "R-first-run", situation: "P0", folds: [], when: ["first-act"], move: "offer-first-run", card: false, priority: 6, check: "reach", dropWhen: "run-started", newMove: true },
];

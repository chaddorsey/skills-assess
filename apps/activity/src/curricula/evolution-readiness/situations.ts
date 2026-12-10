// Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md), unit EC9, decision D5: the Evolution
// Readiness situations table (K10), as data. No causal engine: these rows drive the COMMON scheduler
// (engine/external/flood-scheduler.ts, through engine/external/rows-situations.ts) with the curriculum's own reader
// (engine/external/er-situations-reader.ts, registered by one row in engine/external/situation-readers.ts, the Lab's
// precedent of plan 019 G2d). PROPOSED, NOT APPROVED (plan 023 D3): the curriculum lists `situations` in its `drafts`,
// so features/engine.ts `mountRowsSituations` runs these rows only with drafts=1.
//
// The parameters are flood's (the owner's D3 to D10 as FLOOD_SCAFFOLD_DEFAULTS, the same object as the flood face's):
// at most one card and two moves per RUN (D4 `per: "run"`, the owner's "one card per run" of plan 020 PA1), four moves
// a visit, 20 s of quiet before a move, no card while the model runs (D8). Best guess (docs/completion/023-EC9.md): the
// owner's decisions for flood are the nearest the owner has given; the Lab face's `per: "visit"` was a choice for two
// guided pages with one claim each, and an Evolution Readiness page has two to seven claims.
//
// One row, R-er-card (situation S7, as flood's R-card and the Lab's R-lab-card): when a run on a curriculum page
// CLOSES by the facts fold's rule (sims/evolution-readiness/facts/runs.ts: the student pauses it, the model stops
// itself, or the student resets it; best guess EC7-2), the card poses one claim of that page whose statement lists the
// page, not yet answered and not yet posed on this visit, the claims relevant to the question in force first (the
// reader says how). A card is never raised before a page's first closed run, and never a second time in one run.
// No tour row: the affordance tours play by address (`affordance=<id>`, features/affordance-tour.ts) and the page tours
// with `tour=1` (sims/evolution-readiness/scripts.ts); the rows hold the statement card only (best guess, the note).
//
// Data only (imports contracts alone), as curricula/geo-flood-678/situations.ts is.
import { ER_CURRICULUM_PAGE_IDS, MOVES, type MoveEntry } from "@hazbot/contracts";
import { FLOOD_SCAFFOLD_DEFAULTS, type FloodScaffoldDecisions } from "../geo-flood-678/situations";

export type ErSituationRowId = "R-er-card";

export interface ErSituationRow {
  readonly id: ErSituationRowId;
  // The design's name (flood's S7: a card at a moment where the run has shown enough).
  readonly situation: "S7";
  // What raises it: a run on the page closing ("er-run-closed", the facts fold's rule).
  readonly when: readonly "er-run-closed"[];
  // The move (ER_CARD_MOVE below: pose:flood-card widened to the Evolution Readiness pages).
  readonly move: "pose:flood-card";
  readonly card: true;
  // Flood's priority scale (FLOOD_SITUATION_ROWS: revisit 1, card 2, S2 3, S4 4, S1 5, P0 6).
  readonly priority: number;
  // The pick is checked at the run's close as at a moment (claims/pick.ts checkMomentPick), as flood's R-card is.
  readonly check: "moment";
  readonly dropWhen: null;
  readonly status: "PROPOSED";
}

export const ER_SITUATION_ROWS: readonly ErSituationRow[] = [
  { id: "R-er-card", situation: "S7", when: ["er-run-closed"], move: "pose:flood-card", card: true, priority: 2, check: "moment", dropWhen: null, status: "PROPOSED" },
];

// The parameters (K10 `situations.defaults`): flood's, unchanged (above).
export const ER_SCAFFOLD_DEFAULTS: FloodScaffoldDecisions = FLOOD_SCAFFOLD_DEFAULTS;

const moveOf = (id: string): MoveEntry => {
  const m = MOVES.find((x) => x.id === id);
  if (m === undefined) throw new Error(`curricula/evolution-readiness/situations: no move ${id} in MOVES`);
  return m;
};

// `pose:flood-card` widened to the 21 curriculum pages, with the `rule` channel (the Lab's LAB_CARD_MOVE precedent,
// contracts claim-moves.ts): the statement card of features/flood-statement.ts, which poses this curriculum's statements
// on its pages (statements=1, drafts=1). Kept out of contracts (claim-moves.ts is frozen by plan 023's gate O): it
// travels in the curriculum's `claims.ruleMoves`, as plan 023 section 7 says rule moves do. PROPOSED.
export const ER_CARD_MOVE: MoveEntry = {
  ...moveOf("pose:flood-card"),
  channels: ["rule", "debug-handle"],
  trigger:
    "The Evolution Readiness situations row R-er-card (curricula/evolution-readiness/situations.ts ER_SITUATION_ROWS): a run on a curriculum page closed by the facts fold's rule (sims/evolution-readiness/facts/runs.ts: paused by the student, stopped by the model, or reset), for a claim of the page whose statement lists the page, not answered and not posed on the visit, the question in force's claims first; at most once per run. Checked as at a moment (claims/pick.ts checkMomentPick) against the Evolution Readiness claims part. Refused by the card's own rules (a run open, the statement not of the page).",
  where: [{ sim: "evolution-readiness", pages: [...ER_CURRICULUM_PAGE_IDS] }],
  limits: [
    "PROPOSED (plan 023 D3): runs only with drafts=1 (the curriculum's drafts list situations and claims).",
    "On an Evolution Readiness menu only when the caller passes it (the curriculum's claims.ruleMoves with the menu option floodRules).",
  ],
  code: [
    { file: "apps/activity/src/curricula/evolution-readiness/situations.ts", symbol: "ER_SITUATION_ROWS" },
    { file: "apps/activity/src/engine/external/er-situations-reader.ts", symbol: "createErSituationsReader" },
    { file: "apps/activity/src/features/flood-statement.ts", symbol: "mountFloodStatement" },
  ],
};

// The curriculum's rule moves (K4 `claims.ruleMoves`) and the moves a pick of its rows is checked against.
export const ER_RULE_MOVES: readonly MoveEntry[] = [ER_CARD_MOVE];
export const ER_PICK_MOVES: readonly MoveEntry[] = [ER_CARD_MOVE];

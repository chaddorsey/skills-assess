// Plan 019, unit A1: the flood curriculum (Concord sequence 678, "GEO flood": the nine pages that embed the Flood
// Explorer, and the two that embed the Lab water model), named by the flood adapter and by the Lab adapter
// (`sims/flooding-model/adapter.ts`, `sims/lab/adapter.ts`, `curriculum`). Members are added by plan 019's units A2 to
// A7; at A1 every member is absent.
//
// Data only (tables from contracts): everything under sims/ may import this file, so it imports nothing from features/, realisers/,
// actions/dispatcher or the stage (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import {
  FLOOD_AFFORDANCES,
  FLOOD_CLAIM_AFFORDANCES,
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  FLOOD_OPENING,
  FLOOD_PAGE_IDS,
  FLOOD_RULE_CHANNEL_MOVES,
  FLOOD_RULE_MOVES,
  FLOOD_SIGN_WORDINGS,
  FLOOD_STATEMENT_IDS,
  FLOOD_STATEMENTS,
  FLOOD_SCAFFOLD_WORDS,
  FLOOD_TRIADS,
  type Curriculum,
} from "@hazbot/contracts";

export const FLOOD_CURRICULUM_ID = "geo-flood-678";

export const floodCurriculum: Curriculum = {
  id: FLOOD_CURRICULUM_ID,
  title: "GEO flood (Concord sequence 678)",
  // K1 (unit A2): the nine pages that embed the Flood Explorer. The Lab model's two pages are not among them yet
  // (plan 016 L5), so this curriculum does not reach the Lab model (curricula/index.ts `reaches`).
  pages: { ids: FLOOD_PAGE_IDS },
  // K2 (unit A3): the approved statements (contracts' generated tables, unchanged) and the sign wordings.
  statements: { table: FLOOD_STATEMENTS, ids: FLOOD_STATEMENT_IDS, signWordings: FLOOD_SIGN_WORDINGS },
  // K3 (unit A4): the triad bank (contracts' generated FLOOD_TRIADS, unchanged).
  triads: FLOOD_TRIADS,
  // K5 (unit A5): the interface wording rows (contracts' generated FLOOD_SCAFFOLD_WORDS, all 88, unchanged). The rows
  // that name no simulation are also the common table (COMMON_SCAFFOLD_WORDS), read after a curriculum's own.
  wording: FLOOD_SCAFFOLD_WORDS,
  // K4 (unit A2 for the affordance tours; unit A3 for the claims machinery, read with the "flood-fold" set, and the
  // situations table's rule moves, plan 018 S1).
  claims: {
    map: FLOOD_CLAIM_MAP,
    paths: FLOOD_CLAIM_PATHS,
    affordances: FLOOD_AFFORDANCES,
    claimAffordances: FLOOD_CLAIM_AFFORDANCES,
    reading: "flood-fold",
    ruleMoves: FLOOD_RULE_MOVES,
    ruleChannelMoves: FLOOD_RULE_CHANNEL_MOVES,
  },
  // K11 (unit A2): contracts' FLOOD_OPENING, unchanged (page a1p7; its captions and questions are the owner's).
  opening: FLOOD_OPENING,
};

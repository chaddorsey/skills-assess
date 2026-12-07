// Plan 019, unit A4: one statement-card mount for every simulation (plan 019 section 4 item 3). Both of today's mounts
// call it: wildfire's (features/statement.ts `mountStatement`, under the causal engine, which poses through this card)
// and the one on a simulation without an engine (features/flood-statement.ts `mountFloodStatement`, `statements=1`).
// The card itself is plan 007's (`createStatementCard`), unchanged; this file chooses its table from the page's
// curriculum (`statements`, K2) and hands the card its options.
//
// Which mount a page gets is decided by members, never by the simulation's key:
//  - a simulation with an engine (`adapter.engine`) poses through the engine's card (wildfire's `engine=causal`);
//  - a simulation with a facts member (S8; plan 019 A6) gets the `statements=1` card when its curriculum declares
//    statements that reach its pages (curricula/index.ts `curriculumFor`). The card reads the record through that
//    member (whether a run is open, D8); a simulation with an engine has no facts member and poses through its card.
import type { Curriculum, CurriculumStatements } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { curriculumFor, resolveSim, type SimLike } from "../curricula/index";
import { createStatementCard, type StatementCard, type StatementCardOptions, type StatementTableLike } from "./statement";

// The page's curriculum's statements member, or null (no curriculum reaches the page, or it declares none).
export function statementsFor(sim: SimLike): CurriculumStatements | null {
  return curriculumFor(sim)?.statements ?? null;
}

// The page's curriculum, when its statements reach the page and the simulation has a facts member to read them with:
// the statement card of `statements=1`. Null otherwise. (Unit A4 read "no engine" here until the facts member existed.)
export function statementCurriculum(sim: SimLike): Curriculum | null {
  if (resolveSim(sim)?.facts === undefined) return null;
  const c = curriculumFor(sim);
  return c !== null && c.statements !== undefined ? c : null;
}

// The card, in the page's thinking region, over `table` (the curriculum's statements, or a table a mount widens with
// approved proposals: flood's FLOOD_TRIAD_STATEMENTS under triads=1).
export function mountStatementCard(region: HTMLElement, record: EvidenceRecord, table: StatementTableLike, options: StatementCardOptions = {}): StatementCard {
  return createStatementCard(region, record, table, options);
}

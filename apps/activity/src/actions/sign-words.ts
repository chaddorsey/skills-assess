// Plan 021, unit T2: the approved words a sibling's sign shows for a statement id, looked up by id
// alone, for the realiser of `changeMyMind` (apps/activity/src/realisers/family.ts), which must refuse
// a statement id whose text is not these words, and for the family's debug handle
// (features/family.ts `changeMyMind`), which puts them on the table's sign.
//
// Where it lives: here, beside the gate's other pure checks (validate.ts, permissions.ts), importing
// only `@hazbot/contracts`. Not in contracts (a data-only package: contracts.test.ts "exports no
// function at runtime"); not in features/ (a realiser should not reach into a page feature; the
// import-graph test, actions/import-graph.test.ts, keeps realisers/ to the gate, and features/ may
// import from actions/ as features/family.ts already does).
//
// Hand-written (not generated): it only combines generated, approved tables. The words are exactly
// what `signWordsFor` (apps/activity/src/features/statement-family.ts) puts on a sign for that row:
// the statement's approved sign wording (`WILDFIRE_SIGN_WORDINGS`, `FLOOD_SIGN_WORDINGS`) if it has
// one, else the statement table's `words`. The tables are the ones the pages pose from:
//  - wildfire: `WILDFIRE_STATEMENTS` with `WILDFIRE_SIGN_WORDINGS` (features/statement.ts);
//  - flood: `FLOOD_TRIAD_STATEMENTS` (the approved statements, then the approved proposals
//    `PROP-F-…`) with `FLOOD_SIGN_WORDINGS` (features/flood-statement.ts).
// Wildfire's proposals (`PROP-W-…`) are in no statement table, so they have no approved sign words
// here and a `changeMyMind` naming one is refused (as the triad poser refuses a wildfire proposal sign).
//  - Evolution Readiness (plan 031 unit M, M1: "Change my mind" on evo sets a table up with an evo counterclaim): its
//    approved statements `EVO_PROPOSED_STATEMENTS` (every row approved 2026-12-10; the export keeps plan 023's name) with
//    its approved sign wordings `EVO_SIGN_WORDINGS` (curricula/evolution-readiness `statements`). Appended after flood's.
// A test (features/sign-words.test.ts) checks this table against `signWordsFor` row by row.
import { EVO_PROPOSED_STATEMENTS, EVO_SIGN_WORDINGS, FLOOD_SIGN_WORDINGS, FLOOD_TRIAD_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";

const has = (o: Readonly<Record<string, string>>, id: string): boolean => Object.prototype.hasOwnProperty.call(o, id);

const build = (): ReadonlyMap<string, string> => {
  const out = new Map<string, string>();
  const add = (rows: readonly { readonly id: string; readonly words: string }[], wordings: Readonly<Record<string, string>>): void => {
    for (const row of rows) {
      if (out.has(row.id)) throw new Error(`approved sign words: ${row.id} is in two tables`);
      out.set(row.id, has(wordings, row.id) ? wordings[row.id]! : row.words);
    }
  };
  add(WILDFIRE_STATEMENTS, WILDFIRE_SIGN_WORDINGS);
  add(FLOOD_TRIAD_STATEMENTS, FLOOD_SIGN_WORDINGS);
  add(EVO_PROPOSED_STATEMENTS, EVO_SIGN_WORDINGS);
  return out;
};

/** Statement id -> the words its sign shows (wildfire's, flood's and Evolution Readiness's approved tables). */
export const APPROVED_SIGN_WORDS: ReadonlyMap<string, string> = build();

/** The approved sign words for statement `id`, or null when no approved table holds it. */
export function approvedSignWords(id: string): string | null {
  return APPROVED_SIGN_WORDS.get(id) ?? null;
}

/** Whether an idea id names a statement (`ST-…`) or a proposal (`PROP-…`), not a free idea (`idea-<n>`). */
export const isStatementIdea = (idea: string): boolean => idea.startsWith("ST-") || idea.startsWith("PROP-");

// Plan 033, unit M1 (docs/completion/033-M1.md): the family's guidance moves, and when one may be shown.
//
// A SIGN is one sibling holding one approved statement; a TRIAD is three siblings each holding one. The catalog
// (docs/pedagogy/guidance/family.json, compiled into GUIDANCE_CATALOG.family) binds each to one page, one boundary and
// the evidence it needs, and names statements and triads by id only. The WORDS on a sign are looked up here, at the
// moment of showing, in the product's own approved tables (the same words `signWordsFor` and `approvedSignWords` put
// on a sign): nothing in guidance writes or carries sign words of its own.
//
// Like a question, a family move is the local selector's last resort (selection.ts): considered only when no practice
// rule and no question found anything to do. It is shown at most once in a visit, never when any of its statements
// has already been on a sign on this page (whoever put it up), and only on a page whose family has enough siblings.
// Pure: no clock, no journal, no learner's words.
import { FLOOD_SIGN_WORDINGS, FLOOD_TRIAD_STATEMENTS, INTRO_STATEMENTS, WILDFIRE_SIGN_WORDINGS, WILDFIRE_STATEMENTS } from "@hazbot/contracts";
import { GUIDANCE_CATALOG } from "./catalog";
import { needHolds } from "./questions";
import type { Investigation } from "./read";

export interface FamilyMove {
  readonly id: string;
  readonly form: "sign" | "triad";
  readonly sim: string;
  readonly page: string;
  readonly boundary: string;
  readonly needs: readonly string[];
  readonly statements: readonly string[];
  readonly triad: string | null;
  readonly purpose: string;
  readonly nto: string | null;
  readonly review: string;
}
export const FAMILY_MOVES: readonly FamilyMove[] = GUIDANCE_CATALOG.family.moves;
export const familyMoveById = (id: string): FamilyMove | null => FAMILY_MOVES.find((m) => m.id === id) ?? null;

// The move and the realization of a family move, as codes: `show-sign-…`, `show-triad-…`.
export const SHOW_PREFIX = "show-";
export const showMove = (id: string): string => `${SHOW_PREFIX}${id}`;
export const familyMoveOfMove = (move: string): FamilyMove | null => (move.startsWith(SHOW_PREFIX) ? familyMoveById(move.slice(SHOW_PREFIX.length)) : null);

// The approved words a sign shows for a statement id, or null when no approved table holds it: the statement's
// approved sign wording if it has one, else the approved statement's own words (wildfire's table, then flood's, then
// the approved intro statements: the catalog lets an intro-only statement be a sign of its approved intro triad only;
// the owner, 2026-12-18).
const has = (o: Readonly<Record<string, string>>, id: string): boolean => Object.prototype.hasOwnProperty.call(o, id);
export function signWordsOf(id: string): string | null {
  const row = WILDFIRE_STATEMENTS.find((r) => r.id === id) ?? FLOOD_TRIAD_STATEMENTS.find((r) => r.id === id) ?? INTRO_STATEMENTS.find((r) => r.id === id);
  if (!row) return null;
  return has(WILDFIRE_SIGN_WORDINGS, id) ? WILDFIRE_SIGN_WORDINGS[id]! : has(FLOOD_SIGN_WORDINGS, id) ? FLOOD_SIGN_WORDINGS[id]! : row.words;
}

export interface FamilySign {
  readonly sibling: string;
  readonly idea: string;
  readonly text: string;
}
// The signs of a move for this page's family: sibling i holds statement i (the catalog's order). Null when the
// family is too small or a statement has no approved words: a triad is never shown with fewer signs.
export function signsFor(move: FamilyMove, siblings: readonly string[]): FamilySign[] | null {
  if (siblings.length < move.statements.length) return null;
  const out: FamilySign[] = [];
  for (const [i, id] of move.statements.entries()) {
    const text = signWordsOf(id);
    if (text === null) return null;
    out.push({ sibling: siblings[i]!, idea: id, text });
  }
  return out;
}

// Why a move may not be shown on this reading, by code, or null when it may. `shown`: the family moves this visit has
// already decided on and not withdrawn.
export function familyWhyNot(move: FamilyMove, inv: Investigation, shown: readonly string[]): string | null {
  if (move.sim !== inv.sim || move.page !== inv.page) return "another-page";
  const siblings = inv.capabilities.family ?? [];
  if (siblings.length === 0) return "no-family";
  if (siblings.length < move.statements.length) return "family-too-small";
  if (move.boundary !== inv.boundary.kind) return "another-boundary";
  if (shown.includes(move.id)) return "already-shown";
  if (move.statements.some((s) => inv.signsShown.includes(s))) return "statement-already-on-a-sign";
  const missing = move.needs.filter((n) => !needHolds(n, inv, []));
  if (missing.length > 0) return `missing:${missing.join("+")}`;
  if (signsFor(move, siblings) === null) return "no-approved-words";
  return null;
}

// Every family move that may be shown now, in the catalog's order.
export const familyMovesFor = (inv: Investigation, shown: readonly string[]): FamilyMove[] => FAMILY_MOVES.filter((m) => familyWhyNot(m, inv, shown) === null);

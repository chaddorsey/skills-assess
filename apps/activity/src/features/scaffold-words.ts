// Plan 018, unit W0, technical decision TD5 (docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md):
// the only way a flood scaffolding surface gets its words. Every new student-facing string of plan 018 is a row of the
// generated table FLOOD_SCAFFOLD_WORDS (packages/contracts/src/statements/scaffold-wording-flood.ts, from
// docs/pedagogy/store/authored/scaffold-wording-flood.json by scripts/pedagogy-scaffold-wording.mjs), each with a status.
//
//  - approved: the words are shown.
//  - approved-reuse: the words are approved, but not yet in their new place. Amendment 2026-12-05 (W0), by the
//    orchestrator (plan 018): until the row's place is confirmed by the owner (`placeConfirmed`, from the authored
//    row's placeConfirmedBy: owner, date, source verbatim) it is treated exactly as a draft; once confirmed, shown.
//  - draft: shown only when the page's search has drafts=1 (the owner's review and tests), and then marked: a surface
//    sets data-wording="draft" and a visible "[draft]" on the element (scaffoldWording's `draft`).
//  - withdrawn: never shown, not even with drafts=1.
// Anything else is null, and a surface that gets null renders nothing for that element, so a feature whose words are
// not approved is invisible, not half-shown. A row that names a statement carries no words here: statements come only
// from FLOOD_STATEMENTS. An id that is not in the table is a programming error and throws.
import { FLOOD_SCAFFOLD_WORDS, type ScaffoldWordRow } from "@hazbot/contracts";

export const DRAFTS_PARAM = "drafts";
export const draftsOn = (search: string): boolean => new URLSearchParams(search).get(DRAFTS_PARAM) === "1";

const BY_ID: ReadonlyMap<string, ScaffoldWordRow> = new Map(FLOOD_SCAFFOLD_WORDS.map((r) => [r.id, r]));

function rowOf(id: string): ScaffoldWordRow {
  const r = BY_ID.get(id);
  if (!r) throw new Error(`scaffoldWords: no wording row ${id}`);
  return r;
}

// Whether the row's words may be shown on a page with this search, and whether they are shown as a draft.
export function shownAs(r: ScaffoldWordRow, search: string): "approved" | "draft" | null {
  if (r.status === "approved") return "approved";
  if (r.status === "approved-reuse" && r.placeConfirmed) return "approved";
  if ((r.status === "draft" || r.status === "approved-reuse") && draftsOn(search)) return "draft";
  return null;
}

// The row's one string, or null (not allowed here, or the row holds several strings or none).
export function scaffoldWords(id: string, search: string): string | null {
  const r = rowOf(id);
  return shownAs(r, search) === null ? null : r.text;
}

// The row's several strings (a card's title and text, a three-item key), or null.
export function scaffoldWordParts(id: string, search: string): readonly string[] | null {
  const r = rowOf(id);
  return shownAs(r, search) === null || r.parts.length === 0 ? null : r.parts;
}

// The one string and whether it is a draft, for a surface that marks drafts (data-wording="draft", "[draft]").
export function scaffoldWording(id: string, search: string): { readonly text: string; readonly draft: boolean } | null {
  const r = rowOf(id);
  const as = shownAs(r, search);
  return as === null || r.text === null ? null : { text: r.text, draft: as === "draft" };
}

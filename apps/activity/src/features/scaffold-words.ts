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
//
// Plan 019, unit A5 (option (b)): a row is looked up in the curriculum's table (K5 `wording`), then in the common table
// COMMON_SCAFFOLD_WORDS (the rows that name no simulation, generated from the flood table, byte-equal to its rows). A
// caller that names no table reads the flood curriculum's, as every caller did before (all of them are flood
// surfaces); a curriculum without a wording member still reads the common rows.
import { COMMON_SCAFFOLD_WORDS, type Curriculum, type CurriculumDraft, type ScaffoldWordRow } from "@hazbot/contracts";
import { floodCurriculum } from "../curricula/geo-flood-678/index";

export const DRAFTS_PARAM = "drafts";
export const draftsOn = (search: string): boolean => new URLSearchParams(search).get(DRAFTS_PARAM) === "1";

// Plan 016, unit L5: a curriculum may mark whole members PROPOSED, NOT APPROVED (contracts `Curriculum.drafts`; the Lab
// face's statements, triads and claims until the owner's marks, OL13). A feature that would show one of `members` to a
// student mounts only with drafts=1; otherwise this gives the stated reason it is refused (null: nothing proposed among
// them, or drafts=1 is on). Decided by the curriculum's data, never by the simulation's key.
// Plan 016, unit L5m: `members` may name a field of the claims member (contracts `CurriculumDraftPart`), so a feature
// that shows only that field is refused while the rest of the member is approved.
export function draftMembersRefusal(curriculum: Pick<Curriculum, "id" | "drafts">, members: readonly CurriculumDraft[], search: string, what: string): string | null {
  const proposed = members.filter((m) => curriculum.drafts?.includes(m) === true);
  if (proposed.length === 0 || draftsOn(search)) return null;
  return `${what} is refused: the curriculum "${curriculum.id}" has its ${proposed.join(", ")} proposed, not approved (shown only with drafts=1)`;
}

// null: the curriculum has no wording member (only the common rows read). A caller with a curriculum passes
// `curriculum.wording ?? null`.
export type WordingTable = readonly ScaffoldWordRow[] | null;
const DEFAULT_TABLE: WordingTable = floodCurriculum.wording ?? null;
const COMMON_BY_ID: ReadonlyMap<string, ScaffoldWordRow> = new Map(COMMON_SCAFFOLD_WORDS.map((r) => [r.id, r]));
const byIdCache = new WeakMap<readonly ScaffoldWordRow[], ReadonlyMap<string, ScaffoldWordRow>>();
const byIdOf = (table: readonly ScaffoldWordRow[]): ReadonlyMap<string, ScaffoldWordRow> => {
  let m = byIdCache.get(table);
  if (!m) byIdCache.set(table, (m = new Map(table.map((r) => [r.id, r]))));
  return m;
};

// The row: the curriculum's table first, then the common table. An id in neither is a programming error and throws.
export function wordingRow(id: string, table: WordingTable = DEFAULT_TABLE): ScaffoldWordRow {
  const r = (table !== null ? byIdOf(table).get(id) : undefined) ?? COMMON_BY_ID.get(id);
  if (!r) throw new Error(`scaffoldWords: no wording row ${id}`);
  return r;
}
const rowOf = wordingRow;

// Whether the row's words may be shown on a page with this search, and whether they are shown as a draft.
export function shownAs(r: ScaffoldWordRow, search: string): "approved" | "draft" | null {
  if (r.status === "approved") return "approved";
  if (r.status === "approved-reuse" && r.placeConfirmed) return "approved";
  if ((r.status === "draft" || r.status === "approved-reuse") && draftsOn(search)) return "draft";
  return null;
}

// The row's one string, or null (not allowed here, or the row holds several strings or none).
export function scaffoldWords(id: string, search: string, table: WordingTable = DEFAULT_TABLE): string | null {
  const r = rowOf(id, table);
  return shownAs(r, search) === null ? null : r.text;
}

// The row's several strings (a card's title and text, a three-item key), or null.
export function scaffoldWordParts(id: string, search: string, table: WordingTable = DEFAULT_TABLE): readonly string[] | null {
  const r = rowOf(id, table);
  return shownAs(r, search) === null || r.parts.length === 0 ? null : r.parts;
}

// The one string and whether it is a draft, for a surface that marks drafts (data-wording="draft", "[draft]").
export function scaffoldWording(id: string, search: string, table: WordingTable = DEFAULT_TABLE): { readonly text: string; readonly draft: boolean } | null {
  const r = rowOf(id, table);
  const as = shownAs(r, search);
  return as === null || r.text === null ? null : { text: r.text, draft: as === "draft" };
}

// Plan 019, unit G2b: a row's words on a curriculum that may carry its own variant of it (contracts
// `Curriculum.wordingVariants`): the variant's words when its status allows them here (a draft: drafts=1, marked), and
// otherwise the row's own, exactly as scaffoldWording gives them. Wildfire's picker labels W15-stopped and
// W15-ended-early read through this (their variants say "hour {h}" for "day {d}"; approved by the owner 2026-12-07,
// docs/completion/019-G2-review.md "Owner's later answers", item 3).
export function scaffoldWordingVariant(
  id: string,
  search: string,
  curriculum: Pick<Curriculum, "wording" | "wordingVariants">,
): { readonly text: string; readonly draft: boolean; readonly row: string } | null {
  const v = curriculum.wordingVariants;
  const variantId = v?.of[id];
  if (v !== undefined && variantId !== undefined) {
    const r = v.rows.find((x) => x.id === variantId);
    if (!r) throw new Error(`scaffoldWords: no wording row ${variantId} (the variant of ${id})`);
    const as = shownAs(r, search);
    if (as !== null && r.text !== null) return { text: r.text, draft: as === "draft", row: r.id };
  }
  const w = scaffoldWording(id, search, curriculum.wording ?? null);
  return w === null ? null : { ...w, row: id };
}

// Plan 019, unit G2b: the picker's label for an unfinished run (plan 018 D2: a run stopped, or ended early, after a
// seen-enough moment), in the words of the page's curriculum: the common rows W15-stopped and W15-ended-early, or the
// curriculum's own variant of them (contracts `Curriculum.wordingVariants`). Flood's curriculum has none, so its runs
// read "day {d} of {length}"; wildfire's names W15-W-stopped and W15-W-ended-early, so its runs read "hour {h} of
// {length}". Nothing here names a simulation: the unit is in the row's words, and `at` and `length` are the run's time
// and length in the simulation's own unit (flood's run data: days; wildfire's: hours), filling {d} or {h} alike. Null
// when the words may not be shown. Plan 020, unit PA4: ON A PAGE for flood: the picker's entry for the paused or cut
// run that raised the card (flood-statement.ts `floodUnfinishedRun`, the card's option `unfinishedRun`). Wildfire's
// card does not pass one (docs/completion/020-PA4.md: its engine poses no statement while a run is open).
export type UnfinishedRunKind = "stopped" | "ended-early";
export const UNFINISHED_RUN_ROWS: Readonly<Record<UnfinishedRunKind, string>> = { stopped: "W15-stopped", "ended-early": "W15-ended-early" };
export interface UnfinishedRun {
  readonly n: number;
  readonly at: number;
  readonly length: number;
  readonly setup: string;
}
export function unfinishedRunLabel(
  kind: UnfinishedRunKind,
  run: UnfinishedRun,
  search: string,
  curriculum: Pick<Curriculum, "wording" | "wordingVariants">,
): { readonly text: string; readonly draft: boolean; readonly row: string } | null {
  const w = scaffoldWordingVariant(UNFINISHED_RUN_ROWS[kind], search, curriculum);
  if (w === null) return null;
  const fill: Readonly<Record<string, string>> = { n: String(run.n), d: String(run.at), h: String(run.at), length: String(run.length), setup: run.setup };
  return { ...w, text: w.text.replace(/\{(n|d|h|length|setup)\}/g, (_, k: string) => fill[k]!) };
}

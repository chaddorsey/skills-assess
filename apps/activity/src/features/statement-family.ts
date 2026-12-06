// Plan 007, unit T6: a family member, not the page, poses an approved
// statement by holding a sign with its words (owner decision D6: signs carry
// words). Used only when the page has a family (`?family=`) AND the statement
// card exists (`engine=causal`, amendment 2); without the family the page
// poses on its card exactly as T3 and T5 built it (features/statement.ts).
//
// How a sibling poses statement `id` (all through the single gate, the page's
// dispatcher, as source `rules`: plan 008's 1A, the engine shows the approved
// words itself and a model never dispatches a sign-word action):
//  1. `familyEnter` for the sibling who will hold it, and wait until it has
//     entered (an entered sibling is not entered again: the family ignores it);
//  2. if a run has started meanwhile, stop: nothing is posed during a run
//     (T5's rule; the sign would come up mid-run). The support, if any, then
//     times out with no posing, as for a statement the page could not show;
//  3. `showSigns` with ONE sign: that sibling, `idea` the statement's id
//     (plan 008's G1), `text` the sign's words (`signWordsFor`: never any
//     words but an approved table's), layout `stagger` (plan 008 amendment
//     18: a statement sign is shown only in `stagger`; the realiser refuses
//     any other layout). Plan 008's A5 opens the pick when the sign is up;
//  4. once that action is in the record (`action-dispatched`), append the
//     posing: `presenter: "sibling"`, `sibling`, the words shown on the sign,
//     `supportSeq` (the ask rung's support, or null from the debug handle)
//     and `shownSeq` (the `showSigns` entry). Any refusal or expiry on the
//     way: nothing is posed, and the dispatcher's own entry says why.
// The statement card opens only when the student picks the sign
// (features/statement.ts, `posingForPick`).
//
// The sign's words (plan 012 G13c; the owner, 2026-12-03, "2) yes"): a
// statement with an approved SIGN WORDING (contracts' generated
// `WILDFIRE_SIGN_WORDINGS`, from the triad bank's approved `signWordings`
// only: an owner-approved wording with no first person) is shown on the sign
// in that wording; every other statement in the statement table's words, as
// before. Plan 008's rule that sign words come only from approved tables
// holds: both are generated, approved tables, chosen here by the statement's
// id, never by a model. The posing's `words` are the words shown on the sign
// (the record's validator requires the sign's text to equal them); the card
// that opens on the pick shows the statement table's card wording, in which
// the student then speaks for themselves (features/statement.ts). The poser
// has no sign-fit check (as before): a sign wording the committed length
// metrics cannot yet measure is shown like any statement
// (src/features/sign-wording-length.test.ts; docs/completion/012-G13c.md).
//
// Which sibling: the page's siblings take turns, in the family's order, by the
// number of sibling posings already in the record (any page): the first
// posing goes to the first sibling, the next to the second, and so on. So the
// knowledge statement T5 sets beside a rival on a later visit (`compare`) is
// held by a different sibling than the rival was, whenever the family has two
// or more. One sign at a time: a second posing (only the debug handle makes
// one on a visit) replaces the sign that was up.
//
// Plan 018, unit FS1 (docs/completion/018-FS1.md): the same poser on flood, behind `signs=1` with `family=`
// (features/flood-statement.ts): given flood's table (`FLOOD_STATEMENTS`), flood's sign wordings
// (`FLOOD_SIGN_WORDINGS`) and flood's run lifecycle (`runOpen`, flood-statement.ts `floodRunOpen`). Every option has
// wildfire's default, so wildfire's calls are unchanged.
import {
  WILDFIRE_SIGN_WORDINGS,
  WILDFIRE_STATEMENTS,
  type ActionRequest,
  type EvidenceDraft,
  type EvidenceEntry,
  type SiblingId,
  type StatementPosedBySiblingEntry,
} from "@hazbot/contracts";
import { createRunTracker } from "../evidence/runs";
// Type only: features/statement.ts imports this module (no cycle at run time).
import type { StatementTableLike } from "./statement";

// What the dispatcher hands back (actions/dispatcher.ts, DispatchHandle).
interface Outcome {
  readonly ok: boolean;
  readonly seq: number;
}
export interface FamilyDispatch {
  (request: ActionRequest): { readonly accepted: Promise<Outcome>; readonly completed: Promise<Outcome> };
}

export interface FamilyPosing {
  readonly statementId: string;
  readonly posedSeq: number;
  readonly sibling: SiblingId;
  readonly shownSeq: number;
}

export interface FamilyPoser {
  readonly siblings: readonly SiblingId[];
  // Poses `id` through a sibling; resolves with the posing, or null when
  // nothing was posed (an id the table does not hold, a refusal, a run).
  pose(id: string, supportSeq: number | null): Promise<FamilyPosing | null>;
}

// ---- Pure ---------------------------------------------------------------------------------

const isSiblingPosing = (e: EvidenceEntry): e is StatementPosedBySiblingEntry =>
  e.kind === "statement" && e.response === null && e.presenter === "sibling";

// The sibling who holds the next statement: turns in the family's order.
export function siblingFor(entries: readonly EvidenceEntry[], siblings: readonly SiblingId[]): SiblingId | null {
  if (siblings.length === 0) return null;
  const n = entries.filter(isSiblingPosing).length;
  return siblings[n % siblings.length]!;
}

// Whether a run is open in the record now (started, not yet ended or abandoned).
export function runOpen(entries: readonly EvidenceEntry[]): boolean {
  const tracker = createRunTracker();
  for (const e of entries) if (e.kind === "student-event") tracker.observe(e.name, e.data, e.seq);
  return tracker.openSeq !== null;
}

// Statement id -> approved sign wording (contracts' generated tables).
export type SignWordings = Readonly<Record<string, string>>;

// The words a sibling's sign shows for statement `row` (plan 012 G13c): its
// approved sign wording if it has one, else the table's words.
export function signWordsFor(row: { readonly id: string; readonly words: string }, signWordings: SignWordings = WILDFIRE_SIGN_WORDINGS): string {
  return Object.prototype.hasOwnProperty.call(signWordings, row.id) ? signWordings[row.id]! : row.words;
}

// The `showSigns` request that puts statement `row` on `sibling`'s sign, in
// the sign's words (`signWordsFor`).
export function signRequest(sibling: SiblingId, row: { readonly id: string; readonly words: string }, signWordings: SignWordings = WILDFIRE_SIGN_WORDINGS): ActionRequest {
  return {
    source: "rules",
    action: { type: "showSigns", presenter: "sibling", signs: [{ sibling, idea: row.id, text: signWordsFor(row, signWordings) }], layout: "stagger" },
  };
}

// ---- The poser ----------------------------------------------------------------------------

export function createFamilyPoser(o: {
  readonly record: { entries(): readonly EvidenceEntry[]; append(draft: EvidenceDraft): EvidenceEntry };
  readonly dispatch: FamilyDispatch;
  readonly siblings: readonly SiblingId[];
  readonly table?: StatementTableLike;
  // Plan 012 G13c: the sign wordings for `table`'s statements (default wildfire's).
  readonly signWordings?: SignWordings;
  // Plan 018, unit FS1: whether a run is open in the record, by the simulation's own run lifecycle (flood passes
  // features/flood-statement.ts `floodRunOpen`). Default: `runOpen` above (wildfire's calls keep their bytes).
  readonly runOpen?: (entries: readonly EvidenceEntry[]) => boolean;
}): FamilyPoser {
  const table = o.table ?? WILDFIRE_STATEMENTS;
  const signWordings = o.signWordings ?? WILDFIRE_SIGN_WORDINGS;
  const isRunOpen = o.runOpen ?? runOpen;
  return {
    siblings: [...o.siblings],
    async pose(id, supportSeq) {
      const row = table.find((r) => r.id === id) ?? null;
      const sibling = siblingFor(o.record.entries(), o.siblings);
      if (!row || !sibling) return null;
      const enter = await o.dispatch({ source: "rules", action: { type: "familyEnter", siblings: [sibling] } }).completed;
      if (!enter.ok) return null;
      if (isRunOpen(o.record.entries())) return null;
      const shown = await o.dispatch(signRequest(sibling, row, signWordings)).accepted;
      if (!shown.ok) return null;
      const posing = o.record.append({
        kind: "statement",
        statementId: row.id,
        presenter: "sibling",
        sibling,
        words: signWordsFor(row, signWordings),
        response: null,
        supportSeq,
        shownSeq: shown.seq,
      });
      return { statementId: row.id, posedSeq: posing.seq, sibling, shownSeq: shown.seq };
    },
  };
}

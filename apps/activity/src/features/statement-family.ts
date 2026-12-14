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

// ---- Plan 018, unit FT1: the triad poser ------------------------------------------------------
//
// docs/completion/018-FT1.md; plan 018 "Amendment 2026-12-06", FT1, with the owner's rulings of 2026-12-06 ("Triads
// / disputes are the family mode for statements -- they don't degrade to two or one card"). Sim-neutral: given the
// simulation's statement table, sign wordings, triad table (contracts FLOOD_TRIADS / WILDFIRE_TRIADS) and run
// lifecycle, and the page's rule for one statement (`whyNot`). Invoked only by the debug handle until FT2.
//
// pose(id), all through the page's dispatcher as source `rules`:
//  1. refused, with ONE closed code (TRIAD_REFUSALS) and nothing dispatched, for: an id not in the table
//     (`unknown-triad`), a retired triad (`retired`), a family with fewer siblings than the triad has signs
//     (`family-too-small`: never fewer signs; the caller presents the statement on the card instead), a proposal
//     sign (`proposal-sign`: in no statement table until FT2's answer T4), a statement the page may not pose
//     (`statement-refused`: `whyNot`), an open run (`run-open`);
//  2. `familyEnter` for the first n siblings in the family's order (n = the triad's signs), sibling i to hold sign
//     i (the authored order); if a run is open once they have entered: `run-open`;
//  3. ONE `showSigns` with all n signs, layout `stagger`, each sign `{ sibling, idea: <statement id>, text:
//     signWordsFor(row) }` (its approved sign wording, else the table's words); refused by the gate:
//     `dispatch-refused`.
// Nothing is posed yet. On the student's first pick of one of those signs (a `sign-pick` naming that showSigns'
// seq, that sibling and that idea), unless a run is open then:
//  - ONE `support` { intent (rival for a misconception, compare otherwise), target: the picked statement,
//    ladderRung 6, source "rules", presenter "sibling", decisionKey "<triad id>:<showSigns seq>" }: which triad was
//    shown, in an existing optional field (no contracts addition);
//  - the posing of the picked statement (presenter sibling, that sibling, the sign's words, that support, the
//    showSigns seq), which opens the card (features/statement.ts: a posing appended after a pick of its sign);
//  - `lowerSigns` for the other siblings (the other signs come down when the card opens).
// Later picks of that showing open nothing (one pick per showing). A second pose replaces the showing.

// Plan 018, unit FT2 (plan 018 amendments of 2026-12-06: "(owner's triad answers T1-T10; FT2 restated)" and "(owner's
// answers on triad pages, budget, re-pin, recurrence, tray polish; units FT2, RC2)"; docs/completion/018-FT2.md):
//  - the page rule (the owner's answer 1): a triad may come up wherever its TARGET statement may be posed (`whyNot`
//    of the target); every other sign's statement must be in the table and pass the page's rules but the page
//    (`rivalWhyNot`; default `whyNot`), so a rival's card opens on this page through the triad only. The statement
//    tables' pages are unchanged;
//  - the proposals (answer 4): a sign is posable when its statement is in the table given (flood:
//    FLOOD_TRIAD_STATEMENTS, which holds the approved proposals); `proposal-sign` now means "not in the table";
//  - a rule's showing (`pose(id, { supportSeq })`): the rule has written the ask rung's support before the showing;
//    the pick appends only the posing, naming that support (no second support);
//  - no pick: the signs come down at the next Start (answer T3): at the first student event after which a run is
//    open, `lowerSigns` for every sibling of the unpicked showing, and that showing poses nothing afterwards;
//  - `fits(id)`: the checks that do not change while the student works (the triad, the family's size, the signs in
//    the table, the target a statement of this page: `targetOnPage`), for a rule deciding whether a triad can take a
//    card's place (precedence: a triad, else the interface's card);
//  - `triadsShown(entries, triads)`: which triads the record shows were put up (an `action-dispatched` showSigns whose
//    ideas are exactly a triad's signs, in order), for "each triad once per student".

// Plan 018, unit SC1 (the plan's amendment "(triad timing; unit SC1: ...)"; the owner: "yes, make both changes"): the
// open-run refusal is relaxed for a run PAUSED PAST THE PEAK only (D8's strict reading, as a card's), and only when the
// caller asks for it (`whyNot(id, { pausedPastPeak: true })`, `pose(id, { pausedPastPeak: true })`: the flood
// situations' R-triad) and the poser was given the simulation's reading (`pausedPastPeak`, flood's
// floodPausedPastPeak). Then the target's and the rivals' page rules are asked with the same allowance, and a
// showing made so is not blocked while that pause lasts: the student's pick opens the card, and the signs come down
// at the next Start (a resume ends the pause). Without the option, or without the reading (wildfire), nothing changes.

// The switch (TD4: one switch per feature, off by default; it needs `family=`), on flood and on wildfire.
// Plan 018, unit FT2: wildfire's single sibling sign (plan 007 T6) is retired as a product path (the owner,
// 2026-12-06: "yes retire it"); it stays behind this test switch, as FS1's flood sign does (flood-statement.ts
// FLOOD_SIGNS_PARAM, the same name), never default-on.
// Plan 020, unit PA2 (fix 5): RETIRED with flood's (flood-statement.ts FLOOD_SIGNS_PARAM, the same name): an inert
// no-op, false for every URL, so the one-sign poser (`createFamilyPoser`) is never created by a page; its code stays,
// unreached from the page, for a later removal. Was: `new URLSearchParams(search).get(SIGNS_PARAM) === "1"`.
export const SIGNS_PARAM = "signs";
export const signsOn = (_search: string): boolean => false;
export const TRIADS_PARAM = "triads";
export const triadsOn = (search: string): boolean => new URLSearchParams(search).get(TRIADS_PARAM) === "1";

// The debug handle `window.__hazbot.triads` (plain JSON results).
export function triadsDebug(poser: TriadPoser, triads: readonly TriadLike[]): Record<string, unknown> {
  return {
    pose: async (id: unknown) => JSON.parse(JSON.stringify(await poser.pose(id))) as TriadPoseResult,
    whyNot: (id: unknown) => poser.whyNot(id),
    // Plan 019, unit G9: the lasting checks (`fits`), read by the dispute button (features/dispute.ts) to tell "no
    // triad fits this page" from "not now". Read-only; nothing else reads it.
    fits: (id: unknown) => poser.fits(id),
    showing: () => poser.showing(),
    list: () => triads.map((t) => t.id),
  };
}

export const TRIAD_REFUSALS = ["unknown-triad", "retired", "family-too-small", "proposal-sign", "statement-refused", "run-open", "dispatch-refused"] as const;
export type TriadRefusal = (typeof TRIAD_REFUSALS)[number];

export interface TriadSignLike {
  readonly ref: string;
  readonly proposed: boolean;
}
export interface TriadLike {
  readonly id: string;
  readonly retired: boolean;
  // Plan 018 FT2: the target statement (a triad may carry no sign for it).
  readonly target: string;
  readonly signs: readonly TriadSignLike[];
}

// Plan 018 FT2: the triads the record shows were put up: an `action-dispatched` showSigns whose ideas are exactly a
// triad's sign refs, in order (the poser's own request), by any source. A pure read of the record.
export function triadsShown(entries: readonly EvidenceEntry[], triads: readonly TriadLike[]): Set<string> {
  const out = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "action-dispatched" || e.action.type !== "showSigns") continue;
    const ideas = e.action.signs.map((s) => s.idea);
    for (const t of triads) if (t.signs.length === ideas.length && t.signs.every((s, i) => s.ref === ideas[i])) out.add(t.id);
  }
  return out;
}

export interface TriadShowing {
  readonly triad: string;
  readonly shownSeq: number;
  readonly signs: readonly { readonly sibling: SiblingId; readonly statementId: string; readonly text: string }[];
}

export type TriadPoseResult = { readonly ok: true; readonly showing: TriadShowing } | { readonly ok: false; readonly code: TriadRefusal; readonly reason: string };

export interface TriadPoseOptions {
  // Plan 018 FT2: the rule's support, written before the showing; the pick's posing names it (no second support).
  readonly supportSeq?: number;
  // Plan 018 SC1: D8's strict reading: an open run paused past the peak does not refuse the triad (see above).
  readonly pausedPastPeak?: boolean;
}

// Plan 018 SC1: the allowance a page rule is asked with.
export interface TriadRuleExtra {
  readonly pausedPastPeak?: boolean;
}

export interface TriadPoser {
  // Why `id` may not be posed now (step 1 above, before anything is dispatched), or null.
  // Plan 018 SC1: `extra.pausedPastPeak` relaxes the open-run refusal for a run paused past the peak only.
  whyNot(id: unknown, extra?: TriadRuleExtra): { readonly code: TriadRefusal; readonly reason: string } | null;
  // Plan 018 FT2: the checks that do not change while the student works, or null when the triad can come up on this
  // page at a quiet moment.
  fits(id: unknown): { readonly code: TriadRefusal; readonly reason: string } | null;
  pose(id: unknown, options?: TriadPoseOptions): Promise<TriadPoseResult>;
  // The latest showing (plain), or null.
  showing(): TriadShowing | null;
  dispose(): void;
}

export function createTriadPoser(o: {
  readonly record: { entries(): readonly EvidenceEntry[]; append(draft: EvidenceDraft): EvidenceEntry; subscribe(listener: (entry: EvidenceEntry) => void): () => void };
  readonly dispatch: FamilyDispatch;
  readonly siblings: readonly SiblingId[];
  readonly table: readonly (StatementTableLike[number] & { readonly nodeKind: string })[];
  readonly signWordings: SignWordings;
  readonly triads: readonly TriadLike[];
  readonly runOpen: (entries: readonly EvidenceEntry[]) => boolean;
  // Plan 018 SC1: whether the open run is paused past the peak now (flood: floodPausedPastPeak). Absent: never.
  readonly pausedPastPeak?: (entries: readonly EvidenceEntry[]) => boolean;
  // The page's rule for posing one statement now (as the card's), or null when it may. Applied to the target.
  // Plan 018 SC1: `extra` is the caller's allowance (D8), passed on.
  readonly whyNot: (statementId: string, extra?: TriadRuleExtra) => string | null;
  // Plan 018 FT2: the same rule without the page (a rival opens on this page through the triad only). Default whyNot.
  readonly rivalWhyNot?: (statementId: string, extra?: TriadRuleExtra) => string | null;
  // Plan 018 FT2: whether the target is a statement of this page (for `fits`). Default: whyNot(target) === null.
  readonly targetOnPage?: (statementId: string) => boolean;
}): TriadPoser {
  let current: (TriadShowing & { picked: boolean; supportSeq: number | null; pausedPastPeak: boolean }) | null = null;
  // Plan 018 SC1: a run blocks the triad: open, unless the allowance is given and the run is paused past the peak.
  const blocked = (pausedPastPeak: boolean): boolean => {
    const entries = o.record.entries();
    if (!o.runOpen(entries)) return false;
    return !(pausedPastPeak && o.pausedPastPeak !== undefined && o.pausedPastPeak(entries));
  };
  const rowOf = (id: string) => o.table.find((r) => r.id === id) ?? null;
  const rivalWhyNot = o.rivalWhyNot ?? o.whyNot;
  const targetOnPage = o.targetOnPage ?? ((id: string) => o.whyNot(id) === null);

  const structural = (id: unknown): { t: TriadLike | null; no: { code: TriadRefusal; reason: string } | null } => {
    const t = typeof id === "string" ? (o.triads.find((x) => x.id === id) ?? null) : null;
    if (!t) return { t, no: { code: "unknown-triad", reason: `${String(id)} is not a triad of this simulation` } };
    if (t.retired) return { t, no: { code: "retired", reason: `${t.id} is retired` } };
    if (o.siblings.length < t.signs.length) return { t, no: { code: "family-too-small", reason: `${t.id} has ${t.signs.length} signs and the family ${o.siblings.length} sibling(s): a triad is never posed with fewer signs` } };
    const missing = t.signs.find((s) => rowOf(s.ref) === null);
    if (missing) return { t, no: { code: "proposal-sign", reason: `${t.id}: ${missing.ref} is in no statement table of this page (a proposal not entered)` } };
    return { t, no: null };
  };

  const fits = (id: unknown): { code: TriadRefusal; reason: string } | null => {
    const { t, no } = structural(id);
    if (no || !t) return no;
    if (!targetOnPage(t.target)) return { code: "statement-refused", reason: `${t.id}: its target ${t.target} is not a statement of this page` };
    return null;
  };

  const whyNot = (id: unknown, extra?: TriadRuleExtra): { code: TriadRefusal; reason: string } | null => {
    const { t, no } = structural(id);
    if (no || !t) return no;
    const allow = extra?.pausedPastPeak === true;
    const target = allow ? o.whyNot(t.target, { pausedPastPeak: true }) : o.whyNot(t.target);
    if (target !== null) return { code: "statement-refused", reason: `${t.id}: ${target}` };
    for (const s of t.signs) {
      if (s.ref === t.target) continue;
      const p = allow ? rivalWhyNot(s.ref, { pausedPastPeak: true }) : rivalWhyNot(s.ref);
      if (p !== null) return { code: "statement-refused", reason: `${t.id}: ${p}` };
    }
    if (blocked(allow)) return { code: "run-open", reason: "a run is in progress" };
    return null;
  };

  const unsubscribe = o.record.subscribe((e) => {
    const sh = current;
    if (!sh || sh.picked) return;
    // Plan 018 FT2 (T3): with no pick, the signs come down at the next Start. SC1: a showing made at a pause past the
    // peak is not blocked while that pause lasts (a resume ends it).
    if (e.kind === "student-event" && blocked(sh.pausedPastPeak)) {
      sh.picked = true;
      o.dispatch({ source: "rules", action: { type: "lowerSigns", siblings: sh.signs.map((s) => s.sibling) } });
      return;
    }
    if (e.kind !== "sign-pick" || e.shownSeq !== sh.shownSeq) return;
    const sign = sh.signs.find((s) => s.sibling === e.sibling && s.statementId === e.idea);
    if (!sign) return;
    sh.picked = true;
    if (blocked(sh.pausedPastPeak)) return;
    const row = rowOf(sign.statementId)!;
    const supportSeq =
      sh.supportSeq ??
      o.record.append({
        kind: "support",
        intent: row.nodeKind === "misconception" ? "rival" : "compare",
        target: row.id as never,
        ladderRung: 6,
        source: "rules",
        presenter: "sibling",
        decisionKey: `${sh.triad}:${sh.shownSeq}`,
      }).seq;
    o.record.append({ kind: "statement", statementId: row.id, presenter: "sibling", sibling: sign.sibling, words: sign.text, response: null, supportSeq, shownSeq: sh.shownSeq });
    // Plan 031 unit N (N8; docs/completion/031-N.md; the owner 2026-12-14: "as soon as the student has chosen a sign, the
    // triad should pack up and leave the screen"): every sibling of the showing leaves at once (ONE familyLeave, the
    // leave "Change my mind" uses), for every triad kind this poser puts up (ordinary, intro through
    // createIntroTriadPoser, the Lab's). The pick has pinned the statement (features/claim-cards.ts, from the posing
    // above). Supersedes plan 018 FT1's `lowerSigns` of the other signs and plan 030 EP's leave at the next Start
    // (EP-signs-clear). Was: `lowerSigns` for the others (they rested on screen until the intro presenter's leave).
    o.dispatch({ source: "rules", action: { type: "familyLeave", siblings: sh.signs.map((s) => s.sibling) } });
  });

  return {
    whyNot,
    fits,
    async pose(id, options = {}) {
      const allow = options.pausedPastPeak === true;
      const no = whyNot(id, allow ? { pausedPastPeak: true } : undefined);
      if (no) return { ok: false, ...no };
      const t = o.triads.find((x) => x.id === id)!;
      const signs = t.signs.map((s, i) => {
        const row = rowOf(s.ref)!;
        return { sibling: o.siblings[i]!, statementId: row.id, text: signWordsFor(row, o.signWordings) };
      });
      const enter = await o.dispatch({ source: "rules", action: { type: "familyEnter", siblings: signs.map((s) => s.sibling) } }).completed;
      if (!enter.ok) return { ok: false, code: "dispatch-refused", reason: "familyEnter was refused" };
      if (blocked(allow)) return { ok: false, code: "run-open", reason: "a run started while the family entered" };
      const shown = await o.dispatch({
        source: "rules",
        action: { type: "showSigns", presenter: "sibling", signs: signs.map((s) => ({ sibling: s.sibling, idea: s.statementId, text: s.text })), layout: "stagger" },
      }).accepted;
      if (!shown.ok) return { ok: false, code: "dispatch-refused", reason: "showSigns was refused" };
      current = { triad: t.id, shownSeq: shown.seq, signs, picked: false, supportSeq: options.supportSeq ?? null, pausedPastPeak: allow };
      return { ok: true, showing: { triad: t.id, shownSeq: shown.seq, signs } };
    },
    showing: () => (current ? { triad: current.triad, shownSeq: current.shownSeq, signs: current.signs.map((s) => ({ ...s })) } : null),
    dispose: unsubscribe,
  };
}

// ---- Plan 030, unit U5 (docs/plans/2026-12-10-030-intro-triads-investigation.md B3.4): the intro triads through the
// triad poser above, by an ADAPTER only (nothing above changes). An intro row (contracts IntroTriadRow: three statement
// ids, no target, no stances, never a row of a dispute triad table) is posed as a TriadLike whose `target` is the sign
// the caller names (the sign the saved run supports, B3.3, so the target's page rule is the card's, `whyNot`), every
// other sign through the rival rule (`rivalWhyNot`: the page's rules without the page). Family-neutral: any curriculum's
// rows, with that page's table, sign wordings and rules, exactly as `createTriadPoser` takes them.
export interface IntroRowLike {
  readonly id: string;
  readonly signs: readonly string[];
}
export const introTriadLike = (row: IntroRowLike, target: string): TriadLike => ({ id: row.id, retired: false, target, signs: row.signs.map((ref) => ({ ref, proposed: false })) });

export interface IntroTriadPoser {
  // Why `row` may not be put up now with `target` as its target (TRIAD_REFUSALS), or null.
  whyNot(row: IntroRowLike, target: string, extra?: TriadRuleExtra): { readonly code: TriadRefusal; readonly reason: string } | null;
  // The poser's lasting checks for `row` with `target` (the family's size, the signs in the table, the target on the page).
  fits(row: IntroRowLike, target: string): { readonly code: TriadRefusal; readonly reason: string } | null;
  // Puts `row` up exactly as `createTriadPoser` puts up a triad: one familyEnter, ONE showSigns, the pick's posing.
  pose(row: IntroRowLike, target: string, options?: TriadPoseOptions): Promise<TriadPoseResult>;
  showing(): TriadShowing | null;
  dispose(): void;
}

// One `createTriadPoser` per posing, over the one intro row (its target is chosen at pose time); a later posing replaces
// the earlier showing, as a second pose of the triad poser does.
export function createIntroTriadPoser(base: Omit<Parameters<typeof createTriadPoser>[0], "triads">): IntroTriadPoser {
  let current: TriadPoser | null = null;
  const once = <T>(row: IntroRowLike, target: string, f: (p: TriadPoser) => T): T => {
    const p = createTriadPoser({ ...base, triads: [introTriadLike(row, target)] });
    try {
      return f(p);
    } finally {
      p.dispose();
    }
  };
  return {
    whyNot: (row, target, extra) => once(row, target, (p) => p.whyNot(row.id, extra)),
    fits: (row, target) => once(row, target, (p) => p.fits(row.id)),
    pose(row, target, options) {
      current?.dispose();
      current = createTriadPoser({ ...base, triads: [introTriadLike(row, target)] });
      return current.pose(row.id, options);
    },
    showing: () => current?.showing() ?? null,
    dispose() {
      current?.dispose();
      current = null;
    },
  };
}

// Plan 007, unit T3: the statement card on the wildfire page. The page (the
// ACTIVITY, presenter `activity`; never Hazbot) poses one approved statement
// and the student answers it: agree or disagree citing a completed run, or
// wonder with a prediction. Mounted from main.ts only with `engine=causal`,
// beside the thinking box (amendment 2).
//
// Decisions (full reasons in docs/completion/T3.md):
//  - Where it sits: at the top of the thinking region, where the page's other
//    card already sits (features/engine.ts). Plan 003 amendment 46 (owner):
//    every question and sentence the page puts to the student is shown there,
//    and the separate prompt area stays unused. It is plain DOM on our own
//    surface: no action is dispatched to show, change or hide it (no
//    `setPrompt`), so the card cannot press, cover or hold anything.
//  - Posing: `pose(id, supportSeq?)` looks the id up in the generated table; an
//    unknown id poses nothing. It appends the posing (`presenter: "activity"`,
//    the table's words, `supportSeq` or null) and shows the card. T5's policy
//    row calls it through the engine's `ui.poseStatement` with the ask rung's
//    support (features/engine.ts); the debug handle calls it without one.
//  - Agree or disagree: the evidence picker of the thinking box (its run
//    choices and their descriptions, `runChoices`), as a select on the card;
//    the student must choose a completed run, then the answer is appended with
//    `evidence: [{kind: "run", run}]`. With no completed run the two are
//    disabled and the card says so and offers Wonder. The thinking box itself
//    is not changed.
//  - Wonder: the plan's frame, four blanks. The sentence the student built is
//    the prediction's `text`; `frame` is null (ThinkingFrame cannot hold it).
//  - Amendment 16: the card blocks nothing. A run that starts while the frame
//    is open discards the unsaved frame and says a prediction comes first.
//  - Answers: `assistance: "prompted-content"`, `posedSeq` of the posing, and
//    `supportSeq` the posing's (plan 007, T5: the policy poses through a
//    support and names it; a posing made without one, as the debug handle
//    makes, has null and so do its answers). After an answer the card stays, quiet, for a further
//    answer to the same posing, until the student closes it or leaves the page.
//    Closing is not recorded (the statement entry has no place for it).
//  - Reload: the latest posing on this page with no answer yet is shown again,
//    from the record. An answered posing is not (see T3.md).
//  - Plan 007, unit T6: with the family on the page, a sibling poses instead,
//    holding a sign with the words (features/statement-family.ts); the card
//    is not shown then. It opens when the student PICKS that sign (plan 008's
//    `sign-pick` entry whose `idea` is the statement and whose `shownSeq` is
//    the posing's): the pick is the response's opening, not an answer. The
//    card is then exactly T3's card for that posing. A changed pick to another
//    posed statement's sign opens the card for that statement instead: an
//    unanswered card for the earlier pick is replaced (its unsaved frame is
//    discarded; nothing is recorded for it, as closing is not); picking its
//    sign again opens it again. A pick of a sign that holds no posed statement
//    leaves the card as it is. A reload brings back a sibling's posing only
//    if its sign had been picked.
//  - Plan 010, unit C10 (docs/completion/C10.md): two runs in one answer. The
//    picker keeps T3's select for the first run and adds a second, optional
//    select ("No second run" by default), shown when two or more runs have
//    completed, offering every completed run but the one chosen first. The
//    answer cites the first run, then the second if one is chosen, in that
//    order (`citationRuns`); so at most two (MAX_CITED_RUNS: the plan says
//    two, and two selects cannot pick more). One run cited is recorded
//    exactly as before.
//  - Plan 010, unit C10: the certainty question, ONLY with the page switch
//    `certainty=1` (certaintyOn; wording, scale and placement are an
//    orchestrator's draft the owner has not reviewed). Then the Wonder frame
//    and the picker each carry one radio group "How sure are you?"; nothing
//    is chosen at first, and saving never waits for it (no hold). A choice
//    is written as the answer's optional `certainty`; no choice, no field.
//    Without the switch the control is not created and no field is written.
//    Nothing compares a certainty with what a run showed.
//  - Plan 012, unit G15 (docs/completion/012-G15.md): a fourth button, "Can't
//    test -- this statement is an opinion." (the owner's wording, rulings of
//    2026-12-04 row 4), shown ONLY when the statement's row lists `opinion` in
//    `responses` (Agree, Disagree and Wonder are shown as before, whatever the
//    row lists). One click records the answer: no run, no prediction, no
//    certainty question; the answer has no `evidence` and no `prediction`
//    field. Nothing says whether choosing it, or not, is right.
//  - Plan 018, unit I2 (docs/completion/018-I2.md; the owner's answers e1, e2, D1, D6): two options, used by the
//    flood card behind `ask=1` only; absent (wildfire, and flood without the switch), the card is exactly as before.
//    `evidenceChoices`: the approved picker ("Which run is your evidence?") gains "None of these" (with at least one
//    run) and "I haven't seen it yet" (always), each recording an uncited answer (StatementUncitedEntry); with no
//    completed run, Agree and Disagree open the picker if "I haven't seen it yet" can be drawn. For a statement no
//    run can bear on (`bearsOnRuns` false: M3 and D6), Agree and Disagree open no picker and record an uncited
//    answer `cannot-show`. `askWhy`: after every answer (Agree, Disagree, the opinion answer; after Wonder only when
//    `whyAfterWonder` is true, see AskWhyOptions) a "Why?" box: a reply writes one `rationale` entry; Skip writes nothing; the reply is never
//    shown back. Every new string comes only through `scaffoldWording` (features/scaffold-words.ts, TD5): an element
//    whose words may not be shown is not drawn, so with every row still a draft and no `drafts=1` the card's DOM is
//    exactly today's; with `drafts=1` each drafted element carries data-wording="draft" and a visible "[draft]".
//    Hazbot says nothing (no action is dispatched by the card).
//  - Plan 018, unit I4 (docs/completion/018-I4.md; design section 5, "Bringing a claim back"): `poseRevisit(id,
//    view, supportSeq)` poses the statement exactly as `pose` does (the same posing entry: the record does not mark
//    a revisit) and shows the card with the student's earlier stance beside the new run: above the statement, W3-earlier
//    ("{answer}" the earlier answer in its approved button words) and one W3-earlier-run per run it cited; under the
//    statement, W3-new-run (only for a run with a number: a cut run or one still open has none, so the line is not
//    drawn); above the buttons, W3-question. Each through `scaffoldWording` with the page's search from the option
//    `revisit` (TD5): with W3 still a draft and no `drafts=1`, none is drawn and the card is exactly a plain posing's
//    card. The answer, the evidence request and "Why?" are the card's own (I2's options). Nothing judges the reply.
//  - Plan 021, unit OX9 (docs/completion/021-OX9.md; the owner's OX-D13 answer, 2026-12-09: "Pushed cards should be
//    able to be testable as well"): `offerTest` adds a "Test this" button beside Close on an answered card (any
//    answer), in the "ask" mode. Its press hands the statement's id, posing and words to the offer; the card records
//    nothing for it. Never offered (wildfire, flood without the claim cards or without the W-CT words): exactly as before.
//
// The first half of the file is pure (no DOM) and is what most tests cover.
import {
  CERTAINTIES,
  INTRO_STATEMENTS,
  STATEMENT_RESPONSES,
  WILDFIRE_SIGN_WORDINGS,
  WILDFIRE_STATEMENTS,
  WILDFIRE_TRIADS,
  type AttachmentStance,
  type Certainty,
  type EvidenceDraft,
  type EvidenceRef,
  type NoEvidenceReason,
  type EvidenceEntry,
  type SiblingId,
  type SignPickEntry,
  type StatementPosedBySiblingEntry,
  type StatementPosedEntry,
  type StatementResponse,
  type StatementRow,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { createRunChooser, type RunChooser } from "./run-chooser";
import type { FeatureContext } from "../main";
import { createFamilyPoser, createIntroTriadPoser, createTriadPoser, runOpen, signsOn, signWordsFor, triadsDebug, triadsOn, triadsShown, type FamilyDispatch, type FamilyPosing, type IntroTriadPoser, type SignWordings, type TriadPoser } from "./statement-family";
// Plan 030 WP: the intro switch.
import { introOn } from "../evidence/intro-sequence";
import { scaffoldWording, type WordingTable } from "./scaffold-words";
import { runChoices as wildfireRunChoices } from "./thinking";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { STATEMENT_CARD_WORDS as W, STATEMENT_CARD_WORDS_G15 as WG15, STATEMENT_CARD_WORDS_UNREVIEWED as W10 } from "./statement-words";
import { pageSearch } from "../defaults";
import { askOn, bearsOnRunsIn, mountStatementCard, revisitOn, revisitProblem, revisitsOf, revisitViewOf, statementsFor, type RevisitRules } from "./statement-mount";
import { curriculumFor } from "../curricula/index";
// Plan 019, unit F2: wildfire's facts (not the engine's: sims/wildfire-model/facts/index.ts), read by the engine card's
// revisit rule. The engine card is wildfire's (mounted only with engine=causal), as its run choices (./thinking) are.
// Unit F2b: the facts are read from the simulation's adapter (`adapter.facts`, S8), not imported; only their types are.
import type { WildfireFactsMember, WildfireSeenEnoughCondition, WildfireSeenEnoughHow } from "../sims/wildfire-model/facts/index";
import { resolveSim } from "../curricula/index";
import { proveSupportSeqs } from "../evidence/prove";

export type StatementDraft = Extract<EvidenceDraft, { kind: "statement" }>;
// Plan 012, G15: `responses`, when a row has it, decides whether the card
// offers `opinion`; a row without it (a test table) offers it not.
export type StatementRowLike = Pick<StatementRow, "id" | "words"> & { readonly responses?: StatementRow["responses"] };
export type StatementTableLike = readonly StatementRowLike[];

// ---- Pure ---------------------------------------------------------------------------------

export function findStatement(id: unknown, table: StatementTableLike = WILDFIRE_STATEMENTS): StatementRowLike | null {
  if (typeof id !== "string") return null;
  return table.find((row) => row.id === id) ?? null;
}

// `supportSeq` (plan 007, T5): the ask rung's `support` entry the policy posed
// it through; null when posed without one (the debug handle, a test).
export function posingDraft(row: Pick<StatementRow, "id" | "words">, supportSeq: number | null = null): StatementDraft {
  return { kind: "statement", statementId: row.id, presenter: "activity", words: row.words, response: null, supportSeq };
}

type PosingRef = Pick<StatementPosedEntry, "seq" | "statementId"> & Partial<Pick<StatementPosedEntry, "supportSeq">>;

// Plan 010, unit C10: the certainty switch, in the page's style (`tour=1`,
// `inspect=1`): on only for `certainty=1`. Off by default.
// Plan 020, unit PA2 (fix 5; the owner, 2026-12-08: "And do 5's suggestions."; the path audit, section 8:
// `certainty=1` "retire or fold into the notebook (Q2) ... superseded by the claim-attaching design"): RETIRED. An
// inert no-op: false for every URL, so no page mounts the certainty question. The card's `certainty` option and the
// answer's optional `certainty` field (evidence/statement.ts) are unchanged, so records that carry one still parse.
// Was: `new URLSearchParams(search).get(CERTAINTY_PARAM) === "1"`.
export const CERTAINTY_PARAM = "certainty";
export const certaintyOn = (_search: string): boolean => false;

// Plan 010, unit C10: an answer cites at most two runs.
export const MAX_CITED_RUNS = 2;

// The runs an answer cites, from the picker's selects in their order (first
// run, then second): the first must be chosen; an empty later select adds
// nothing; a run picked twice counts once; every pick must be a completed run
// (`available`). Null when the first is empty, a pick is not available, or
// more than MAX_CITED_RUNS distinct runs are picked.
export function citationRuns(picks: readonly string[], available: readonly number[]): number[] | null {
  if (picks.length === 0 || picks[0] === "") return null;
  const out: number[] = [];
  for (const p of picks) {
    if (p === "") continue;
    const run = Number(p);
    if (!Number.isInteger(run) || !available.includes(run)) return null;
    if (!out.includes(run)) out.push(run);
  }
  return out.length > MAX_CITED_RUNS ? null : out;
}

// The optional field, only when the student chose one (plan 010, C10).
const withCertainty = (certainty: Certainty | null | undefined): { certainty?: Certainty } =>
  certainty !== null && certainty !== undefined ? { certainty } : {};

// An answer given on a card the page posed: the ask rung's state
// (amendment 16), naming the support the posing was made through, if any.
// Plan 010, C10: `run` may be one run or a list of one or two, kept in order;
// `certainty`, when given, is written as the optional field.
export function citedDraft(posing: PosingRef, response: "agree" | "disagree", run: number | readonly number[], certainty: Certainty | null = null): StatementDraft {
  const runs = typeof run === "number" ? [run] : [...run];
  if (runs.length === 0) throw new Error("an agree or disagree cites at least one run");
  return citedRefsDraft(posing, response, runs.map((r) => ({ kind: "run" as const, run: r })), certainty);
}

// Plan 016, unit L6c (b): an answer citing any evidence references, in order (a run cited is `{kind: "run", run}`, a
// saved item `{kind: "item", item}`). `citedDraft` is this with runs only, so its drafts are exactly as before.
export function citedRefsDraft(posing: PosingRef, response: "agree" | "disagree", refs: readonly EvidenceRef[], certainty: Certainty | null = null): StatementDraft {
  if (refs.length === 0) throw new Error("an agree or disagree cites at least one run");
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response,
    evidence: [...refs] as [EvidenceRef, ...EvidenceRef[]],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
    ...withCertainty(certainty),
  };
}

export interface FrameBlanks {
  readonly if: string;
  readonly then: string;
  readonly will: string;
  readonly because: string;
}

// "If I <a>, then <b> will <c> because <d>." — or null while any blank is empty.
export function predictionText(b: FrameBlanks): string | null {
  const parts = [b.if, b.then, b.will, b.because].map((s) => s.trim().replace(/\s+/g, " "));
  if (parts.some((p) => p === "")) return null;
  const [a, t, w, c] = parts as [string, string, string, string];
  const end = /[.!?]$/.test(c) ? "" : ".";
  return `${W.frameIf} ${a}, ${W.frameThen} ${t} ${W.frameWill} ${w} ${W.frameBecause} ${c}${end}`;
}

export function wonderDraft(posing: PosingRef, text: string, certainty: Certainty | null = null): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response: "wonder",
    evidence: [],
    prediction: { text, frame: null },
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
    ...withCertainty(certainty),
  };
}

// Plan 018, unit I2 (TD2; the owner's answer D1): an agree or disagree with no run behind it, the reason in
// `noEvidence`. The same stamp as any answer on the card.
export function uncitedDraft(posing: PosingRef, response: "agree" | "disagree", noEvidence: NoEvidenceReason, certainty: Certainty | null = null): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response,
    evidence: [],
    noEvidence,
    prediction: null,
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
    ...withCertainty(certainty),
  };
}

// Plan 018, unit I2 (TD3): the student's reply to "Why?" after the answer at `stanceSeq`. `question` is the words
// shown. Stamped `prompted-neutral` with no support: a question the activity asked that names no content.
export function rationaleDraft(stanceSeq: number, question: string, text: string): Extract<EvidenceDraft, { kind: "rationale" }> {
  return { kind: "rationale", stanceSeq, question, text: text.trim(), version: 1, previousSeq: null, assistance: "prompted-neutral", supportSeq: null };
}

// Plan 012, unit G15: "Can't test -- this statement is an opinion." No
// evidence list and no prediction; the card asks no certainty with it.
export function opinionDraft(posing: PosingRef): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response: "opinion",
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
  };
}

// Plan 012, unit G15: whether the card offers the opinion answer for `row`.
export const offersOpinion = (responses: readonly StatementResponse[] | undefined): boolean => responses?.includes("opinion") ?? false;

const isPosing = (e: EvidenceEntry): e is StatementPosedEntry => e.kind === "statement" && e.response === null;

export const answersTo = (entries: readonly EvidenceEntry[], posedSeq: number): EvidenceEntry[] =>
  entries.filter((e) => e.kind === "statement" && e.response !== null && e.posedSeq === posedSeq);

// The page the record is on now: the latest `rung` entry's page.
export function currentPage(entries: readonly EvidenceEntry[]): string | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "rung") return e.enteredRung;
  }
  return null;
}

// Whether `posing` posed `row` in words the page shows for it: the table's
// words or, for a sibling's posing only (plan 012 G13c), the statement's
// approved sign wording, which is what the sign showed and so what the posing
// recorded. (A sibling's posing recorded before G13c holds the table's words.)
export function posedWordsMatch(row: Pick<StatementRow, "id" | "words">, posing: StatementPosedEntry, signWordings: SignWordings = WILDFIRE_SIGN_WORDINGS): boolean {
  return posing.words === row.words || (posing.presenter === "sibling" && posing.words === signWordsFor(row, signWordings));
}

// The posing whose card a fresh load shows again: the LATEST posing in the
// record, if it was posed on the page the record is on now, no other page was
// entered since, it has no answer, and the table still holds its id with the
// same words (`posedWordsMatch`). Otherwise null.
export function restorablePosing(
  entries: readonly EvidenceEntry[],
  table: StatementTableLike = WILDFIRE_STATEMENTS,
  signWordings: SignWordings = WILDFIRE_SIGN_WORDINGS,
): StatementPosedEntry | null {
  let posing: StatementPosedEntry | null = null;
  // Plan 020, unit PW1: a counterclaim put in the "Prove me wrong" card (evidence/prove.ts) is that card's, never this
  // card's (a record without one reads exactly as before).
  const prove = proveSupportSeqs(entries);
  for (const e of entries) if (isPosing(e) && !(e.supportSeq !== null && prove.has(e.supportSeq))) posing = e;
  if (!posing) return null;
  const page = currentPage(entries);
  if (page === null || posing.rung !== page) return null;
  if (entries.some((e) => e.seq > posing.seq && e.kind === "rung" && e.enteredRung !== page)) return null;
  if (answersTo(entries, posing.seq).length > 0) return null;
  // Plan 007, T6: a sibling's posing only once its sign was picked.
  if (posing.presenter === "sibling" && !pickedSign(entries, posing)) return null;
  const row = findStatement(posing.statementId, table);
  return row && posedWordsMatch(row, posing, signWordings) ? posing : null;
}

// Plan 007, unit T6: the sibling's posing a pick of a sign opens, or null.
// The pick must name the posing's statement (`idea`), its sibling and the
// action that put that sign up (`shownSeq`): a sign a script or the debug
// handle put up opens nothing, even with a statement id as its idea.
export function posingForPick(entries: readonly EvidenceEntry[], pick: Pick<SignPickEntry, "sibling" | "idea" | "shownSeq">): StatementPosedBySiblingEntry | null {
  if (pick.idea === null || pick.shownSeq === null) return null;
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (isPosing(e) && e.presenter === "sibling" && e.shownSeq === pick.shownSeq && e.statementId === pick.idea && e.sibling === pick.sibling) return e;
  }
  return null;
}

// Whether the student has picked the sign of a sibling's posing.
const pickedSign = (entries: readonly EvidenceEntry[], posing: StatementPosedBySiblingEntry): boolean =>
  entries.some((e) => e.kind === "sign-pick" && e.seq > posing.shownSeq && posingForPick(entries, e)?.seq === posing.seq);

// ---- The card -----------------------------------------------------------------------------

// Plan 018, I2: "why" while the "Why?" box is open after an answer.
export type CardMode = "ask" | "cite" | "wonder" | "why";

// What the card shows now, as plain data (tests, the debug handle).
export interface CardView {
  readonly statementId: string;
  readonly posedSeq: number;
  readonly words: string;
  readonly mode: CardMode;
  // Agree or disagree chosen, while the picker is open.
  readonly citing: "agree" | "disagree" | null;
  // At least one answer to this posing: the card is quiet.
  readonly answered: boolean;
  // No completed run: agree and disagree are off and the card says so.
  readonly noRun: boolean;
  // The runs the picker offers, by number.
  readonly runs: readonly number[];
  // Plan 016, unit L6c (b): the saved items the picker offers (a companion's runs), by id; absent when none.
  readonly items?: readonly string[];
  // Plan 020, unit PA4: the unfinished run the picker offers (the run that raised the card), by the seq that opened it;
  // absent when none.
  readonly points?: readonly number[];
  // The line under the buttons, if any.
  readonly note: string | null;
}

export interface StatementCard {
  // Poses the statement `id` from the table: appends the posing and shows the
  // card. Returns the posing's seq, or null (nothing appended, nothing shown)
  // for an id the table does not hold. `supportSeq` (plan 007, T5) is the ask
  // rung's support the engine posed it through; the posing and every answer to
  // it carry it. Omitted (the debug handle), they carry null.
  // Plan 012, G15: `responses`, when given, stands in for the row's
  // `responses` for this posing's card only (the debug handle's
  // second argument of `pose`, for tests: no authored statement lists
  // `opinion` yet). It
  // is not recorded; a reload shows the card as the table has it.
  pose(id: string, supportSeq?: number | null, responses?: readonly StatementResponse[]): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 007, unit T6: shows the card for a posing already in the record
  // (`posedSeq`), appending nothing. False when that seq is no posing, or the
  // table no longer holds its statement with the same words. A posing whose
  // card is already shown is left as it is (an open frame keeps its text).
  open(posedSeq: number): boolean;
  shown(): CardView | null;
  // Hides the card. Records nothing.
  close(): void;
  // Plan 018, unit I4: poses `id` as `pose` does and shows the earlier stance beside the new run (`view`), each line
  // only when its W3 words may be shown (option `revisit`). Null, appending nothing, for an id the table does not hold.
  poseRevisit(id: string, view: RevisitView, supportSeq?: number | null): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 020, unit CC1 (docs/completion/020-CC1.md): puts the card, now and from now on, in `region` instead of the one
  // it was made with (the shown card, if any, is moved: the same element, its listeners and state kept). Called only by
  // features/claim-dock.ts, with notebook=1. Optional so that a test's stand-in card need not have it.
  moveTo?(region: HTMLElement): void;
  // Plan 021, unit OX9 ("Test this" on pushed cards; docs/completion/021-OX9.md): offers, from now on, a "Test this"
  // button on an answered card (any answer), beside Close, in the "ask" mode; null withdraws it. Called only by
  // features/claim-test.ts, when the claim cards are mounted and the W-CT words may be shown. Never called: the card's
  // DOM is exactly as before. Optional so that a test's stand-in card need not have it.
  offerTest?(offer: TestOffer | null): void;
}

// Plan 021, unit OX9: what "Test this" shows and what its press calls (with the statement's id, its posing and its
// words as the card shows them; the words are for display beside the new card's box, never for the record).
export interface TestOffer {
  readonly label: { readonly text: string; readonly draft: boolean };
  onTest(t: { readonly statementId: string; readonly posedSeq: number; readonly words: string }): void;
  // Plan 031 iteration 2 (I2-N1; the owner: "once I fill in the Why explanation in my own words, there should be only a
  // "Test this claim" button and a small "Dismiss" link ... the card should no longer be shown once I've answered it"):
  // with `dismiss`, an answered card (its "Why?" done or skipped) shows ONLY the offer's button and this small link;
  // the answer buttons, the note and Close are hidden; either press puts the card away (after its callback). Absent:
  // the OX9 card, exactly as before.
  readonly dismiss?: { readonly label: { readonly text: string; readonly draft: boolean }; onDismiss(t: { readonly statementId: string; readonly posedSeq: number }): void };
  // Plan 031 iteration 3 (I3-N2; the owner: "a Test this Claim button and a smaller Attach a Run link below it -- only
  // clicking the link exposes the full run-addition UI on the card ... only one run pulldown and an Attach button
  // presented and a Cancel link to go back"): with `attachRun` (and `dismiss`), the settled card also shows the small
  // link; its press makes the card show ONLY one pulldown of `choices()`, the Attach button and the Cancel link (or
  // `empty` and a disabled Attach when there is no choice). Attach calls `onAttach` with the chosen value and puts the
  // card away; Cancel goes back. Absent: as iteration 2.
  readonly attachRun?: {
    readonly label: { readonly text: string; readonly draft: boolean };
    readonly attach: { readonly text: string; readonly draft: boolean };
    readonly cancel: { readonly text: string; readonly draft: boolean };
    readonly empty: string;
    choices(): readonly { readonly value: string; readonly label: string }[];
    // Plan 031 unit H (H1): with the stance the student chose in the second pulldown (features/run-chooser.ts).
    onAttach(t: { readonly statementId: string; readonly posedSeq: number }, value: string, stance: AttachmentStance): boolean;
  };
}

// Plan 031 unit H (H1; the owner, 2026-12-15: "no matter whether I click agree, disagree or wonder, it should next present
// me with a "Test this Claim" button and a small text link to "Attach a run""): the card is in the notebook's CARD FLOW
// when its offer has both `dismiss` and `attachRun` (features/claim-test.ts gives both whenever the notebook's claim cards
// are mounted, every family). In the card flow an answer asks for nothing more on the card: Agree and Disagree are
// written at once with no run (`noEvidence: "attach-later"`: the run is attached to the pinned claim, on the card's
// "Attach a run" or from the notebook) and Wonder at once with no prediction (`prediction: null`); the picker ("Which run
// is your evidence?", with its second pulldown once two runs are finished) and the If/then frame are never shown. "Why?"
// still follows where the page asks it (ask=1). This is the root of the owner's evo a2p2 report: the card's own picker
// opened on Agree/Disagree whenever a run could bear on the statement and a run was finished, with a SECOND pulldown
// once two runs were (`updateSecond`), on every family's card; only a card answered without the picker settled straight
// to "Test this claim".
export const inCardFlow = (offer: TestOffer | null): boolean => offer !== null && offer.dismiss !== undefined && offer.attachRun !== undefined;

// Plan 031 unit H (H1): a card-flow Wonder: no prediction, no evidence (contracts StatementWonderEntry).
export function wonderNoPredictionDraft(posing: PosingRef): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response: "wonder",
    evidence: [],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
  };
}

// Plan 018, unit I4: what a brought-back card shows beside the statement. The caller (features/flood-statement.ts)
// reads both from the record.
export interface RevisitView {
  // The student's earlier stance on the statement: its answer and the runs it cited (none for an uncited answer).
  readonly earlier: { readonly response: StatementResponse; readonly citedRuns: readonly number[] };
  // The run that has just met the claim's seen-enough moment, as the picker lists it; null when it has no number.
  readonly newRun: RunChoice | null;
}

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

interface Live {
  readonly posing: StatementPosedEntry;
  readonly root: HTMLElement;
  mode: CardMode;
  citing: "agree" | "disagree" | null;
  note: string | null;
  update(): void;
  // Discards an open frame (a run started).
  discardFrame(): void;
}

// Plan 010, C10: the card's options. `certainty` (the switch) mounts the
// certainty question; absent or false, the card is exactly as before.
export interface StatementCardOptions {
  readonly certainty?: boolean;
  // Plan 010, unit C13: where the picker's completed runs come from. Absent,
  // wildfire's (`runChoices` of the thinking box), exactly as before; flood's
  // card passes flood's (features/flood-statement.ts), read from the record
  // through flood's existing run lifecycle.
  readonly runChoices?: (entries: readonly EvidenceEntry[]) => RunChoice[];
  // Plan 012 G13c: the sign wordings a sibling's posing of `table`'s
  // statements may have shown. Absent, wildfire's.
  readonly signWordings?: SignWordings;
  // Plan 018, unit I2: the evidence request's two new choices (D1) and, for a statement no run can bear on, no
  // picker (M3, D6). Absent, the card is exactly as before.
  readonly evidenceChoices?: EvidenceChoicesOptions;
  // Plan 018, unit I2: "Why?" after every answer (e2). Absent, no box.
  readonly askWhy?: AskWhyOptions;
  // Plan 018, unit I4: the page's search for the brought-back card's W3 lines (TD5). Absent, `poseRevisit` draws none.
  readonly revisit?: { readonly search: string };
  // Plan 019, unit F2: the wording table the card's W rows are read from (the page's curriculum's `wording`, or null
  // for none; the common table is read after it: features/scaffold-words.ts). Absent, the default table, as before.
  readonly wording?: WordingTable;
  // Plan 020, unit PA4 (plan 018 D2, approved; the owner's answer of 2026-12-08: the picker "offers the paused or cut
  // run that raised the card, labelled unfinished"): the unfinished run that raised the posing at `posedSeq`, as a
  // choice with a `point` (its label the approved W15 row, its description empty), or null. The card adds it after the
  // completed runs while it is returned. Absent (wildfire's card, the Lab's), exactly as before.
  readonly unfinishedRun?: (entries: readonly EvidenceEntry[], posedSeq: number) => RunChoice | null;
  // Plan 029, "Owner's answers (2026-12-11)" (unit NB3; DU4's VIEW-saved, "the same treatment"): given by main.ts only
  // while a demo user is only viewed. After an answer the note reads "<savedWord>. You can answer again." in place of
  // "Saved. You can answer again." (`viewingNote`), and after "Why?" "<savedWord>" in place of "Saved.". Absent, exactly
  // as before (byte-identical).
  readonly savedWord?: string;
}

// The tail of the approved "Saved. You can answer again." (statement-words.ts), after its first sentence.
export const ANSWER_AGAIN = W.saved.slice(W.saved.indexOf(". ") + 2);
// Plan 029, unit NB3: the note after an answer while only viewing, from two approved pieces: the viewing word and the
// tail above ("Not saved: you are viewing. You can answer again.").
export const viewingNote = (savedWord: string): string => `${savedWord}. ${ANSWER_AGAIN}`;

export interface EvidenceChoicesOptions {
  // The page's search, for TD5's `drafts=1`.
  readonly search: string;
  // Whether a run in this simulation can bear on the statement (M3: a claim record whose reveal is not cannot-show).
  readonly bearsOnRuns: (statementId: string) => boolean;
  // Plan 018 D2 (approved): unfinished runs that met a seen-enough moment, labelled W15, citable as `runPoint`.
  // NOT HERE: plan 020 PA4 built it as the card's own option `unfinishedRun` (StatementCardOptions), not under the
  // evidence request (`ask=1`), because the owner's answer is about the picker itself. Nothing passes this.
  readonly unfinishedRuns?: never;
}

export interface AskWhyOptions {
  readonly search: string;
  // Wording row W1-why-after-wonder. The owner chose B (docs/completion/018-W1-marks.md, applied by plan 018 unit W1):
  // "Do not ask "Why?" after Wonder: the frame's "because" blank already asks for a reason." So "Why?" follows Wonder
  // only when this is true; absent or false (the default), it does not. One switchable place.
  readonly whyAfterWonder?: boolean;
}

// The words of a W row on this page (TD5), with the draft mark when they are a draft; null when not allowed.
// Plan 019, unit F2: `table` is the card's option `wording` (the page's curriculum's table, the common table read after
// it); absent, the default table, as before.
function wordsIn(id: string, search: string, table: WordingTable | undefined): { readonly text: string; readonly draft: boolean } | null {
  return table === undefined ? scaffoldWording(id, search) : scaffoldWording(id, search, table);
}

// Puts a W row's words on `node` (as text, or as an attribute), marking a draft (TD5): data-wording="draft" and a
// visible "[draft]".
function setWords(node: HTMLElement, w: { readonly text: string; readonly draft: boolean }, attr?: string): void {
  const shown = w.draft ? `${w.text} [draft]` : w.text;
  if (attr) node.setAttribute(attr, shown);
  else node.textContent = shown;
  if (w.draft) node.dataset.wording = "draft";
}

// Plan 018, unit I4: the approved button words of an answer, for W3-earlier's "{answer}".
const ANSWER_WORDS: Readonly<Record<StatementResponse, string>> = { agree: W.agree, disagree: W.disagree, wonder: W.wonder, opinion: WG15.opinion };

// Plan 018, unit I4: the brought-back card's lines (W3), each drawn only when its words may be shown, its
// placeholders filled from the record. `before` goes above the statement, `after` under it, `question` (also in
// `after`) above the buttons.
function revisitLines(view: RevisitView, search: string, table: WordingTable | undefined): { readonly before: HTMLElement[]; readonly after: HTMLElement[]; readonly question: HTMLElement | null } {
  const line = (rowId: string, testId: string, fill: (t: string) => string): HTMLElement | null => {
    const w = wordsIn(rowId, search, table);
    if (!w) return null;
    const p = el("p", { class: "statement-card-revisit", "data-testid": testId });
    setWords(p, { text: fill(w.text), draft: w.draft });
    return p;
  };
  const before: HTMLElement[] = [];
  const earlier = line("W3-earlier", "statement-revisit-earlier", (t) => t.replace("{answer}", ANSWER_WORDS[view.earlier.response]));
  if (earlier) before.push(earlier);
  for (const run of view.earlier.citedRuns) {
    const r = line("W3-earlier-run", "statement-revisit-earlier-run", (t) => t.replace("{n}", String(run)));
    if (r) before.push(r);
  }
  const after: HTMLElement[] = [];
  const nr = view.newRun;
  const newRun = nr ? line("W3-new-run", "statement-revisit-new-run", (t) => t.replace("{n}", String(nr.number ?? nr.run)).replace("{setup}", nr.description)) : null;
  if (newRun) after.push(newRun);
  const question = line("W3-question", "statement-revisit-question", (t) => t);
  if (question) after.push(question);
  return { before, after, question };
}

// One completed run the picker offers.
export interface RunChoice {
  readonly run: number;
  readonly label: string;
  readonly description: string;
  // Plan 016, unit L6c (b): a saved item's id. Present, the choice is cited as `{kind: "item", item}` (a companion's
  // run on the companion page: features/flood-statement.ts `companionItemChoices`), and `run` is that simulation's own
  // ordinal, for its label only. Absent, the choice is cited as `{kind: "run", run}`, exactly as before.
  readonly item?: string;
  // Plan 020, unit PA4: an UNFINISHED run (paused, or cut): present, the choice is cited as `{kind: "runPoint",
  // startedSeq, atSeq}` (contracts engine.ts), and `run` is only the number in its label. Absent, as before.
  readonly point?: { readonly startedSeq: number; readonly atSeq: number };
  // Plan 020, unit PA4 ("3) number every started"): the number its label shows (the run's started number); absent,
  // `run`. Read by the brought-back card's W3-new-run line.
  readonly number?: number;
}

// Plan 016, unit L6c (b): a choice's value in the picker's selects: the run number as before, or `item:<id>`.
// Plan 020, unit PA4: an unfinished run's is `point:<startedSeq>`.
export const choiceValue = (c: RunChoice): string => (c.item !== undefined ? `item:${c.item}` : c.point !== undefined ? `point:${c.point.startedSeq}` : String(c.run));
// A choice's option text: its label, a dash and its set-up line. Plan 019, unit G3b (the owner, 2026-12-08, hand-over
// item 4 = B: "hide the dash in the Lab picker's 'Run 1 —' until the set-up words exist"): any choice with no set-up
// line (an empty description: a Lab run, `memberRunChoices`, OL7; a companion item, L6c (b)) is its label alone, for
// every simulation. A choice with a set-up line is byte-identical to before.
export const choiceText = (c: RunChoice): string => (c.description === "" ? c.label : `${c.label} — ${c.description}`);

// Plan 016, unit L6c (b): the references an answer cites, from the picker's selects in their order: `citationRuns`'s
// rules over the choices offered (by `choiceValue`), each pick written as its reference. Null as there.
export function citationRefs(picks: readonly string[], available: readonly RunChoice[]): EvidenceRef[] | null {
  if (picks.length === 0 || picks[0] === "") return null;
  const seen: string[] = [];
  const out: EvidenceRef[] = [];
  for (const p of picks) {
    if (p === "") continue;
    const c = available.find((x) => choiceValue(x) === p);
    if (c === undefined) return null;
    if (seen.includes(p)) continue;
    seen.push(p);
    out.push(
      c.item !== undefined
        ? { kind: "item", item: c.item }
        : c.point !== undefined
          ? { kind: "runPoint", startedSeq: c.point.startedSeq, atSeq: c.point.atSeq }
          : { kind: "run", run: c.run },
    );
  }
  return out.length > MAX_CITED_RUNS ? null : out;
}

// One certainty question (plan 010, C10): a radio group with nothing chosen.
interface CertaintyControl {
  readonly root: HTMLFieldSetElement;
  value(): Certainty | null;
  clear(): void;
}

function certaintyControl(idPrefix: string, testPrefix: string): CertaintyControl {
  const root = el("fieldset", { class: "statement-card-certainty", "data-testid": `${testPrefix}-certainty` });
  root.append(el("legend", {}, W10.certaintyQuestion), el("p", { class: "statement-card-hint" }, W10.certaintySkip));
  const inputs = CERTAINTIES.map((c) => {
    const inputId = `${idPrefix}-certainty-${c}`;
    const input = el("input", { type: "radio", id: inputId, name: `${idPrefix}-certainty`, value: c, "data-testid": `${testPrefix}-certainty-${c}` });
    const row = el("div", { class: "statement-card-choice" });
    row.append(input, el("label", { for: inputId }, W10.certainty[c]));
    root.append(row);
    return input;
  });
  return {
    root,
    value: () => (inputs.find((i) => i.checked)?.value as Certainty | undefined) ?? null,
    clear: () => {
      for (const i of inputs) i.checked = false;
    },
  };
}

// The card, in `region` (the thinking region). Appends to `record` only when
// posing and when the student answers.
// Plan 020, unit PA4: the card looks again at the unfinished run that raised it after an event that can cut it.
// Plan 026, unit S3: that was a list of flood's and wildfire's event names (old value: `CUTS = new Set(["SimulationStopped",
// "SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"])`), so a simulation with other names (a
// Reset logged as another event) left a stale choice drawn. Now any student event of the page's own frame is such an
// event; the card is still redrawn only when its choices changed (the subscriber's guard), so nothing else moves.

export function createStatementCard(
  region: HTMLElement,
  record: EvidenceRecord,
  table: StatementTableLike = WILDFIRE_STATEMENTS,
  options: StatementCardOptions = {},
): StatementCard {
  let live: Live | null = null;
  // Plan 021, unit OX9: "Test this", when offered (offerTest).
  let testOffer: TestOffer | null = null;
  // Plan 020, unit CC1: where the card is put (`moveTo` changes it; docs/completion/020-CC1.md). Until then, `region`.
  let host: HTMLElement = region;
  // Plan 019, unit F2: the W rows from the option's table (absent: the default, as before).
  const wordsOf = (id: string, search: string) => wordsIn(id, search, options.wording);
  const completedChoices: (entries: readonly EvidenceEntry[]) => readonly RunChoice[] = options.runChoices ?? wildfireRunChoices;
  // Plan 020, unit PA4: the picker's choices for the card posed at `posedSeq`: the completed runs, then the unfinished
  // run that raised it (options.unfinishedRun), when there is one. Without that option, exactly the completed runs.
  const choicesFor = (entries: readonly EvidenceEntry[], posedSeq: number): readonly RunChoice[] => {
    const done = completedChoices(entries);
    const u = options.unfinishedRun?.(entries, posedSeq) ?? null;
    return u === null ? done : [...done, u];
  };
  // Plan 016, unit L6c (b): the picker's choices as last drawn (their values), so a save, an unsave or a companion's
  // event that changes them redraws the card (see the record's subscriber).
  let shownChoices: string | null = null;
  const signWordings = options.signWordings ?? WILDFIRE_SIGN_WORDINGS;

  const remove = (): void => {
    if (!live) return;
    const hadFocus = live.root.contains(document.activeElement);
    live.root.remove();
    live = null;
    if (hadFocus) region.querySelector<HTMLElement>("textarea, button:not([disabled])")?.focus();
  };

  const show = (posing: StatementPosedEntry, words: string, responses: readonly StatementResponse[] | undefined, revisit?: RevisitView): void => {
    live?.root.remove();
    shownChoices = null;
    const runChoices = (entries: readonly EvidenceEntry[]): readonly RunChoice[] => choicesFor(entries, posing.seq);
    const id = `statement-card-${posing.seq}`;
    const root = el("section", {
      class: "statement-card",
      "data-testid": "statement-card",
      "data-statement": posing.statementId,
      role: "group",
      "aria-label": W.cardLabel,
      "aria-describedby": `${id}-text`,
    });
    // The statement's words: from the table, as posed.
    const text = el("p", { class: "statement-card-text", id: `${id}-text`, "data-testid": "statement-card-text" }, words);

    const buttons = el("div", { class: "statement-card-responses", role: "group", "aria-label": W.responsesLabel });
    const button = (r: StatementResponse, label: string): HTMLButtonElement =>
      el("button", { type: "button", "data-testid": `statement-${r}`, "data-response": r }, label);
    const agree = button("agree", W.agree);
    const disagree = button("disagree", W.disagree);
    const wonder = button("wonder", W.wonder);
    buttons.append(agree, disagree, wonder);
    // Plan 012, G15: only when the statement's responses list it.
    const opinion = offersOpinion(responses) ? button("opinion", WG15.opinion) : null;
    if (opinion) buttons.append(opinion);

    const noRun = el("p", { class: "statement-card-note", "data-testid": "statement-no-run" }, W.noRunYet);

    // -- the evidence picker (agree, disagree)
    const cite = el("div", { class: "statement-card-cite", "data-testid": "statement-cite", hidden: "" });
    const selectId = `${id}-run`;
    const runSelect = el("select", { id: selectId, "data-testid": "statement-run" });
    const useRun = el("button", { type: "button", "data-testid": "statement-use-run" }, W.useRun);
    const citeBack = el("button", { type: "button", class: "statement-card-back", "data-testid": "statement-cite-back" }, W.back);
    const citeRow = el("div", { class: "statement-card-row" });
    citeRow.append(useRun, citeBack);
    cite.append(el("label", { for: selectId }, W.pickRun), runSelect);
    // Plan 010, C10: the optional second run, shown when two or more runs
    // have completed.
    // Plan 020, unit PA4 (the coordinator, relaying the owner's styling note: long run labels are cut off in the closed
    // select of the narrow left column): the chosen run's own option text, wrapped, under each select. Drawn only while
    // a run is chosen, so a card with nothing chosen has exactly its old DOM. No new words: it is the option's text.
    const chosenFirst = el("p", { class: "statement-card-chosen", "data-testid": "statement-run-chosen" });
    const chosenSecond = el("p", { class: "statement-card-chosen", "data-testid": "statement-run-2-chosen" });
    const showChosen = (select: HTMLSelectElement, line: HTMLElement): void => {
      const text = select.value === "" ? "" : (select.selectedOptions[0]?.textContent ?? "");
      if (text === "") {
        line.remove();
        return;
      }
      line.textContent = text;
      if (line.previousElementSibling !== select) select.after(line);
    };
    const secondId = `${id}-run-2`;
    const secondRow = el("div", { class: "statement-card-second", "data-testid": "statement-run-2-row", hidden: "" });
    const secondSelect = el("select", { id: secondId, "data-testid": "statement-run-2" });
    secondRow.append(el("label", { for: secondId }, W10.pickSecondRun), secondSelect);
    cite.append(secondRow);
    const citeCertainty = options.certainty ? certaintyControl(`${id}-cite`, "statement-cite") : null;
    if (citeCertainty) cite.append(citeCertainty.root);
    cite.append(citeRow);
    // Plan 018, I2: the two new choices, each drawn only when its words may be shown (TD5).
    const ec = options.evidenceChoices;
    // D6 is "Why?" only, no picker: so the picker is dropped only when the "Why?" box can be drawn (TD5); until its
    // words may be shown, a statement no run can bear on keeps today's picker.
    const whyDrawable = (aw: AskWhyOptions | undefined): boolean =>
      aw !== undefined && ["W1-why-prompt", "W1-save-button", "W1-skip-button"].every((w) => wordsOf(w, aw.search) !== null);
    const noPicker = ec !== undefined && !ec.bearsOnRuns(posing.statementId) && whyDrawable(options.askWhy);
    const choiceButton = (rowId: string, reason: NoEvidenceReason, testId: string): HTMLButtonElement | null => {
      if (!ec || !ec.bearsOnRuns(posing.statementId)) return null;
      const w = wordsOf(rowId, ec.search);
      if (!w) return null;
      const b = el("button", { type: "button", class: "statement-card-choice-button", "data-testid": testId, "data-no-evidence": reason });
      setWords(b, w);
      return b;
    };
    const noneOfThese = choiceButton("W2-none-of-these", "none-of-these", "statement-none-of-these");
    const notSeen = choiceButton("W2-not-seen", "not-seen-yet", "statement-not-seen");
    if (noneOfThese || notSeen) {
      const choices = el("div", { class: "statement-card-row statement-card-choices", "data-testid": "statement-no-evidence-choices" });
      if (noneOfThese) choices.append(noneOfThese);
      if (notSeen) choices.append(notSeen);
      cite.insertBefore(choices, citeRow);
    }

    // -- the prediction frame (wonder)
    const frame = el("fieldset", { class: "statement-card-frame", "data-testid": "statement-frame", hidden: "" });
    frame.append(el("legend", {}, W.frame));
    const blank = (key: keyof FrameBlanks, label: string): HTMLInputElement => {
      const inputId = `${id}-${key}`;
      const input = el("input", { type: "text", id: inputId, maxlength: "120", autocomplete: "off", "data-testid": `statement-frame-${key}` });
      frame.append(el("label", { for: inputId }, label), input);
      return input;
    };
    const blanks = { if: blank("if", W.frameIf), then: blank("then", W.frameThen), will: blank("will", W.frameWill), because: blank("because", W.frameBecause) };
    const save = el("button", { type: "button", "data-testid": "statement-save-prediction" }, W.savePrediction);
    const frameBack = el("button", { type: "button", class: "statement-card-back", "data-testid": "statement-frame-back" }, W.back);
    const frameRow = el("div", { class: "statement-card-row" });
    frameRow.append(save, frameBack);
    // Plan 010, C10: the certainty question beside the prediction (switch only).
    const frameCertainty = options.certainty ? certaintyControl(`${id}-frame`, "statement-frame") : null;
    if (frameCertainty) frame.append(frameCertainty.root);
    frame.append(frameRow);

    const status = el("p", { class: "statement-card-status", role: "status", "aria-live": "polite", "data-testid": "statement-status" });
    const close = el("button", { type: "button", class: "statement-card-close", "data-testid": "statement-close", hidden: "" }, W.close);
    // Plan 021, unit OX9: "Test this", made only while offered (so a card never offered it has exactly its old DOM).
    let testButton: HTMLButtonElement | null = null;
    let dismissLink: HTMLButtonElement | null = null;
    // Plan 031 iteration 3 (I3-N2): the small "Attach a run" link and the view it opens.
    let attachLink: HTMLButtonElement | null = null;
    let attachView: { root: HTMLElement; chooser: RunChooser; attach: HTMLButtonElement; empty: HTMLElement } | null = null;
    let attaching = false;
    // Plan 031 unit H (H1): the run pulldown, then the supports / goes-against pulldown (features/run-chooser.ts, the same
    // chooser as a pinned card's "Attach saved runs"); Attach is enabled only once both are chosen.
    const fillAttach = (): void => {
      const a = testOffer?.attachRun;
      if (!a || !attachView) return;
      const choices = a.choices();
      attachView.chooser.setChoices(choices);
      attachView.chooser.root.hidden = choices.length === 0;
      attachView.empty.hidden = choices.length > 0;
      attachView.attach.disabled = attachView.chooser.value() === null;
    };
    const syncTest = (answered: boolean): void => {
      if (testOffer === null) {
        testButton?.remove();
        testButton = null;
        dismissLink?.remove();
        dismissLink = null;
        attachLink?.remove();
        attachLink = null;
        attachView?.root.remove();
        attachView = null;
        attaching = false;
        delete root.dataset.settled;
        return;
      }
      if (testButton === null) {
        const b = el("button", { type: "button", class: "statement-card-test", "data-testid": "statement-test" });
        setWords(b, testOffer.label);
        b.addEventListener("click", () => {
          const settle = testOffer?.dismiss !== undefined;
          testOffer?.onTest({ statementId: posing.statementId, posedSeq: posing.seq, words });
          if (settle) remove();
        });
        close.before(b);
        testButton = b;
      }
      if (testOffer.dismiss && dismissLink === null) {
        const d = el("button", { type: "button", class: "statement-card-dismiss", "data-testid": "statement-dismiss" });
        setWords(d, testOffer.dismiss.label);
        d.addEventListener("click", () => {
          testOffer?.dismiss?.onDismiss({ statementId: posing.statementId, posedSeq: posing.seq });
          remove();
        });
        close.before(d);
        dismissLink = d;
      }
      if (testOffer.dismiss && testOffer.attachRun && attachLink === null) {
        const a = testOffer.attachRun;
        const link = el("button", { type: "button", class: "statement-card-attach-run", "data-testid": "statement-attach-run" });
        setWords(link, a.label);
        const view = el("div", { class: "statement-card-attach-view", "data-testid": "statement-attach-run-view", role: "group", "aria-label": a.label.text });
        const empty = el("p", { class: "statement-card-note", "data-testid": "statement-attach-run-empty" }, a.empty);
        const attachB = el("button", { type: "button", class: "statement-card-test statement-card-attach", "data-testid": "statement-attach-run-attach" });
        setWords(attachB, a.attach);
        const chooser = createRunChooser({ doc: root.ownerDocument, testPrefix: "statement-attach-run", runLabel: a.label.text, onChange: () => (attachB.disabled = chooser.value() === null) });
        // The run pulldown keeps the test id it had as the view's one select.
        chooser.run.dataset.testid = "statement-attach-run-select";
        const cancelL = el("button", { type: "button", class: "statement-card-dismiss", "data-testid": "statement-attach-run-cancel" });
        setWords(cancelL, a.cancel);
        view.append(chooser.root, empty, attachB, cancelL);
        link.addEventListener("click", () => {
          attaching = true;
          chooser.reset();
          fillAttach();
          state.update();
          (chooser.root.hidden ? cancelL : chooser.run).focus();
        });
        cancelL.addEventListener("click", () => {
          attaching = false;
          chooser.reset();
          state.update();
          link.focus();
        });
        attachB.addEventListener("click", () => {
          const v = chooser.value();
          if (v === null) return;
          if (testOffer?.attachRun?.onAttach({ statementId: posing.statementId, posedSeq: posing.seq }, v.item, v.stance)) remove();
        });
        close.before(link, view);
        attachLink = link;
        attachView = { root: view, chooser, attach: attachB, empty };
      }
      const settled = answered && state.mode === "ask";
      const viewing = settled && attaching && attachView !== null;
      testButton.hidden = !settled || viewing;
      if (dismissLink) dismissLink.hidden = !settled || !testOffer.dismiss || viewing;
      if (attachLink) attachLink.hidden = !settled || viewing;
      if (attachView) attachView.root.hidden = !viewing;
      // Plan 031 iteration 2 (I2-N1): settled with a dismiss, only the two controls show.
      if (testOffer.dismiss && settled) {
        buttons.hidden = true;
        noRun.hidden = true;
        close.hidden = true;
        status.hidden = true;
        if (rv?.question) rv.question.hidden = true;
      } else status.hidden = false;
      if (testOffer.dismiss) root.dataset.settled = String(settled);
    };

    // Plan 018, I2: the "Why?" box, built only when its prompt, Save and Skip may all be shown (TD5).
    const aw = options.askWhy;
    const whyPrompt = aw ? wordsOf("W1-why-prompt", aw.search) : null;
    const whySave = aw ? wordsOf("W1-save-button", aw.search) : null;
    const whySkip = aw ? wordsOf("W1-skip-button", aw.search) : null;
    const why =
      aw && whyPrompt && whySave && whySkip
        ? (() => {
            const box = el("div", { class: "statement-card-why", "data-testid": "statement-why", hidden: "" });
            const promptId = `${id}-why`;
            const prompt = el("p", { class: "statement-card-why-prompt", id: promptId, "data-testid": "statement-why-prompt" });
            setWords(prompt, whyPrompt);
            const input = el("textarea", { id: `${promptId}-text`, rows: "2", maxlength: "500", "data-testid": "statement-why-text", "aria-describedby": promptId });
            const label = wordsOf("W1-reply-label", aw.search);
            if (label) setWords(input, label, "aria-label");
            const placeholder = wordsOf("W1-reply-placeholder", aw.search);
            if (placeholder) setWords(input, placeholder, "placeholder");
            box.append(prompt, input);
            const skipLine = wordsOf("W1-skip-line", aw.search);
            if (skipLine) {
              const p = el("p", { class: "statement-card-hint", "data-testid": "statement-why-skip-line" });
              setWords(p, skipLine);
              box.append(p);
            }
            const save = el("button", { type: "button", "data-testid": "statement-why-save" });
            setWords(save, whySave);
            const skip = el("button", { type: "button", class: "statement-card-back", "data-testid": "statement-why-skip" });
            setWords(skip, whySkip);
            const row = el("div", { class: "statement-card-row" });
            row.append(save, skip);
            box.append(row);
            return { box, input, save, skip, question: whyPrompt.text };
          })()
        : null;

    // Plan 018, I4: the brought-back card's lines, each only when its W3 words may be shown (TD5).
    const rv = revisit && options.revisit ? revisitLines(revisit, options.revisit.search, options.wording) : null;
    root.append(...(rv?.before ?? []), text, ...(rv?.after ?? []), buttons, noRun, cite, frame, ...(why ? [why.box] : []), status, close);
    host.prepend(root);

    const clearBlanks = (): void => {
      for (const input of Object.values(blanks)) input.value = "";
      frameCertainty?.clear();
    };

    // Plan 010, C10: the second select offers every completed run but the one
    // chosen first (keeping its own choice when still offered), and the
    // confirm button says "runs" while a second run is chosen.
    const updateSecond = (choices: readonly RunChoice[]): void => {
      secondRow.hidden = choices.length < MAX_CITED_RUNS;
      const first = runSelect.value;
      const chosen = secondSelect.value;
      const offered = choices.filter((c) => choiceValue(c) !== first);
      secondSelect.replaceChildren(
        el("option", { value: "" }, W10.pickSecondRunNone),
        ...offered.map((c) => el("option", { value: choiceValue(c) }, choiceText(c))),
      );
      secondSelect.value = offered.some((c) => choiceValue(c) === chosen) ? chosen : "";
      updateUseLabel();
    };
    const updateUseLabel = (): void => {
      useRun.textContent = secondSelect.value !== "" ? W10.useRuns : W.useRun;
      showChosen(runSelect, chosenFirst);
      showChosen(secondSelect, chosenSecond);
    };

    const state: Live = {
      posing,
      root,
      mode: "ask",
      citing: null,
      note: null,
      update() {
        const choices = runChoices(record.entries());
        shownChoices = choices.map(choiceValue).join("\n");
        const none = choices.length === 0;
        const answered = answersTo(record.entries(), posing.seq).length > 0;
        root.classList.toggle("statement-card-quiet", answered);
        root.dataset.mode = state.mode;
        // Plan 018, I2: with no run, Agree and Disagree are on when the student can still answer them: "I haven't
        // seen it yet" is drawn, or no run can bear on the statement (D6). Otherwise as before.
        // Plan 031 unit H (H1): in the card flow no run is asked for on the card, so Agree and Disagree are always on and
        // the "no run yet" note is not shown.
        const flow = inCardFlow(testOffer);
        const canStanceWithoutRun = notSeen !== null || noPicker || flow;
        agree.disabled = none && !canStanceWithoutRun;
        disagree.disabled = none && !canStanceWithoutRun;
        noRun.hidden = !none || flow;
        buttons.hidden = state.mode !== "ask";
        if (rv?.question) rv.question.hidden = state.mode !== "ask";
        cite.hidden = state.mode !== "cite";
        frame.hidden = state.mode !== "wonder";
        if (why) why.box.hidden = state.mode !== "why";
        if (noneOfThese) noneOfThese.hidden = none;
        close.hidden = !answered || state.mode !== "ask";
        syncTest(answered);
        // The picker's choices, keeping the one already chosen (as the thinking box does).
        const chosen = runSelect.value;
        runSelect.replaceChildren(
          el("option", { value: "" }, W.pickRunNone),
          ...choices.map((c) => el("option", { value: choiceValue(c) }, choiceText(c))),
        );
        runSelect.value = choices.some((c) => choiceValue(c) === chosen) ? chosen : "";
        updateSecond(choices);
        status.textContent = state.note ?? "";
      },
      discardFrame() {
        if (state.mode !== "wonder") return;
        const hadFocus = frame.contains(document.activeElement);
        clearBlanks();
        state.mode = "ask";
        state.note = W.predictionBeforeRun;
        state.update();
        if (hadFocus) wonder.focus();
      },
    };

    const afterAnswer = (answer?: EvidenceEntry, response?: StatementResponse): void => {
      // Plan 018, I2: "Why?" after the answer, when the box exists. After Wonder only when switched on (W1-why-after-wonder
      // B, the owner's choice: docs/completion/018-W1-marks.md).
      if (why && answer && !(response === "wonder" && aw?.whyAfterWonder !== true)) {
        whyFor = answer.seq;
        why.input.value = "";
        state.mode = "why";
        state.citing = null;
        state.note = options.savedWord !== undefined ? viewingNote(options.savedWord) : W.saved;
        state.update();
        why.input.focus();
        return;
      }
      state.mode = "ask";
      state.citing = null;
      state.note = options.savedWord !== undefined ? viewingNote(options.savedWord) : W.saved;
      state.update();
      // Keep the keyboard on the card.
      buttons.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    };
    // Plan 018, I2: the answer the open "Why?" follows.
    let whyFor: number | null = null;
    const endWhy = (): void => {
      whyFor = null;
      state.mode = "ask";
      state.update();
      buttons.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    };
    if (why) {
      why.save.addEventListener("click", () => {
        const reply = why.input.value.trim();
        // An empty reply is a skip: nothing is written.
        if (whyFor !== null && reply !== "") record.append(rationaleDraft(whyFor, why.question, reply));
        why.input.value = "";
        const saved = aw ? wordsOf("W1-saved", aw.search) : null;
        state.note = options.savedWord !== undefined ? options.savedWord : saved ? (saved.draft ? `${saved.text} [draft]` : saved.text) : W.saved;
        endWhy();
      });
      why.skip.addEventListener("click", () => {
        why.input.value = "";
        state.note = null;
        endWhy();
      });
    }
    // Plan 018, I2: an uncited answer (D1; D6's cannot-show).
    const saveUncited = (reason: NoEvidenceReason): void => {
      if (state.citing === null) return;
      const response = state.citing;
      const e = record.append(uncitedDraft(posing, response, reason, citeCertainty?.value() ?? null));
      citeCertainty?.clear();
      afterAnswer(e, response);
    };
    noneOfThese?.addEventListener("click", () => saveUncited("none-of-these"));
    notSeen?.addEventListener("click", () => saveUncited("not-seen-yet"));

    const openCite = (response: "agree" | "disagree"): void => {
      // Plan 031 unit H (H1): in the card flow the stance is written at once, with no run (see `inCardFlow`).
      if (inCardFlow(testOffer)) {
        const e = record.append(uncitedDraft(posing, response, "attach-later"));
        afterAnswer(e, response);
        return;
      }
      // Plan 018, I2 (M3, D6): no picker for a statement no run can bear on; the stance is recorded as it is.
      if (noPicker) {
        const e = record.append(uncitedDraft(posing, response, "cannot-show"));
        afterAnswer(e, response);
        return;
      }
      if (runChoices(record.entries()).length === 0 && notSeen === null) return;
      state.mode = "cite";
      state.citing = response;
      state.note = null;
      runSelect.value = "";
      secondSelect.value = "";
      citeCertainty?.clear();
      state.update();
      runSelect.focus();
    };
    agree.addEventListener("click", () => openCite("agree"));
    disagree.addEventListener("click", () => openCite("disagree"));
    runSelect.addEventListener("change", () => updateSecond(runChoices(record.entries())));
    secondSelect.addEventListener("change", updateUseLabel);
    useRun.addEventListener("click", () => {
      // Plan 016, unit L6c (b): the picks as references (a run as before, a saved item by its id).
      const refs = citationRefs([runSelect.value, secondRow.hidden ? "" : secondSelect.value], runChoices(record.entries()));
      if (refs === null || state.citing === null) {
        state.note = W.chooseRunFirst;
        state.update();
        runSelect.focus();
        return;
      }
      const response = state.citing;
      const answer = record.append(citedRefsDraft(posing, response, refs, citeCertainty?.value() ?? null));
      citeCertainty?.clear();
      afterAnswer(answer, response);
    });
    citeBack.addEventListener("click", () => {
      const was = state.citing;
      state.mode = "ask";
      state.citing = null;
      state.note = null;
      state.update();
      (was === "disagree" ? disagree : agree).focus();
    });
    wonder.addEventListener("click", () => {
      // Plan 031 unit H (H1): in the card flow a Wonder is written at once, with no prediction (see `inCardFlow`).
      if (inCardFlow(testOffer)) {
        const e = record.append(wonderNoPredictionDraft(posing));
        afterAnswer(e, "wonder");
        return;
      }
      state.mode = "wonder";
      state.citing = null;
      state.note = null;
      clearBlanks();
      state.update();
      blanks.if.focus();
    });
    save.addEventListener("click", () => {
      const sentence = predictionText({ if: blanks.if.value, then: blanks.then.value, will: blanks.will.value, because: blanks.because.value });
      if (sentence === null) {
        state.note = W.fillBlanksFirst;
        state.update();
        Object.values(blanks).find((i) => i.value.trim() === "")?.focus();
        return;
      }
      const answer = record.append(wonderDraft(posing, sentence, frameCertainty?.value() ?? null));
      clearBlanks();
      afterAnswer(answer, "wonder");
    });
    frameBack.addEventListener("click", () => {
      clearBlanks();
      state.mode = "ask";
      state.note = null;
      state.update();
      wonder.focus();
    });
    // Plan 012, G15: one click records it; nothing to cite, nothing to predict.
    opinion?.addEventListener("click", () => {
      const answer = record.append(opinionDraft(posing));
      afterAnswer(answer, "opinion");
    });
    close.addEventListener("click", remove);

    live = state;
    state.update();
  };

  const open = (posedSeq: number): boolean => {
    const posing = record.entries().find((e): e is StatementPosedEntry => e.seq === posedSeq && isPosing(e));
    if (!posing) return false;
    const row = findStatement(posing.statementId, table);
    if (!row || !posedWordsMatch(row, posing, signWordings)) return false;
    if (live?.posing.seq === posing.seq) return true;
    // The card wording (the table's words), whatever the sign showed (plan 012 G13c).
    show(posing, row.words, row.responses);
    return true;
  };

  // A run starting discards an unsaved prediction; a run ending can add a choice.
  // Plan 007, T6: a pick of a sibling's statement sign opens that statement's
  // card (and a sibling's posing appended after a pick of its sign, which the
  // family does not allow but a record could hold, opens it then).
  record.subscribe((e) => {
    if (e.kind === "sign-pick") {
      const posing = posingForPick(record.entries(), e);
      if (posing) open(posing.seq);
      return;
    }
    if (e.kind === "statement" && e.response === null && e.presenter === "sibling") {
      if (pickedSign(record.entries(), e)) open(e.seq);
      return;
    }
    // Plan 016, unit L6c (b): a saved item (or its removal), or an event of a companion's frame (a Lab span completed),
    // can change the choices: the card is redrawn only when they did.
    if (live && (e.kind === "saved" || e.kind === "unsaved" || (e.kind === "student-event" && e.frame !== undefined))) {
      if (choicesFor(record.entries(), live.posing.seq).map(choiceValue).join("\n") !== shownChoices) live.update();
      return;
    }
    if (!live || e.kind !== "student-event") return;
    if (e.name === "SimulationStarted") live.discardFrame();
    else if (e.name === "SimulationEnded") live.update();
    // Plan 020, unit PA4: a Restart, Reload or the top bar's reload can cut the run that raised the card (its entry in
    // the picker then reads "ended early"); redrawn only when the choices changed.
    else if (options.unfinishedRun !== undefined && choicesFor(record.entries(), live.posing.seq).map(choiceValue).join("\n") !== shownChoices) live.update();
  });

  // A reload brings back the latest posing on this page that has no answer yet.
  const restored = restorablePosing(record.entries(), table, signWordings);
  if (restored) {
    const row = findStatement(restored.statementId, table)!;
    show(restored, row.words, row.responses);
  }

  return {
    pose(id, supportSeq = null, responses) {
      const row = findStatement(id, table);
      if (!row) return null;
      const posing = record.append(posingDraft(row, supportSeq)) as StatementPosedEntry;
      show(posing, row.words, responses ?? row.responses);
      return { statementId: posing.statementId, posedSeq: posing.seq };
    },
    open,
    poseRevisit(id, view, supportSeq = null) {
      const row = findStatement(id, table);
      if (!row) return null;
      const posing = record.append(posingDraft(row, supportSeq)) as StatementPosedEntry;
      show(posing, row.words, row.responses, view);
      return { statementId: posing.statementId, posedSeq: posing.seq };
    },
    shown() {
      if (!live) return null;
      const choices = choicesFor(record.entries(), live.posing.seq);
      return {
        statementId: live.posing.statementId,
        posedSeq: live.posing.seq,
        words: live.root.querySelector(".statement-card-text")!.textContent ?? "",
        mode: live.mode,
        citing: live.citing,
        answered: answersTo(record.entries(), live.posing.seq).length > 0,
        noRun: choices.length === 0,
        runs: choices.flatMap((c) => (c.item === undefined && c.point === undefined ? [c.run] : [])),
        // Plan 016, unit L6c (b): only when the picker offers a saved item, so a card without one reads as before.
        ...(choices.some((c) => c.item !== undefined) ? { items: choices.flatMap((c) => (c.item !== undefined ? [c.item] : [])) } : {}),
        // Plan 020, unit PA4: only when the picker offers an unfinished run, so every other card reads as before.
        ...(choices.some((c) => c.point !== undefined) ? { points: choices.flatMap((c) => (c.point !== undefined ? [c.point.startedSeq] : [])) } : {}),
        note: live.note,
      };
    },
    close: remove,
    moveTo(next) {
      host = next;
      if (live) next.prepend(live.root);
    },
    offerTest(offer) {
      testOffer = offer;
      live?.update();
    },
  };
}

// Who poses a statement the engine chose (plan 007, T5 and T6): the page on its
// card, or, with the family on the page, a sibling on a sign. `pose` is true
// when the posing was made (the page) or set going (a sibling: the sign comes
// up through the dispatcher and the posing is appended once it is up).
export interface StatementPoser {
  readonly presenter: "activity" | "sibling";
  pose(statementId: string, supportSeq: number | null): boolean;
  // The card, for the debug handle and tests.
  readonly card: StatementCard;
  // Plan 018, unit FT2: the page's triad poser (only with triads=1 and a family), for the engine's triad rule
  // (features/engine.ts hands it to the engine as `ui.triads`).
  readonly triads?: TriadPoser;
  // The triads shown to this student so far (once per student), read from the record.
  triadsShown?(): ReadonlySet<string>;
  // Plan 030 WP: only with intro=1, the triad poser, and a curriculum with intro rows (wildfire's IW-6): the intro poser
  // (statement-family.ts createIntroTriadPoser over this card's triad options, with the curriculum's intro-only
  // statements added), whether a statement may be its target here, and a statement's node kind (for the support's
  // intent). The engine page's intro presenter (features/engine.ts mountEngineIntro) poses through it.
  readonly intro?: { readonly poser: IntroTriadPoser; targetOk(id: string): boolean; nodeKindOf(id: string): string | null };
}

// Plan 030 WP (the owner's round-9 answers: wildfire's five drafted intro-only statements approved): a curriculum's
// INTRO-ONLY statements (contracts INTRO_STATEMENTS, generated from intro-triads.json's own statement table) as rows the
// card and the intro poser can hold, as flood's FLOOD_INTRO_STATEMENT_ROWS (features/flood-statement.ts). In no ordinary
// table: only with intro=1 does the card's table hold them, and only an intro row poses them. A claim's responses.
export function introOnlyRowsOf(curriculumId: string): readonly { id: string; words: string; nodeId: null; nodeKind: "intro"; pages: readonly string[]; responses: readonly ("agree" | "disagree" | "wonder")[] }[] {
  return INTRO_STATEMENTS.filter((s) => s.curriculum === curriculumId).map((s) => ({ id: s.id, words: s.words, nodeId: null, nodeKind: "intro" as const, pages: [] as readonly string[], responses: ["agree", "disagree", "wonder"] as const }));
}

// The page's family, for posing (plan 007, T6): its siblings in slot order and
// the page's dispatcher. Absent without `family=`.
export interface StatementFamily {
  readonly siblings: readonly SiblingId[];
  readonly dispatch: FamilyDispatch;
}

// Plan 019, unit F2b: whether a simulation's facts member gives what the engine card's revisit reads: `runOpen` and
// seen-enough moments over a claims map (`seenEnough.moments`; wildfire's, sims/wildfire-model/facts, OD9 PROVISIONAL).
function isMomentFacts(f: unknown): f is WildfireFactsMember {
  const m = f as { runOpen?: unknown; seenEnough?: { moments?: unknown } } | null | undefined;
  return m != null && typeof m.runOpen === "function" && typeof m.seenEnough?.moments === "function";
}

// Mounted from main.ts with the thinking box (only with `engine=causal`).
// Without `family`, exactly T3's and T5's page card. With it, the engine's
// statements are posed by a sibling (features/statement-family.ts), and the
// debug handle gains `poseByFamily(id)`, which poses through the same path
// (the real dispatcher, source `rules`, the real sign action) with no
// support, as `pose(id)` poses on the card with none.
// Plan 010, C10: `search` (location.search) carries the certainty switch.
export function mountStatement(
  ctx: Pick<FeatureContext, "surface" | "debug"> & Partial<Pick<FeatureContext, "sim">>,
  record: EvidenceRecord,
  family?: StatementFamily,
  search: string = pageSearch(),
  // Plan 029, "Owner's answers (2026-12-11)", unit NB3: main.ts gives `savedWord` only while a demo user is only viewed
  // (StatementCardOptions.savedWord). Absent, exactly as before.
  viewing: { readonly savedWord?: string } = {},
): StatementPoser {
  // Plan 019, unit A4: the card through the one mount (statement-mount.ts), over the page's curriculum's statements
  // (wildfire's, the same table); a caller that gives no simulation (unit tests) gets wildfire's, the card's default.
  const table = (ctx.sim ? statementsFor(ctx.sim)?.table : undefined) ?? WILDFIRE_STATEMENTS;
  // Plan 019, unit F2: with ask=1 the evidence request's two choices and "Why?" (plan 018 I2), with revisit=1 bringing
  // a claim back (plan 018 I4), on the engine's card: OD8, flood's common rows (W1, W2, W3), statuses unchanged; OD7, the
  // interface asks, Hazbot does nothing new. They read the page's curriculum's claims map and wording, and wildfire's
  // facts (sims/wildfire-model/facts: the run tracker, and OD9's provisional seen-enough moments). Without either switch,
  // or with no curriculum claims map, the options are exactly as before.
  const curriculum = ctx.sim ? curriculumFor(ctx.sim) : null;
  const map = curriculum?.claims?.map ?? null;
  const ask = askOn(search) && map !== null;
  // Plan 019, unit F2b: the simulation's facts member (wildfire's, on its adapter), when it gives seen-enough moments
  // (`isMomentFacts`); without one, no revisit (no simulation without an engine mounts this card).
  const simFacts = ctx.sim ? resolveSim(ctx.sim)?.facts : undefined;
  const momentFacts = isMomentFacts(simFacts) ? simFacts : null;
  const revisitHere = revisitOn(search) && map !== null && momentFacts !== null;
  const wording = { wording: curriculum?.wording ?? null };
  // Plan 030 WP: with intro=1 on a curriculum with intro rows (wildfire's IW-6) and the triads (a family), the card's
  // table also holds the curriculum's intro-only statements, so a pick of an intro-only sign opens its card; such a
  // statement is read off ONE run (sims/wildfire-model/facts/intro-statements.ts), so its card offers the run picker, as
  // flood's (plan 030 BR). Otherwise the table and the picker are exactly as before.
  const introRows = introOn(search) && triadsOn(search) && family !== undefined && family.siblings.length > 0 && curriculum !== null && (curriculum.introTriads?.length ?? 0) > 0 ? introOnlyRowsOf(curriculum.id) : [];
  const isIntroOnly = (id: string): boolean => introRows.some((r) => r.id === id);
  const cardTable = introRows.length > 0 ? [...table, ...introRows] : table;
  const card = mountStatementCard(ctx.surface.thinking, record, cardTable, {
    certainty: certaintyOn(search),
    ...(ask ? { evidenceChoices: { search, bearsOnRuns: introRows.length > 0 ? (id: string) => isIntroOnly(id) || bearsOnRunsIn(map!)(id) : bearsOnRunsIn(map!) }, askWhy: { search }, ...wording } : {}),
    ...(revisitHere ? { revisit: { search }, ...wording } : {}),
    ...(viewing.savedWord !== undefined ? { savedWord: viewing.savedWord } : {}),
  });
  // Plan 018, unit FT2 (the owner, 2026-12-06, "yes retire it"): wildfire's single sibling sign is retired. With the
  // family on, the engine's statements go on this card unless a triad is posed; the one-sign poser exists only with
  // the test switch `signs=1` (statement-family.ts SIGNS_PARAM), as FS1's flood sign.
  const poser = family && family.siblings.length > 0 && signsOn(search) ? createFamilyPoser({ record, dispatch: family.dispatch, siblings: family.siblings }) : null;
  ctx.debug.statement = {
    // Plan 012, G15, for tests only: an optional second argument, a list of
    // STATEMENT_RESPONSES, offered on this posing's card in place of the row's
    // `responses` (so the opinion answer can be exercised while no authored
    // statement lists it). Nothing of it is recorded; anything else that is
    // not such a list poses nothing.
    pose: (id: unknown, responses?: unknown) => {
      if (typeof id !== "string") return null;
      if (responses === undefined) return card.pose(id);
      return Array.isArray(responses) && responses.every((r) => (STATEMENT_RESPONSES as readonly unknown[]).includes(r))
        ? card.pose(id, null, responses as StatementResponse[])
        : null;
    },
    card: () => JSON.parse(JSON.stringify(card.shown())) as CardView | null,
    ...(poser
      ? { poseByFamily: async (id: unknown): Promise<FamilyPosing | null> => (typeof id === "string" ? poser.pose(id, null) : null) }
      : {}),
  };
  // Plan 018, unit FT1 (docs/completion/018-FT1.md): with triads=1 and a family, the debug handle
  // window.__hazbot.triads poses a wildfire triad (contracts WILDFIRE_TRIADS) through the triad poser; each
  // statement must be in the table and of the page the record is on; a pick opens this card. Debug handle only until
  // FT2. Without triads=1 nothing of it exists.
  let triads: TriadPoser | undefined;
  let intro: StatementPoser["intro"] | undefined;
  if (triadsOn(search)) {
    if (!family || family.siblings.length === 0) {
      ctx.debug.triadsRefused = "triads=1 is refused: it needs a family on the page (family=)";
    } else {
      const whyNot = (id: string): string | null => {
        const row = WILDFIRE_STATEMENTS.find((r) => r.id === id);
        const page = currentPage(record.entries());
        if (!row) return `${id} is not an approved wildfire statement`;
        return page !== null && (row.pages as readonly string[]).includes(page) ? null : `${id} is not a statement of this page (${String(page)})`;
      };
      const base = {
        record,
        dispatch: family.dispatch,
        siblings: family.siblings,
        table: WILDFIRE_STATEMENTS,
        signWordings: WILDFIRE_SIGN_WORDINGS,
        runOpen,
        whyNot,
        // Plan 018 FT2 (the owner's answer 1 of 2026-12-06): a rival's card opens on this page through the triad
        // only; the statements' page lists are unchanged.
        rivalWhyNot: (id: string) => (WILDFIRE_STATEMENTS.some((r) => r.id === id) ? null : `${id} is not an approved wildfire statement`),
      };
      triads = createTriadPoser({ ...base, triads: WILDFIRE_TRIADS });
      ctx.debug.triads = triadsDebug(triads, WILDFIRE_TRIADS);
      // Plan 030 WP: the intro poser, only with intro=1 on a curriculum with intro rows (above): the same options, the
      // intro-only statements added to its table; an intro-only statement may be any sign or the target (it has no page
      // list: only its intro row, offered where the authoring check says, poses it), the poser's own run rule still
      // applies (nothing while a run is open). Without intro=1 nothing here exists.
      if (introRows.length > 0) {
        const introTable = [...WILDFIRE_STATEMENTS, ...introRows];
        const introBase = {
          ...base,
          table: introTable,
          whyNot: (id: string) => (isIntroOnly(id) ? null : whyNot(id)),
          rivalWhyNot: (id: string) => (introTable.some((r) => r.id === id) ? null : `${id} is not an approved wildfire statement or intro-only statement`),
          targetOnPage: (id: string) => isIntroOnly(id) || whyNot(id) === null,
        };
        intro = { poser: createIntroTriadPoser(introBase), targetOk: introBase.targetOnPage, nodeKindOf: (id) => introTable.find((r) => r.id === id)?.nodeKind ?? null };
      }
    }
  }
  // Plan 019, unit F2: bringing a claim back, behind revisit=1: the debug handle gains `revisit(id, runRef)`,
  // `revisitWhyNot(id, runRef)` and `revisits()` (the linked pairs), as flood's card has them (plan 018 I4). A revisit
  // is posed only through the handle: when the engine brings a claim back is the engine's policy, which F2 does not
  // change.
  if (revisitHere) {
    const rules: RevisitRules<WildfireSeenEnoughCondition, WildfireSeenEnoughHow> = {
      table,
      map: map!,
      runOpen: momentFacts!.runOpen,
      moments: (entries) => momentFacts!.seenEnough.moments(entries, map!),
    };
    const revisitWhyNot = (id: unknown, runRef: unknown): string | null => revisitProblem(record.entries(), id, runRef, currentPage(record.entries()), rules);
    Object.assign(ctx.debug.statement as object, {
      revisitWhyNot,
      revisit: (id: unknown, runRef: unknown) => {
        if (revisitWhyNot(id, runRef) !== null) return null;
        const shown = revisitViewOf(record.entries(), id as string, currentPage(record.entries())!, rules, wildfireRunChoices, wildfireRunLifecycle);
        return shown === null ? null : card.poseRevisit(id as string, shown);
      },
      revisits: () => JSON.parse(JSON.stringify(revisitsOf(record.entries(), rules))) as unknown,
    });
  }
  const withTriads = triads ? { triads, triadsShown: () => triadsShown(record.entries(), WILDFIRE_TRIADS), ...(intro ? { intro } : {}) } : {};
  if (!poser) return { presenter: "activity", pose: (id, supportSeq) => card.pose(id, supportSeq) !== null, card, ...withTriads };
  return {
    ...withTriads,
    presenter: "sibling",
    pose(id, supportSeq) {
      if (findStatement(id) === null) return false;
      void poser.pose(id, supportSeq).catch((e: unknown) => console.warn("a sibling could not pose a statement:", e));
      return true;
    },
    card,
  };
}

// Plan 020, unit CL1, "claims as cards" (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, "Owner: a
// saved claim becomes a card" and the follow-ups after it, the owner's answers on Q-A2 and Q-A3, and "Owner's direction on
// posing claims and Prove me wrong"; docs/completion/020-CL1.md). The owner, verbatim:
//  - "When saved, it should become a card and make way for a new claim to be created."
//  - "Yes -- edit in place. And I should be able to say "Still investigating" on a claim I don't have a run for yet and
//    have it turn into an "I think" statement -- claims should be "I claim" statements. When I'm investigating
//    something, it should be pinned at the top as an I think statement--literally with a visible pin as if on a cork
//    board, and tilted at a slight angle to indicate that it's in process."
//  - "There should be a Make this a Claim button as soon as evidence is attached, so it's a conscious act."
//  - "Only claims with at least one piece of evidence can be attached to the question"; students "can add sub-questions
//    as well as claims, and can optionally attach claims to sub-questions if they exist"; "only claims the student
//    attaches will show under the question"; "Past claims should be available in a collapsed expandable section".
//
// What it does, inside the notebook's "My claims" tab (the thinking region), only with notebook=1 (features/notebook.ts):
//  - The words box (features/words-box.ts, option `cards`) saves each statement as a card and clears; the cards are
//    listed under it, newest first. Each statement has its own id (`claim-<n>`); an edit in place is a new version.
//  - "I claim" cards can carry evidence (the run slot, and saved runs attached with the common attach control,
//    features/attach-control.ts, per statement) and, with question=1, be attached to the activity's central question or
//    to one of the student's sub-questions (needs evidence). "Still investigating" turns an "I claim" with no evidence
//    into "I think"; "I think" cards are pinned at the top of the tab (a drawn pin, a slight tilt). "Make this a Claim"
//    appears on an "I think" card as soon as it has evidence; only pressing it converts it.
//  - Attached claims are listed compactly under the central question (CQ1's `cq-attached` slot), only those attached.
//  - Statements and sub-questions from other activities sit in a collapsed "Past activities" section, read only.
//  - Plan 021, unit OX2 (OX-D3 best guess (a); docs/completion/021-OX2.md): each attachment to the question and each
//    sub-question belongs to the question in force at its seq (evidence/claims.ts `questionHistory`). The band and the
//    tab's sub-questions show only the question in force; every earlier question of this activity, with its claims and
//    sub-questions, sits in a collapsed "Earlier questions" section (row W-CQ-earlier; approved by the owner's round 2, plan 020 unit AP2), read only.
//  - Plan 021, unit OX6 (OX-D8 best guess (b); docs/completion/021-OX6.md): on the open page only (option `bringWord`),
//    each card in "Past activities" has "Bring here" (row W-CQ-bring-here, a draft): it appends version 1 of a new
//    statement on this page, "I think", with the past card's words, no evidence, and `from` naming the past card
//    (evidence/claims.ts `planBringHere`). The past card is unchanged and stays read only; once brought, it offers it no
//    more.
//
// Its words are rows W-CL-* (contracts CLAIM_CARD_WORDS): four approved (the owner's own), the rest drafts. All or
// nothing: while a row may not be shown, the cards are refused (`__hazbot.claimCardsRefused`) and the words box stays as
// the notebook left it. Without notebook=1 nothing here runs and the words box is exactly as before.
//
// The record (evidence/claims.ts): `thinking` entries with `claim` and `form`; `claim-attached` / `claim-detached`;
// `sub-question`. Debug: __hazbot.claims.
import { CLAIM_CARD_WORDS, NOTEBOOK_WORDS, type AttachmentStance, type EvidenceEntry, type EvidenceRef, type QuestionSetEntry, type ScaffoldWordRow } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import {
  QUESTION_TARGET,
  attachedTargets,
  attachedTo,
  canAttach,
  canBringHere,
  canMakeClaim,
  canStillInvestigate,
  activePinFrom,
  canDiscard,
  canRemove,
  cardWords,
  claimActivity,
  claimRemoved,
  isPinnedStatement,
  isWonderCard,
  pinStance,
  planDiscard,
  planPinStatement,
  planRemove,
  statementWords,
  claimEvidence,
  claimView,
  claimsOf,
  earlierQuestionOf,
  evidenceCount,
  planClaimAttach,
  planClaimDetach,
  planBareDetaches,
  planBringHere,
  planClaimEdit,
  planMakeClaim,
  planNewClaim,
  planStillInvestigating,
  planSubQuestion,
  planTestClaim,
  questionHistory,
  subQuestionsOf,
  type ClaimCard,
  type ClaimContent,
} from "../evidence/claims";
import { createAttachControl, itemTitle, type AttachControl, type TitleContext } from "./attach-control";
import { notebookOn, notebookWords } from "./notebook";
import { shownAs } from "./scaffold-words";
import { planAttach, pickable, runLabel, type BoxContent } from "./thinking";
import type { WordsBoxWords } from "./words-box";
// Plan 025, unit SB-D: the "Add to storyboard" button (only with the option `addToStoryboard`; docs/completion/025-SBD.md).
import { storyAddButton } from "../storyboard/add-button";
import type { DrawerItem } from "../storyboard/types";
// Plan 031 unit N: the stance words a pinned statement shows ("Agree", "Disagree": the statement card's own, approved).
import { STATEMENT_CARD_WORDS } from "./statement-words";
import { questionBoundAt, questionKey } from "../evidence/question";
// Plan 031 iteration 2 (I2-N2): the combined editor's reference and prompt are "Test this"'s words (W-CT-from, W-CT-prompt).
import { claimTestWords } from "./claim-test";

// ---- Words ----------------------------------------------------------------------------------------------------------

export const CLAIM_WORD_IDS = [
  "W-CL-claim",
  "W-CL-think",
  "W-CL-still",
  "W-CL-make-claim",
  "W-CL-edit",
  "W-CL-edit-save",
  "W-CL-edit-cancel",
  "W-CL-attach-question",
  "W-CL-attach-to",
  "W-CL-target-question",
  "W-CL-attach",
  "W-CL-need-evidence",
  "W-CL-on-question",
  "W-CL-on",
  "W-CL-detach",
  "W-CL-subq-add",
  "W-CL-subq-prompt",
  "W-CL-subq-save",
  "W-CL-evidence",
  "W-CL-past",
] as const;
export type ClaimWordId = (typeof CLAIM_WORD_IDS)[number];
export interface ClaimWord {
  readonly text: string;
  readonly draft: boolean;
}
export type ClaimWords = Readonly<Record<ClaimWordId, ClaimWord>>;

// The cards' words on a page with this search, or the stated reason they are refused (a row not shown here).
export function claimCardWords(search: string, rows: readonly ScaffoldWordRow[] = CLAIM_CARD_WORDS): { words: ClaimWords } | { refused: string } {
  const out: Partial<Record<ClaimWordId, ClaimWord>> = {};
  const hidden: string[] = [];
  for (const id of CLAIM_WORD_IDS) {
    const r = rows.find((x) => x.id === id);
    if (!r) throw new Error(`claim-cards: no wording row ${id}`);
    const as = shownAs(r, search);
    if (as === null || r.text === null) hidden.push(id);
    else out[id] = { text: r.text, draft: as === "draft" };
  }
  if (hidden.length > 0) return { refused: `claim cards are refused: their words (${hidden.join(", ")}) are proposed, not approved (shown only with drafts=1)` };
  return { words: out as ClaimWords };
}
const shown = (w: ClaimWord): string => (w.draft ? `${w.text} [draft]` : w.text);

// Plan 031 unit N (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, "Wording the owner gave"):
// the owner's own words for the tabs' claim section, statement cards and triads, rows of the notebook's table
// (NOTEBOOK_WORDS, W-NB-*), every one approved by being the owner's. Read like the W-CL rows; a row not shown here (never,
// while all are approved) falls back to no label: the control is then left out (`pinWords` gives null for it).
// Plan 031, unit G (G3): and "W-NB-pill-disagree" ("I disagree:", the owner's words, 2026-12-15).
export const PIN_WORD_IDS = ["W-NB-make-claim", "W-NB-make-another", "W-NB-view-claims", "W-NB-add-run", "W-NB-investigate", "W-NB-post", "W-NB-posted", "W-NB-pill-disagree", "W-NB-card-disagree", "W-NB-wonder", "W-NB-remove", "W-NB-pick-sign", "W-NB-add-subq", "W-NB-attach-subq"] as const;
export type PinWordId = (typeof PIN_WORD_IDS)[number];
export type PinWords = Readonly<Record<PinWordId, ClaimWord | null>>;
export function pinWords(search: string, rows: readonly ScaffoldWordRow[] = NOTEBOOK_WORDS): PinWords {
  const out: Partial<Record<PinWordId, ClaimWord | null>> = {};
  for (const id of PIN_WORD_IDS) {
    const r = rows.find((x) => x.id === id);
    const as = r ? shownAs(r, search) : null;
    out[id] = r && as !== null && r.text !== null ? { text: r.text, draft: as === "draft" } : null;
  }
  return out as PinWords;
}
export const pinWordText = (w: ClaimWord | null): string => (w === null ? "" : shown(w));

// Whether the cards are on: notebook=1, the notebook's own words shown, and every card word shown. The reason when
// refused (null when notebook=1 is not on at all: nothing is said then).
export function claimCardsState(search: string, rows?: readonly ScaffoldWordRow[]): { words: ClaimWords } | { refused: string | null } {
  if (!notebookOn(search) || "refused" in notebookWords(search)) return { refused: null };
  return claimCardWords(search, rows);
}

// ---- Pure: what the tab shows -----------------------------------------------------------------------------------------

export interface TabModel {
  // The current activity's statements in the think form (pinned at the top), newest first.
  readonly pinned: readonly ClaimCard[];
  // The current activity's statements in the claim form, newest first.
  readonly claims: readonly ClaimCard[];
  // Statements of other activities (the collapsed "Past activities"), newest first.
  readonly past: readonly ClaimCard[];
  // Plan 031 iteration 2 (I2-N3): this activity's discarded statements (a garbage can, "Dismiss" or "Remove"), newest
  // first, listed read only under "Discarded" at the bottom of "My Posted Claims".
  readonly discarded: readonly ClaimCard[];
}

// Which statements the tab shows where: the current activity's (its page's activity, by `activityOf`), split by form;
// every other activity's in the past section.
export function tabModel(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string): TabModel {
  const here = activityOf(page);
  // Plan 031 unit N: a removed statement ("Remove" on an "I wonder" card) is shown nowhere.
  const every = claimsOf(entries).reverse();
  const all = every.filter((c) => !claimRemoved(c));
  const current = all.filter((c) => claimActivity(c, activityOf) === here);
  return {
    discarded: every.filter((c) => claimRemoved(c) && claimActivity(c, activityOf) === here),
    pinned: current.filter((c) => c.form === "think"),
    claims: current.filter((c) => c.form === "claim"),
    past: all.filter((c) => claimActivity(c, activityOf) !== here),
  };
}

// The statements shown under the central question on this page: those attached to it now, of this page's activity,
// belonging to the question in force (plan 021, unit OX2: evidence/claims.ts `questionHistory`).
// Plan 031 unit N (N6, "post it at the top by default"; named edit): newest first, so a claim just posted is the first
// under the question. Was: in attach order.
export function underQuestion(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string): ClaimCard[] {
  const by = new Map(claimsOf(entries).map((c) => [c.claim, c]));
  return questionHistory(entries, page, activityOf)
    .underQuestion.map((id) => by.get(id))
    .filter((c): c is ClaimCard => c !== undefined)
    .reverse();
}

// ---- DOM -------------------------------------------------------------------------------------------------------------

export interface ClaimCardsOptions {
  readonly record: EvidenceRecord;
  readonly page: string;
  readonly search: string;
  // The thinking region (the "My claims" tab's contents) and the words box's own element in it.
  readonly region: HTMLElement;
  readonly box: HTMLElement;
  readonly words: ClaimWords;
  // The words box's own words (its run slot's label and empty choice are reused by a card's edit, the same control).
  readonly boxWords: WordsBoxWords;
  readonly runChoices: (entries: readonly EvidenceEntry[]) => readonly { readonly run: number; readonly label: string; readonly description: string }[];
  // A page's activity (the curriculum's question pages map), or the page itself where it names none.
  readonly activityOf: (page: string) => string;
  // Whether the central question is on this page (question=1 and the page shows one): attaching and sub-questions.
  readonly question: boolean;
  // The attach control's titles, or null without attach=1 (cards then carry only their run slot as evidence).
  readonly attach: { readonly titles: TitleContext } | null;
  // Plan 021, unit OX2: the words a question-set entry stands for (the student's, or the curriculum's approved question),
  // and the "Earlier questions" summary's words (row W-CQ-earlier; null where it may not be shown: the section is then
  // not shown, and the record and status are unchanged). Both optional: without them no earlier question is shown.
  readonly questionText?: (q: QuestionSetEntry) => string | null;
  readonly earlierWord?: ClaimWord | null;
  // Plan 021, unit OX6: the "Bring here" words on a past card (row W-CQ-bring-here, a draft), given only on the open
  // page; null or absent elsewhere, and where the row may not be shown: past cards are then exactly as before.
  readonly bringWord?: ClaimWord | null;
  readonly debug?: Record<string, unknown>;
  // Plan 025, unit SB-D (SB-D7): with it, each card (this activity's and past activities') has an "Add to storyboard"
  // button that calls it with the statement's id (`claim-<n>`); without it (no storyboard=1) there is no button and the
  // cards are byte-identical.
  readonly addToStoryboard?: (item: DrawerItem) => void;
  // Plan 030, Part C, unit C-U2: the statements "Test this" may take up on this page (evidence/claims.ts testFromIdsOf over
  // the curriculum's K2 statements). Absent: TEST_FROM_IDS, as before.
  readonly testFromIds?: ReadonlySet<string>;
  // Plan 020, unit WF3 (docs/completion/020-WF3.md): false leaves the run slot out of a card's edit (wildfire's words box
  // has none, plan 005 amendment 72), and an edit keeps the run its latest version cites (none there). Absent or true:
  // exactly as before.
  readonly runSlot?: boolean;
  // Plan 031 unit N: the owner's plan-031 words (`pinWords`); absent: read from NOTEBOOK_WORDS for `search`.
  readonly pins?: PinWords;
  // Plan 031 unit N (N2): the central question of a page's activity (its key and words), for My Questions; absent or
  // null for a page with none (the curriculum names none there, or no question member).
  readonly activityQuestion?: (page: string) => { readonly key: string; readonly text: string } | null;
}

// Plan 021, unit OX9 ("Test this"; docs/completion/021-OX9.md): the words of the new "I think" card "Test this" opens
// (rows W-CT-*, all or nothing: features/claim-test.ts).
export type ClaimTestWordId = "W-CT-test" | "W-CT-prompt" | "W-CT-from" | "W-CT-save" | "W-CT-cancel";
export type ClaimTestWords = Readonly<Record<ClaimTestWordId, ClaimWord>>;
// The answered statement taken up: its id (recorded as `from`) and its words as its card showed them (displayed beside
// the box, never recorded).
export interface TestFrom {
  readonly statementId: string;
  readonly words: string;
}

export interface ClaimCards {
  // The words box's Save: a new statement; true when one was appended.
  save(c: ClaimContent): boolean;
  // Plan 021, unit OX9: opens the new "I think" card for `from` at the top of the pinned strip (an empty box, focused,
  // the statement's words read only above it), replacing one already open for another statement; nothing is written
  // until its Save. False (nothing opened) for a blank id.
  test(from: TestFrom, words: ClaimTestWords): boolean;
  // Plan 021, unit OX9: the statement id of the new "I think" card open now, or null.
  // Plan 031 iteration 2 (I2-N2): no such card is opened any more; always null.
  testing(): string | null;
  // Plan 031 iteration 2 (I2-N1): "Dismiss" on the statement card: the card pinned from that statement is discarded.
  dismiss(statementId: string): boolean;
  // Plan 031 iteration 3 (I3-N2): the saved items the answered card's "Attach a run" offers (newest first, as the attach
  // control's picker lists them, by the same titles); empty without the attach control.
  savedChoices(): readonly { readonly value: string; readonly label: string }[];
  // Plan 031 iteration 3 (I3-N2): "Attach" on the answered card: the statement is pinned (as "Test this claim") and the
  // saved item is attached to the pin (one `attachment` entry, op attach; stance "against" for a Disagree, else
  // "supports"). False (nothing written) when the item cannot be attached.
  // Plan 031 unit H (H1): `stance`, when given, is the one the student chose in the card's second pulldown
  // (features/run-chooser.ts); absent, as iteration 3 (from the answer).
  attachRun(statementId: string, item: string, stance?: AttachmentStance): boolean;
  // CQ1's question band: its `cq-attached` slot lists the claims attached to the question.
  bindQuestion(band: HTMLElement): void;
  refresh(): void;
  status(): ClaimCardsStatus;
}

export interface ClaimCardsStatus {
  readonly pinned: readonly string[];
  readonly claims: readonly string[];
  readonly past: readonly string[];
  readonly underQuestion: readonly string[];
  readonly subQuestions: readonly { readonly id: string; readonly text: string; readonly claims: readonly string[] }[];
  // Plan 021, unit OX2: the earlier questions of this activity, in the order first set, each with its claims and
  // sub-questions (`text`: the question's words, or null when the curriculum names none).
  readonly earlierQuestions: readonly EarlierQuestionStatus[];
  // `from` only on a statement brought from a past one (plan 021, unit OX6), so every other card reads as before.
  readonly cards: readonly { readonly claim: string; readonly form: string; readonly text: string; readonly runs: readonly number[]; readonly items: readonly string[]; readonly targets: readonly string[]; readonly from?: string }[];
  // Plan 031 unit N: which section of My Claims is open ("pins": the pinned claims; "make": the claim-making section;
  // "make" also when nothing is pinned), the "I wonder" cards, and the questions My Questions lists.
  readonly section: "pins" | "make";
  readonly wonder: readonly string[];
  // Plan 031 iteration 2: this activity's discarded statements.
  readonly discarded: readonly string[];
  readonly questions: readonly { readonly kind: "central" | "sub"; readonly key: string; readonly text: string }[];
}

export interface EarlierQuestionStatus {
  readonly source: string;
  readonly text: string | null;
  readonly claims: readonly string[];
  readonly subQuestions: readonly { readonly id: string; readonly text: string; readonly claims: readonly string[] }[];
}

export const CLAIM_CARDS_STYLE_ID = "claim-cards-style";
// Plan 031 iteration 2 (I2-N3): the garbage can (drawn, no glyph or word).
// Plan 031 iteration 3 (I3-N5): the pencil (drawn, no glyph or word).
const PENCIL_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M10.8 2.7l2.5 2.5-7.6 7.6-3.1.6.6-3.1zM9.4 4.1l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TRASH_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// Plan 020, unit CC1: the pinned strip's floor (the pin, "I think" and about two lines of the first card show).
export const PINNED_MIN_PX = 72;
// The strip's max height: the room the tab has above the words box's bottom once the strip is taken out (all in the
// tab's content pixels: `boxBottom` is the box's bottom measured from the top of the tab's content, with the strip at
// `pinnedHeight`), floored at PINNED_MIN_PX.
export function pinnedMaxHeight(m: { readonly regionHeight: number; readonly boxBottom: number; readonly pinnedHeight: number }): number {
  return Math.max(PINNED_MIN_PX, Math.floor(m.regionHeight - (m.boxBottom - m.pinnedHeight)));
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};
// Plan 031 unit N: the first button inside `root` that is shown (neither it nor a parent up to `root` hidden), for focus.
const firstShownButton = (root: HTMLElement): HTMLElement | null =>
  [...root.querySelectorAll<HTMLElement>("button")].find((b) => {
    for (let n: HTMLElement | null = b; n && n !== root; n = n.parentElement) if (n.hidden) return false;
    return true;
  }) ?? null;
const markDraft = (node: HTMLElement, w: ClaimWord): void => {
  if (w.draft) node.dataset.wording = "draft";
};
const button = (testid: string, w: ClaimWord, cls = "claim-button"): HTMLButtonElement => {
  const b = el("button", { type: "button", class: cls, "data-testid": testid }, shown(w));
  markDraft(b, w);
  return b;
};

interface CardView {
  readonly li: HTMLLIElement;
  update(entries: readonly EvidenceEntry[]): void;
}

export function mountClaimCards(o: ClaimCardsOptions): ClaimCards {
  const { record, words: W } = o;
  injectStyle();
  const subqOn = o.question;

  const P = o.pins ?? pinWords(o.search);
  // Plan 031 iteration 2 (I2-N2): the combined editor's words (W-CT-from, W-CT-prompt), or null where not shown here.
  const twGot = claimTestWords(o.search);
  const TW: ClaimTestWords | null = "words" in twGot ? twGot.words : null;
  const pinned = el("ul", { id: "claim-pinned", class: "claim-pinned", "data-testid": "claim-pinned" });
  const list = el("ul", { id: "claim-list", class: "claim-list", "data-testid": "claim-list" });
  const subqs = el("section", { class: "claim-subqs", "data-testid": "claim-subqs" });
  // Plan 031 unit N (N3, N4; docs/completion/031-N.md): My Claims is one section with two views, never both open: the
  // pinned claims (the claims under investigation) with the claim-making section collapsed to the link "Make another
  // claim" at the bottom; or the claim-making section open with the pinned claims collapsed to the link "View my claims"
  // at the top. With nothing pinned the claim-making section is open and neither link shows. The posted claims are a
  // third accordion at the bottom, "My Posted Claims" (collapsed until opened). Each link is a button with aria-expanded.
  const boxId = o.box.id || "claim-compose";
  if (!o.box.id) o.box.id = boxId;
  const viewPins = el("button", { type: "button", class: "claim-quiet claim-accordion", "data-testid": "claim-view-claims", "aria-expanded": "false", "aria-controls": "claim-pinned" }, pinWordText(P["W-NB-view-claims"]));
  const makeAnother = el("button", { type: "button", class: "claim-quiet claim-accordion", "data-testid": "claim-make-another", "aria-expanded": "false", "aria-controls": boxId }, pinWordText(P["W-NB-make-another"]));
  const postedToggle = el("button", { type: "button", class: "claim-accordion claim-posted-toggle", "data-testid": "claim-posted-toggle", "aria-expanded": "false", "aria-controls": "claim-list claim-discarded" }, pinWordText(P["W-NB-posted"]));
  // Plan 031 iteration 2 (I2-N3): "Discarded", the portion at the bottom of "My Posted Claims" (the owner's word).
  const discardedSection = el("section", { id: "claim-discarded", class: "claim-discarded", "data-testid": "claim-discarded" });
  const discardedWord = NOTEBOOK_WORDS.find((r) => r.id === "W-NB-discarded");
  discardedSection.append(el("p", { class: "claim-discarded-heading", "data-testid": "claim-discarded-heading" }, discardedWord?.text ?? ""));
  const discardedList = el("ul", { class: "claim-past-list", "data-testid": "claim-discarded-list" });
  discardedSection.append(discardedList);
  discardedSection.hidden = true;
  // Plan 031 unit N (N2): My Questions' list (moved into the notebook's first tab by features/notebook.ts); the
  // sub-questions' control and list (plan 020 CL1's `claim-subqs`) go with it.
  const questions = el("section", { class: "claim-questions", "data-testid": "claim-questions" });
  const questionList = el("ul", { class: "claim-question-list", "data-testid": "claim-question-list" });
  questions.append(questionList, subqs);
  let composing = false;
  let postedOpen = false;
  const past = el("details", { class: "claim-past", "data-testid": "claim-past" });
  const pastSummary = el("summary", { "data-testid": "claim-past-summary" }, shown(W["W-CL-past"]));
  markDraft(pastSummary, W["W-CL-past"]);
  const pastList = el("ul", { class: "claim-past-list", "data-testid": "claim-past-list" });
  past.append(pastSummary, pastList);
  // Plan 021, unit OX2: the earlier questions, collapsed, read only (only with their summary's words shown here).
  const earlier = el("details", { class: "claim-past claim-earlier", "data-testid": "claim-earlier" });
  const earlierWord = o.earlierWord ?? null;
  const earlierSummary = el("summary", { "data-testid": "claim-earlier-summary" }, earlierWord ? shown(earlierWord) : "");
  if (earlierWord) markDraft(earlierSummary, earlierWord);
  const earlierList = el("ul", { class: "claim-past-list", "data-testid": "claim-earlier-list" });
  earlier.append(earlierSummary, earlierList);
  earlier.hidden = true;
  const bringWord = o.bringWord ?? null;
  o.region.insertBefore(viewPins, o.box);
  o.region.insertBefore(pinned, o.box);
  o.region.insertBefore(makeAnother, o.box);
  o.box.after(postedToggle, list, discardedSection, earlier, past, questions);
  // The accordions' presses. Focus goes where the student's eye goes: into the section just opened.
  makeAnother.addEventListener("click", () => {
    composing = true;
    // The box's last status ("Saved.") belongs to the claim already pinned (seen in the smoke picture wildfire-04).
    const st = o.box.querySelector<HTMLElement>('[role="status"]');
    if (st) st.textContent = "";
    refresh();
    o.box.querySelector<HTMLElement>("textarea")?.focus();
  });
  viewPins.addEventListener("click", () => {
    composing = false;
    refresh();
    (firstShownButton(pinned) ?? makeAnother).focus();
  });
  postedToggle.addEventListener("click", () => {
    postedOpen = !postedOpen;
    refresh();
  });

  // Sub-questions: the add control and the list, only with the central question on this page.
  if (subqOn) {
    // Plan 031 iteration 3 (I3-N6; the owner: "the link should be a button and it should read Add a sub-question"):
    // row W-NB-add-subq, a plain button. Was the quiet link "Sub-question" (W-CL-subq-add).
    const add = button("claim-subq-add", P["W-NB-add-subq"] ?? W["W-CL-subq-add"], "claim-button");
    const form = el("form", { class: "claim-subq-form", "data-testid": "claim-subq-form" });
    const input = el("input", { type: "text", class: "claim-subq-input", "data-testid": "claim-subq-input", maxlength: "200", autocomplete: "off", placeholder: shown(W["W-CL-subq-prompt"]), "aria-label": W["W-CL-subq-prompt"].text });
    const save = el("button", { type: "submit", class: "claim-button", "data-testid": "claim-subq-save" }, shown(W["W-CL-subq-save"]));
    markDraft(save, W["W-CL-subq-save"]);
    form.append(input, save);
    form.hidden = true;
    add.setAttribute("aria-expanded", "false");
    add.addEventListener("click", () => {
      form.hidden = !form.hidden;
      add.setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) input.focus();
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const d = planSubQuestion(record.entries(), input.value);
      if (!d) return;
      record.append(d);
      input.value = "";
      form.hidden = true;
      add.setAttribute("aria-expanded", "false");
      add.focus();
    });
    // Plan 031 iteration 2 (I2-N4 d): the sub-questions are listed once, under their question in My Questions (with the
    // storyboard button); the control stays here. Was: also listed here, under the control.
    subqs.append(add, form);
  } else subqs.hidden = true;

  const here = o.activityOf(o.page);
  // Plan 025, unit SB-D: "Add to storyboard" on a card, only with the option.
  const addStory = (li: HTMLLIElement, claim: string): void => {
    if (!o.addToStoryboard) return;
    li.dataset.storyAdd = "true";
    li.append(storyAddButton({ kind: "claim", ref: claim }, o.addToStoryboard));
  };
  // Plan 021, unit OX2: this activity's sub-questions of the question in force.
  const currentSubqs = (entries: readonly EvidenceEntry[]) => questionHistory(entries, o.page, o.activityOf).subQuestions;
  const questionWords = (q: QuestionSetEntry): string | null => (o.questionText ? o.questionText(q) : null);
  // A claim attached to an earlier question is marked "On: <that question>" (the approved W-CL-on and the question's own
  // words); one attached to the question in force, "On the question", as before.
  const targetName = (entries: readonly EvidenceEntry[], claim: string, target: string): string => {
    if (target !== QUESTION_TARGET) return `${shown(W["W-CL-on"])} ${subQuestionsOf(entries).find((s) => s.subQuestion === target)?.text ?? target}`;
    const q = earlierQuestionOf(entries, o.page, claim);
    const words = q ? questionWords(q) : null;
    return words === null ? shown(W["W-CL-on-question"]) : `${shown(W["W-CL-on"])} ${words}`;
  };
  const chipsOf = (entries: readonly EvidenceEntry[], claim: string): HTMLElement => {
    const ev = claimEvidence(entries, claim);
    const ul = el("ul", { class: "claim-chips", "data-testid": "claim-chips", "aria-label": W["W-CL-evidence"].text });
    // The run slot's run by the label the run choices give it (plan 020 PA4: its started number, "Run n").
    const choices = ev.runs.length > 0 ? o.runChoices(entries) : [];
    for (const r of ev.runs) ul.append(el("li", { class: "claim-chip", "data-testid": "claim-chip", "data-run": String(r) }, choices.find((c) => c.run === r)?.label ?? runLabel(r)));
    for (const i of ev.items) {
      const t = o.attach ? itemTitle(entries, i.item, o.attach.titles) : i.item;
      ul.append(el("li", { class: "claim-chip", "data-testid": "claim-chip", "data-item": i.item, "data-stance": i.stance, title: t }, t));
    }
    ul.hidden = ev.runs.length + ev.items.length === 0;
    return ul;
  };

  // A card of the current activity: its words, form, evidence, marks and controls, updated in place.
  const makeCard = (claim: string): CardView => {
    const li = el("li", { class: "claim-card", "data-testid": "claim-card", "data-claim": claim });
    const pin = el("span", { class: "claim-pin", "aria-hidden": "true" });
    const form = el("p", { class: "claim-form", "data-testid": "claim-form" });
    const text = el("p", { class: "claim-text", "data-testid": "claim-text" });
    const chipsSlot = el("div", { class: "claim-chips-slot" });
    const marks = el("ul", { class: "claim-marks", "data-testid": "claim-marks" });
    const actions = el("div", { class: "claim-actions" });
    // Plan 031 iteration 3 (I3-N5; the owner: "Edit links on claims should be a pencil icon and located to the left of
    // the storyboard icon button"): a drawn pencil, named "Edit" (W-CL-edit, approved), at the card's top right, left
    // of the storyboard button; hidden while the editor is open. Was the quiet link "Edit" among the actions.
    const edit = el("button", { type: "button", class: "claim-edit-icon", "data-testid": "claim-edit", "aria-label": shown(W["W-CL-edit"]), title: shown(W["W-CL-edit"]) });
    edit.innerHTML = PENCIL_SVG;
    const still = button("claim-still", W["W-CL-still"]);
    // Plan 031 unit N (N6): "Post My Claim" in place of "Make this a Claim" (the same control and test id).
    const make = button("claim-make", P["W-NB-post"] ?? W["W-CL-make-claim"], "claim-button claim-primary");
    make.dataset.anchor = "claim:post"; // plan 031 iteration 3 (I3-N9): the first-time flow's anchor
    // Plan 031 unit N (N7): a pinned statement's stance ("Agree", "Disagree", the statement card's words).
    const stance = el("span", { class: "claim-stance", "data-testid": "claim-stance" });
    // Plan 031 unit N (N7): "Remove" on an "I wonder" card. Plan 031 iteration 2 (I2-N5; the owner: "The "Add a run that
    // shows it" link and Attach Saved Runs button are redundant ... let's remove it"): the link is gone; "Attach saved
    // runs" (the card's attach control) is the one way to add a run.
    const remove = el("button", { type: "button", class: "claim-quiet claim-remove", "data-testid": "claim-remove" }, pinWordText(P["W-NB-remove"]));
    // Plan 031 iteration 2 (I2-N3): the garbage can, lower right of a pinned claim: discards it (to "Discarded"). An icon;
    // its accessible name "Discard" is NOT approved wording (row N2-discard-name).
    const discard = el("button", { type: "button", class: "claim-discard", "data-testid": "claim-discard", "aria-label": "Discard", title: "Discard" });
    discard.innerHTML = TRASH_SVG;
    // Plan 031 iteration 2 (I2-N2): the combined editor's reference: the card's words, read only (a pinned statement).
    const fromRef = el("div", { class: "claim-test-from claim-edit-from", "data-testid": "claim-edit-from" });
    const fromLabel = el("p", { class: "claim-test-from-label" }, TW ? shown(TW["W-CT-from"]) : "");
    const fromWords = el("p", { class: "claim-test-from-words", "data-testid": "claim-edit-from-words" });
    fromRef.append(fromLabel, fromWords);
    fromRef.hidden = true;
    const attachRow = el("div", { class: "claim-attach-row", "data-testid": "claim-attach-row" });
    const attachQ = button("claim-attach-question", W["W-CL-attach-question"]);
    // Plan 031 iteration 3 (I3-N4): "Attach to subquestion" (W-NB-attach-subq), above its pulldown. Was "Attach to".
    const targetLabel = el("label", { class: "claim-attach-label" }, P["W-NB-attach-subq"] ? shown(P["W-NB-attach-subq"]) : shown(W["W-CL-attach-to"]));
    const target = el("select", { class: "claim-attach-target", "data-testid": "claim-attach-target" });
    targetLabel.append(target);
    const attachBtn = button("claim-attach", W["W-CL-attach"]);
    const need = el("span", { class: "claim-need", "data-testid": "claim-need" }, shown(W["W-CL-need-evidence"]));
    attachRow.append(attachQ, targetLabel, attachBtn, need);
    actions.append(make, still, remove);

    // The edit in place: the words and the run slot, Save and Cancel.
    const editForm = el("div", { class: "claim-edit", "data-testid": "claim-edit-form" });
    const editText = el("textarea", { rows: "3", class: "claim-edit-text", "data-testid": "claim-edit-text", "aria-label": shown(W["W-CL-edit"]) });
    const runId = `${claim}-edit-run`;
    const runLabelEl = el("label", { for: runId }, o.boxWords.runSlot);
    const editRun = el("select", { id: runId, class: "claim-edit-run", "data-testid": "claim-edit-run" });
    const editSave = button("claim-edit-save", W["W-CL-edit-save"]);
    const editCancel = button("claim-edit-cancel", W["W-CL-edit-cancel"], "claim-quiet");
    const editRow = el("div", { class: "claim-actions" });
    editRow.append(editSave, editCancel);
    const runSlot = o.runSlot !== false;
    if (runSlot) editForm.append(fromRef, editText, runLabelEl, editRun, editRow);
    else editForm.append(fromRef, editText, editRow);
    editForm.hidden = true;

    const editRunValue = (): number | null => {
      if (!runSlot) {
        const ref = latestOf(record.entries())?.latest.evidence.find((x) => x.kind === "run");
        return ref && ref.kind === "run" ? ref.run : null;
      }
      const n = Number(editRun.value);
      return editRun.value !== "" && Number.isInteger(n) ? n : null;
    };
    // Plan 031 iteration 2: with no run slot an edit keeps every evidence ref the latest version cites (was: its first
    // run only).
    const editContent = (): ClaimContent => {
      if (!runSlot) return { text: editText.value, evidence: ((latestOf(record.entries())?.latest.evidence ?? []) as EvidenceRef[]).map((e) => ({ ...e })) };
      const run = editRunValue();
      return { text: editText.value, evidence: run === null ? [] : [{ kind: "run", run }] };
    };
    const latestOf = (entries: readonly EvidenceEntry[]): ClaimCard | undefined => claimsOf(entries).find((c) => c.claim === claim);
    const onScreen = (): BoxContent => {
      const entries = record.entries();
      const c = latestOf(entries);
      if (!editForm.hidden) {
        const run = editRunValue();
        return { text: editText.value, because: "", frame: null, evidence: run === null ? [] : [{ kind: "run", run }] };
      }
      return { text: c?.latest.text ?? "", because: "", frame: null, evidence: (c?.latest.evidence ?? []) as EvidenceRef[] };
    };
    // Plan 031 iteration 2 (I2-N2, one editor): while the words are being edited the attach control still attaches to the
    // version on the card (so runs can be added in the same editor); saving changed words with attachments asks the
    // amendment-76 question as before. Was: attaching waited until the edit was saved.
    const onScreenSaved = (): BoxContent => {
      const c = latestOf(record.entries());
      return { text: c?.latest.text ?? "", because: "", frame: null, evidence: (c?.latest.evidence ?? []) as EvidenceRef[] };
    };
    const control: AttachControl | null = o.attach
      ? createAttachControl({ name: claim, record, view: () => claimView(record.entries(), claim), onScreen: runSlot ? onScreen : onScreenSaved, titles: o.attach.titles, focusFallback: () => [edit], anchors: true })
      : null;

    const fillRuns = (entries: readonly EvidenceEntry[], chosen: number | null): void => {
      const options = [el("option", { value: "" }, o.boxWords.noRun)];
      for (const c of o.runChoices(entries)) options.push(el("option", { value: String(c.run) }, c.description === "" ? c.label : `${c.label}: ${c.description}`));
      if (chosen !== null && !options.some((x) => x.value === String(chosen))) options.push(el("option", { value: String(chosen) }, runLabel(chosen)));
      editRun.replaceChildren(...options);
      editRun.value = chosen === null ? "" : String(chosen);
    };
    const closeEdit = (): void => {
      edit.hidden = false;
      editForm.hidden = true;
      text.hidden = false;
      actions.hidden = false;
      control?.holdSave(false);
      control?.refresh();
    };
    const saveEdit = (): void => {
      const draft = planClaimEdit(record.entries(), claim, editContent());
      // Amendment 76, as the words box: a new version while the statement has attachments waits for the answer.
      if (control?.holdSave(draft !== null)) return;
      if (draft) record.append(draft);
      closeEdit();
      edit.focus();
    };
    edit.addEventListener("click", () => {
      const c = latestOf(record.entries());
      if (!c) return;
      // Plan 031 iteration 2 (I2-N2): ONE editor for a pinned statement: the card's words read only ("The card said:"),
      // the box for the student's own words ("Put this idea in your own words"), and the card's "Attach saved runs" open.
      const pinnedSt = isPinnedStatement(c);
      fromRef.hidden = !pinnedSt || TW === null;
      fromWords.textContent = pinnedSt ? (statementWords(record.entries(), c.first.from!) ?? "") : "";
      editText.placeholder = TW && (pinnedSt || c.form === "think") ? shown(TW["W-CT-prompt"]) : "";
      if (control && control.group.hasAttribute("data-collapsed")) control.group.querySelector<HTMLButtonElement>(`[data-testid="${claim}-attach-open"]`)?.click();
      editText.value = c.latest.text;
      const ref = c.latest.evidence.find((x) => x.kind === "run");
      fillRuns(record.entries(), ref && ref.kind === "run" ? ref.run : null);
      editForm.hidden = false;
      edit.hidden = true;
      text.hidden = true;
      actions.hidden = true;
      editText.focus();
    });
    editSave.addEventListener("click", saveEdit);
    editCancel.addEventListener("click", () => {
      closeEdit();
      edit.focus();
    });
    control?.onAnswer(
      () => {
        const draft = planClaimEdit(record.entries(), claim, editContent());
        if (!draft) return null;
        return record.append(draft).seq;
      },
      () => {
        closeEdit();
        edit.focus();
      },
    );
    if (control) {
      const onEdit = (): void => control.refresh();
      editForm.addEventListener("input", onEdit);
      editForm.addEventListener("change", onEdit);
    }
    still.addEventListener("click", () => {
      const d = planStillInvestigating(record.entries(), claim);
      if (d) record.append(d);
    });
    // Plan 031 unit N (N6): "Post My Claim" makes the claim (the "I claim" form, plan 020's "Make this a Claim"), attaches
    // it to the page's central question when the page shows one, and hands it to the storyboard's drawer. The posted claim
    // leaves the pinned stack for "My Posted Claims" (opened, so it is seen).
    make.addEventListener("click", () => {
      const d = planMakeClaim(record.entries(), claim);
      if (!d) return;
      record.append(d);
      if (o.question) {
        const a = planClaimAttach(record.entries(), claim, QUESTION_TARGET);
        if (a) record.append(a);
      }
      o.addToStoryboard?.({ kind: "claim", ref: claim });
      postedOpen = true;
      refresh();
      (firstShownButton(pinned) ?? (makeAnother.hidden ? postedToggle : makeAnother)).focus();
    });
    discard.addEventListener("click", () => {
      const d = planDiscard(record.entries(), claim);
      if (!d) return;
      record.append(d);
      refresh();
      (firstShownButton(pinned) ?? (makeAnother.hidden ? o.box.querySelector<HTMLElement>("textarea") : makeAnother))?.focus();
    });
    remove.addEventListener("click", () => {
      const d = planRemove(record.entries(), claim);
      if (!d) return;
      record.append(d);
      refresh();
      (firstShownButton(pinned) ?? o.box.querySelector<HTMLElement>("textarea"))?.focus();
    });
    attachQ.addEventListener("click", () => {
      const d = planClaimAttach(record.entries(), claim, QUESTION_TARGET);
      if (d) record.append(d);
    });
    attachBtn.addEventListener("click", () => {
      const d = planClaimAttach(record.entries(), claim, target.value);
      if (d) record.append(d);
    });
    target.addEventListener("change", () => update(record.entries()));

    li.append(pin, form, text, stance, editForm, chipsSlot, marks, actions);
    if (subqOn) li.append(attachRow);
    if (control) li.append(control.ask, control.group);
    li.append(discard);
    // Plan 031 unit N (seen in the smoke run's picture wildfire-06): a card made while its first version is being
    // delivered never had its attach control drawn (the control subscribes to the record after that entry), so it showed
    // its open-state heading and hint until the next entry. Drawn once now.
    control?.refresh();
    li.append(edit);
    if (o.addToStoryboard) li.dataset.storyEdit = "true";
    addStory(li, claim);

    const update = (entries: readonly EvidenceEntry[]): void => {
      const c = latestOf(entries);
      if (!c) return;
      // Plan 031 unit N (N7): an "I wonder" card (a statement wondered about, nothing cited yet) is headed "I wonder".
      const wonder = isWonderCard(entries, claim) && P["W-NB-wonder"] !== null;
      // Plan 031 unit H (H3; the owner, 2026-12-15: "card should read "I disagree" too"): a POSTED claim made from a
      // statement the student disagreed with is headed "I disagree" (W-NB-card-disagree) in place of "I claim".
      const disagreed = c.form === "claim" && P["W-NB-card-disagree"] !== null && pinStance(entries, claim) === "disagree";
      const fw = wonder ? P["W-NB-wonder"]! : disagreed ? P["W-NB-card-disagree"]! : c.form === "think" ? W["W-CL-think"] : W["W-CL-claim"];
      li.dataset.form = c.form;
      if (wonder) li.dataset.wonder = "true";
      else delete li.dataset.wonder;
      form.textContent = shown(fw);
      if (fw.draft) form.dataset.wording = "draft";
      // Plan 031 unit N: a pinned statement shows the statement's words as posed (the record's), until the student gives
      // it words of their own (an edit).
      const pinnedStatement = isPinnedStatement(c);
      text.textContent = cardWords(entries, c);
      if (pinnedStatement) li.dataset.pinnedFrom = c.first.from!;
      const st = pinnedStatement ? pinStance(entries, claim) : null;
      stance.textContent = st === "agree" ? STATEMENT_CARD_WORDS.agree : st === "disagree" ? STATEMENT_CARD_WORDS.disagree : "";
      stance.hidden = stance.textContent === "";
      if (st === "agree" || st === "disagree") stance.dataset.stance = st;
      remove.hidden = !canRemove(entries, claim) || P["W-NB-remove"] === null;
      // The garbage can on a pinned claim (not on an "I wonder" card, whose "Remove" does the same).
      discard.hidden = !canDiscard(entries, claim) || !remove.hidden;
      chipsSlot.replaceChildren(chipsOf(entries, claim));
      const targets = attachedTargets(entries, claim);
      marks.replaceChildren(
        ...targets.map((t) => {
          const m = el("li", { class: "claim-mark", "data-testid": "claim-mark", "data-target": t });
          const off = button("claim-detach", W["W-CL-detach"], "claim-quiet");
          off.dataset.target = t;
          off.addEventListener("click", () => {
            const d = planClaimDetach(record.entries(), claim, t);
            if (d) record.append(d);
          });
          m.append(el("span", {}, targetName(entries, claim, t)), off);
          return m;
        }),
      );
      marks.hidden = targets.length === 0;
      still.hidden = !canStillInvestigate(entries, claim);
      make.hidden = !canMakeClaim(entries, claim);
      // Attaching: claims only; with no sub-question, one button for the question; with sub-questions, a list of the
      // places not yet attached to. Disabled, with the reason, until the claim has evidence.
      const hasEvidence = evidenceCount(claimEvidence(entries, claim)) > 0;
      const places = [QUESTION_TARGET, ...currentSubqs(entries).map((s) => s.subQuestion)].filter((t) => !targets.includes(t));
      const isClaim = c.form === "claim";
      attachRow.hidden = !isClaim || places.length === 0;
      const withList = currentSubqs(entries).length > 0;
      attachQ.hidden = withList;
      targetLabel.hidden = !withList;
      attachBtn.hidden = !withList;
      if (withList) {
        const chosen = target.value;
        target.replaceChildren(
          ...places.map((t) => {
            const opt = el("option", { value: t }, t === QUESTION_TARGET ? shown(W["W-CL-target-question"]) : (subQuestionsOf(entries).find((s) => s.subQuestion === t)?.text ?? t));
            return opt;
          }),
        );
        if (places.includes(chosen)) target.value = chosen;
      }
      attachQ.disabled = !hasEvidence || !canAttach(entries, claim, QUESTION_TARGET);
      attachBtn.disabled = !hasEvidence || !(target.value && canAttach(entries, claim, target.value));
      need.hidden = hasEvidence;
      if (!editForm.hidden) fillRuns(entries, editRunValue());
    };
    return { li, update };
  };

  // A read-only card (past activities).
  const pastCard = (entries: readonly EvidenceEntry[], c: ClaimCard): HTMLLIElement => {
    const li = el("li", { class: "claim-card claim-card-past", "data-testid": "claim-past-card", "data-claim": c.claim, "data-form": c.form });
    // Plan 031 unit H (H3): a past activity's posted Disagree is headed "I disagree" too.
    const disagreed = c.form === "claim" && P["W-NB-card-disagree"] !== null && pinStance(entries, c.claim) === "disagree";
    const fw = disagreed ? P["W-NB-card-disagree"]! : c.form === "think" ? W["W-CL-think"] : W["W-CL-claim"];
    li.append(el("p", { class: "claim-form" }, shown(fw)), el("p", { class: "claim-text", "data-testid": "claim-text" }, c.latest.text), chipsOf(entries, c.claim));
    // Plan 021, unit OX6: "Bring here", on the open page only, while this statement has not been brought here.
    if (bringWord && canBringHere(entries, o.page, o.activityOf, c.claim)) {
      const bring = button("claim-bring-here", bringWord, "claim-quiet");
      bring.dataset.claim = c.claim;
      bring.addEventListener("click", () => {
        const d = planBringHere(record.entries(), o.page, o.activityOf, c.claim);
        if (d) record.append(d);
      });
      li.append(bring);
    }
    addStory(li, c.claim);
    return li;
  };

  const views = new Map<string, CardView>();
  let band: HTMLElement | null = null;

  // Plan 021, unit OX9's separate "I think" card opened by "Test this" is retired (plan 031 iteration 2, I2-N2: the owner,
  // "I got two cards ... The former is correct"): the statement is pinned by the answer (or the triad's pick), and its
  // "Edit" is the one place to put it in the student's own words.

  const sync = (target: HTMLElement, items: readonly HTMLElement[]): void => {
    const now = [...target.children];
    if (now.length !== items.length || now.some((x, i) => x !== items[i])) target.replaceChildren(...items);
  };

  // Plan 020, unit CC1 (CL1's open item 5): the pinned "I think" strip gets at most the height that leaves the words
  // box whole in the tab (so its Save is in view without scrolling), never less than PINNED_MIN_PX; beyond it the strip
  // scrolls by itself. Measured on each redraw and whenever the tab or the window changes size. Not laid out (a test's
  // DOM, or the Runs tab open): nothing is set.
  // Plan 031 iteration 2 (I2-N4 a; the owner: "The pinned claims window doesn't vertical-scroll fully"): the stack and
  // the box are never shown together any more, so the stack is never capped: it is as tall as its cards and the tab
  // scrolls it whole. The cap's arithmetic (pinnedMaxHeight) is kept, unused here.
  const fitPinned = (): void => {
    pinned.style.removeProperty("max-height");
    if (pinned.getAttribute("style") === "") pinned.removeAttribute("style");
  };
  const View = document.defaultView;
  if (View && "ResizeObserver" in View) new View.ResizeObserver(() => fitPinned()).observe(o.region);
  View?.addEventListener("resize", () => fitPinned());

  const refresh = (): void => {
    const entries = record.entries();
    const m = tabModel(entries, o.page, o.activityOf);
    for (const c of [...m.pinned, ...m.claims]) {
      let v = views.get(c.claim);
      if (!v) {
        v = makeCard(c.claim);
        views.set(c.claim, v);
      }
      v.update(entries);
    }
    sync(pinned, m.pinned.map((c) => views.get(c.claim)!.li));
    sync(list, m.claims.map((c) => views.get(c.claim)!.li));
    // Plan 031 unit N (N3, N4): which view of My Claims is open (see `composing`).
    const anyPinned = m.pinned.length > 0;
    if (!anyPinned) composing = false;
    const showPins = anyPinned && !composing;
    pinned.hidden = !showPins;
    o.box.hidden = showPins;
    makeAnother.hidden = !showPins;
    viewPins.hidden = !(anyPinned && composing);
    makeAnother.setAttribute("aria-expanded", String(!o.box.hidden));
    viewPins.setAttribute("aria-expanded", String(!pinned.hidden));
    o.region.dataset.claimSection = showPins ? "pins" : "make";
    fitPinned();
    // The posted claims: the third accordion, its list shown only while opened. Plan 031 iteration 2 (I2-N3): the
    // discarded statements at its bottom, under "Discarded", read only.
    postedToggle.hidden = m.claims.length + m.discarded.length === 0;
    list.hidden = m.claims.length === 0 || !postedOpen;
    discardedList.replaceChildren(
      ...m.discarded.map((c) => {
        const li = el("li", { class: "claim-card claim-card-past claim-card-discarded", "data-testid": "claim-discarded-card", "data-claim": c.claim, "data-form": c.form });
        li.append(el("p", { class: "claim-text", "data-testid": "claim-text" }, cardWords(entries, c)));
        return li;
      }),
    );
    discardedSection.hidden = m.discarded.length === 0 || !postedOpen;
    postedToggle.setAttribute("aria-expanded", String(postedOpen && !(list.hidden && discardedSection.hidden)));

    // Past activities: their statements and sub-questions, read only, collapsed.
    // Plan 031 iteration 2 (I2-N4 d): a past activity's sub-questions are listed once, under their question in My
    // Questions (was: here too).
    pastList.replaceChildren(...m.past.map((c) => pastCard(entries, c)));
    past.hidden = m.past.length === 0;

    // Plan 021, unit OX2: the earlier questions, each with its claims and sub-questions (and theirs), read only.
    const groups = questionHistory(entries, o.page, o.activityOf).earlier;
    const byClaim = new Map(claimsOf(entries).map((c) => [c.claim, c]));
    const claimLine = (id: string): HTMLLIElement | null => {
      const c = byClaim.get(id);
      return c ? el("li", { class: "claim-subq-claim", "data-testid": "claim-earlier-claim", "data-claim": id }, `${shown(W["W-CL-claim"])} ${c.latest.text}`) : null;
    };
    earlierList.replaceChildren(
      ...groups.map((g) => {
        const li = el("li", { class: "claim-subq claim-card-past", "data-testid": "claim-earlier-question", "data-question-seq": String(g.question.seq) });
        li.append(el("p", { class: "claim-subq-text", "data-testid": "claim-earlier-text" }, questionWords(g.question) ?? ""));
        const claimsUl = el("ul", { class: "claim-subq-claims" });
        claimsUl.append(...g.claims.map(claimLine).filter((x): x is HTMLLIElement => x !== null));
        for (const s of g.subQuestions) {
          const sub = el("li", { class: "claim-subq", "data-testid": "claim-earlier-subq", "data-subq": s.subQuestion });
          sub.append(el("p", { class: "claim-subq-text" }, s.text));
          const under = el("ul", { class: "claim-subq-claims" });
          under.append(...s.claims.map(claimLine).filter((x): x is HTMLLIElement => x !== null));
          if (under.children.length > 0) sub.append(under);
          claimsUl.append(sub);
        }
        if (claimsUl.children.length > 0) li.append(claimsUl);
        return li;
      }),
    );
    earlier.hidden = earlierWord === null || groups.length === 0;

    renderUnderQuestion(entries);
    renderQuestions(entries);
  };

  // Plan 031 unit N (N2): My Questions: the central questions of every activity the student has been on (this page's
  // first, then in the order first visited; the student's own written question in place of the curriculum's where the
  // record holds one), then every sub-question in the record (any page), each with "Add to storyboard" when the
  // storyboard is on. The sub-question control and this activity's sub-questions follow (`claim-subqs`, as before).
  const questionItems = (entries: readonly EvidenceEntry[]): { kind: "central" | "sub"; key: string; text: string }[] => {
    const out: { kind: "central" | "sub"; key: string; text: string }[] = [];
    const seen = new Set<string>();
    const add = (kind: "central" | "sub", key: string, text: string | null): void => {
      if (text === null || text === "" || seen.has(key) || out.some((x) => x.kind === kind && x.text === text)) return;
      seen.add(key);
      out.push({ kind, key, text });
    };
    const central = (page: string | null): void => {
      if (page === null) return;
      const written = questionHistory(entries, page, o.activityOf).current;
      if (written && written.source === "written") add("central", questionKey(written) ?? `q:${page}`, questionWords(written));
      const aq = o.activityQuestion?.(page) ?? null;
      if (aq) add("central", aq.key, aq.text);
    };
    central(o.page);
    for (const e of entries) {
      if (e.kind === "question-set") add("central", questionKey(e) ?? `q:${e.seq}`, questionWords(e));
      else central(e.rung);
    }
    for (const sq of subQuestionsOf(entries)) add("sub", sq.subQuestion, sq.text);
    return out;
  };
  // Plan 031 iteration 2 (I2-N4 d): a sub-question is listed once, UNDER its question (the question in force on its page
  // when it was written: the student's written one, else the activity's), with its storyboard button and the claims
  // attached to it; one whose question is not listed stands on its own.
  const parentOf = (entries: readonly EvidenceEntry[], sq: { readonly page: string | null; readonly seq: number }): string | null => {
    if (sq.page === null) return null;
    const q = questionBoundAt(entries, sq.page, sq.seq);
    if (q && q.source === "written") return questionKey(q);
    return o.activityQuestion?.(sq.page)?.key ?? (q ? questionKey(q) : null);
  };
  const renderQuestions = (entries: readonly EvidenceEntry[]): void => {
    const items = questionItems(entries);
    const by = new Map(claimsOf(entries).map((c) => [c.claim, c]));
    const subs = subQuestionsOf(entries);
    const itemLi = (q: { kind: "central" | "sub"; key: string; text: string }): HTMLLIElement => {
      const li = el("li", { class: `claim-question claim-question-${q.kind}`, "data-testid": "claim-question", "data-question-kind": q.kind, "data-question": q.key });
      li.append(el("p", { class: "claim-question-text", "data-testid": "claim-question-text" }, q.text));
      if (o.addToStoryboard) {
        li.dataset.storyAdd = "true";
        li.append(storyAddButton({ kind: "question", ref: q.key, text: q.text }, o.addToStoryboard));
      }
      if (q.kind === "sub") {
        // The claims attached to this sub-question (plan 020 CL1), each with Detach.
        const under = el("ul", { class: "claim-subq-claims", "data-testid": "claim-subq-claims" });
        for (const id of attachedTo(entries, q.key)) {
          const c = by.get(id);
          if (!c) continue;
          const row = el("li", { class: "claim-subq-claim", "data-testid": "claim-subq-claim", "data-claim": id });
          const off = button("claim-detach", W["W-CL-detach"], "claim-quiet");
          off.dataset.target = q.key;
          off.addEventListener("click", () => {
            const d = planClaimDetach(record.entries(), id, q.key);
            if (d) record.append(d);
          });
          row.append(el("span", {}, `${shown(W["W-CL-claim"])} ${cardWords(entries, c)}`), off);
          under.append(row);
        }
        under.hidden = under.children.length === 0;
        li.append(under);
      }
      return li;
    };
    const centrals = items.filter((x) => x.kind === "central");
    const centralKeys = new Set(centrals.map((x) => x.key));
    const nested = new Map<string, HTMLLIElement[]>();
    const loose: HTMLLIElement[] = [];
    for (const q of items.filter((x) => x.kind === "sub")) {
      const sq = subs.find((x) => x.subQuestion === q.key);
      const parent = sq ? parentOf(entries, sq) : null;
      if (parent !== null && centralKeys.has(parent)) nested.set(parent, [...(nested.get(parent) ?? []), itemLi(q)]);
      else loose.push(itemLi(q));
    }
    questionList.replaceChildren(
      ...centrals.map((q) => {
        const li = itemLi(q);
        const kids = nested.get(q.key) ?? [];
        if (kids.length > 0) {
          const ul = el("ul", { class: "claim-question-subs", "data-testid": "claim-question-subs" });
          ul.append(...kids);
          li.append(ul);
        }
        return li;
      }),
      ...loose,
    );
    questionList.hidden = items.length === 0;
    // Plan 031 unit N (N2): every question goes into the storyboard's drawer by itself, once (the drawer ignores an
    // item it already holds).
    if (o.addToStoryboard) for (const q of items) if (!autoAdded.has(q.key)) {
      autoAdded.add(q.key);
      o.addToStoryboard({ kind: "question", ref: q.key, text: q.text });
    }
  };
  const autoAdded = new Set<string>();

  // Under the central question: the claims attached to it, compactly (at most three, then a count).
  const renderUnderQuestion = (entries: readonly EvidenceEntry[]): void => {
    const slot = band?.querySelector<HTMLElement>('[data-testid="cq-attached"]');
    if (!slot) return;
    const under = underQuestion(entries, o.page, o.activityOf);
    const MAX = 3;
    const chips = under.slice(0, MAX).map((c, i) => {
      // Plan 031 iteration 2 (I2-N4 b): a posted pinned statement shows its words (was "I claim " alone).
      // Plan 031, unit G (G3; the owner, 2026-12-15: "Change disagree pills to I disagree: XXXXX."): a claim made from a
      // statement the student DISAGREED with (evidence/claims.ts pinStance) reads "I disagree: <statement>" (row
      // W-NB-pill-disagree); every other pill, Agree's included, is unchanged ("I claim <words>"). Without the row shown
      // (never, while it is approved) the pill keeps "I claim".
      const disagree = P["W-NB-pill-disagree"] !== null && pinStance(entries, c.claim) === "disagree";
      const t = disagree ? `${pinWordText(P["W-NB-pill-disagree"])} ${cardWords(entries, c)}` : `${W["W-CL-claim"].text} ${cardWords(entries, c)}`;
      // Plan 031 iteration 3 (I3-N9): the newest posted claim's pill (the first) carries the flow's anchor.
      return el("span", { class: "cq-claim", "data-testid": "cq-claim", "data-claim": c.claim, ...(disagree ? { "data-stance": "disagree" } : {}), title: t, ...(i === 0 ? { "data-anchor": "claim:posted-pill" } : {}) }, t);
    });
    if (under.length > MAX) {
      const rest = under.slice(MAX);
      chips.push(el("span", { class: "cq-claim cq-claim-more", "data-testid": "cq-claim-more", title: rest.map((c) => cardWords(entries, c)).join("\n") }, `+${rest.length}`));
    }
    slot.replaceChildren(...chips);
  };

  // Whether the student picked a sign of the showing at `shownSeq` (a `sign-pick` naming it).
  const pickedShowing = (shownSeq: number): boolean => record.entries().some((x) => x.kind === "sign-pick" && x.shownSeq === shownSeq);
  record.subscribe((e) => {
    if (
      e.kind === "thinking" ||
      e.kind === "attachment" ||
      e.kind === "claim-attached" ||
      e.kind === "claim-detached" ||
      e.kind === "sub-question" ||
      e.kind === "question-set" ||
      e.kind === "saved" ||
      e.kind === "unsaved" ||
      e.kind === "statement" ||
      (e.kind === "student-event" && e.name === "SimulationEnded")
    )
      refresh();
    // Plan 031 unit N (N7, N8): the student's Agree, Disagree or Wonder on a statement card, or a pick of a triad's sign
    // (the posing the pick posts names the showing a `sign-pick` picked from), pins the statement (evidence/claims.ts
    // planPinStatement: once per statement per activity), at the top of the stack, and the pinned view opens.
    const pinFor =
      e.kind === "statement" && e.response !== null
        ? e.response === "agree" || e.response === "disagree" || e.response === "wonder"
          ? e.statementId
          : null
        : e.kind === "statement" && e.response === null && e.presenter === "sibling" && pickedShowing(e.shownSeq)
          ? e.statementId
          : null;
    if (pinFor !== null) {
      queueMicrotask(() => {
        const d = planPinStatement(record.entries(), pinFor, o.page, o.activityOf);
        if (!d) return;
        composing = false;
        record.append(d);
      });
    }
    // The owner, 2026-12-09 (item 1): a claim left with no evidence is detached from every place it is attached to.
    // After the entry that took the evidence away; each detach is its own entry, and once detached nothing repeats.
    if (e.kind === "thinking" || e.kind === "attachment" || e.kind === "unsaved") {
      queueMicrotask(() => {
        for (const d of planBareDetaches(record.entries())) record.append(d);
      });
    }
  });
  refresh();

  const status = (): ClaimCardsStatus => {
    const entries = record.entries();
    const m = tabModel(entries, o.page, o.activityOf);
    return {
      pinned: m.pinned.map((c) => c.claim),
      claims: m.claims.map((c) => c.claim),
      past: m.past.map((c) => c.claim),
      underQuestion: underQuestion(entries, o.page, o.activityOf).map((c) => c.claim),
      subQuestions: subQuestionsOf(entries).map((s) => ({ id: s.subQuestion, text: s.text, claims: attachedTo(entries, s.subQuestion) })),
      earlierQuestions: questionHistory(entries, o.page, o.activityOf).earlier.map((g) => ({
        source: g.question.source,
        text: questionWords(g.question),
        claims: [...g.claims],
        subQuestions: g.subQuestions.map((s) => ({ id: s.subQuestion, text: s.text, claims: [...s.claims] })),
      })),
      section: o.region.dataset.claimSection === "pins" ? "pins" : "make",
      discarded: m.discarded.map((c) => c.claim),
      wonder: m.pinned.filter((c) => isWonderCard(entries, c.claim)).map((c) => c.claim),
      questions: questionItems(entries),
      cards: claimsOf(entries).map((c) => {
        const ev = claimEvidence(entries, c.claim);
        return { claim: c.claim, form: c.form, text: c.latest.text, runs: ev.runs, items: ev.items.map((i) => i.item), targets: attachedTargets(entries, c.claim), ...(c.first.from !== undefined ? { from: c.first.from } : {}) };
      }),
    };
  };
  const cards: ClaimCards = {
    save: (c) => {
      const d = planNewClaim(record.entries(), c, "think");
      if (!d) return false;
      // Plan 031 unit N (N5): "Investigate my claim" pins the claim and collapses the claim-making section; focus goes to
      // the new pinned card's first control.
      composing = false;
      const v = record.append(d);
      refresh();
      queueMicrotask(() => {
        const li = views.get(v.kind === "thinking" && v.claim ? v.claim : "")?.li;
        if (li) firstShownButton(li)?.focus();
      });
      return true;
    },
    bindQuestion: (b) => {
      band = b;
      renderUnderQuestion(record.entries());
    },
    // Plan 031 iteration 2 (I2-N1, I2-N2): "Test this claim": the statement is (or stays) pinned, the pinned view opens,
    // focus goes to its card. Was (OX9): a separate "I think" card asking for the student's own words.
    test: (from) => {
      if (from.statementId === "") return false;
      let id = activePinFrom(record.entries(), from.statementId, o.page, o.activityOf);
      if (id === null) {
        const d = planPinStatement(record.entries(), from.statementId, o.page, o.activityOf);
        if (d) id = (record.append(d) as { claim?: string }).claim ?? null;
      }
      composing = false;
      refresh();
      const li = id ? views.get(id)?.li : undefined;
      if (li) {
        firstShownButton(li)?.focus();
        li.scrollIntoView?.({ block: "nearest" });
      }
      return id !== null;
    },
    testing: () => null,
    savedChoices: () => {
      if (!o.attach) return [];
      const entries = record.entries();
      return pickable(entries).map((sv) => ({ value: sv.item, label: itemTitle(entries, sv.item, o.attach!.titles) }));
    },
    attachRun: (statementId, item, chosen) => {
      if (!o.attach) return false;
      let id = activePinFrom(record.entries(), statementId, o.page, o.activityOf);
      if (id === null) {
        const d = planPinStatement(record.entries(), statementId, o.page, o.activityOf);
        if (d) id = (record.append(d) as { claim?: string }).claim ?? null;
      }
      if (id === null) return false;
      const entries = record.entries();
      const latest = claimsOf(entries).find((c) => c.claim === id)!.latest;
      const view = claimView(entries, id);
      const onScreenNow: BoxContent = { text: latest.text, because: "", frame: null, evidence: latest.evidence as EvidenceRef[] };
      const stance = chosen ?? (pinStance(entries, id) === "disagree" ? "against" : "supports");
      const drafts = planAttach(view, onScreenNow, [{ item, stance }]);
      if (!drafts) return false;
      for (const d of drafts) record.append(d);
      composing = false;
      refresh();
      return true;
    },
    dismiss: (statementId) => {
      const id = activePinFrom(record.entries(), statementId, o.page, o.activityOf);
      const d = id ? planDiscard(record.entries(), id) : null;
      if (!d) return false;
      record.append(d);
      refresh();
      return true;
    },
    refresh,
    status,
  };
  if (o.debug) o.debug.claims = { status: () => JSON.parse(JSON.stringify(status())) as ClaimCardsStatus };
  return cards;
}

function injectStyle(): void {
  if (document.getElementById(CLAIM_CARDS_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = CLAIM_CARDS_STYLE_ID;
  style.textContent = CLAIM_CARDS_CSS;
  document.head.append(style);
}

// The cards' style, injected only when they mount. The hand (the notebook's font, var(--nb-hand), declared by the
// notebook's style) for the student's words and the labels; buttons plain, as the notebook's are. No animation.
export const CLAIM_CARDS_CSS = `
.claim-pinned, .claim-list, .claim-past-list, .claim-subq-list, .claim-subq-claims, .claim-marks, .claim-chips {
  list-style: none;
  margin: 0;
  padding: 0;
}
/* NB2 (owner's report 2026-12-10): one column that is the list's own width, never its widest item's min-content, so
   nothing in the notebook is ever wider than its page (a grid item's automatic minimum is its min-content width). */
.claim-pinned, .claim-list, .claim-past-list, .claim-subq-list, .claim-subq-claims, .claim-marks, .claim-edit {
  grid-template-columns: minmax(0, 1fr);
}
.claim-pinned[hidden], .claim-list[hidden], .claim-past[hidden], .claim-subqs[hidden], .claim-chips[hidden], .claim-marks[hidden],
.claim-card [hidden], .claim-subqs [hidden] {
  display: none !important;
}
/* "I think": pinned to a strip of cork at the top of the tab, each card tilted, with a drawn pin. */
.claim-pinned {
  display: grid;
  box-sizing: border-box;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  gap: 14px;
  margin: 0 0 10px;
  padding: 14px 10px 12px;
  border-radius: 6px;
  background-color: #c89f6f;
  background-image:
    radial-gradient(circle at 20% 30%, rgba(90, 60, 30, 0.25) 0 1px, transparent 1.5px),
    radial-gradient(circle at 70% 60%, rgba(255, 240, 210, 0.25) 0 1px, transparent 1.5px),
    radial-gradient(circle at 45% 80%, rgba(90, 60, 30, 0.2) 0 1px, transparent 1.5px);
  background-size: 9px 9px, 13px 13px, 7px 7px;
  box-shadow: inset 0 0 0 1px rgba(80, 50, 20, 0.25), inset 0 2px 6px rgba(60, 35, 10, 0.25);
}
.claim-card {
  position: relative;
  margin: 0;
  padding: 8px 10px 8px;
  border-radius: 3px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.14), 0 2px 5px rgba(52, 44, 34, 0.12);
}
.claim-list {
  display: grid;
  gap: 8px;
  margin: 10px 0 0;
}
/* Plan 031 unit N (N7): an "I think" card is the notebook's Post-it yellow (--nb-postit, the run cards' yellow; was
   #fffaf0); an "I wonder" card the one pastel blue token the notebook adds (--nb-wonder). Ink #2f2a24 on either: about
   13:1 and 12:1 (the notebook has no dark theme; its paper and ink are fixed in both). */
.claim-card[data-form="think"] {
  padding-top: 14px;
  background: var(--nb-postit, #fff3a6);
  transform: rotate(-1.6deg);
  box-shadow: 0 1px 1px rgba(52, 44, 34, 0.2), 0 6px 10px -4px rgba(52, 44, 34, 0.45);
}
.claim-card[data-wonder="true"] {
  background: var(--nb-wonder, #dcebfb);
}
.claim-card[data-wonder="true"] > .claim-form {
  color: #1a4f8a;
}
.claim-stance {
  display: inline-block;
  margin: 0 0 4px;
  padding: 0 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.75);
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.25);
  font: 500 12px/1.5 system-ui, sans-serif;
  color: #2f2a24;
}
.claim-stance[hidden] {
  display: none;
}
.claim-run-choices, .thinking-run-choices {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 4px 0;
}
.claim-run-choices[hidden], .thinking-run-choices[hidden], .thinking-run-chosen[hidden], .claim-accordion[hidden], .claim-question-list[hidden] {
  display: none !important;
}
.thinking-add-run {
  justify-self: start;
}
.thinking-run-chosen {
  justify-self: start;
}
/* Plan 031 unit N (N3, N4): the accordions of My Claims. With pinned claims and the claim-making section closed, the
   cork fills the section. */
.claim-accordion {
  display: block;
  margin: 6px 0;
  font: 400 17px/1.3 var(--nb-hand, cursive);
  text-align: left;
}
.claim-posted-toggle {
  width: 100%;
  margin: 12px 0 0;
  padding: 2px 0;
  border: 0;
  border-top: 1px dashed rgba(52, 44, 34, 0.3);
  background: none;
  color: #2f2a24;
  cursor: pointer;
}
.claim-posted-toggle::before {
  content: "";
  display: inline-block;
  width: 0;
  height: 0;
  margin-right: 6px;
  border-left: 6px solid currentColor;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
  vertical-align: middle;
}
.claim-posted-toggle[aria-expanded="true"]::before {
  transform: rotate(90deg);
}
.claim-accordion:focus-visible {
  outline: 3px solid #1a5fb4;
  outline-offset: 1px;
}
.notebook .surface-thinking[data-claim-section="pins"] {
  display: flex;
  flex-direction: column;
}
.notebook .surface-thinking[data-claim-section="pins"] > .claim-pinned {
  flex: 1 0 auto;
  align-content: start;
}
/* Plan 031 unit N (N2): My Questions. */
.claim-questions {
  display: grid;
  gap: 10px;
}
.claim-question-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.claim-question {
  position: relative;
  padding: 4px 30px 4px 8px;
  border-left: 3px solid #1a5fb4;
  background: rgba(26, 95, 180, 0.05);
}
.claim-question-central {
  border-left-color: #8a5a1a;
  background: rgba(255, 243, 166, 0.45);
}
.claim-question-text {
  margin: 0;
  font: 400 17px/1.25 var(--nb-hand, cursive);
  color: #2f2a24;
  overflow-wrap: anywhere;
}
/* Plan 031 iteration 3 (I3-N5): the Edit pencil, top right, left of the storyboard button (or in its place). */
.claim-edit-icon {
  position: absolute;
  top: 5px;
  right: 6px;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #6b6157;
  opacity: 0.75;
  cursor: pointer;
}
.claim-card[data-story-edit] > .claim-edit-icon {
  right: 30px;
}
.claim-card[data-story-edit] {
  padding-right: 54px;
}
.claim-edit-icon:hover, .claim-edit-icon:focus-visible {
  opacity: 1;
  color: #2f2a24;
  background: rgba(255, 255, 255, 0.8);
}
.claim-edit-icon:focus-visible {
  outline: 3px solid #1a5fb4;
  outline-offset: 1px;
}
.claim-edit-icon[hidden] {
  display: none !important;
}
/* Plan 031 iteration 3 (I3-N2): the answered card's small "Attach a run" link, on its own line under the buttons. */
/* (Run n031e's picture flood-17: the card's own button style won over a single class; the card's scope wins now.) */
.statement-card .statement-card-attach-run, .statement-card .statement-card-dismiss {
  min-height: 0;
  border: 0;
  border-radius: 0;
  background: none;
  box-shadow: none;
}
.statement-card-attach-run {
  display: block;
  margin: 6px 0 0;
  padding: 0;
  border: 0;
  background: none;
  color: #1a5fb4;
  font: 400 12px/1.3 system-ui, sans-serif;
  text-decoration: underline;
  cursor: pointer;
}
.statement-card-attach-run[hidden], .statement-card-attach-view[hidden], .statement-card-attach-select[hidden], .statement-card-note[hidden] {
  display: none;
}
.statement-card-attach-view {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.statement-card-attach-select {
  max-width: 100%;
  font: 400 13px/1.3 system-ui, sans-serif;
}
.claim-question-subs {
  list-style: none;
  margin: 6px 0 0;
  padding: 0;
  display: grid;
  gap: 4px;
}
/* Plan 031 iteration 2 (I2-N5): the stance as a red rubber stamp, slightly turned (#b3261e on the cards' yellow, blue
   or white: about 6:1 or better; the notebook's colours are the same in dark mode). */
.claim-stance[data-stance="disagree"] {
  padding: 0 6px;
  border: 2px solid currentColor;
  border-radius: 3px;
  background: transparent;
  box-shadow: none;
  color: #b3261e;
  font: 800 13px/1.35 system-ui, sans-serif;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transform: rotate(-6deg);
  opacity: 0.88;
}
/* Plan 031 iteration 2 (I2-N3): the garbage can, quiet, at the card's lower right. */
.claim-card { padding-bottom: 14px; }
.claim-discard {
  position: absolute;
  right: 4px;
  bottom: 3px;
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #6b6157;
  opacity: 0.6;
  cursor: pointer;
}
.claim-discard:hover, .claim-discard:focus-visible {
  opacity: 1;
  color: #2f2a24;
  background: rgba(255, 255, 255, 0.8);
}
.claim-discard:focus-visible {
  outline: 3px solid #1a5fb4;
  outline-offset: 1px;
}
.claim-discard[hidden], .claim-discarded[hidden], .claim-edit-from[hidden] {
  display: none !important;
}
.claim-discarded {
  margin: 8px 0 0;
}
.claim-discarded-heading {
  margin: 0 0 4px;
  font: 400 15px/1.2 var(--nb-hand, cursive);
  color: #6b6157;
}
.claim-card-discarded {
  opacity: 0.7;
}
/* Plan 031 iteration 2 (I2-N1): the answered card's "Test this claim" and the small "Dismiss". */
.statement-card[data-settled="true"] .statement-card-test {
  padding: 4px 12px;
  border: 1px solid #1a5fb4;
  border-radius: 6px;
  background: #1a5fb4;
  color: #fff;
  font: 500 13px/1.3 system-ui, sans-serif;
  cursor: pointer;
}
.statement-card-dismiss {
  margin-left: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: #1a5fb4;
  font: 400 12px/1.3 system-ui, sans-serif;
  text-decoration: underline;
  cursor: pointer;
}
.statement-card-dismiss[hidden] {
  display: none;
}
.claim-question > button {
  position: absolute;
  top: 4px;
  right: 4px;
}
.claim-pinned > .claim-card:nth-child(even) {
  transform: rotate(1.3deg);
}
.claim-pin {
  display: none;
}
.claim-card[data-form="think"] > .claim-pin {
  display: block;
  position: absolute;
  top: -7px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ff8a80 0 2px, #d32f2f 3px, #8e1b1b 100%);
  box-shadow: 1px 3px 3px rgba(0, 0, 0, 0.35);
}
.claim-form {
  margin: 0;
  font: 400 15px/1.1 var(--nb-hand, cursive);
  color: #8a5a1a;
}
.claim-card[data-form="claim"] > .claim-form {
  color: #1a5fb4;
}
.claim-text, .claim-subq-text {
  margin: 2px 0 4px;
  font: 400 18px/1.25 var(--nb-hand, cursive);
  color: #2f2a24;
  overflow-wrap: anywhere;
}
.claim-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 2px 0 4px;
}
.claim-chip {
  max-width: 100%;
  padding: 1px 7px;
  border-radius: 999px;
  background: #fff3a6;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.2);
  font: 400 12px/1.5 system-ui, sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.claim-chip[data-stance="against"] {
  background: #f1e4f7;
}
.claim-marks {
  display: grid;
  gap: 2px;
  margin: 0 0 4px;
}
.claim-mark, .claim-subq-claim {
  display: flex;
  align-items: baseline;
  gap: 6px;
  overflow-wrap: anywhere;
  font: 400 13px/1.3 var(--nb-hand, cursive);
  color: #1a5fb4;
}
/* NB2: the student's words beside a Detach wrap anywhere; the button's own word does not. */
.claim-mark > button, .claim-subq-claim > button {
  overflow-wrap: normal;
}
.claim-actions, .claim-attach-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}
.claim-button, .claim-quiet {
  padding: 3px 9px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #f7f4ef;
  font: 500 12.5px/1.3 system-ui, sans-serif;
  color: #2f2a24;
  cursor: pointer;
}
.claim-quiet {
  border-color: transparent;
  background: none;
  color: #1a5fb4;
  text-decoration: underline;
  padding: 2px 4px;
}
.claim-primary {
  border-color: #1a5fb4;
  background: #1a5fb4;
  color: #fff;
}
.claim-button:disabled {
  opacity: 0.55;
  cursor: default;
}
.claim-button:focus-visible, .claim-quiet:focus-visible, .claim-past > summary:focus-visible {
  outline: 3px solid #1a5fb4;
  outline-offset: 1px;
}
.claim-need {
  font: 400 12px/1.3 system-ui, sans-serif;
  color: #6b6157;
}
/* Plan 031 iteration 3 (I3-N4): the label above its pulldown (was beside it). */
.claim-attach-label {
  display: inline-flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;
  align-items: flex-start;
  gap: 2px;
  font: 400 14px/1.2 var(--nb-hand, cursive);
}
.claim-attach-target, .claim-edit-run {
  min-width: 0;
  max-width: 100%;
  font: 400 12.5px/1.3 system-ui, sans-serif;
}
.claim-edit {
  display: grid;
  gap: 4px;
}
.claim-edit > label {
  font: 400 15px/1.2 var(--nb-hand, cursive);
}
.claim-edit-text {
  box-sizing: border-box;
  width: 100%;
  background: rgba(255, 255, 255, 0.7);
  font: 400 18px/1.3 var(--nb-hand, cursive);
}
/* Plan 021, unit OX9: the statement's words beside the new "I think" card's box, read only (plain, not the hand). */
.claim-test-from {
  margin: 2px 0 6px;
  padding: 4px 8px;
  border-left: 3px solid rgba(138, 90, 26, 0.5);
  background: rgba(255, 255, 255, 0.6);
}
.claim-test-from-label {
  margin: 0;
  font: 400 14px/1.2 var(--nb-hand, cursive);
  color: #8a5a1a;
}
.claim-test-from-words {
  margin: 2px 0 0;
  font: italic 400 13px/1.35 system-ui, sans-serif;
  color: #4a4238;
}
.claim-card .thinking-attached {
  margin-top: 4px;
}
.claim-subqs {
  margin: 10px 0 0;
}
.claim-subq-form {
  display: flex;
  gap: 6px;
  margin: 4px 0;
}
.claim-subq-input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 3px 6px;
  font: 400 16px/1.3 var(--nb-hand, cursive);
}
.claim-subq-list {
  display: grid;
  gap: 6px;
}
.claim-subq {
  padding: 4px 8px;
  overflow-wrap: anywhere;
  border-left: 3px solid #1a5fb4;
  background: rgba(26, 95, 180, 0.05);
}
.claim-subq-claims {
  display: grid;
  gap: 2px;
}
.claim-past {
  margin: 12px 0 0;
}
.claim-past > summary {
  cursor: pointer;
  font: 400 17px/1.3 var(--nb-hand, cursive);
}
.claim-past-list {
  display: grid;
  gap: 6px;
  margin-top: 6px;
}
.claim-card-past {
  opacity: 0.85;
  transform: none !important;
}
/* Under the central question (CQ1's band): the attached claims, compactly, in one line. */
.cq-attached:not(:empty) {
  display: flex;
  justify-content: center;
  gap: 6px;
  max-width: 100%;
  overflow: hidden;
}
.cq-claim {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 260px;
  padding: 0 8px;
  border-radius: 999px;
  background: #eef4fb;
  box-shadow: 0 0 0 1px rgba(26, 95, 180, 0.35);
  font: 400 14px/1.45 "Notebook Hand", "Patrick Hand", cursive;
  color: #1a3f6b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cq-claim-more {
  flex: none;
}
`;

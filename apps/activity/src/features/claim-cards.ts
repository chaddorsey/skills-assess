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
import { CLAIM_CARD_WORDS, type EvidenceEntry, type EvidenceRef, type QuestionSetEntry, type ScaffoldWordRow } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import {
  QUESTION_TARGET,
  attachedTargets,
  attachedTo,
  canAttach,
  canBringHere,
  canMakeClaim,
  canStillInvestigate,
  claimActivity,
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
import { runLabel, type BoxContent } from "./thinking";
import type { WordsBoxWords } from "./words-box";
// Plan 025, unit SB-D: the "Add to storyboard" button (only with the option `addToStoryboard`; docs/completion/025-SBD.md).
import { storyAddButton } from "../storyboard/add-button";
import type { DrawerItem } from "../storyboard/types";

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
}

// Which statements the tab shows where: the current activity's (its page's activity, by `activityOf`), split by form;
// every other activity's in the past section.
export function tabModel(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string): TabModel {
  const here = activityOf(page);
  const all = claimsOf(entries).reverse();
  const current = all.filter((c) => claimActivity(c, activityOf) === here);
  return {
    pinned: current.filter((c) => c.form === "think"),
    claims: current.filter((c) => c.form === "claim"),
    past: all.filter((c) => claimActivity(c, activityOf) !== here),
  };
}

// The statements shown under the central question on this page: those attached to it now, of this page's activity,
// belonging to the question in force (plan 021, unit OX2: evidence/claims.ts `questionHistory`).
export function underQuestion(entries: readonly EvidenceEntry[], page: string, activityOf: (page: string) => string): ClaimCard[] {
  const by = new Map(claimsOf(entries).map((c) => [c.claim, c]));
  return questionHistory(entries, page, activityOf)
    .underQuestion.map((id) => by.get(id))
    .filter((c): c is ClaimCard => c !== undefined);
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
  testing(): string | null;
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
}

export interface EarlierQuestionStatus {
  readonly source: string;
  readonly text: string | null;
  readonly claims: readonly string[];
  readonly subQuestions: readonly { readonly id: string; readonly text: string; readonly claims: readonly string[] }[];
}

export const CLAIM_CARDS_STYLE_ID = "claim-cards-style";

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

  const pinned = el("ul", { class: "claim-pinned", "data-testid": "claim-pinned" });
  const list = el("ul", { class: "claim-list", "data-testid": "claim-list" });
  const subqs = el("section", { class: "claim-subqs", "data-testid": "claim-subqs" });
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
  o.region.insertBefore(pinned, o.box);
  o.box.after(subqs, list, earlier, past);

  // Sub-questions: the add control and the list, only with the central question on this page.
  const subqList = el("ul", { class: "claim-subq-list", "data-testid": "claim-subq-list" });
  if (subqOn) {
    const add = button("claim-subq-add", W["W-CL-subq-add"], "claim-quiet");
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
    subqs.append(add, form, subqList);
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
    const edit = button("claim-edit", W["W-CL-edit"], "claim-quiet");
    const still = button("claim-still", W["W-CL-still"]);
    const make = button("claim-make", W["W-CL-make-claim"], "claim-button claim-primary");
    const attachRow = el("div", { class: "claim-attach-row", "data-testid": "claim-attach-row" });
    const attachQ = button("claim-attach-question", W["W-CL-attach-question"]);
    const targetLabel = el("label", { class: "claim-attach-label" }, shown(W["W-CL-attach-to"]));
    const target = el("select", { class: "claim-attach-target", "data-testid": "claim-attach-target" });
    targetLabel.append(target);
    const attachBtn = button("claim-attach", W["W-CL-attach"]);
    const need = el("span", { class: "claim-need", "data-testid": "claim-need" }, shown(W["W-CL-need-evidence"]));
    attachRow.append(attachQ, targetLabel, attachBtn, need);
    actions.append(make, still, edit);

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
    if (runSlot) editForm.append(editText, runLabelEl, editRun, editRow);
    else editForm.append(editText, editRow);
    editForm.hidden = true;

    const editRunValue = (): number | null => {
      if (!runSlot) {
        const ref = latestOf(record.entries())?.latest.evidence.find((x) => x.kind === "run");
        return ref && ref.kind === "run" ? ref.run : null;
      }
      const n = Number(editRun.value);
      return editRun.value !== "" && Number.isInteger(n) ? n : null;
    };
    const editContent = (): ClaimContent => {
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
    const control: AttachControl | null = o.attach
      ? createAttachControl({ name: claim, record, view: () => claimView(record.entries(), claim), onScreen, titles: o.attach.titles, focusFallback: () => [edit] })
      : null;

    const fillRuns = (entries: readonly EvidenceEntry[], chosen: number | null): void => {
      const options = [el("option", { value: "" }, o.boxWords.noRun)];
      for (const c of o.runChoices(entries)) options.push(el("option", { value: String(c.run) }, c.description === "" ? c.label : `${c.label}: ${c.description}`));
      if (chosen !== null && !options.some((x) => x.value === String(chosen))) options.push(el("option", { value: String(chosen) }, runLabel(chosen)));
      editRun.replaceChildren(...options);
      editRun.value = chosen === null ? "" : String(chosen);
    };
    const closeEdit = (): void => {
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
      editText.value = c.latest.text;
      const ref = c.latest.evidence.find((x) => x.kind === "run");
      fillRuns(record.entries(), ref && ref.kind === "run" ? ref.run : null);
      editForm.hidden = false;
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
    make.addEventListener("click", () => {
      const d = planMakeClaim(record.entries(), claim);
      if (d) record.append(d);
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

    li.append(pin, form, text, editForm, chipsSlot, marks, actions);
    if (subqOn) li.append(attachRow);
    if (control) li.append(control.ask, control.group);
    addStory(li, claim);

    const update = (entries: readonly EvidenceEntry[]): void => {
      const c = latestOf(entries);
      if (!c) return;
      const fw = c.form === "think" ? W["W-CL-think"] : W["W-CL-claim"];
      li.dataset.form = c.form;
      form.textContent = shown(fw);
      if (fw.draft) form.dataset.wording = "draft";
      text.textContent = c.latest.text;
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
    const fw = c.form === "think" ? W["W-CL-think"] : W["W-CL-claim"];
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

  // Plan 021, unit OX9: the new "I think" card "Test this" opens (not yet in the record), first in the pinned strip.
  let pendingTest: { readonly from: string; readonly li: HTMLLIElement; readonly input: HTMLTextAreaElement } | null = null;
  const makeTestCard = (from: TestFrom, TW: ClaimTestWords): { li: HTMLLIElement; input: HTMLTextAreaElement } => {
    const li = el("li", { class: "claim-card claim-test-card", "data-testid": "claim-test-card", "data-form": "think", "data-from": from.statementId });
    const formLabel = el("p", { class: "claim-form", "data-testid": "claim-form" }, shown(W["W-CL-think"]));
    markDraft(formLabel, W["W-CL-think"]);
    // The statement's words, read only, as a reference: displayed, never recorded.
    const ref = el("div", { class: "claim-test-from", "data-testid": "claim-test-from" });
    const refLabel = el("p", { class: "claim-test-from-label" }, shown(TW["W-CT-from"]));
    markDraft(refLabel, TW["W-CT-from"]);
    ref.append(refLabel, el("p", { class: "claim-test-from-words", "data-testid": "claim-test-from-words" }, from.words));
    const input = el("textarea", { rows: "3", class: "claim-edit-text", "data-testid": "claim-test-text", placeholder: shown(TW["W-CT-prompt"]), "aria-label": TW["W-CT-prompt"].text });
    const row = el("div", { class: "claim-actions" });
    const save = button("claim-test-save", TW["W-CT-save"], "claim-button claim-primary");
    const cancel = button("claim-test-cancel", TW["W-CT-cancel"], "claim-quiet");
    row.append(save, cancel);
    save.disabled = true;
    input.addEventListener("input", () => {
      save.disabled = input.value.trim() === "";
    });
    save.addEventListener("click", () => {
      const d = planTestClaim(record.entries(), { text: input.value, from: from.statementId }, o.testFromIds);
      if (!d) return;
      pendingTest = null;
      record.append(d);
      refresh();
      views.get(d.claim!)?.li.querySelector<HTMLElement>('[data-testid="claim-edit"]')?.focus();
    });
    cancel.addEventListener("click", () => {
      pendingTest = null;
      refresh();
      o.box.querySelector<HTMLElement>("textarea")?.focus();
    });
    li.append(el("span", { class: "claim-pin", "aria-hidden": "true" }), formLabel, ref, input, row);
    return { li, input };
  };

  const sync = (target: HTMLElement, items: readonly HTMLElement[]): void => {
    const now = [...target.children];
    if (now.length !== items.length || now.some((x, i) => x !== items[i])) target.replaceChildren(...items);
  };

  // Plan 020, unit CC1 (CL1's open item 5): the pinned "I think" strip gets at most the height that leaves the words
  // box whole in the tab (so its Save is in view without scrolling), never less than PINNED_MIN_PX; beyond it the strip
  // scrolls by itself. Measured on each redraw and whenever the tab or the window changes size. Not laid out (a test's
  // DOM, or the Runs tab open): nothing is set.
  const fitPinned = (): void => {
    const region = o.region;
    if (pinned.hidden || region.clientHeight === 0 || !pinned.isConnected) {
      pinned.style.removeProperty("max-height");
      if (pinned.getAttribute("style") === "") pinned.removeAttribute("style");
      return;
    }
    const r = region.getBoundingClientRect();
    const padBottom = parseFloat(getComputedStyle(region).paddingBottom) || 0;
    const max = pinnedMaxHeight({
      regionHeight: region.clientHeight - padBottom,
      boxBottom: o.box.getBoundingClientRect().bottom - r.top + region.scrollTop - region.clientTop,
      pinnedHeight: pinned.getBoundingClientRect().height,
    });
    pinned.style.maxHeight = `${max}px`;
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
    sync(pinned, [...(pendingTest ? [pendingTest.li] : []), ...m.pinned.map((c) => views.get(c.claim)!.li)]);
    sync(list, m.claims.map((c) => views.get(c.claim)!.li));
    pinned.hidden = m.pinned.length === 0 && pendingTest === null;
    fitPinned();
    list.hidden = m.claims.length === 0;

    // Sub-questions of this activity, each with the claims attached to it.
    if (subqOn) {
      const by = new Map(claimsOf(entries).map((c) => [c.claim, c]));
      subqList.replaceChildren(
        ...currentSubqs(entries).map((s) => {
          const li = el("li", { class: "claim-subq", "data-testid": "claim-subq", "data-subq": s.subQuestion });
          li.append(el("p", { class: "claim-subq-text", "data-testid": "claim-subq-text" }, s.text));
          const under = el("ul", { class: "claim-subq-claims", "data-testid": "claim-subq-claims" });
          for (const id of attachedTo(entries, s.subQuestion)) {
            const c = by.get(id);
            if (!c) continue;
            const row = el("li", { class: "claim-subq-claim", "data-testid": "claim-subq-claim", "data-claim": id });
            const off = button("claim-detach", W["W-CL-detach"], "claim-quiet");
            off.dataset.target = s.subQuestion;
            off.addEventListener("click", () => {
              const d = planClaimDetach(record.entries(), id, s.subQuestion);
              if (d) record.append(d);
            });
            row.append(el("span", {}, `${shown(W["W-CL-claim"])} ${c.latest.text}`), off);
            under.append(row);
          }
          under.hidden = under.children.length === 0;
          li.append(under);
          return li;
        }),
      );
    }

    // Past activities: their statements and sub-questions, read only, collapsed.
    const pastSubqs = subQuestionsOf(entries).filter((s) => s.page !== null && o.activityOf(s.page) !== here);
    pastList.replaceChildren(
      ...m.past.map((c) => pastCard(entries, c)),
      ...pastSubqs.map((s) => el("li", { class: "claim-subq claim-card-past", "data-testid": "claim-past-subq", "data-subq": s.subQuestion }, s.text)),
    );
    past.hidden = m.past.length + pastSubqs.length === 0;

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
  };

  // Under the central question: the claims attached to it, compactly (at most three, then a count).
  const renderUnderQuestion = (entries: readonly EvidenceEntry[]): void => {
    const slot = band?.querySelector<HTMLElement>('[data-testid="cq-attached"]');
    if (!slot) return;
    const under = underQuestion(entries, o.page, o.activityOf);
    const MAX = 3;
    const chips = under.slice(0, MAX).map((c) => {
      const t = `${W["W-CL-claim"].text} ${c.latest.text}`;
      return el("span", { class: "cq-claim", "data-testid": "cq-claim", "data-claim": c.claim, title: t }, t);
    });
    if (under.length > MAX) {
      const rest = under.slice(MAX);
      chips.push(el("span", { class: "cq-claim cq-claim-more", "data-testid": "cq-claim-more", title: rest.map((c) => c.latest.text).join("\n") }, `+${rest.length}`));
    }
    slot.replaceChildren(...chips);
  };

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
      (e.kind === "student-event" && e.name === "SimulationEnded")
    )
      refresh();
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
      cards: claimsOf(entries).map((c) => {
        const ev = claimEvidence(entries, c.claim);
        return { claim: c.claim, form: c.form, text: c.latest.text, runs: ev.runs, items: ev.items.map((i) => i.item), targets: attachedTargets(entries, c.claim), ...(c.first.from !== undefined ? { from: c.first.from } : {}) };
      }),
    };
  };
  const cards: ClaimCards = {
    save: (c) => {
      const d = planNewClaim(record.entries(), c);
      if (!d) return false;
      record.append(d);
      return true;
    },
    bindQuestion: (b) => {
      band = b;
      renderUnderQuestion(record.entries());
    },
    test: (from, TW) => {
      if (from.statementId === "") return false;
      if (pendingTest?.from !== from.statementId) {
        pendingTest = { from: from.statementId, ...makeTestCard(from, TW) };
        refresh();
      }
      pendingTest.input.focus();
      pendingTest.li.scrollIntoView?.({ block: "nearest" });
      return true;
    },
    testing: () => pendingTest?.from ?? null,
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
.claim-card[data-form="think"] {
  padding-top: 14px;
  background: #fffaf0;
  transform: rotate(-1.6deg);
  box-shadow: 0 1px 1px rgba(52, 44, 34, 0.2), 0 6px 10px -4px rgba(52, 44, 34, 0.45);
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
.claim-attach-label {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  gap: 4px;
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

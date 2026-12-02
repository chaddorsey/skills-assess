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
//
// The first half of the file is pure (no DOM) and is what most tests cover.
import {
  WILDFIRE_STATEMENTS,
  type EvidenceDraft,
  type EvidenceEntry,
  type SiblingId,
  type SignPickEntry,
  type StatementPosedBySiblingEntry,
  type StatementPosedEntry,
  type StatementResponse,
  type StatementRow,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import { createFamilyPoser, type FamilyDispatch, type FamilyPosing } from "./statement-family";
import { runChoices } from "./thinking";
import { STATEMENT_CARD_WORDS as W } from "./statement-words";

export type StatementDraft = Extract<EvidenceDraft, { kind: "statement" }>;
export type StatementTableLike = readonly Pick<StatementRow, "id" | "words">[];

// ---- Pure ---------------------------------------------------------------------------------

export function findStatement(id: unknown, table: StatementTableLike = WILDFIRE_STATEMENTS): Pick<StatementRow, "id" | "words"> | null {
  if (typeof id !== "string") return null;
  return table.find((row) => row.id === id) ?? null;
}

// `supportSeq` (plan 007, T5): the ask rung's `support` entry the policy posed
// it through; null when posed without one (the debug handle, a test).
export function posingDraft(row: Pick<StatementRow, "id" | "words">, supportSeq: number | null = null): StatementDraft {
  return { kind: "statement", statementId: row.id, presenter: "activity", words: row.words, response: null, supportSeq };
}

type PosingRef = Pick<StatementPosedEntry, "seq" | "statementId"> & Partial<Pick<StatementPosedEntry, "supportSeq">>;

// An answer given on a card the page posed: the ask rung's state
// (amendment 16), naming the support the posing was made through, if any.
export function citedDraft(posing: PosingRef, response: "agree" | "disagree", run: number): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response,
    evidence: [{ kind: "run", run }],
    prediction: null,
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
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

export function wonderDraft(posing: PosingRef, text: string): StatementDraft {
  return {
    kind: "statement",
    statementId: posing.statementId,
    posedSeq: posing.seq,
    response: "wonder",
    evidence: [],
    prediction: { text, frame: null },
    assistance: "prompted-content",
    supportSeq: posing.supportSeq ?? null,
  };
}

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

// The posing whose card a fresh load shows again: the LATEST posing in the
// record, if it was posed on the page the record is on now, no other page was
// entered since, it has no answer, and the table still holds its id with the
// same words. Otherwise null.
export function restorablePosing(entries: readonly EvidenceEntry[], table: StatementTableLike = WILDFIRE_STATEMENTS): StatementPosedEntry | null {
  let posing: StatementPosedEntry | null = null;
  for (const e of entries) if (isPosing(e)) posing = e;
  if (!posing) return null;
  const page = currentPage(entries);
  if (page === null || posing.rung !== page) return null;
  if (entries.some((e) => e.seq > posing.seq && e.kind === "rung" && e.enteredRung !== page)) return null;
  if (answersTo(entries, posing.seq).length > 0) return null;
  // Plan 007, T6: a sibling's posing only once its sign was picked.
  if (posing.presenter === "sibling" && !pickedSign(entries, posing)) return null;
  const row = findStatement(posing.statementId, table);
  return row && row.words === posing.words ? posing : null;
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

export type CardMode = "ask" | "cite" | "wonder";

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
  // The line under the buttons, if any.
  readonly note: string | null;
}

export interface StatementCard {
  // Poses the statement `id` from the table: appends the posing and shows the
  // card. Returns the posing's seq, or null (nothing appended, nothing shown)
  // for an id the table does not hold. `supportSeq` (plan 007, T5) is the ask
  // rung's support the engine posed it through; the posing and every answer to
  // it carry it. Omitted (the debug handle), they carry null.
  pose(id: string, supportSeq?: number | null): { readonly statementId: string; readonly posedSeq: number } | null;
  // Plan 007, unit T6: shows the card for a posing already in the record
  // (`posedSeq`), appending nothing. False when that seq is no posing, or the
  // table no longer holds its statement with the same words. A posing whose
  // card is already shown is left as it is (an open frame keeps its text).
  open(posedSeq: number): boolean;
  shown(): CardView | null;
  // Hides the card. Records nothing.
  close(): void;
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

// The card, in `region` (the thinking region). Appends to `record` only when
// posing and when the student answers.
export function createStatementCard(region: HTMLElement, record: EvidenceRecord, table: StatementTableLike = WILDFIRE_STATEMENTS): StatementCard {
  let live: Live | null = null;

  const remove = (): void => {
    if (!live) return;
    const hadFocus = live.root.contains(document.activeElement);
    live.root.remove();
    live = null;
    if (hadFocus) region.querySelector<HTMLElement>("textarea, button:not([disabled])")?.focus();
  };

  const show = (posing: StatementPosedEntry, words: string): void => {
    live?.root.remove();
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

    const noRun = el("p", { class: "statement-card-note", "data-testid": "statement-no-run" }, W.noRunYet);

    // -- the evidence picker (agree, disagree)
    const cite = el("div", { class: "statement-card-cite", "data-testid": "statement-cite", hidden: "" });
    const selectId = `${id}-run`;
    const runSelect = el("select", { id: selectId, "data-testid": "statement-run" });
    const useRun = el("button", { type: "button", "data-testid": "statement-use-run" }, W.useRun);
    const citeBack = el("button", { type: "button", class: "statement-card-back", "data-testid": "statement-cite-back" }, W.back);
    const citeRow = el("div", { class: "statement-card-row" });
    citeRow.append(useRun, citeBack);
    cite.append(el("label", { for: selectId }, W.pickRun), runSelect, citeRow);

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
    frame.append(frameRow);

    const status = el("p", { class: "statement-card-status", role: "status", "aria-live": "polite", "data-testid": "statement-status" });
    const close = el("button", { type: "button", class: "statement-card-close", "data-testid": "statement-close", hidden: "" }, W.close);

    root.append(text, buttons, noRun, cite, frame, status, close);
    region.prepend(root);

    const clearBlanks = (): void => {
      for (const input of Object.values(blanks)) input.value = "";
    };

    const state: Live = {
      posing,
      root,
      mode: "ask",
      citing: null,
      note: null,
      update() {
        const choices = runChoices(record.entries());
        const none = choices.length === 0;
        const answered = answersTo(record.entries(), posing.seq).length > 0;
        root.classList.toggle("statement-card-quiet", answered);
        root.dataset.mode = state.mode;
        agree.disabled = none;
        disagree.disabled = none;
        noRun.hidden = !none;
        buttons.hidden = state.mode !== "ask";
        cite.hidden = state.mode !== "cite";
        frame.hidden = state.mode !== "wonder";
        close.hidden = !answered || state.mode !== "ask";
        // The picker's choices, keeping the one already chosen (as the thinking box does).
        const chosen = runSelect.value;
        runSelect.replaceChildren(
          el("option", { value: "" }, W.pickRunNone),
          ...choices.map((c) => el("option", { value: String(c.run) }, `${c.label} — ${c.description}`)),
        );
        runSelect.value = choices.some((c) => String(c.run) === chosen) ? chosen : "";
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

    const afterAnswer = (): void => {
      state.mode = "ask";
      state.citing = null;
      state.note = W.saved;
      state.update();
      // Keep the keyboard on the card.
      buttons.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
    };

    const openCite = (response: "agree" | "disagree"): void => {
      if (runChoices(record.entries()).length === 0) return;
      state.mode = "cite";
      state.citing = response;
      state.note = null;
      runSelect.value = "";
      state.update();
      runSelect.focus();
    };
    agree.addEventListener("click", () => openCite("agree"));
    disagree.addEventListener("click", () => openCite("disagree"));
    useRun.addEventListener("click", () => {
      const run = Number(runSelect.value);
      const ok = runSelect.value !== "" && runChoices(record.entries()).some((c) => c.run === run);
      if (!ok || state.citing === null) {
        state.note = W.chooseRunFirst;
        state.update();
        runSelect.focus();
        return;
      }
      record.append(citedDraft(posing, state.citing, run));
      afterAnswer();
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
      record.append(wonderDraft(posing, sentence));
      clearBlanks();
      afterAnswer();
    });
    frameBack.addEventListener("click", () => {
      clearBlanks();
      state.mode = "ask";
      state.note = null;
      state.update();
      wonder.focus();
    });
    close.addEventListener("click", remove);

    live = state;
    state.update();
  };

  const open = (posedSeq: number): boolean => {
    const posing = record.entries().find((e): e is StatementPosedEntry => e.seq === posedSeq && isPosing(e));
    if (!posing) return false;
    const row = findStatement(posing.statementId, table);
    if (!row || row.words !== posing.words) return false;
    if (live?.posing.seq === posing.seq) return true;
    show(posing, row.words);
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
    if (!live || e.kind !== "student-event") return;
    if (e.name === "SimulationStarted") live.discardFrame();
    else if (e.name === "SimulationEnded") live.update();
  });

  // A reload brings back the latest posing on this page that has no answer yet.
  const restored = restorablePosing(record.entries(), table);
  if (restored) show(restored, findStatement(restored.statementId, table)!.words);

  return {
    pose(id, supportSeq = null) {
      const row = findStatement(id, table);
      if (!row) return null;
      const posing = record.append(posingDraft(row, supportSeq)) as StatementPosedEntry;
      show(posing, row.words);
      return { statementId: posing.statementId, posedSeq: posing.seq };
    },
    open,
    shown() {
      if (!live) return null;
      return {
        statementId: live.posing.statementId,
        posedSeq: live.posing.seq,
        words: live.root.querySelector(".statement-card-text")!.textContent ?? "",
        mode: live.mode,
        citing: live.citing,
        answered: answersTo(record.entries(), live.posing.seq).length > 0,
        noRun: runChoices(record.entries()).length === 0,
        runs: runChoices(record.entries()).map((c) => c.run),
        note: live.note,
      };
    },
    close: remove,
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
}

// The page's family, for posing (plan 007, T6): its siblings in slot order and
// the page's dispatcher. Absent without `family=`.
export interface StatementFamily {
  readonly siblings: readonly SiblingId[];
  readonly dispatch: FamilyDispatch;
}

// Mounted from main.ts with the thinking box (only with `engine=causal`).
// Without `family`, exactly T3's and T5's page card. With it, the engine's
// statements are posed by a sibling (features/statement-family.ts), and the
// debug handle gains `poseByFamily(id)`, which poses through the same path
// (the real dispatcher, source `rules`, the real sign action) with no
// support, as `pose(id)` poses on the card with none.
export function mountStatement(ctx: Pick<FeatureContext, "surface" | "debug">, record: EvidenceRecord, family?: StatementFamily): StatementPoser {
  const card = createStatementCard(ctx.surface.thinking, record);
  const poser = family && family.siblings.length > 0 ? createFamilyPoser({ record, dispatch: family.dispatch, siblings: family.siblings }) : null;
  ctx.debug.statement = {
    pose: (id: unknown) => (typeof id === "string" ? card.pose(id) : null),
    card: () => JSON.parse(JSON.stringify(card.shown())) as CardView | null,
    ...(poser
      ? { poseByFamily: async (id: unknown): Promise<FamilyPosing | null> => (typeof id === "string" ? poser.pose(id, null) : null) }
      : {}),
  };
  if (!poser) return { presenter: "activity", pose: (id, supportSeq) => card.pose(id, supportSeq) !== null, card };
  return {
    presenter: "sibling",
    pose(id, supportSeq) {
      if (findStatement(id) === null) return false;
      void poser.pose(id, supportSeq).catch((e: unknown) => console.warn("a sibling could not pose a statement:", e));
      return true;
    },
    card,
  };
}

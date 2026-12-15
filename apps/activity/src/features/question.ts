// Plan 020, unit CQ1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section A, "Owner's
// answers" and "Units"; docs/completion/020-CQ1.md): the central question, a common feature read from the curriculum's
// K16 member (`questions`), only with question=1 (features/question-switch.ts; loaded on demand by main.ts).
//
// The owner, verbatim: "one per activity"; "no for now [the student cannot edit the activity's question]"; "only
// claims the student attaches will show under the question"; "The question should stay at the top center of the
// screen."; and on the open page (2026-12-08): "They should also be able to write their own -- that should be the
// default we urge them to "What question are you exploring?" with a link to "Not sure? Choose a question to
// investigate" that expands a list of question buttons to click."
//
//  - An activity page shows its activity's approved question, fixed, in the plain font, at the top centre in a band of
//    its own (question-switch.ts `reserveQuestionBand`), and records it once per page (a `question-set` entry, source
//    "activity"; a reload of a page that already has it writes nothing).
//  - The open page (no fixed question) shows a text field (W-CQ-write) set by Enter or Save (W-CQ-save), and under it
//    the link W-CQ-choose-link, which expands one button per activity question. Setting a question appends a
//    `question-set` entry ("written" with the student's text, or "chosen" with the activity); the set question then
//    shows as an activity question does, with Change question (W-CQ-change) to open the field again. A reload shows
//    the question in force (the page's latest entry).
//  - Under the question, an empty slot (`data-testid="cq-attached"`) where unit Q2 will list the claims the student
//    attaches. Nothing is shown there now.
//  - A curriculum without the member (wildfire, the Lab, Connected Bio), or a page in no activity, shows nothing; the
//    reason is on __hazbot.questionRefused.
// Plan 021, unit OX3 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 4.3 item 2 (b); OX-D4 (b);
// docs/completion/021-OX3.md): on the open page, once the student has written a question, a small panel under the band
// holds a prompt (W-CQ-vars-prompt, draft), one toggle chip per variable of the curriculum's starter vocabulary (the
// approved starter words in a new place: W-CQ-vars-<id>, approved-reuse) and a Save (W-CQ-vars-save, approved-reuse).
// The chips start pressed where the member's keyword table (`questions.variables`, PROPOSED) names the variable in the
// question. Save appends a `question-set` entry that is the same question with `variables` (the chips pressed, in the
// vocabulary's order; possibly none). The panel shows while the written question in force has no `variables`, not
// while the field is open, and only when every one of its rows may be shown (today: drafts=1 only), so without them the
// band is exactly as before and a written question is recorded without the field. A chosen question has no chips (its
// relevance is exact: engine/external/open-relevance.ts).
// Debug: __hazbot.question (status(), and set/choose for tests: the same paths as the controls).
import type { Curriculum, EvidenceEntry } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { questionChanges, questionOf, questionText } from "../evidence/question";
import { questionVariables } from "../evidence/question-variables";
import { scaffoldWording } from "./scaffold-words";
import { QUESTION_BAND_PX, questionPlace, reserveQuestionBand, type QuestionPlace } from "./question-switch";

export interface QuestionContext {
  readonly root: HTMLElement;
  readonly curriculum: Curriculum | undefined;
  readonly record: Pick<EvidenceRecord, "append" | "entries">;
  readonly page: string;
  readonly search: string;
  readonly debug: Record<string, unknown>;
}

export interface QuestionStatus {
  readonly page: string;
  readonly kind: "activity" | "open";
  // The question in force: its source, activity and words (null on the open page before one is set).
  readonly source: "activity" | "chosen" | "written" | null;
  readonly activity: string | null;
  readonly text: string | null;
  // Whether the open page's field (and the link) is showing.
  readonly editing: boolean;
  readonly choicesOpen: boolean;
  // Plan 021, OX3: the question in force's confirmed variables (null: none confirmed), and the chips pressed now while
  // the chips panel shows (null: not showing).
  readonly variables?: readonly string[] | null;
  readonly chips?: readonly string[] | null;
}

export interface QuestionView {
  readonly el: HTMLElement;
  status(): QuestionStatus;
  // The open page only: the same paths as the field and the list's buttons. False when nothing was set.
  write(raw: string): boolean;
  choose(activity: string): boolean;
  // Plan 021, OX3: the chips panel's Save, with the chips given (or those pressed now). False when the panel is not
  // showing or an id is not a chip.
  confirmVariables(ids?: readonly string[]): boolean;
  // Plan 020, unit CX1: a place beside the question for another feature's small control (the context slides' re-open
  // control, features/context.ts). Created on the first call, so without a caller the band is exactly as before.
  aside(): HTMLElement;
}

const STYLE_ID = "central-question-feature-style";
const CSS = `
.cq-band {
  position: fixed;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  box-sizing: border-box;
  width: max-content;
  max-width: min(860px, calc(100vw - 32px));
  max-height: ${QUESTION_BAND_PX - 4}px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font: 600 16px/1.3 system-ui, sans-serif;
  color: #2f2a24;
  text-align: center;
}
.cq-line { display: flex; align-items: baseline; justify-content: center; gap: 10px; max-width: 100%; }
.cq-text {
  margin: 0;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.cq-text[hidden], .cq-change[hidden], .cq-write[hidden], .cq-choose-link[hidden], .cq-choices[hidden] { display: none; }
.cq-change, .cq-choose-link {
  padding: 0;
  border: 0;
  background: none;
  font: 400 13px/1.3 system-ui, sans-serif;
  color: #1a5fb4;
  text-decoration: underline;
  cursor: pointer;
  white-space: nowrap;
}
.cq-write { display: flex; gap: 6px; align-items: center; }
.cq-input {
  width: min(520px, calc(100vw - 140px));
  padding: 5px 8px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #fff;
  font: 400 15px/1.3 system-ui, sans-serif;
  color: inherit;
}
.cq-save {
  padding: 5px 12px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #f7f4ef;
  font: 500 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-choices {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 4px;
  width: min(620px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.12), 0 8px 24px rgba(52, 44, 34, 0.18);
}
.cq-choice {
  padding: 6px 10px;
  border: 1px solid rgba(52, 44, 34, 0.2);
  border-radius: 6px;
  background: #f7f4ef;
  font: 400 15px/1.3 system-ui, sans-serif;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.cq-choice:hover, .cq-save:hover { background: #ece8e1; }
.cq-band button:focus-visible, .cq-input:focus-visible { outline: 3px solid #1a5fb4; outline-offset: 1px; }
.cq-attached:empty { display: none; }
.cq-vars[hidden] { display: none; }
.cq-vars {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-top: 4px;
  width: max-content;
  max-width: min(760px, calc(100vw - 32px));
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(52, 44, 34, 0.12), 0 6px 18px rgba(52, 44, 34, 0.16);
  font: 400 14px/1.3 system-ui, sans-serif;
}
.cq-vars-prompt { margin: 0; font-weight: 600; }
.cq-var {
  padding: 3px 10px;
  border: 1px solid rgba(52, 44, 34, 0.3);
  border-radius: 999px;
  background: #f7f4ef;
  font: 400 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-var[aria-pressed="true"] { background: #1a5fb4; border-color: #1a5fb4; color: #fff; }
.cq-vars-save {
  padding: 3px 12px;
  border: 1px solid rgba(52, 44, 34, 0.35);
  border-radius: 6px;
  background: #f7f4ef;
  font: 500 14px/1.3 system-ui, sans-serif;
  color: inherit;
  cursor: pointer;
}
.cq-aside { flex: none; align-self: center; }
.cq-aside .context-reopen { position: static; }
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const x = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
  if (text !== undefined) x.textContent = text;
  return x;
};

// A wording row's words for a control, marked when a draft; null when the row may not be shown here.
function words(id: string, search: string, table: Curriculum["questions"]): { text: string; draft: boolean } | null {
  return table ? scaffoldWording(id, search, table.wording.rows) : null;
}
const label = (w: { text: string; draft: boolean }): string => (w.draft ? `${w.text} [draft]` : w.text);

// The words a question-set entry stands for: the curriculum's approved question, or the student's own.
export function questionWords(entry: Pick<EvidenceEntry & { kind: "question-set" }, "source" | "activity" | "text">, curriculum: Curriculum | undefined): string | null {
  if (entry.source === "written") return entry.text;
  return curriculum?.questions?.rows.find((r) => r.activity === entry.activity)?.text ?? null;
}

// Plan 031, unit W1: `search` (the page's merged parameters): a proposed question shows only with drafts=1.
export function placeOf(curriculum: Curriculum | undefined, page: string, search = ""): QuestionPlace {
  return questionPlace(curriculum?.questions, curriculum?.id ?? null, page, search);
}

export function mountQuestion(c: QuestionContext): QuestionView | null {
  const place = placeOf(c.curriculum, c.page, c.search);
  if (place.kind === "none") {
    c.debug.questionRefused = `question=1 is refused: ${place.why}`;
    return null;
  }
  const member = c.curriculum!.questions!;
  reserveQuestionBand(c.root);
  if (!document.getElementById(STYLE_ID)) {
    const style = el("style", { id: STYLE_ID });
    style.textContent = CSS;
    document.head.append(style);
  }

  const band = el("section", { class: "cq-band", "data-testid": "central-question", "data-kind": place.kind });
  const line = el("div", { class: "cq-line" });
  const text = el("p", { class: "cq-text", "data-testid": "cq-text" });
  line.append(text);
  band.append(line);
  // The slot under the question where unit Q2 lists the claims the student attaches (the owner: "only claims the
  // student attaches will show under the question"). Empty, and so not displayed, until then.
  const attached = el("div", { class: "cq-attached", "data-testid": "cq-attached", "aria-live": "polite" });

  let editing = false;
  let choicesOpen = false;
  let show: () => void = () => {};
  let write: (raw: string) => boolean = () => false;
  let choose: (activity: string) => boolean = () => false;
  let confirmVariables: (ids?: readonly string[]) => boolean = () => false;
  let chipsNow: () => readonly string[] | null = () => null;

  if (place.kind === "activity") {
    // Plan 031, unit W1: a proposed question (drafts=1 only) is marked as every draft word is: "[draft]" and
    // data-wording="draft" (features/scaffold-words.ts's convention). An approved question is shown as before.
    text.textContent = place.draft === true ? label({ text: place.text, draft: true }) : place.text;
    text.title = place.text;
    if (place.draft === true) band.dataset.wording = "draft";
    band.dataset.activity = place.activity;
    // Recorded once per page: a reload of a page whose question is already in force writes nothing.
    const draft = { kind: "question-set", source: "activity", activity: place.activity, text: null } as const;
    if (questionChanges(questionOf(c.record.entries(), c.page), draft)) c.record.append(draft);
  } else {
    const writeWords = words("W-CQ-write", c.search, member);
    const linkWords = words("W-CQ-choose-link", c.search, member);
    const saveWords = words("W-CQ-save", c.search, member);
    const changeWords = words("W-CQ-change", c.search, member);
    const change = el("button", { type: "button", class: "cq-change", "data-testid": "cq-change" });
    if (changeWords) {
      change.textContent = label(changeWords);
      if (changeWords.draft) change.dataset.wording = "draft";
      line.append(change);
    }
    const form = el("form", { class: "cq-write", "data-testid": "cq-write" });
    const input = el("input", { type: "text", class: "cq-input", "data-testid": "cq-input", maxlength: "200", autocomplete: "off" });
    if (writeWords) {
      input.placeholder = writeWords.text;
      input.setAttribute("aria-label", writeWords.text);
    }
    form.append(input);
    if (saveWords) {
      const save = el("button", { type: "submit", class: "cq-save", "data-testid": "cq-save" }, label(saveWords));
      if (saveWords.draft) save.dataset.wording = "draft";
      form.append(save);
    }
    const link = el("button", { type: "button", class: "cq-choose-link", "data-testid": "cq-choose-link", "aria-expanded": "false" });
    if (linkWords) link.textContent = label(linkWords);
    const list = el("div", { class: "cq-choices", "data-testid": "cq-choices", role: "group" });
    list.hidden = true;
    for (const r of member.rows) {
      const b = el("button", { type: "button", class: "cq-choice", "data-testid": "cq-choice", "data-activity": r.activity }, r.text);
      b.addEventListener("click", () => choose(r.activity));
      list.append(b);
    }
    if (linkWords) list.setAttribute("aria-label", linkWords.text);
    band.append(form);
    if (linkWords) band.append(link, list);

    // Plan 021, OX3: the chips panel, built only when the member has a keyword table and every row may be shown.
    const table = member.variables;
    const promptWords = table ? words("W-CQ-vars-prompt", c.search, member) : null;
    const varsSaveWords = table ? words("W-CQ-vars-save", c.search, member) : null;
    const chipWords = table ? table.variables.map((v) => [v.variable, words(`W-CQ-vars-${v.variable}`, c.search, member)] as const) : [];
    const chipsOn = table !== undefined && promptWords !== null && varsSaveWords !== null && chipWords.every(([, w]) => w !== null);
    const vars = el("div", { class: "cq-vars", "data-testid": "cq-vars", role: "group" });
    vars.hidden = true;
    const pressed = new Set<string>();
    let chipsFor: string | null = null;
    const chips: HTMLButtonElement[] = [];
    if (chipsOn) {
      const prompt = el("p", { class: "cq-vars-prompt", "data-testid": "cq-vars-prompt", id: "cq-vars-prompt" }, label(promptWords));
      if (promptWords.draft) prompt.dataset.wording = "draft";
      vars.setAttribute("aria-labelledby", "cq-vars-prompt");
      vars.append(prompt);
      for (const [id, w] of chipWords) {
        const b = el("button", { type: "button", class: "cq-var", "data-testid": "cq-var", "data-variable": id, "aria-pressed": "false" }, label(w!));
        if (w!.draft) b.dataset.wording = "draft";
        b.addEventListener("click", () => {
          if (pressed.has(id)) pressed.delete(id);
          else pressed.add(id);
          b.setAttribute("aria-pressed", String(pressed.has(id)));
        });
        chips.push(b);
        vars.append(b);
      }
      const save = el("button", { type: "button", class: "cq-vars-save", "data-testid": "cq-vars-save" }, label(varsSaveWords));
      if (varsSaveWords.draft) save.dataset.wording = "draft";
      save.addEventListener("click", () => confirmVariables());
      vars.append(save);
      band.append(vars);
    }
    // Shows the panel while the written question in force has no variables (and the field is closed); the chips start
    // pressed from the keyword table, once per question text.
    const showChips = (now: ReturnType<typeof questionOf>): void => {
      const due = chipsOn && !editing && now !== null && now.source === "written" && now.text !== null && now.variables === undefined;
      vars.hidden = !due;
      if (!due) return;
      if (chipsFor !== now.text) {
        chipsFor = now.text;
        pressed.clear();
        for (const v of questionVariables(now.text!, table!)) pressed.add(v);
        for (const b of chips) b.setAttribute("aria-pressed", String(pressed.has(b.dataset.variable!)));
      }
    };
    chipsNow = () => (vars.hidden ? null : table!.variables.map((v) => v.variable).filter((v) => pressed.has(v)));

    const setOpen = (open: boolean): void => {
      choicesOpen = open;
      list.hidden = !open;
      link.setAttribute("aria-expanded", String(open));
    };
    show = () => {
      const now = questionOf(c.record.entries(), c.page);
      const shown = now === null ? null : questionWords(now, c.curriculum);
      text.textContent = shown ?? "";
      text.title = shown ?? "";
      text.hidden = editing || shown === null;
      change.hidden = editing || shown === null;
      form.hidden = !editing;
      link.hidden = !editing;
      if (!editing) setOpen(false);
      band.dataset.source = now?.source ?? "";
      showChips(now);
    };
    const set = (draft: { readonly source: "written" | "chosen"; readonly activity: string | null; readonly text: string | null }): boolean => {
      const full = { kind: "question-set" as const, ...draft };
      if (questionChanges(questionOf(c.record.entries(), c.page), full)) c.record.append(full);
      editing = false;
      show();
      return true;
    };
    write = (raw) => {
      const t = questionText(raw);
      if (t === null) return false;
      input.value = "";
      return set({ source: "written", activity: null, text: t });
    };
    choose = (activity) => {
      if (!member.rows.some((r) => r.activity === activity)) return false;
      return set({ source: "chosen", activity, text: null });
    };
    confirmVariables = (ids) => {
      const now = questionOf(c.record.entries(), c.page);
      if (vars.hidden || now === null || now.source !== "written") return false;
      const order = table!.variables.map((v) => v.variable);
      const chosen = ids ?? order.filter((v) => pressed.has(v));
      if (!chosen.every((v) => order.includes(v))) return false;
      const variables = order.filter((v) => chosen.includes(v));
      const full = { kind: "question-set" as const, source: "written" as const, activity: null, text: now.text, variables };
      if (questionChanges(now, full)) c.record.append(full);
      show();
      return true;
    };
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      write(input.value);
    });
    link.addEventListener("click", () => setOpen(!choicesOpen));
    change.addEventListener("click", () => {
      editing = true;
      const now = questionOf(c.record.entries(), c.page);
      input.value = now?.source === "written" ? (now.text ?? "") : "";
      show();
      input.focus();
    });
    editing = questionOf(c.record.entries(), c.page) === null;
    show();
  }
  band.append(attached);
  document.body.append(band);

  let aside: HTMLElement | null = null;
  const view: QuestionView = {
    el: band,
    aside: () => {
      if (!aside) {
        aside = el("span", { class: "cq-aside", "data-testid": "cq-aside" });
        line.append(aside);
      }
      return aside;
    },
    status: () => {
      const now = questionOf(c.record.entries(), c.page);
      return {
        page: c.page,
        kind: place.kind,
        source: now?.source ?? null,
        activity: now?.activity ?? null,
        text: now === null ? null : questionWords(now, c.curriculum),
        editing,
        choicesOpen,
        variables: now?.variables ?? null,
        chips: chipsNow(),
      };
    },
    write: (raw) => write(raw),
    choose: (a) => choose(a),
    confirmVariables: (ids) => confirmVariables(ids),
  };
  c.debug.question = view;
  return view;
}

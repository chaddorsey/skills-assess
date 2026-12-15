// Plan 010, unit C11 (docs/completion/C11.md): the pre-simulation opening. A
// short captioned clip that introduces the scenario, then the owner's two open
// questions with a response field each, replacing the clip; and an always-live
// "Start Exploring" that dismisses it at any moment.
//
// The switch: `opening=modal` (form A, a modal over the page) or
// `opening=beside` (form B, beside the simulation in the page's own left
// column) in the page's URL (the style of `tour=1`, `inspect=1`).
// Plan 028, unit OG (plan 028 section 10; the owner, 2026-12-11: "opening clip should show on all simulation families
// ... on first activity load by default."): ON by default. Without the switch, when main.ts passes `byDefault` (the
// defaults profile on, not a users view: defaults.ts `openingByDefault`), the opening shows in that form (the modal),
// on its page only, until this record holds its `dismissed` entry. `opening=0` turns it off (nothing created, nothing
// written, no refusal); any other value but the two forms is off with a stated reason, as before. With no switch and
// no `byDefault` (the profile off: the Playwright build, `defaults=off`), nothing is created and the page is exactly
// what it was. Was: "Default off: without it, or with any other value, `mountOpening` returns null before anything is
// created, nothing is written to the record, and the page is exactly what it was."
// Only on the first page of each simulation's first
// activity (plan 019 A2: the page's curriculum's `opening`, curricula/<id>/index.ts: wildfire a2p3, flood
// a1p7); on any other page, or a simulation with no opening, nothing is shown.
//
// Never a hold: "Start Exploring" is never disabled, and the questions can be
// reached at once ("Go to the questions"), without waiting for the clip. In
// form B nothing covers the simulation and the student may use it while the
// opening is up. Nothing here operates the simulation.
//
// The record (packages/contracts/src/evidence.ts, OpeningEntry; checked by
// evidence/opening.ts): a `shown` entry when it is put up; an `answer` entry
// per saved version of an answer (when the student leaves a field, or presses
// "Start Exploring"; nothing for an empty answer or one unchanged since its
// latest version); a `dismissed` entry when it is dismissed. Nothing is sent
// anywhere: the text stays in the local record, unredacted (the owner's
// point 4).
//
// Order (the owner's Q7): while the opening is up `busy()` is true; the page
// passes it to the engine (as the tour's) and makes the wordless tour wait for
// `whenDismissed` (features/tour-mount.ts), so the opening comes first, then
// the tour (with `tour=1`), then the existing rules.
//
// The first half of the file is pure (no DOM) and is what most unit tests cover.
import {
  OPENING_FORMS,
  OPENING_SCENARIO_CAPTIONS,
  OPENING_WORDS,
  type EvidenceDraft,
  type EvidenceEntry,
  type OpeningAnswerEntry,
  type OpeningContent,
  type OpeningForm,
  type OpeningId,
  type OpeningQuestionId,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import { draftsOn, scaffoldWording } from "./scaffold-words";
import { buildDeckModal, buildStepper, contextChoice, createContextState, deckForm, putUp, resolveDeck, stepperWords, takeDown, type ContextChoice, type Words } from "./context";
import { pageSearch } from "../defaults";
import { curriculumOf } from "../curricula/index";

// ---- Pure: the switch, the page, versions ---------------------------------------------

export const OPENING_PARAM = "opening";

// The form the URL asks for: null when the switch is absent; "invalid"
// for any value other than the two forms (off, with a stated reason).
// Plan 028, unit OG: "off" for `opening=0`, the explicit off value (a named parameter wins over the default, as a
// profile member is turned off by the URL: defaults.ts). Was: "0" was "invalid" too (off, with the refusal reason).
export const OPENING_OFF = "0";
export function openingForm(search: string): OpeningForm | null | "invalid" | "off" {
  const v = new URLSearchParams(search).get(OPENING_PARAM);
  if (v === null) return null;
  if (v === OPENING_OFF) return "off";
  return (OPENING_FORMS as readonly string[]).includes(v) ? (v as OpeningForm) : "invalid";
}

// The opening for a simulation's page: only its one first page.
// Plan 019, unit A2: from the curriculum of the simulation (its `opening` member), not a table keyed by the simulation.
export function openingFor(sim: string, page: string): OpeningContent | null {
  const c = curriculumOf(sim)?.opening ?? null;
  return c !== null && c.page === page ? c : null;
}

export const isOpeningAnswer = (e: EvidenceEntry): e is OpeningAnswerEntry => e.kind === "opening" && e.phase === "answer";

// True when the record already holds a dismissal of this opening (a reload
// after it was dismissed: it is not shown again).
export function openingDismissed(entries: readonly EvidenceEntry[], id: OpeningId): boolean {
  return entries.some((e) => e.kind === "opening" && e.openingId === id && e.phase === "dismissed");
}

// The latest saved version of one question's answer, or null.
export function latestAnswer(entries: readonly EvidenceEntry[], id: OpeningId, questionId: OpeningQuestionId): OpeningAnswerEntry | null {
  let latest: OpeningAnswerEntry | null = null;
  for (const e of entries) if (isOpeningAnswer(e) && e.openingId === id && e.questionId === questionId && (!latest || e.version > latest.version)) latest = e;
  return latest;
}

export type OpeningAnswerDraft = Extract<EvidenceDraft, { kind: "opening"; phase: "answer" }>;

// The entry a save should append, or null: nothing for an empty answer
// (trimmed), nothing when the text equals the latest version. Versions count
// from 1 per opening and question; `previousSeq` is the previous version's seq.
export function planAnswer(entries: readonly EvidenceEntry[], content: OpeningContent, shownSeq: number, questionId: OpeningQuestionId, text: string): OpeningAnswerDraft | null {
  const t = text.trim();
  if (t === "") return null;
  const latest = latestAnswer(entries, content.id, questionId);
  if (latest && latest.text === t) return null;
  const question = content.questions.find((q) => q.id === questionId)!.text;
  return {
    kind: "opening",
    openingId: content.id,
    phase: "answer",
    shownSeq,
    questionId,
    question,
    text: t,
    version: latest ? latest.version + 1 : 1,
    previousSeq: latest ? latest.seq : null,
    // Asked by the activity, naming no content of an answer, and by no support
    // entry (contracts engine.ts: `prompted-neutral`; evidence.ts OpeningEntry).
    assistance: "prompted-neutral",
    supportSeq: null,
  };
}

// ---- The opening's state (no DOM) ------------------------------------------------------

export interface OpeningState {
  // True from creation until dismissed: the engine does nothing and the tour waits.
  busy(): boolean;
  // Resolves when the opening is dismissed.
  readonly whenDismissed: Promise<void>;
  // The `shown` entry's seq; null before `show()`.
  shownSeq(): number | null;
  // Writes the `shown` entry (once).
  show(): void;
  // Saves one field's text (a new version, or nothing). Before `show()` or after dismissal, nothing.
  save(questionId: OpeningQuestionId, text: string): void;
  // Writes the `dismissed` entry (once) and resolves `whenDismissed`.
  dismiss(): void;
}

export function createOpeningState(record: Pick<EvidenceRecord, "append" | "entries">, content: OpeningContent, form: OpeningForm): OpeningState {
  let shown: number | null = null;
  let dismissed = false;
  let resolve: () => void = () => {};
  const whenDismissed = new Promise<void>((r) => (resolve = r));
  return {
    busy: () => !dismissed,
    whenDismissed,
    shownSeq: () => shown,
    show() {
      if (shown !== null || dismissed) return;
      shown = record.append({ kind: "opening", openingId: content.id, phase: "shown", form }).seq;
    },
    save(questionId, text) {
      if (shown === null || dismissed) return;
      const draft = planAnswer(record.entries(), content, shown, questionId, text);
      if (draft) record.append(draft);
    },
    dismiss() {
      if (dismissed) return;
      dismissed = true;
      if (shown !== null) record.append({ kind: "opening", openingId: content.id, phase: "dismissed", shownSeq: shown });
      resolve();
    },
  };
}

// The engine's `busy` (engine/index.ts, option `busy`) from the page's tour
// and opening, either of which may be absent: true while either is busy;
// undefined when both are absent, so the engine is given no `busy` at all,
// exactly as before either existed.
export function busyOf(...parts: readonly ({ busy(): boolean } | null)[]): (() => boolean) | undefined {
  const present = parts.filter((p): p is { busy(): boolean } => p !== null);
  if (present.length === 0) return undefined;
  if (present.length === 1) return () => present[0]!.busy();
  return () => present.some((p) => p.busy());
}

// ---- The page ---------------------------------------------------------------------------

export interface Opening {
  readonly form: OpeningForm;
  // Plan 020, CX1: null when the modal holds a context deck only (context=1 on a page with no opening, or with the
  // opening switch off or its opening already dismissed).
  readonly content: OpeningContent | null;
  busy(): boolean;
  readonly whenDismissed: Promise<void>;
  // Puts the opening on the page and writes its `shown` entry. Called by
  // main.ts once every other feature is mounted (the thinking region is
  // filled by the thinking box first; form B goes at its top).
  attach(): void;
  // As "Start Exploring" does.
  dismiss(): void;
}

let openingCounter = 0;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

// Plan 020, unit CX1: with `context=1`, the context slides as steps between the clip and "Start Exploring"
// (features/context.ts): the clip's "Go to the questions" becomes Next and leads to the slides; the questions become a
// step after the slides, before the question card. Without it (null) the opening is built exactly as before.
export interface OpeningSteps {
  readonly root: HTMLElement;
  // The words of the clip's link to the slides (null: the link keeps "Go to the questions").
  readonly toSlides: Words | null;
  // Takes the questions view in as a step.
  adopt(questions: HTMLElement): void;
  // Shows the steps from the first (the clip is hidden by the caller); hides them (the clip is shown again).
  enter(): void;
  leave(): void;
}

// Builds the opening's elements. `on.save` is called when the student leaves
// a field (its `change`) and for both fields on "Start Exploring", then
// `on.start`; switching between the clip and the questions is local.
// Plan 018, unit I3: `caption`, the scenario caption's words as scaffoldWording gives them (null: none drawn).
export function buildOpening(
  content: OpeningContent,
  form: OpeningForm,
  on: { save(q: OpeningQuestionId, text: string): void; start(): void },
  prefill: Partial<Record<OpeningQuestionId, string>> = {},
  caption: { readonly text: string; readonly draft: boolean } | null = null,
  steps: OpeningSteps | null = null,
) {
  const n = ++openingCounter;
  const root = form === "modal" ? el("dialog") : el("section");
  root.className = `opening opening-${form}`;
  root.dataset.testid = "opening";
  root.dataset.form = form;
  const transcriptId = `opening-transcript-${n}`;
  root.setAttribute("aria-labelledby", transcriptId);

  // The captions, burned into the clip, as text for assistive technology.
  const transcript = el("div", { id: transcriptId, class: "visually-hidden", "data-testid": "opening-transcript" });
  for (const c of content.clip.captions) transcript.appendChild(el("p", {}, c));

  const clip = el("div", { class: "opening-clip", "data-testid": "opening-clip" });
  const video = el("video", { "data-testid": "opening-video", src: content.clip.src, poster: content.clip.poster, autoplay: "", muted: "", playsinline: "", preload: "auto", "aria-describedby": transcriptId });
  video.muted = true;
  video.playsInline = true;
  const toQuestions = el("button", { type: "button", class: "opening-link", "data-testid": "opening-to-questions" }, OPENING_WORDS.toQuestions);
  if (steps?.toSlides) {
    toQuestions.textContent = steps.toSlides.draft ? `${steps.toSlides.text} [draft]` : steps.toSlides.text;
    if (steps.toSlides.draft) toQuestions.dataset.wording = "draft";
  }
  clip.append(video, toQuestions);

  const questions = el("div", { class: "opening-questions", "data-testid": "opening-questions" });
  questions.hidden = true;
  const fields = new Map<OpeningQuestionId, HTMLTextAreaElement>();
  for (const q of content.questions) {
    const id = `opening-${n}-${q.id}`;
    const label = el("label", { for: id }, q.text);
    const area = el("textarea", { id, rows: "3", "data-testid": `opening-answer-${q.id}` });
    area.value = prefill[q.id] ?? "";
    area.addEventListener("change", () => on.save(q.id, area.value));
    fields.set(q.id, area);
    questions.append(label, area);
  }
  const watchAgain = el("button", { type: "button", class: "opening-link", "data-testid": "opening-watch-again" }, OPENING_WORDS.watchAgain);
  questions.appendChild(watchAgain);
  // Plan 018, I3: the scenario caption, only when its words may be shown (TD5); a draft is marked.
  // Plan 031 iteration 3, I3-T2 (the owner, 2026-12-14: "During the intro video in floods, the \"This is Silverton\" text
  // is visible."): it is no longer drawn under the clip, where it showed beside the video's own burned-in captions while
  // it played. It heads the questions, shown after the clip (its end, or "to questions"). With the context deck
  // (`steps`) it is not drawn at all: the deck's own slide says it (W-CX-a1p7-3-body, "This is Silverton, a small town
  // on a river, long ago. ..."). Was: under the clip, before the "to questions" link.
  if (caption && !steps) {
    const p = el("p", { class: "opening-caption", "data-testid": "opening-caption" }, caption.draft ? `${caption.text} [draft]` : caption.text);
    if (caption.draft) p.dataset.wording = "draft";
    questions.insertBefore(p, questions.firstChild);
  }

  // Never disabled: it dismisses the opening at any moment.
  const start = el("button", { type: "button", class: "opening-start", "data-testid": "opening-start" }, OPENING_WORDS.startExploring);

  const credits = el("details", { class: "opening-credits", "data-testid": "opening-credits" });
  credits.appendChild(el("summary", {}, OPENING_WORDS.credits));
  const list = el("ul");
  for (const c of content.credits) {
    const li = el("li");
    const a = el("a", { href: c.sourceUrl, target: "_blank", rel: "noopener noreferrer" }, c.title);
    li.append(a, `, ${c.author}. `);
    if (c.licenceUrl !== null) li.appendChild(el("a", { href: c.licenceUrl, target: "_blank", rel: "noopener noreferrer" }, c.licence));
    else li.append(c.licence);
    li.append(".");
    list.appendChild(li);
  }
  credits.append(list, el("p", {}, OPENING_WORDS.creditsChanged));
  // Plan 028, unit SQ (was: always): the DoD line only for an opening whose clip holds DoD footage (contracts dodFootage).
  if (content.dodFootage === true) credits.appendChild(el("p", {}, OPENING_WORDS.creditsDod));

  if (steps) steps.adopt(questions);
  root.append(transcript, clip, steps ? steps.root : questions, start, credits);

  const pause = () => {
    try {
      video.pause();
    } catch {
      // Nothing to pause.
    }
  };
  const showQuestions = () => {
    pause();
    clip.hidden = true;
    if (steps) steps.enter();
    else questions.hidden = false;
  };
  const showClip = () => {
    if (steps) steps.leave();
    else questions.hidden = true;
    clip.hidden = false;
    try {
      video.currentTime = 0;
      void video.play()?.catch(() => {});
    } catch {
      // A browser that cannot play it shows the poster.
    }
  };
  video.addEventListener("ended", showQuestions);
  // A clip that cannot be played must not stand between the student and the questions.
  video.addEventListener("error", showQuestions);
  toQuestions.addEventListener("click", showQuestions);
  watchAgain.addEventListener("click", showClip);
  start.addEventListener("click", () => {
    for (const [q, area] of fields) on.save(q, area.value);
    on.start();
  });
  return { root, video, fields, start, showQuestions, pause };
}

export function mountOpening(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: Pick<EvidenceRecord, "append" | "entries" | "subscribe">,
  page: string,
  onDismissed: () => void,
  search: string = pageSearch(),
  // Plan 028, unit OG: the form to show the opening in when the URL names no `opening=` (defaults.ts
  // `openingByDefault`); null (the default, and what main.ts passes with the profile off) changes nothing.
  byDefault: OpeningForm | null = null,
): Opening | null {
  // Plan 028, unit OG: the URL's own switch wins; with none, the default. A default that does not apply here (another
  // page, a curriculum with no opening, already dismissed) is silent: no refusal is written, as with no switch before.
  const named = openingForm(search);
  const asked: OpeningForm | "invalid" | null = named === null ? byDefault : named === "off" ? null : named;
  const viaDefault = named === null && asked !== null;
  // Plan 020, unit CX1: with context=1 and a deck to put up on this page, the deck (with the opening, where there is
  // one). Without the switch `contextChoice` returns null at once and reads nothing, and the opening below is unchanged.
  const choice = contextChoice(ctx.sim.key, page, record.entries(), search);
  if (choice !== null && "refused" in choice) ctx.debug.contextRefused = choice.refused;
  else if (choice !== null) return mountWithContext(ctx, record, page, onDismissed, search, choice, asked, viaDefault);
  const form = asked;
  if (form === null) return null;
  if (form === "invalid") {
    ctx.debug.openingRefused = `opening=${new URLSearchParams(search).get(OPENING_PARAM)} is refused: use opening=modal or opening=beside`;
    return null;
  }
  const content = openingFor(ctx.sim.key, page);
  if (content === null) {
    if (!viaDefault) ctx.debug.openingRefused = `opening=${form}: no opening on page "${page}" of "${ctx.sim.key}"`;
    return null;
  }
  if (openingDismissed(record.entries(), content.id)) {
    if (!viaDefault) ctx.debug.openingRefused = `opening=${form}: already dismissed in this record`;
    return null;
  }
  const state = createOpeningState(record, content, form);
  let built: ReturnType<typeof buildOpening> | null = null;
  let unsub: () => void = () => {};

  const dismiss = () => {
    if (!state.busy()) return;
    if (built) for (const [q, area] of built.fields) state.save(q, area.value);
    state.dismiss();
    unsub();
    if (built) {
      built.pause();
      const r = built.root;
      if (r instanceof HTMLDialogElement && r.open && typeof r.close === "function") r.close();
      r.remove();
    }
    delete ctx.surface.root.dataset.opening;
    onDismissed();
  };

  const opening: Opening = {
    form,
    content,
    busy: () => state.busy(),
    whenDismissed: state.whenDismissed,
    attach() {
      if (built || !state.busy()) return;
      state.show();
      const prefill: Partial<Record<OpeningQuestionId, string>> = {};
      for (const q of content.questions) prefill[q.id] = latestAnswer(record.entries(), content.id, q.id)?.text ?? "";
      // Plan 018, I3: the scenario caption (W7), through scaffoldWords only.
      const captionRow = OPENING_SCENARIO_CAPTIONS[content.id];
      const caption = captionRow ? scaffoldWording(captionRow, search) : null;
      built = buildOpening(content, form, { save: (q, t) => state.save(q, t), start: dismiss }, prefill, caption);
      if (form === "modal") {
        const d = built.root as HTMLDialogElement;
        // Escape closes a modal dialog: the same as "Start Exploring".
        d.addEventListener("cancel", (ev) => {
          ev.preventDefault();
          dismiss();
        });
        document.body.appendChild(d);
        if (typeof d.showModal === "function") d.showModal();
        else d.setAttribute("open", "");
      } else {
        ctx.surface.root.dataset.opening = "beside";
        ctx.surface.thinking.prepend(built.root);
      }
      // Leaving the page with the opening still up dismisses it (it belongs to this page only).
      unsub = record.subscribe((e) => {
        if (e.kind === "rung" && e.enteredRung !== content.page) queueMicrotask(dismiss);
      });
    },
    dismiss,
  };
  ctx.debug.opening = {
    // Plan 028, unit OG: `byDefault: true` only when shown by default (no `opening=` in the URL); absent otherwise.
    status: () => ({ form, openingId: content.id, page: content.page, busy: state.busy(), shownSeq: state.shownSeq(), ...(viaDefault ? { byDefault: true } : {}) }),
  };
  return opening;
}

// Plan 020, unit CX1: the opening's modal with a context deck (features/context.ts). With the opening (its switch on,
// on its page, not yet dismissed): clip -> slides -> know/wonder -> question card, the opening's entries written as
// before and the deck's beside them. Without it: the deck alone, opening on slide 1. Either way one "Start Exploring",
// never disabled, dismisses both; the tour and the engine wait for it as for the opening.
function mountWithContext(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: Pick<EvidenceRecord, "append" | "entries" | "subscribe">,
  page: string,
  onDismissed: () => void,
  search: string,
  choice: ContextChoice,
  // Plan 028, unit OG: the form asked for, by the URL or by default (mountOpening); `viaDefault` when by default. Was:
  // `openingForm(search)` read here, with "off" not a value.
  asked: OpeningForm | "invalid" | null,
  viaDefault: boolean,
): Opening {
  if (asked === "invalid") ctx.debug.openingRefused = `opening=${new URLSearchParams(search).get(OPENING_PARAM)} is refused: use opening=modal or opening=beside`;
  // The deck's form: the URL's `opening=modal|beside`, else the modal (the default form is the modal too).
  const form = deckForm(search);
  let content = asked === null || asked === "invalid" ? null : openingFor(ctx.sim.key, page);
  if (content !== null && openingDismissed(record.entries(), content.id)) {
    if (!viaDefault) ctx.debug.openingRefused = `opening=${form}: already dismissed in this record`;
    content = null;
  }
  const { deck, member, curriculum } = choice;
  // Plan 020, unit FR2: the question card carries the framing lines of the page entered (`page`).
  const slides = resolveDeck(deck, member, curriculum, search, content !== null, page);
  const words = stepperWords(member, curriculum, search);
  const openingState = content ? createOpeningState(record, content, form) : null;
  const deckState = createContextState(record, deck.id, form, "entry");
  let built: { root: HTMLElement; fields: Map<OpeningQuestionId, HTMLTextAreaElement> | null; pause(): void; stepper: ReturnType<typeof buildStepper> } | null = null;
  let unsub: () => void = () => {};

  const dismiss = () => {
    if (!deckState.busy()) return;
    if (built?.fields && openingState) for (const [q, area] of built.fields) openingState.save(q, area.value);
    openingState?.dismiss();
    deckState.dismiss(built ? built.stepper.reached() : 1, built ? built.stepper.count() : 1);
    unsub();
    if (built) {
      built.pause();
      takeDown(ctx, built.root);
    }
    onDismissed();
  };

  const opening: Opening = {
    form,
    content,
    busy: () => deckState.busy(),
    whenDismissed: deckState.whenDismissed,
    attach() {
      if (built || !deckState.busy()) return;
      openingState?.show();
      deckState.show();
      if (content && openingState) {
        const prefill: Partial<Record<OpeningQuestionId, string>> = {};
        for (const q of content.questions) prefill[q.id] = latestAnswer(record.entries(), content.id, q.id)?.text ?? "";
        const captionRow = OPENING_SCENARIO_CAPTIONS[content.id];
        const caption = captionRow ? scaffoldWording(captionRow, search) : null;
        let stepper: ReturnType<typeof buildStepper> | null = null;
        const hook: OpeningSteps = {
          get root() {
            return stepper!.root;
          },
          toSlides: words.next,
          adopt(questions) {
            questions.hidden = false;
            stepper = buildStepper(slides, words, draftsOn(search), questions);
            stepper.root.hidden = true;
          },
          enter() {
            stepper!.root.hidden = false;
            stepper!.go(0);
          },
          leave() {
            stepper!.root.hidden = true;
          },
        };
        const b = buildOpening(content, form, { save: (q, t) => openingState.save(q, t), start: dismiss }, prefill, caption, hook);
        b.root.dataset.context = deck.id;
        built = { root: b.root, fields: b.fields, pause: b.pause, stepper: stepper! };
      } else {
        const stepper = buildStepper(slides, words, draftsOn(search));
        const m = buildDeckModal(stepper, form, deck.id, dismiss);
        built = { root: m.root, fields: null, pause: () => {}, stepper };
      }
      putUp(ctx, built.root, form, dismiss);
      // Leaving the page with the deck still up dismisses it (it belongs to this page only).
      unsub = record.subscribe((e) => {
        if (e.kind === "rung" && e.enteredRung !== page) queueMicrotask(dismiss);
      });
    },
    dismiss,
  };
  ctx.debug.opening = {
    // Plan 028, unit OG: `byDefault: true` only when the clip is in the modal by default; absent otherwise.
    status: () => ({ form, openingId: content?.id ?? null, page, busy: deckState.busy(), shownSeq: openingState?.shownSeq() ?? null, ...(viaDefault && content !== null ? { byDefault: true } : {}) }),
  };
  ctx.debug.context = {
    status: () => ({ deckId: deck.id, kind: deck.kind, form, withClip: content !== null, busy: deckState.busy(), shownSeq: deckState.shownSeq(), step: built?.stepper.index() ?? null, reached: built?.stepper.reached() ?? null, steps: built?.stepper.count() ?? null }),
  };
  return opening;
}

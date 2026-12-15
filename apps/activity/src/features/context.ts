// Plan 020, unit CX1 (docs/completion/020-CX1.md): the activity context slides. A short deck of slides (a title,
// sentences and a picture each) on an activity's first app page, ending on the activity's approved central question;
// a one-slide card on a later page where something new appears; and three orientation slides on the open page. The
// decks are the curriculum's `context` member (contracts context.ts; flood: curricula/geo-flood-678/context.ts), so
// any simulation adds them by data alone. The review sheet is docs/pedagogy/review/activity-context-flood-2026-12-08.md.
//
// The switch: `context=1` in the page's URL, in no defaults profile. Without it nothing here creates anything, writes
// anything or reads the record: `contextChoice` returns null at once, `mountOpening` (features/opening.ts) takes its
// unchanged path, and `prepareContextReopen` returns null, so the page is byte-identical.
//
// Where it shows (the sheet's best guesses, with the owner's change of 2026-12-08: "slides before know/wonder for
// a1p7"): in the opening's modal (or its `beside` form, when `opening=beside` asks for it). On a1p7 with the opening,
// the order is clip -> the slides -> know/wonder -> the question card -> Start Exploring -> (tour=1) the tour. On any
// other deck's page the modal opens on slide 1. Back, Next, a dot per step and the arrow keys move between steps;
// "Start Exploring" is on every step and never disabled ("not a hold").
//
// Once per deck per record: a deck is put up on entering its page unless the record holds a `dismissed` entry for it
// (contracts evidence.ts ContextEntry). The open page's deck shows only when no activity deck was dismissed. A small
// re-open control (`prepareContextReopen`) on the page's top strip, over the simulation's own header, re-opens the
// activity's deck from slide 1 with no clip and no questions; with question=1 it moves beside the central question
// (plan 020 unit CQ1's band, `QuestionView.aside`; main.ts).
//
// Words: every title and sentence is a wording row (W-CX-*, approved by the owner on 2026-12-09, plan 020 unit CX2,
// but for one draft alt text; or an approved row reused by id), shown only as features/scaffold-words.ts allows:
// approved always; a draft only with drafts=1, marked "[draft]" and
// data-wording="draft". A slide whose title may not be shown is left out; a deck with no slide left is not shown.
//
// The first half of the file is pure (no DOM) and is what most unit tests cover.
import {
  OPENING_FORMS,
  OPENING_WORDS,
  type ContextDeck,
  type ContextPicture,
  type ContextTrigger,
  type Curriculum,
  type CurriculumContext,
  type EvidenceEntry,
  type OpeningForm,
} from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import { curriculumOf } from "../curricula/index";
import { draftsOn, scaffoldWording, shownAs } from "./scaffold-words";

// ---- Pure: the switch, the deck, its words ------------------------------------------------

export const CONTEXT_PARAM = "context";
export const contextOn = (search: string): boolean => new URLSearchParams(search).get(CONTEXT_PARAM) === "1";

export interface Words {
  readonly text: string;
  readonly draft: boolean;
  // Plan 020, unit FR2: a framing line on the question card names its row (data-row, class context-frame).
  readonly row?: string;
}

// A row's words: the member's own rows first (W-CX-*), then the curriculum's K5 table and the common table (an
// approved definition reused by id). An id in none of them throws (a programming error), as scaffoldWording does.
export function contextWords(id: string, search: string, member: CurriculumContext, curriculum: Pick<Curriculum, "wording">): Words | null {
  const own = member.wording.find((r) => r.id === id);
  if (own) {
    const as = shownAs(own, search);
    return as === null || own.text === null ? null : { text: own.text, draft: as === "draft" };
  }
  return scaffoldWording(id, search, curriculum.wording ?? null);
}

export interface ResolvedSlide {
  readonly id: string;
  // `question`: the activity's central question card, last.
  readonly kind: "slide" | "question";
  readonly title: Words | null;
  readonly sentences: readonly Words[];
  readonly picture: ContextPicture | null;
  readonly needsPicture: string | null;
  // The picture's alt text (its W-CX-<slide>-alt row), or null when that row may not be shown here: then alt="".
  readonly alt: Words | null;
}

// Plan 020, unit FR2: whether the page has a model tab (W-FR-open-aff-3, "try the Lab tab"): `companion=` names one or
// more companions, each of the form <simulation>:<page> and each declared for this page by the curriculum's
// `companions` member (the condition features/companion.ts `companionChoice` starts from). Pure.
export function companionTabOn(search: string, curriculum: Pick<Curriculum, "companions">, page: string): boolean {
  const value = new URLSearchParams(search).get("companion");
  const declared = curriculum.companions?.pages[page] ?? [];
  if (value === null || value === "" || declared.length === 0) return false;
  return value.split(",").every((p) => {
    const m = /^([^:,\s]+):([^:,\s]+)$/.exec(p);
    return m !== null && declared.some((d) => d.sim === m[1] && d.page === m[2]);
  });
}

// The deck as it may be shown here: the slides whose title may be shown (a `withoutClip` slide only when the clip is
// not in the same modal), each with the sentences that may be shown; then the question card when the deck has a
// question whose words may be shown.
// Plan 020, unit FR2: `page` is the page the deck is shown on (absent: the deck's own page). The question card carries,
// after the question, that page's framing lines (the member's `framing.cards[page]`, G-1 A), each as its row allows;
// a slide's `companionSentences` follow its sentences only where the page has a model tab (companionTabOn). Without
// framing data or companion sentences (every deck before FR2), the slides are exactly as before.
export function resolveDeck(deck: ContextDeck, member: CurriculumContext, curriculum: Pick<Curriculum, "wording" | "questions" | "companions">, search: string, withClip: boolean, page: string = deck.page): ResolvedSlide[] {
  const w = (id: string) => contextWords(id, search, member, curriculum);
  const out: ResolvedSlide[] = [];
  for (const s of deck.slides) {
    if (s.withoutClip === true && withClip) continue;
    const title = w(s.title);
    if (title === null) continue;
    const ids = s.companionSentences !== undefined && companionTabOn(search, curriculum, page) ? [...s.sentences, ...s.companionSentences] : s.sentences;
    const sentences = ids.map(w).filter((x): x is Words => x !== null);
    const alt = s.picture !== null && s.alt !== undefined ? w(s.alt) : null;
    out.push({ id: s.id, kind: "slide", title, sentences, picture: s.picture, needsPicture: s.needsPicture ?? null, alt });
  }
  if (deck.question !== null) {
    // The activity's approved central question, from the curriculum's questions member (CQ1), shown as it is.
    const row = curriculum.questions?.rows.find((r) => r.activity === deck.question) ?? null;
    // Plan 031, unit W1: a PROPOSED question (wildfire's drafted CQ-W-a2) only with drafts=1, as a draft (marked).
    const q: Words | null = row === null ? null : row.status === "approved" ? { text: row.text, draft: false } : draftsOn(search) ? { text: row.text, draft: true } : null;
    // Plan 020, unit FR2 (G-1 A): the page's framing lines under the question, each marked with its row.
    const frames = (member.framing?.cards[page] ?? []).flatMap((id) => {
      const f = w(id);
      return f === null ? [] : [{ ...f, row: id }];
    });
    if (q !== null) out.push({ id: `${deck.id}-question`, kind: "question", title: w(member.controls.questionTitle), sentences: [q, ...frames], picture: null, needsPicture: null, alt: null });
  }
  return out;
}

export const slideCount = (slides: readonly ResolvedSlide[]): number => slides.filter((s) => s.kind === "slide").length;

export const deckDismissed = (entries: readonly EvidenceEntry[], deckId: string): boolean =>
  entries.some((e) => e.kind === "context" && e.deckId === deckId && e.phase === "dismissed");

export const contextMemberOf = (sim: string): { member: CurriculumContext; curriculum: Curriculum } | null => {
  const curriculum = curriculumOf(sim);
  return curriculum?.context ? { member: curriculum.context, curriculum } : null;
};

export interface ContextChoice {
  readonly deck: ContextDeck;
  readonly member: CurriculumContext;
  readonly curriculum: Curriculum;
}

// The deck to put up on entering `page`, or a stated reason none is (`refused`), or null when the switch is off (then
// nothing else is read). One deck per page: the first in the member whose page it is.
export function contextChoice(sim: string, page: string, entries: readonly EvidenceEntry[], search: string): ContextChoice | { readonly refused: string } | null {
  if (!contextOn(search)) return null;
  const found = contextMemberOf(sim);
  if (found === null) return { refused: `context=1: the simulation "${sim}" has no context member` };
  const deck = found.member.decks.find((d) => d.page === page);
  if (!deck) return { refused: `context=1: no context deck on page "${page}" of "${sim}"` };
  if (deckDismissed(entries, deck.id)) return { refused: `context=1: the deck ${deck.id} was already dismissed in this record` };
  if (deck.kind === "open" && found.member.decks.some((d) => d.kind === "activity" && deckDismissed(entries, d.id))) {
    return { refused: `context=1: the open deck ${deck.id} is only for a student who has not done the activities (an activity deck is dismissed in this record)` };
  }
  if (slideCount(resolveDeck(deck, found.member, found.curriculum, search, false, page)) === 0) {
    return { refused: `context=1: no slide of ${deck.id} may be shown here (its words are drafts: drafts=1 shows them)` };
  }
  return { deck, ...found };
}

// ---- The deck's state (no DOM) --------------------------------------------------------------

export interface ContextState {
  busy(): boolean;
  readonly whenDismissed: Promise<void>;
  shownSeq(): number | null;
  // Writes the `shown` entry (once).
  show(): void;
  // Writes the `dismissed` entry (once, after `show`) and resolves `whenDismissed`.
  dismiss(reached: number, of: number): void;
}

export function createContextState(record: Pick<EvidenceRecord, "append">, deckId: string, form: OpeningForm, trigger: ContextTrigger): ContextState {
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
      shown = record.append({ kind: "context", deckId, phase: "shown", form, trigger }).seq;
    },
    dismiss(reached, of) {
      if (dismissed) return;
      dismissed = true;
      if (shown !== null) record.append({ kind: "context", deckId, phase: "dismissed", shownSeq: shown, reached: Math.max(1, Math.min(reached, of)), of: Math.max(1, of) });
      resolve();
    },
  };
}

// ---- The DOM -------------------------------------------------------------------------------

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

// A text element with a draft's mark (the scaffold-words convention: a visible "[draft]" and data-wording="draft").
function wordsEl<K extends keyof HTMLElementTagNameMap>(tag: K, w: Words, attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = el(tag, attrs, w.draft ? `${w.text} [draft]` : w.text);
  if (w.draft) e.dataset.wording = "draft";
  // Plan 020, unit FR2: a framing line (its row named; only lines that carry one, so every other element is unchanged).
  if (w.row !== undefined) {
    e.dataset.row = w.row;
    e.classList.add("context-frame");
    e.dataset.testid = "context-frame";
  }
  return e;
}

export interface StepperWords {
  readonly back: Words | null;
  readonly next: Words | null;
  readonly dot: Words | null;
}

export function stepperWords(member: CurriculumContext, curriculum: Pick<Curriculum, "wording">, search: string): StepperWords {
  const w = (id: string) => contextWords(id, search, member, curriculum);
  return { back: w(member.controls.back), next: w(member.controls.next), dot: w(member.controls.dot) };
}

function slideEl(s: ResolvedSlide, drafts: boolean): HTMLElement {
  const sec = el("section", { class: `context-slide context-${s.kind}`, "data-testid": s.kind === "question" ? "context-question" : "context-slide", "data-slide": s.id });
  if (s.title) sec.appendChild(wordsEl("h2", s.title, { class: "context-title" }));
  if (s.picture) {
    const fig = el("figure", { class: "context-picture", "data-source": s.picture.source, "data-images": String(s.picture.images.length) });
    // One alt text for the picture (a pair is described together, on its first image); a draft is marked as the other
    // words are. No `decoding="async"`: a step shown at once must paint its picture with it (020-CX1.md, the empty
    // Elkader boxes).
    // Plan 028, unit SQ (contracts ContextPicture.imageSources): each image's own source, only when the picture says
    // it; a picture without it renders exactly as before (the figure's one data-source).
    const imageSources = s.picture.imageSources;
    s.picture.images.forEach((src, i) => {
      const img = el("img", { src, alt: i === 0 && s.alt ? (s.alt.draft ? `${s.alt.text} [draft]` : s.alt.text) : "", loading: "eager" });
      const own = imageSources?.[i];
      if (own !== undefined) img.dataset.source = own;
      if (i === 0 && s.alt?.draft) img.dataset.wording = "draft";
      fig.appendChild(img);
    });
    sec.appendChild(fig);
    if (s.picture.credit) sec.appendChild(el("p", { class: "context-credit", "data-testid": "context-credit" }, s.picture.credit));
  } else if (s.needsPicture !== null) {
    // Marked for the owner's review only (drafts=1): no picture is held for this slide.
    const fig = el("figure", { class: "context-picture context-needs-picture", "data-needs-picture": s.needsPicture });
    if (drafts) fig.textContent = "[needs picture]";
    else fig.hidden = true;
    sec.appendChild(fig);
  }
  const words = el("div", { class: "context-words" });
  for (const p of s.sentences) words.appendChild(wordsEl("p", p));
  sec.appendChild(words);
  return sec;
}

export interface Stepper {
  readonly root: HTMLElement;
  readonly steps: readonly HTMLElement[];
  go(i: number): void;
  next(): void;
  back(): void;
  index(): number;
  // The highest step number seen (1-based), and the number of steps.
  reached(): number;
  count(): number;
}

// The slides as steps, one shown at a time, with Back, a dot per step and Next. `extra` (a1p7 with the opening: the
// know/wonder questions) becomes a step just before the question card. The arrow keys move between steps unless the
// focus is in a text field.
export function buildStepper(slides: readonly ResolvedSlide[], words: StepperWords, drafts: boolean, extra: HTMLElement | null = null): Stepper {
  const root = el("div", { class: "context-deck", "data-testid": "context-deck" });
  const stage = el("div", { class: "context-steps" });
  const steps: HTMLElement[] = slides.map((s) => slideEl(s, drafts));
  if (extra) {
    const at = slides.length > 0 && slides[slides.length - 1]!.kind === "question" ? steps.length - 1 : steps.length;
    steps.splice(at, 0, extra);
  }
  for (const s of steps) stage.appendChild(s);

  const nav = el("nav", { class: "context-nav", "data-testid": "context-nav" });
  const back = el("button", { type: "button", class: "context-back", "data-testid": "context-back" });
  const next = el("button", { type: "button", class: "context-next", "data-testid": "context-next" });
  const label = (b: HTMLButtonElement, w: Words | null, fallback: string) => {
    b.textContent = w ? (w.draft ? `${w.text} [draft]` : w.text) : fallback;
    if (w?.draft) b.dataset.wording = "draft";
  };
  label(back, words.back, "‹");
  label(next, words.next, "›");
  const dots = el("div", { class: "context-dots", "data-testid": "context-dots" });
  const dotButtons = steps.map((_, i) => {
    const d = el("button", { type: "button", class: "context-dot", "data-testid": "context-dot" });
    if (words.dot) d.setAttribute("aria-label", words.dot.text.replace("{n}", String(i + 1)).replace("{m}", String(steps.length)));
    d.addEventListener("click", () => go(i));
    dots.appendChild(d);
    return d;
  });
  nav.append(back, dots, next);
  root.append(stage, nav);

  let at = 0;
  let max = 0;
  function go(i: number): void {
    at = Math.max(0, Math.min(i, steps.length - 1));
    max = Math.max(max, at);
    steps.forEach((s, j) => (s.hidden = j !== at));
    dotButtons.forEach((d, j) => (j === at ? d.setAttribute("aria-current", "step") : d.removeAttribute("aria-current")));
    back.hidden = at === 0;
    // The last step (the question card) has no Next: "Start Exploring", always there, takes its place.
    next.hidden = at === steps.length - 1;
  }
  back.addEventListener("click", () => go(at - 1));
  next.addEventListener("click", () => go(at + 1));
  root.addEventListener("keydown", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT")) return;
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      go(at + 1);
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      go(at - 1);
    }
  });
  go(0);
  return { root, steps, go, next: () => go(at + 1), back: () => go(at - 1), index: () => at, reached: () => max + 1, count: () => steps.length };
}

// A deck on its own (no clip, no questions): the modal (or `beside` section) holding the stepper and "Start Exploring".
export function buildDeckModal(stepper: Stepper, form: OpeningForm, deckId: string, onStart: () => void) {
  const root = form === "modal" ? el("dialog") : el("section");
  root.className = `opening opening-${form} context-only`;
  root.dataset.testid = "context";
  root.dataset.form = form;
  root.dataset.deck = deckId;
  // Never disabled: it dismisses the deck at any step ("not a hold").
  const start = el("button", { type: "button", class: "opening-start", "data-testid": "context-start" }, OPENING_WORDS.startExploring);
  start.addEventListener("click", onStart);
  root.append(stepper.root, start);
  // The arrow keys work from anywhere in the modal (the stepper listens on its own root).
  root.addEventListener("keydown", (ev) => {
    if (!stepper.root.contains(ev.target as Node) && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) {
      ev.preventDefault();
      if (ev.key === "ArrowRight") stepper.next();
      else stepper.back();
    }
  });
  return { root, start };
}

// Puts a built modal or section on the page; Escape closes a modal as "Start Exploring" does.
export function putUp(ctx: Pick<FeatureContext, "surface">, root: HTMLElement, form: OpeningForm, dismiss: () => void): void {
  if (form === "modal") {
    const d = root as HTMLDialogElement;
    d.addEventListener("cancel", (ev) => {
      ev.preventDefault();
      dismiss();
    });
    document.body.appendChild(d);
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  } else {
    ctx.surface.root.dataset.opening = "beside";
    ctx.surface.thinking.prepend(root);
  }
}

export function takeDown(ctx: Pick<FeatureContext, "surface">, root: HTMLElement): void {
  if (root instanceof HTMLDialogElement && root.open && typeof root.close === "function") root.close();
  root.remove();
  delete ctx.surface.root.dataset.opening;
}

// The form a deck is shown in: the opening's, when `opening=` names one; otherwise the modal.
export function deckForm(search: string): OpeningForm {
  const v = new URLSearchParams(search).get("opening");
  return v !== null && (OPENING_FORMS as readonly string[]).includes(v) ? (v as OpeningForm) : "modal";
}

// ---- The re-open control -------------------------------------------------------------------

export interface ContextReopen {
  busy(): boolean;
  // Puts the control on the page (after every other feature, as the opening is attached).
  attach(): void;
  // Moves the control into `host` (the central question's aside, with question=1; plan 020 unit CQ1's band).
  moveTo(host: HTMLElement): void;
  // As a press of the control.
  open(): void;
}

// The small control that re-opens the page's activity deck (the deck whose `reopenOn` names this page), always as a
// modal, from slide 1, without the clip or the questions. Null with the switch off (nothing created, nothing read),
// or when no deck names this page, or its words may not be shown (a stated reason on __hazbot.contextReopenRefused).
// `upNow` is true while the opening or the entry deck is up: a press then does nothing.
export function prepareContextReopen(
  ctx: Pick<FeatureContext, "sim" | "surface" | "debug">,
  record: Pick<EvidenceRecord, "append" | "subscribe">,
  page: string,
  search: string,
  upNow: () => boolean,
): ContextReopen | null {
  if (!contextOn(search)) return null;
  const found = contextMemberOf(ctx.sim.key);
  const deck = found?.member.decks.find((d) => d.reopenOn?.includes(page) === true) ?? null;
  if (found === null || deck === null) {
    ctx.debug.contextReopenRefused = `context=1: no deck re-opens on page "${page}"`;
    return null;
  }
  const { member, curriculum } = found;
  // Plan 020, unit FR2: the question card carries this page's framing lines (was: the deck's own page's, i.e. none).
  const slides = resolveDeck(deck, member, curriculum, search, false, page);
  const label = contextWords(member.controls.reopen, search, member, curriculum);
  if (slideCount(slides) === 0 || label === null) {
    ctx.debug.contextReopenRefused = `context=1: the re-open control's or ${deck.id}'s words may not be shown here (drafts=1 shows them)`;
    return null;
  }
  let up: { state: ContextState; stepper: Stepper; root: HTMLElement; unsub: () => void } | null = null;
  let button: HTMLButtonElement | null = null;
  const close = () => {
    if (!up) return;
    const u = up;
    up = null;
    u.state.dismiss(u.stepper.reached(), u.stepper.count());
    u.unsub();
    takeDown(ctx, u.root);
    button?.focus();
  };
  const open = () => {
    if (up || upNow()) return;
    const state = createContextState(record, deck.id, "modal", "reopen");
    const stepper = buildStepper(slides, stepperWords(member, curriculum, search), draftsOn(search));
    const { root } = buildDeckModal(stepper, "modal", deck.id, () => close());
    state.show();
    const unsub = record.subscribe((e) => {
      if (e.kind === "rung" && e.enteredRung !== page) queueMicrotask(close);
    });
    up = { state, stepper, root, unsub };
    putUp(ctx, root, "modal", close);
  };
  ctx.debug.contextReopen = { status: () => ({ deckId: deck.id, page, up: up !== null }), open: () => open() };
  return {
    busy: () => up !== null,
    attach() {
      if (button) return;
      button = el("button", { type: "button", class: "context-reopen", "data-testid": "context-reopen" }, label.draft ? `${label.text} [draft]` : label.text);
      if (label.draft) button.dataset.wording = "draft";
      button.addEventListener("click", open);
      ctx.surface.simSlot.appendChild(button);
    },
    moveTo(host) {
      if (button) host.appendChild(button);
    },
    open,
  };
}

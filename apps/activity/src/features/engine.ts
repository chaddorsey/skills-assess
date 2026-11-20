// Unit E7: the pedagogical engine on the surface (plan KE1). Mounted from
// main.ts only when the page URL carries `engine=causal`; without it this
// module's mount is never called and nothing of the engine exists.
//
// This file is the engine's only DOM: the page's CARD at the top of the
// thinking region (plan amendments 43, 46, 47), where the ACTIVITY — never
// Hazbot — puts a question with statements to pick from, or one plain
// sentence. Everything else is engine/index.ts, which this wires to the real
// record, dispatcher, clock and timers.
//
// The card:
//  - a question: its words, two to four statements as buttons, the last of
//    which ("Something else…") opens a free-entry line instead of answering,
//    and a "Not now" control that dismisses it (recorded as an answer with no
//    choice and no text);
//  - a sentence: its words and an "OK" control that only hides it.
// It is in the DOM only while shown, as the first child of the thinking
// region, so the region is exactly the thinking box otherwise. Every control
// is a real button or input, in tab order, with an accessible name; what is
// shown is also announced through a polite live region.
import { ENGINE_TIMING, type Target } from "@hazbot/contracts";
import { createEngine, type Engine, type EngineUi } from "../engine/index";
import { createExternal } from "../engine/external/propose";
import { RECORDED_PROPOSALS } from "../engine/external/library";
import { createRecordedProposer, modelParam, parseRecordedFile, type RecordedProposer } from "../engine/external/recorded";
import { SOMETHING_ELSE, CARD_WORDS, type QuestionOption } from "../engine/policy/words";
import type { FeatureContext } from "../main";
import type { Actions } from "./actions";

const THINKING_BOX: Target = { kind: "surface", id: "thinking" };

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

interface Card extends EngineUi {
  // What is on the card now, as plain data (for tests).
  shown(): { kind: "question" | "sentence"; text: string; options: string[] } | null;
}

function createCard(region: HTMLElement, onAnswer: (questionId: string, choice: string | null, text: string | null) => void): Card {
  const live = el("div", { class: "visually-hidden", role: "status", "aria-live": "polite", "data-testid": "engine-card-live" });
  document.body.appendChild(live);

  let card: HTMLElement | null = null;
  let current: { kind: "question" | "sentence"; text: string; options: string[] } | null = null;

  const remove = (kind: "question" | "sentence") => {
    if (!card || current?.kind !== kind) return;
    // Do not strand the keyboard: if focus is inside the card, hand it to the box.
    const hadFocus = card.contains(document.activeElement);
    card.remove();
    card = null;
    current = null;
    live.textContent = "";
    if (hadFocus) region.querySelector<HTMLElement>("textarea, button:not([disabled])")?.focus();
  };

  const mount = (kind: "question" | "sentence", text: string): { root: HTMLElement } => {
    card?.remove();
    const root = el("section", { class: "engine-card", "data-testid": "engine-card", "data-kind": kind, role: "group", "aria-labelledby": "engine-card-text" });
    root.append(el("p", { class: "engine-card-text", id: "engine-card-text", "data-testid": "engine-card-text" }, text));
    region.prepend(root);
    card = root;
    live.textContent = text;
    return { root };
  };

  return {
    showQuestion(q) {
      const { root } = mount("question", q.text);
      current = { kind: "question", text: q.text, options: q.options.map((o) => o.label) };
      const options = el("div", { class: "engine-card-options", role: "group", "aria-label": CARD_WORDS.regionLabel });
      const free = el("form", { class: "engine-card-free", hidden: "" });
      const input = el("input", { type: "text", id: "engine-card-free-input", maxlength: "280", autocomplete: "off", "data-testid": "engine-card-free-input" });
      free.append(
        el("label", { for: "engine-card-free-input" }, CARD_WORDS.freeEntryLabel),
        input,
        el("button", { type: "submit", "data-testid": "engine-card-free-send" }, CARD_WORDS.freeEntrySend),
      );
      free.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const text = input.value.trim();
        if (text === "") {
          input.focus();
          return;
        }
        onAnswer(q.questionId, null, text);
      });
      q.options.forEach((o: QuestionOption) => {
        const b = el("button", { type: "button", "data-testid": `engine-card-option-${o.id}` }, o.label);
        if (o.id === SOMETHING_ELSE) {
          b.setAttribute("aria-expanded", "false");
          b.setAttribute("aria-controls", "engine-card-free-input");
          b.addEventListener("click", () => {
            free.hidden = false;
            b.setAttribute("aria-expanded", "true");
            input.focus();
          });
        } else {
          b.addEventListener("click", () => onAnswer(q.questionId, o.id, null));
        }
        options.append(b);
      });
      const dismiss = el("button", { type: "button", class: "engine-card-dismiss", "data-testid": "engine-card-dismiss" }, CARD_WORDS.dismissQuestion);
      dismiss.addEventListener("click", () => onAnswer(q.questionId, null, null));
      root.append(options, free, dismiss);
    },
    hideQuestion: () => remove("question"),
    showSentence(text) {
      const { root } = mount("sentence", text);
      current = { kind: "sentence", text, options: [] };
      const dismiss = el("button", { type: "button", class: "engine-card-dismiss", "data-testid": "engine-card-dismiss" }, CARD_WORDS.dismissSentence);
      dismiss.addEventListener("click", () => remove("sentence"));
      root.append(dismiss);
    },
    hideSentence: () => remove("sentence"),
    shown: () => (current ? { ...current, options: [...current.options] } : null),
  };
}

const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

export function mountEngine(ctx: FeatureContext, actions: Actions): Engine {
  const model = modelParam(window.location.search);
  let engine: Engine | null = null;
  const card = createCard(ctx.surface.thinking, (questionId, choice, text) => {
    engine?.answer(questionId, { choice, text });
  });

  engine = createEngine({
    record: actions.record,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    now: Date.now,
    schedule: (fn, ms) => {
      const t = window.setTimeout(fn, ms);
      return () => window.clearTimeout(t);
    },
    ui: card,
    places: { thinkingBox: THINKING_BOX },
    // Unit E8: with `model=` in the URL only proposals act; the policy is off.
    policy: model.kind === "none",
  });
  const e = engine;
  const external = createExternal({
    record: actions.record,
    engine: e,
    dispatch: (request) => actions.dispatcher.dispatch(request),
    now: Date.now,
  });
  // `model=recorded:<name>`: the bundled file's proposals, replayed on their triggers. No network.
  let proposer: RecordedProposer | null = null;
  let proposerNote = model.kind === "none" ? "no external proposer (the built-in policy acts)" : "";
  if (model.kind === "recorded") {
    const file = parseRecordedFile(RECORDED_PROPOSALS[model.name]);
    if (!(model.name in RECORDED_PROPOSALS)) proposerNote = `no recorded proposals named ${model.name} (known: ${Object.keys(RECORDED_PROPOSALS).join(", ")})`;
    else if (!file.ok) proposerNote = `recorded proposals ${model.name} are not valid: ${file.error}`;
    else {
      proposerNote = `replaying recorded proposals ${model.name}`;
      proposer = createRecordedProposer({
        record: actions.record,
        external,
        items: file.items,
        schedule: (fn, ms) => {
          const t = window.setTimeout(fn, ms);
          return () => window.clearTimeout(t);
        },
        debounceMs: ENGINE_TIMING.debounceMs,
      });
    }
  } else if (model.kind === "invalid") {
    proposerNote = `model=${model.value} is not understood (use model=recorded:<name>); nothing acts`;
  }
  // From here on the record asks the ladder what help each entry had.
  actions.bindAssist((subject) => e.assist(subject));

  // For tests: everything as plain data.
  ctx.debug.engine = {
    status: () => plain(e.status()),
    facts: () => plain(e.facts()),
    state: () => plain(e.state()),
    ladder: () => plain(e.ladder()),
    decisions: () => plain(e.decisions()),
    fired: () => plain(e.fired()),
    card: () => plain(card.shown()),
    // Unit E8: what an outside model reads, how it answers, and the recorded stand-in.
    snapshot: () => external.snapshot(),
    propose: async (input: unknown) => plain(await external.propose(input)),
    proposer: () => plain({ policy: model.kind === "none" ? "on" : "off", note: proposerNote, ...(proposer?.status() ?? {}) }),
  };
  return engine;
}

// Plan 019, unit F1 (section 4 item 8; decisions OD3, OD4): the words box, common to every simulation that mounts one.
// One free-text box ("What I think") with an optional run slot and an OPTIONAL sentence starter. Free text is always
// allowed (OD4: the frame-free design of plan 011 F8 is kept by making the starter optional, not by a second box). The
// starter is three lists (a variable, an outcome, a direction) whose ids are the simulation's `starterVocabulary`
// (contracts sim.ts, S9) and whose words are the curriculum's `starters` member (K6, wording rows with a status);
// choosing all three fills the text with the starter's sentence, and any hand edit of the text drops the starter, as
// wildfire's frame does (features/thinking.ts, which is not touched: wildfire keeps its own box and `frame`).
//
// The starter is there only when ALL of these hold; otherwise the box's DOM is exactly the box without it:
//  - the page's search has `starters=1` (off by default; plan 019 OD13 leaves the defaults profile to unit DF3);
//  - the simulation declares `starterVocabulary` and its curriculum declares `starters`;
//  - every one of the starter's rows may be shown on this page (scaffold-words' rules: a draft row only with drafts=1,
//    and then the starter is marked data-wording="draft" with a visible "[draft]"). All or nothing: a starter missing
//    one word is not half-shown.
// A declared vocabulary id with no row is a programming error and throws (scaffold-words' `wordingRow`).
//
// Plan 019, unit G3b (the owner, 2026-12-08, hand-over item 6 = A): option `attach` adds the attach control
// (features/attach-control.ts), wildfire's thinking-box interaction: saved items attached to the idea, each an
// `attachment` entry tied to a version of the box (thinking.ts `planAttach`), and the ask before a changed idea with
// attachments is saved (amendment 76). Without the option the box's DOM and behaviour are exactly as before.
//
// What it writes: a `thinking` entry (box "think", frame null, because "", ideaSource "student", kept false) for each
// saved version whose content changed; with a starter, the entry also carries `starter: {variable, outcome, direction}`
// (ids, contracts ThinkingStarter), and its text is the starter's sentence. Free text alone writes no `starter`. The
// words are stored, never read, scored or answered. Saves happen on the Save button and when focus leaves the box.
//
// The first half of the file is pure (no DOM) and is what the unit tests cover.
import type { EvidenceEntry, EvidenceRef, StarterVocabulary, StarterWording, ThinkingStarter } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import type { FeatureContext } from "../main";
import { scaffoldWording } from "./scaffold-words";
import { latestVersions, planSave, runLabel, type BoxContent, type ThinkingDraft } from "./thinking";
import { boxView, createAttachControl, type TitleContext } from "./attach-control";
import type { Attachment } from "../evidence/saved";

// ---- Pure: the switch, the offer, the sentence ------------------------------------------------------------------------

export const STARTERS_PARAM = "starters";
export const startersOn = (search: string): boolean => new URLSearchParams(search).get(STARTERS_PARAM) === "1";

export interface StarterChoice {
  readonly id: string;
  readonly text: string;
}

// What the starter shows on this page: every line's words, and whether any of them is a draft.
export interface StarterOffer {
  readonly draft: boolean;
  readonly legend: string;
  readonly choose: string;
  readonly slots: { readonly variable: string; readonly outcome: string; readonly direction: string };
  readonly sentence: string;
  readonly variables: readonly StarterChoice[];
  readonly outcomes: readonly StarterChoice[];
  readonly directions: readonly StarterChoice[];
}

// The starter this page may show, or null (switch off, a member missing, or a row not shown here).
export function starterOffer(vocab: StarterVocabulary | null | undefined, wording: StarterWording | null | undefined, search: string): StarterOffer | null {
  if (!startersOn(search) || !vocab || !wording) return null;
  let draft = false;
  let hidden = false;
  const words = (name: string): string => {
    const w = scaffoldWording(`${wording.prefix}${name}`, search, wording.rows);
    if (w === null) {
      hidden = true;
      return "";
    }
    draft ||= w.draft;
    return w.text;
  };
  const choices = (kind: string, ids: readonly string[]): StarterChoice[] => ids.map((id) => ({ id, text: words(`${kind}-${id}`) }));
  const offer: StarterOffer = {
    legend: words("legend"),
    choose: words("choose"),
    slots: { variable: words("slot-variable"), outcome: words("slot-outcome"), direction: words("slot-direction") },
    sentence: words("sentence"),
    variables: choices("variable", vocab.variables.map((v) => v.id)),
    outcomes: choices("outcome", vocab.outcomes),
    directions: choices("direction", vocab.directions),
    draft: false,
  };
  return hidden ? null : { ...offer, draft };
}

// Whether every id of the starter is in the declared vocabulary.
export function starterIn(vocab: StarterVocabulary, s: ThinkingStarter): boolean {
  return vocab.variables.some((v) => v.id === s.variable) && vocab.outcomes.includes(s.outcome) && vocab.directions.includes(s.direction);
}

// The starter's sentence: the sentence row with each slot replaced by the chosen row's words.
export function starterSentence(offer: StarterOffer, s: ThinkingStarter): string {
  const of = (list: readonly StarterChoice[], id: string): string => {
    const c = list.find((x) => x.id === id);
    if (!c) throw new Error(`words-box: ${id} is not in the starter's lists`);
    return c.text;
  };
  return offer.sentence
    .replace("{variable}", of(offer.variables, s.variable))
    .replace("{outcome}", of(offer.outcomes, s.outcome))
    .replace("{direction}", of(offer.directions, s.direction));
}

// What the box holds now.
export interface WordsContent {
  readonly text: string;
  readonly evidence: readonly EvidenceRef[];
  readonly starter: ThinkingStarter | null;
}

// The entry a save should append, or null. As the free-text box always did (thinking.ts `planSave`, box "think", frame
// null), plus the starter: a version carries `starter` only when the text was built with one, and a change of starter
// alone (the same words typed by hand, or built with one) is a change.
export function planWordsSave(entries: readonly EvidenceEntry[], c: WordsContent): ThinkingDraft | null {
  const base = planSave(entries, "think", { text: c.text, because: "", frame: null, evidence: c.evidence });
  const starter = c.starter ? { variable: c.starter.variable, outcome: c.starter.outcome, direction: c.starter.direction } : null;
  if (base) return starter ? { ...base, starter } : base;
  const latest = latestVersions(entries).think;
  if (!latest || JSON.stringify(latest.starter ?? null) === JSON.stringify(starter)) return null;
  return {
    kind: "thinking",
    box: "think",
    version: latest.version + 1,
    previousSeq: latest.seq,
    text: latest.text,
    because: "",
    frame: null,
    evidence: latest.evidence.map((e) => ({ ...e })),
    ideaSource: "student",
    kept: false,
    ...(starter ? { starter } : {}),
  };
}

// ---- The box ------------------------------------------------------------------------------------------------------------

// The box's own words (the flood box's are FLOOD_WORDS, approved by the owner 2026-12-03).
export interface WordsBoxWords {
  readonly legend: string;
  readonly label: string;
  readonly runSlot: string;
  readonly noRun: string;
  readonly save: string;
  readonly saved: string;
  readonly alreadySaved: string;
  readonly nothingYet: string;
}

export interface WordsBoxOptions {
  // The prefix of every id and test id ("flood-words": flood-words-text, flood-words-run, ...).
  readonly name: string;
  readonly words: WordsBoxWords;
  // The run slot's choices, newest last.
  readonly runChoices: (entries: readonly EvidenceEntry[]) => readonly { readonly run: number; readonly label: string; readonly description: string }[];
  // The starter, or null for none (the box is then exactly the free-text box).
  readonly starter: StarterOffer | null;
  readonly vocabulary: StarterVocabulary | null;
  // Plan 019, unit G3b: the attach control, or absent/null for none (the box is then exactly as before).
  readonly attach?: { readonly titles: TitleContext } | null;
  // Plan 020, unit CL1 (claims as cards; features/claim-cards.ts): with `cards`, Save makes the words a new statement
  // (`save` appends it and returns true) and the box clears for the next one; the box starts empty (no version is
  // restored into it), has no attach control of its own (each card has one), and leaving it does not save (a half-written
  // statement would otherwise become a card). Absent or null: the box is exactly as before.
  readonly cards?: {
    readonly save: (c: { readonly text: string; readonly evidence: readonly EvidenceRef[]; readonly starter: ThinkingStarter | null }) => boolean;
    // Plan 031 unit N (N3, N5; docs/completion/031-N.md): the claim-making section's words, the owner's own (rows
    // W-NB-make-claim, W-NB-add-run, W-NB-investigate): the label "Make a claim" in place of "What I think", the link "Add
    // a run that shows it" in place of the run pulldown (the pulldown stays in the DOM, hidden, holding the choice; the
    // link shows the runs as buttons), and the button "Investigate my claim" in place of Save. Absent: as plan 020 CL1.
    readonly words?: { readonly legend: string; readonly addRun: string; readonly investigate: string };
  } | null;
  // Plan 020, unit WF3 (wildfire's claim cards; docs/completion/020-WF3.md): false leaves out the run slot (its label and
  // its list), so a saved version cites no run: wildfire's box has had no run slot since plan 005 amendment 72 (saved runs
  // are attached instead). Absent or true: the box is exactly as before.
  readonly runSlot?: boolean;
}

export interface WordsBox {
  // What is on screen now: the text and the chosen run (null for none).
  values(): { text: string; run: number | null };
  // The starter the text was built with, or null.
  starter(): ThinkingStarter | null;
  // Plan 019, unit G3b: the current idea's attachments (empty without the attach control).
  attachments(): Attachment[];
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

export function mountWordsBox(ctx: Pick<FeatureContext, "surface">, record: EvidenceRecord, page: string, opts: WordsBoxOptions): WordsBox {
  const { name, words: W, starter: offer } = opts;
  const pageEntries = (): EvidenceEntry[] => record.entries().filter((e) => e.rung === page);

  const set = el("fieldset", { class: "thinking-box", id: `${name}-box`, "data-testid": name });
  const cardWords = opts.cards?.words ?? null;
  set.append(el("legend", {}, cardWords ? cardWords.legend : W.legend));
  const area = el("textarea", { id: `${name}-text`, rows: "3", "data-testid": `${name}-text` });
  const runSel = el("select", { id: `${name}-run`, "data-testid": `${name}-run` });
  const save = el("button", { type: "button", class: cardWords ? "thinking-save thinking-investigate" : "thinking-save", "data-testid": `${name}-save` }, cardWords ? cardWords.investigate : W.save);
  const status = el("span", { class: "thinking-status", role: "status", "aria-live": "polite", "data-testid": `${name}-status` });
  set.append(el("label", { for: `${name}-text` }, W.label), area);

  // The optional starter, between the text and the run slot (as wildfire's frame sits under its text).
  let starter: ThinkingStarter | null = null;
  let sel: { variable: HTMLSelectElement; outcome: HTMLSelectElement; direction: HTMLSelectElement } | null = null;
  if (offer) {
    const mark = (t: string): string => (offer.draft ? `${t} [draft]` : t);
    const fs = el("fieldset", { class: "thinking-frame", "data-testid": `${name}-starter`, ...(offer.draft ? { "data-wording": "draft" } : {}) });
    fs.append(el("legend", {}, mark(offer.legend)));
    const list = (slot: "variable" | "outcome" | "direction", choices: readonly StarterChoice[]): HTMLSelectElement => {
      const s = el("select", { id: `${name}-starter-${slot}`, "data-testid": `${name}-starter-${slot}` });
      s.append(el("option", { value: "" }, offer.choose), ...choices.map((c) => el("option", { value: c.id }, c.text)));
      fs.append(el("label", { for: `${name}-starter-${slot}` }, offer.slots[slot]), s);
      return s;
    };
    sel = { variable: list("variable", offer.variables), outcome: list("outcome", offer.outcomes), direction: list("direction", offer.directions) };
    set.append(fs);
    const lists = sel;
    const onChange = (): void => {
      if (lists.variable.value && lists.outcome.value && lists.direction.value) {
        starter = { variable: lists.variable.value, outcome: lists.outcome.value, direction: lists.direction.value };
        area.value = starterSentence(offer, starter);
      } else starter = null;
    };
    for (const s of Object.values(lists)) s.addEventListener("change", onChange);
    // Editing the words by hand makes them the student's own: the starter goes.
    area.addEventListener("input", () => {
      if (starter) {
        starter = null;
        for (const s of Object.values(lists)) s.value = "";
      }
    });
  }

  // Plan 019, unit G3b: the attach control and its ask, BELOW the run slot and Save (best guess, docs/completion/019-G3b.md:
  // Save stays where it was, which e2e/defaults-on.spec.ts pins in view at 1440x900; wildfire's sit above its save row).
  const onScreen = (): BoxContent => {
    const run = chosenRun();
    return { text: area.value, because: "", frame: null, evidence: run === null ? [] : [{ kind: "run", run }] };
  };
  const cards = opts.cards ?? null;
  const control = opts.attach && !cards
    ? createAttachControl({
        name,
        record,
        view: () => boxView(record.entries(), page),
        onScreen,
        titles: opts.attach.titles,
        focusFallback: () => [save],
      })
    : null;
  const runSlot = opts.runSlot !== false;
  // Plan 031 unit N (N5): with the claim-making words, the run pulldown is replaced by the link "Add a run that shows it",
  // which shows the run choices as buttons; the chosen run is shown as a chip (its choice's own label). The pulldown
  // stays, hidden, as the place the choice is held (so everything that reads or sets it is unchanged).
  let runLink: { refresh(): void; clear(): void } | null = null;
  if (runSlot && cardWords) {
    const label = el("label", { for: `${name}-run`, hidden: "" }, W.runSlot);
    runSel.hidden = true;
    const link = el("button", { type: "button", class: "claim-quiet thinking-add-run", "data-testid": `${name}-add-run`, "aria-expanded": "false", "aria-controls": `${name}-run-choices` }, cardWords.addRun);
    const chosen = el("span", { class: "claim-chip thinking-run-chosen", "data-testid": `${name}-run-chosen`, hidden: "" });
    const choices = el("div", { id: `${name}-run-choices`, class: "thinking-run-choices", role: "group", "aria-label": cardWords.addRun, "data-testid": `${name}-run-choices`, hidden: "" });
    const showChosen = (): void => {
      const opt = Array.from(runSel.options).find((o) => o.value !== "" && o.value === runSel.value);
      chosen.textContent = opt ? (opt.textContent ?? "") : "";
      chosen.hidden = !opt;
    };
    const fill = (): void => {
      const opts2 = Array.from(runSel.options).filter((o) => o.value !== "");
      choices.replaceChildren(
        ...(opts2.length === 0
          ? [el("span", { class: "thinking-run-none", "data-testid": `${name}-run-none` }, W.noRun)]
          : opts2.map((o) => {
              const b = el("button", { type: "button", class: "claim-button thinking-run-choice", "data-testid": `${name}-run-choice`, "data-run": o.value, "aria-pressed": String(o.value === runSel.value) }, o.textContent ?? "");
              b.addEventListener("click", () => {
                runSel.value = o.value;
                runSel.dispatchEvent(new Event("change", { bubbles: true }));
                choices.hidden = true;
                link.setAttribute("aria-expanded", "false");
                showChosen();
                link.focus();
              });
              return b;
            })),
      );
    };
    link.addEventListener("click", () => {
      const open = choices.hidden;
      if (open) fill();
      choices.hidden = !open;
      link.setAttribute("aria-expanded", String(open));
      if (open) choices.querySelector<HTMLElement>("button")?.focus();
    });
    set.append(label, runSel, link, chosen, choices);
    runLink = {
      refresh: () => {
        if (!choices.hidden) fill();
        showChosen();
      },
      clear: () => {
        choices.hidden = true;
        link.setAttribute("aria-expanded", "false");
        showChosen();
      },
    };
  } else if (runSlot) set.append(el("label", { for: `${name}-run` }, W.runSlot), runSel);
  set.append(save, status);
  if (control) set.append(control.ask, control.group);
  ctx.surface.thinking.append(set);

  function chosenRun(): number | null {
    if (!runSlot) return null;
    const n = Number(runSel.value);
    return runSel.value !== "" && Number.isInteger(n) ? n : null;
  }
  const refreshRuns = (): void => {
    const chosen = runSel.value;
    const options = [el("option", { value: "" }, W.noRun)];
    // Plan 019, unit G3b (hand-over item 4 = B): a choice with no set-up line is its label alone (no separator).
    for (const c of opts.runChoices(record.entries())) options.push(el("option", { value: String(c.run) }, c.description === "" ? c.label : `${c.label}: ${c.description}`));
    if (chosen && !options.some((o) => o.value === chosen)) options.push(el("option", { value: chosen }, runLabel(Number(chosen))));
    runSel.replaceChildren(...options);
    runSel.value = chosen;
    runLink?.refresh();
  };

  const plan = (): ThinkingDraft | null => {
    const run = chosenRun();
    return planWordsSave(pageEntries(), { text: area.value, evidence: run === null ? [] : [{ kind: "run", run }], starter });
  };
  const doSave = (explicit: boolean): void => {
    if (cards) {
      if (!explicit) return;
      const run = chosenRun();
      if (!area.value.trim()) {
        status.textContent = W.nothingYet;
        return;
      }
      if (cards.save({ text: area.value, evidence: run === null ? [] : [{ kind: "run", run }], starter })) {
        // The box clears for the next statement (the owner: "When saved, it should become a card and make way for a new
        // claim to be created").
        area.value = "";
        runSel.value = "";
        runLink?.clear();
        starter = null;
        if (sel) for (const s of Object.values(sel)) s.value = "";
        status.textContent = W.saved;
      }
      return;
    }
    const draft = plan();
    // Plan 019, unit G3b (amendment 76): with attachments, a new version waits for the student's answer.
    if (control?.holdSave(draft !== null)) return;
    if (draft) {
      record.append(draft);
      status.textContent = W.saved;
    } else if (explicit) {
      status.textContent = area.value.trim() ? W.alreadySaved : W.nothingYet;
    }
  };
  save.addEventListener("click", () => doSave(true));
  control?.onAnswer(
    () => {
      save.focus();
      const draft = plan();
      if (!draft) return null;
      const v = record.append(draft);
      status.textContent = W.saved;
      return v.seq;
    },
    () => control.refresh(),
  );
  // Whether the picker can be opened depends on the idea on screen being the saved one: an edit of the words, the run
  // slot or the starter redraws the control (its own controls keep their state, as wildfire's `refreshTarget`).
  if (control) {
    const onEdit = (ev: Event): void => {
      if (!control.group.contains(ev.target as Node) && !control.ask.contains(ev.target as Node)) control.refresh();
    };
    set.addEventListener("input", onEdit);
    set.addEventListener("change", onEdit);
  }
  set.addEventListener("input", () => (status.textContent = ""));
  set.addEventListener("change", () => (status.textContent = ""));
  // Saves when focus leaves the whole box (moving between its parts does not count).
  set.addEventListener("focusout", (ev) => {
    const next = (ev as FocusEvent).relatedTarget as Node | null;
    if (!next || !set.contains(next)) doSave(false);
  });
  // A run finishing adds a choice to the run slot.
  record.subscribe((e) => {
    if (e.kind === "student-event" && e.name === "SimulationEnded") refreshRuns();
  });

  // Restore this page's latest version from the record.
  refreshRuns();
  const latest = cards ? null : latestVersions(pageEntries()).think;
  if (latest) {
    area.value = latest.text;
    const ref = latest.evidence.find((x) => x.kind === "run");
    if (ref && ref.kind === "run") {
      if (!Array.from(runSel.options).some((o) => o.value === String(ref.run))) runSel.append(el("option", { value: String(ref.run) }, runLabel(ref.run)));
      runSel.value = String(ref.run);
    }
    // The starter comes back only where it is shown and its ids are still declared.
    if (sel && latest.starter && opts.vocabulary && starterIn(opts.vocabulary, latest.starter)) {
      starter = { ...latest.starter };
      sel.variable.value = starter.variable;
      sel.outcome.value = starter.outcome;
      sel.direction.value = starter.direction;
    }
  }
  control?.refresh();

  return {
    values: () => ({ text: area.value, run: chosenRun() }),
    starter: () => (starter ? { ...starter } : null),
    attachments: () => control?.attachments() ?? [],
  };
}

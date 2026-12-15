// Plan 019, unit G3b (the owner's hand-over answer of 2026-12-08, item 6 = A: "add an attach control on flood's words
// box, mirroring wildfire's thinking box"; docs/completion/019-G3b.md). The attach control, common to any words box
// (features/words-box.ts, option `attach`): the student attaches saved items (runs and moments on the shelf, any
// simulation's, a companion's included) to the idea in the box, each as supporting it or going against it; detaches
// one; changes a stance; and, when a changed idea with attachments is about to be saved, is asked first whether the
// attached items still go with it.
//
// The interaction and the record are wildfire's thinking box's (plan 005, unit V3; amendments 72, 73, 76; K4), through
// that box's own pure functions in features/thinking.ts (`attachTarget`, `pickable`, `planAttach`, `planDetach`,
// `planStance`, `planKeepAttachments`): each act is an `attachment` entry tied to a version of the `think` box, never a
// new version. Words: thinking.ts `ATTACH_WORDS` and `STANCE_WORDS` (approved as written by the owner, 2026-12-02,
// docs/completion/V3.md "The owner's rulings"), the shelf's own empty line, and the frame's first option "choose…".
// No new student-facing string. Styling: index.html's V3 classes (`thinking-attached`, `thinking-picker`, ...), shared.
//
// Plan 019, unit G5 (the owner, 2026-12-08, verbatim: "Re: the farther-above question collapse until a student opens
// it, then turn it on by default."; docs/completion/019-G5.md): the control starts collapsed. Closed, the group shows
// only its open button ("Attach saved runs", wildfire's approved `ATTACH_WORDS.open`), enabled even before an idea is
// saved, so the student can always open it. The first press opens the group for the rest of this mount (heading, the
// attached list or "None attached yet.", the hint) and, when the idea on screen is the saved version, the picker too,
// as before; with no saved idea it shows the hint and the button disables, as before. A group with attachments on the
// current idea (after a reload, say) is open from the start, so attached items are never hidden. Wildfire's thinking
// box does not use this module and does not collapse; it is unchanged.
//
// Not used by wildfire's thinking box, which keeps its own copy of this DOM (features/thinking.ts is not touched: plan
// 019 section 7 keeps wildfire's behaviour; moving it onto this module is a later, separate change).
//
// Where a words box is per page (flood's: versions counted per page), the box reads the record through `boxView`: the
// `thinking` and `attachment` entries of its own page, and every other entry (the shelf is the whole record's, as the
// saved-runs panel shows it).
import type { AttachmentStance, EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { ATTACHMENT_STANCES } from "@hazbot/contracts";
import type { EvidenceRecord } from "../evidence/record";
import { deriveRunCores } from "../evidence/runs";
import { itemView } from "../evidence/frames";
import { currentAttachments, shelf, type Attachment } from "../evidence/saved";
import { SAVED_RUNS_WORDS, cardModel } from "./saved-runs";
import { runLifecycleOf, runRecordOf, type RunsSim } from "./run-record";
import {
  ATTACH_WORDS,
  STANCE_WORDS,
  attachTarget,
  detachLabel,
  pickable,
  planAttach,
  planDetach,
  planKeepAttachments,
  planStance,
  stanceLabel,
  type AttachPick,
  type BoxContent,
} from "./thinking";

// ---- Pure ---------------------------------------------------------------------------------------------------------------

// The switch (in flood's defaults profile since unit G5, apps/activity/src/defaults.ts; in no other).
export const ATTACH_PARAM = "attach";
export const attachOn = (search: string): boolean => new URLSearchParams(search).get(ATTACH_PARAM) === "1";

// The record as a per-page box sees it: its page's `thinking` and `attachment` entries, and every other entry.
export function boxView(entries: readonly EvidenceEntry[], page: string): EvidenceEntry[] {
  return entries.filter((e) => (e.kind !== "thinking" && e.kind !== "attachment") || e.rung === page);
}

// The "choose…" first option of a stance select (features/thinking.ts, the frame's and the stance select's).
export const CHOOSE = "choose…";

export interface TitleContext {
  // The page's simulation (its `runRecord` member builds the page's own items' cards).
  readonly sim?: RunsSim;
  readonly pageLabel: (page: string | null) => string;
  readonly timeOf: (at: number) => string;
}

// An item's name: a companion's run by its member's choice label (the label the statement card's picker gives it,
// features/flood-statement.ts `companionItemChoices`), when that label may be shown; otherwise its card's title, as
// wildfire's box names it (features/thinking.ts `titleOf`). With its page label. From its latest `saved` entry, which
// stays in the record after it leaves the shelf; the item's id when it was never saved.
export function itemTitle(entries: readonly EvidenceEntry[], item: string, c: TitleContext): string {
  const saved = [...entries].reverse().find((e): e is SavedEntry => e.kind === "saved" && e.item === item);
  if (!saved) return item;
  const m = cardModel(entries, saved, null, { loadSeq: 0, liveStartedSeq: null, pageLabel: c.pageLabel, timeOf: c.timeOf, sim: c.sim });
  let title = m.title;
  if (saved.frame && saved.itemKind === "run") {
    const frame: RunsSim = { key: saved.frame };
    const label = runRecordOf(frame)?.card.choiceLabel;
    const lifecycle = runLifecycleOf(frame);
    const run = label && lifecycle ? deriveRunCores(itemView(entries, saved), lifecycle).find((r) => r.core.startedSeq === saved.startedSeq) : undefined;
    const words = run && label ? label(run.core.run) : null;
    if (words) title = words;
  }
  return m.pageLabel ? `${title}, ${m.pageLabel}` : title;
}

// ---- DOM ----------------------------------------------------------------------------------------------------------------

export interface AttachControlOptions {
  // The prefix of every id and test id ("flood-words": flood-words-attach-open, flood-words-picker-check, ...).
  readonly name: string;
  readonly record: EvidenceRecord;
  // The record as the box sees it (`boxView` for a per-page box).
  readonly view: () => readonly EvidenceEntry[];
  // What the box holds on screen now, as a version of the `think` box would.
  readonly onScreen: () => BoxContent;
  readonly titles: TitleContext;
  // Where focus goes when the control a student is on is removed (the first enabled, shown one).
  readonly focusFallback: () => readonly HTMLElement[];
  // Plan 031 iteration 3 (I3-N9): mark the controls with the first-time flow's anchors (`data-anchor`, claim cards
  // only; features/page-anchors.ts FLOW_PAGE_ANCHORS). Absent: no attribute, as before.
  readonly anchors?: boolean;
}

export interface AttachControl {
  // The attach group (heading, attached list, the open button, the hint, the picker). Unit G5: collapsed to the open
  // button until the student presses it (or the idea has attachments); `data-collapsed` says which.
  readonly group: HTMLElement;
  // The ask (amendment 76), hidden until a save would leave attachments behind.
  readonly ask: HTMLElement;
  refresh(): void;
  // Called before a save that would append `draft`: true when the box must ask first (the ask is then shown and the
  // save does not happen); false otherwise (the ask is hidden).
  holdSave(wouldSave: boolean): boolean;
  // Sets what "Keep them with it" / "Leave them with the earlier idea" do: `save` appends the new version and returns
  // its seq (null when there was nothing to save).
  onAnswer(save: () => number | null, after: () => void): void;
  attachments(): Attachment[];
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<Record<string, string>> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

export function createAttachControl(opts: AttachControlOptions): AttachControl {
  const { name, record } = opts;
  const A = ATTACH_WORDS;
  const id = (s: string): string => `${name}-${s}`;

  const group = el("div", { class: "thinking-attached", role: "group", "aria-labelledby": id("attached-heading"), "data-testid": id("attached") });
  const heading = el("p", { id: id("attached-heading"), class: "thinking-attached-heading" }, A.heading);
  const none = el("p", { class: "thinking-attached-none", "data-testid": id("attached-none") }, A.none);
  const attachedList = el("ul", { class: "thinking-attached-list", "data-testid": id("attached-list") });
  const openPicker = el("button", { type: "button", class: "thinking-attach-open", "data-testid": id("attach-open"), "aria-expanded": "false", "aria-controls": id("picker") }, A.open);
  const needIdea = el("p", { class: "thinking-attached-hint", "data-testid": id("attach-hint") }, A.needIdea);
  const picker = el("div", { id: id("picker"), class: "thinking-picker", role: "group", "aria-label": A.picker, "data-testid": id("picker") });
  picker.hidden = true;
  const pickerEmpty = el("p", { class: "thinking-picker-empty", "data-testid": id("picker-empty") });
  const pickerList = el("ul", { class: "thinking-picker-list", "data-testid": id("picker-list") });
  const pickerAttach = el("button", { type: "button", class: "thinking-primary", "data-testid": id("picker-attach") }, A.attach);
  if (opts.anchors) {
    openPicker.dataset.anchor = "claim:attach-open";
    pickerList.dataset.anchor = "claim:runs-box";
    pickerAttach.dataset.anchor = "claim:attach";
  }
  const pickerCancel = el("button", { type: "button", class: "thinking-secondary", "data-testid": id("picker-cancel") }, A.cancel);
  const pickerRow = el("div", { class: "thinking-picker-actions" });
  pickerRow.append(pickerAttach, pickerCancel);
  picker.append(pickerEmpty, pickerList, pickerRow);
  group.append(heading, none, attachedList, openPicker, needIdea, picker);

  const ask = el("div", { class: "thinking-ask", role: "group", "aria-labelledby": id("ask-question"), "data-testid": id("ask") });
  const askKeep = el("button", { type: "button", class: "thinking-ask-button", "data-testid": id("ask-keep") }, A.askKeep);
  const askLeave = el("button", { type: "button", class: "thinking-ask-button", "data-testid": id("ask-leave") }, A.askLeave);
  ask.append(el("p", { id: id("ask-question"), class: "thinking-ask-question", "aria-live": "polite" }, A.ask), askKeep, askLeave);
  // While hidden its buttons are also disabled, so that no hidden control is enabled.
  const showAsk = (shown: boolean): void => {
    ask.hidden = !shown;
    askKeep.disabled = askLeave.disabled = !shown;
  };
  showAsk(false);

  const titleOf = (entries: readonly EvidenceEntry[], item: string): string => itemTitle(entries, item, opts.titles);
  const stanceSelect = (testid: string, item: string, value: AttachmentStance | ""): HTMLSelectElement => {
    const sel = el("select", { "aria-label": stanceLabel(""), "data-testid": testid, "data-item": item, class: "thinking-stance" });
    const options: [string, string][] = [["", CHOOSE], ...ATTACHMENT_STANCES.map((st): [string, string] => [st, STANCE_WORDS[st]])];
    // The picker's select starts at "choose…"; an attached item's always has a stance.
    sel.append(...options.filter(([v]) => v !== "" || value === "").map(([v, text]) => el("option", { value: v }, text)));
    sel.value = value;
    return sel;
  };

  // The picker's choices survive a redraw (a save on the shelf while it is open).
  const picks = new Map<string, { checked: boolean; stance: AttachmentStance | null }>();
  const currentPicks = (): AttachPick[] =>
    pickable(opts.view())
      .filter((s) => picks.get(s.item)?.checked)
      .map((s) => ({ item: s.item, stance: picks.get(s.item)?.stance ?? null }));

  // Lists keyed by item, updated in place, so the control a student is on is not replaced; before a row holding focus
  // goes, focus moves to the open button (else the box's fallback), so it never leaves the box (leaving saves it).
  const safeFocus = (): void => {
    for (const x of [openPicker, ...opts.focusFallback()]) {
      if (!(x as HTMLButtonElement).disabled && !x.hidden) {
        x.focus();
        return;
      }
    }
  };
  const syncList = <R extends { readonly li: HTMLLIElement }>(list: HTMLElement, rows: Map<string, R>, keys: readonly string[], make: (key: string) => R, update: (row: R, key: string) => void): void => {
    for (const [key, row] of [...rows]) {
      if (keys.includes(key)) continue;
      if (row.li.contains(document.activeElement)) safeFocus();
      row.li.remove();
      rows.delete(key);
    }
    const ordered = keys.map((key) => {
      const row = rows.get(key) ?? make(key);
      rows.set(key, row);
      update(row, key);
      return row.li;
    });
    const now = [...list.children];
    if (now.length !== ordered.length || now.some((x, i) => x !== ordered[i])) {
      for (const li of ordered) if (li.contains(document.activeElement)) safeFocus();
      list.replaceChildren(...ordered);
    }
  };
  const attachedRows = new Map<string, { li: HTMLLIElement; title: HTMLSpanElement; sel: HTMLSelectElement; off: HTMLButtonElement }>();
  const pickerRows = new Map<string, { li: HTMLLIElement; box: HTMLInputElement; label: HTMLLabelElement; sel: HTMLSelectElement }>();
  let pickIds = 0;

  // Unit G5: false until the student opens the group (or the idea has attachments); then true for this mount.
  let opened = false;

  const refresh = (): void => {
    const entries = opts.view();
    const onShelf = new Set(shelf(entries).map((s) => s.item));
    const current = currentAttachments(entries);
    const stanceOf = new Map(current.map((a) => [a.item, a.stance]));
    if (current.length > 0) opened = true;
    if (opened) delete group.dataset.collapsed;
    else group.dataset.collapsed = "";
    heading.hidden = !opened;
    attachedList.hidden = !opened;
    none.hidden = !opened || current.length > 0;
    syncList(
      attachedList,
      attachedRows,
      current.map((a) => a.item),
      (item) => {
        const li = el("li", { class: "thinking-attached-item", "data-testid": id("attached-item"), "data-item": item });
        const title = el("span", { class: "thinking-attached-title" });
        const sel = stanceSelect(id("attached-stance"), item, "supports");
        sel.addEventListener("change", () => {
          // The student's act: a stance change is a detach and an attach (K4).
          for (const d of planStance(opts.view(), item, sel.value as AttachmentStance)) record.append(d);
        });
        const off = el("button", { type: "button", class: "thinking-quiet", "data-testid": id("attached-detach"), "data-item": item }, A.detach);
        off.addEventListener("click", () => {
          // The student's act: one `detach` entry.
          const d = planDetach(opts.view(), item);
          if (d) record.append(d);
        });
        li.append(title, sel, off);
        return { li, title, sel, off };
      },
      (row, item) => {
        const nm = titleOf(entries, item);
        const stance = stanceOf.get(item)!;
        row.li.dataset.stance = stance;
        row.title.textContent = onShelf.has(item) ? nm : `${nm} (${A.removed})`;
        row.sel.setAttribute("aria-label", stanceLabel(nm));
        if (row.sel.value !== stance) row.sel.value = stance;
        row.off.setAttribute("aria-label", detachLabel(nm));
      },
    );
    const target = attachTarget(entries, opts.onScreen());
    if (target === null && !picker.hidden) closePicker();
    openPicker.disabled = opened && target === null;
    needIdea.hidden = !opened || target !== null;
    const items = pickable(entries);
    for (const item of [...picks.keys()]) if (!items.some((s) => s.item === item)) picks.delete(item);
    pickerEmpty.hidden = items.length > 0;
    pickerEmpty.textContent = shelf(entries).length === 0 ? SAVED_RUNS_WORDS.empty : A.allAttached;
    syncList(
      pickerList,
      pickerRows,
      items.map((s) => s.item),
      (item) => {
        const boxId = id(`pick-${++pickIds}`);
        const li = el("li", { class: "thinking-picker-item", "data-testid": id("picker-item"), "data-item": item });
        const box = el("input", { type: "checkbox", id: boxId, "data-testid": id("picker-check"), "data-item": item });
        const label = el("label", { for: boxId, class: "thinking-picker-name" });
        const sel = stanceSelect(id("picker-stance"), item, "");
        box.addEventListener("change", () => {
          picks.set(item, { checked: box.checked, stance: picks.get(item)?.stance ?? null });
          if (opts.anchors) {
            if (box.checked) sel.dataset.anchor = "claim:run-choose";
            else delete sel.dataset.anchor;
          }
          refreshConfirm();
        });
        sel.addEventListener("change", () => {
          picks.set(item, { checked: picks.get(item)?.checked ?? false, stance: (sel.value || null) as AttachmentStance | null });
          refreshConfirm();
        });
        li.append(box, label, sel);
        return { li, box, label, sel };
      },
      (row, item) => {
        const nm = titleOf(entries, item);
        const got = picks.get(item) ?? { checked: false, stance: null };
        row.label.textContent = nm;
        row.sel.setAttribute("aria-label", stanceLabel(nm));
        row.box.checked = got.checked;
        // Plan 031 iteration 3 (I3-N9): the "choose…" pulldown of a CHECKED run carries the flow's anchor.
        if (opts.anchors) {
          if (got.checked) row.sel.dataset.anchor = "claim:run-choose";
          else delete row.sel.dataset.anchor;
        }
        if (row.sel.value !== (got.stance ?? "")) row.sel.value = got.stance ?? "";
        // A closed picker's controls are disabled as well as hidden.
        row.box.disabled = row.sel.disabled = picker.hidden !== false;
      },
    );
    refreshConfirm();
  };

  // The picker cannot be confirmed while nothing is selected or a selected item has no stance.
  const refreshConfirm = (): void => {
    pickerCancel.disabled = picker.hidden !== false;
    pickerAttach.disabled = picker.hidden !== false || planAttach(opts.view(), opts.onScreen(), currentPicks()) === null;
  };
  const closePicker = (): void => {
    picker.hidden = true;
    openPicker.setAttribute("aria-expanded", "false");
    picks.clear();
  };
  openPicker.addEventListener("click", () => {
    if (!opened) {
      // Unit G5: the first press opens the group; the picker too when there is a saved idea to attach to (else the
      // hint shows and the button disables, so focus moves on as when a row holding it goes).
      opened = true;
      if (attachTarget(opts.view(), opts.onScreen()) === null) {
        refresh();
        if (openPicker.disabled) safeFocus();
        return;
      }
    }
    if (picker.hidden) {
      picker.hidden = false;
      openPicker.setAttribute("aria-expanded", "true");
    } else closePicker();
    refresh();
  });
  pickerCancel.addEventListener("click", () => {
    closePicker();
    refresh();
    openPicker.focus();
  });
  pickerAttach.addEventListener("click", () => {
    // The student's act: one `attach` entry per selected item, none of them a version.
    const drafts = planAttach(opts.view(), opts.onScreen(), currentPicks());
    if (!drafts) return;
    openPicker.focus();
    closePicker();
    for (const d of drafts) record.append(d);
  });

  let answer: { save: () => number | null; after: () => void } | null = null;
  // The answer to the ask: "Keep" saves the new version, then one `keep` entry per attachment; "Leave" saves the new
  // version only (the attachments stay with the earlier wording). Nothing when the box is back to the saved version.
  const answerAsk = (keep: boolean): void => {
    showAsk(false);
    if (!answer) return;
    const seq = answer.save();
    if (seq !== null && keep) for (const d of planKeepAttachments(opts.view(), seq)) record.append(d);
    answer.after();
  };
  askKeep.addEventListener("click", () => answerAsk(true));
  askLeave.addEventListener("click", () => answerAsk(false));

  record.subscribe((e) => {
    if ((e.kind === "student-event" && e.name === "SimulationEnded") || e.kind === "saved" || e.kind === "unsaved" || e.kind === "attachment" || (e.kind === "thinking" && e.box === "think")) refresh();
  });

  return {
    group,
    ask,
    refresh,
    holdSave: (wouldSave) => {
      // Amendment 76, as features/thinking.ts `asksBeforeSave`: a save that makes a new version while the idea has
      // attachments waits for the answer. Whether the save makes a version is the box's own plan (`wouldSave`: the
      // words box's `planWordsSave`, which also counts a starter change).
      const asks = wouldSave && currentAttachments(opts.view()).length > 0;
      showAsk(asks);
      return asks;
    },
    onAnswer: (save, after) => {
      answer = { save, after };
    },
    attachments: () => currentAttachments(opts.view()).map((a) => ({ ...a })),
  };
}

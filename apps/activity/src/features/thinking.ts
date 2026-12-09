// Unit E4: the thinking box (plan KE6, REQ §7.2). A standing "Right now, I think
// ... because ..." box and a "maybe ..." box, on a region of their own on our
// surface (never the prompt area), mounted only when the page URL carries
// `engine=causal`. Each save is a new version in the evidence record.
//
// Decisions (full reasons in docs/completion/E4.md):
//  - `because` is part of the `think` box's version: one statement with its
//    reason, one entry. `maybe` is its own box with its own versions.
//  - Versions count per box. A save appends an entry only for a box whose
//    content changed since that box's latest version (Amendment 5).
//  - The fill-in frame fills the `think` text and is stored structurally; any
//    hand edit of the text clears it. Free text is always allowed.
//  - Evidence (plan 005, unit V3; amendments 72, 73, 76; K4): the old slot "the
//    run that shows it" is gone. In its place the student attaches saved items
//    (runs and moments from the shelf, features/saved-runs.ts) to the current
//    idea, each as supporting it or going against it; detaches one; changes a
//    stance. Each is an `attachment` entry tied to a think version's seq, never
//    a new version (amendment 73: a version would count as a revision and
//    policy rows 5 and 7 would answer it). When a save would make a new version
//    and the idea has attachments, the box asks first: keep them with it (one
//    `keep` entry each) or leave them with the earlier wording (nothing more is
//    appended). Only the student does any of this; nothing reads the entries
//    (the engine's record subscriber ignores the kind).
//  - A version that cites a run by ordinal (`evidence`, written by the old
//    slot) keeps that citation in every later version until the student
//    removes it; it is shown, with a Remove button. A version made now writes
//    `evidence: []` unless it carries such a citation. The other reference
//    kinds stay disabled placeholders.
//  - This module computes no assistance stamp: the record's `assist` hook does.
//
// The first half of the file is pure (no DOM) and is what the unit tests cover.
import {
  ATTACHMENT_STANCES,
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  type AttachmentStance,
  type EvidenceDraft,
  type EvidenceEntry,
  type EvidenceRef,
  type FrameDirection,
  type FrameOutcome,
  type FrameVariable,
  type RunRecord,
  type SavedEntry,
  type ThinkingBox,
  type ThinkingEntry,
  type ThinkingFrame,
} from "@hazbot/contracts";
import { deriveRuns } from "../sims/wildfire-model/run-data";
import { wildfireRunLifecycle } from "../sims/wildfire-model/run-lifecycle";
import { shownNumbersOfCompleted } from "../evidence/runs";
import type { EvidenceRecord } from "../evidence/record";
import { attachmentsOf, currentAttachments, latestThink, shelf, type Attachment } from "../evidence/saved";
import { citedRunNumbers } from "../evidence/refs";
import { SAVED_RUNS_WORDS, cardModel } from "./saved-runs";
import type { FeatureContext } from "../main";

// ---- Pure: the engine switch ---------------------------------------------------------

export function isCausalEngine(search: string): boolean {
  return new URLSearchParams(search).get("engine") === "causal";
}

// ---- Pure: the frame and its plain-language words --------------------------------------

export const VARIABLE_LABELS: Readonly<Record<FrameVariable, string>> = {
  drought: "drought",
  "wind-speed": "wind speed",
  "wind-direction": "wind direction",
  terrain: "terrain steepness",
  vegetation: "vegetation",
  "spark-position": "the spark's position",
};
export const OUTCOME_LABELS: Readonly<Record<FrameOutcome, string>> = {
  spread: "the fire's spread",
  "burned-area": "the area burned",
  intensity: "the fire's intensity",
};
export const DIRECTION_LABELS: Readonly<Record<FrameDirection, string>> = {
  increase: "increase",
  decrease: "decrease",
  "stay-the-same": "stay the same",
};

export function frameToText(f: ThinkingFrame): string {
  return `If I increase ${VARIABLE_LABELS[f.variable]}, then ${OUTCOME_LABELS[f.outcome]} will ${DIRECTION_LABELS[f.direction]}.`;
}

// The inverse of frameToText, exact: null for any other text. Used to prove the
// two agree; the box itself clears the frame on any hand edit.
export function frameFromText(text: string): ThinkingFrame | null {
  for (const variable of FRAME_VARIABLES)
    for (const outcome of FRAME_OUTCOMES)
      for (const direction of FRAME_DIRECTIONS) {
        const f = { variable, outcome, direction };
        if (frameToText(f) === text) return f;
      }
  return null;
}

// ---- Pure: content, change detection, versions ------------------------------------------

export interface BoxContent {
  readonly text: string;
  readonly because: string;
  readonly frame: ThinkingFrame | null;
  readonly evidence: readonly EvidenceRef[];
}
export const EMPTY_CONTENT: BoxContent = { text: "", because: "", frame: null, evidence: [] };

// What a box may hold: `maybe` has text only.
export function normalise(box: ThinkingBox, c: BoxContent): BoxContent {
  const text = c.text.trim();
  if (box === "maybe") return { text, because: "", frame: null, evidence: [] };
  return {
    text,
    because: c.because.trim(),
    frame: c.frame ? { variable: c.frame.variable, outcome: c.frame.outcome, direction: c.frame.direction } : null,
    evidence: c.evidence.map((e) => ({ ...e })),
  };
}

export function contentOf(e: ThinkingEntry): BoxContent {
  return { text: e.text, because: e.because, frame: e.frame, evidence: e.evidence };
}

export function contentChanged(box: ThinkingBox, previous: BoxContent | null, next: BoxContent): boolean {
  return JSON.stringify(normalise(box, previous ?? EMPTY_CONTENT)) !== JSON.stringify(normalise(box, next));
}

export function thinkingEntries(entries: readonly EvidenceEntry[], box?: ThinkingBox): ThinkingEntry[] {
  return entries.filter((e): e is ThinkingEntry => e.kind === "thinking" && (box === undefined || e.box === box));
}

// The highest version of each box, null for a box never saved.
export function latestVersions(entries: readonly EvidenceEntry[]): Record<ThinkingBox, ThinkingEntry | null> {
  const out: Record<ThinkingBox, ThinkingEntry | null> = { think: null, maybe: null };
  for (const e of thinkingEntries(entries)) {
    const cur = out[e.box];
    if (!cur || e.version > cur.version) out[e.box] = e;
  }
  return out;
}

export type ThinkingDraft = Extract<EvidenceDraft, { kind: "thinking" }>;

// The entry a save should append, or null when the box has nothing new (or
// never had anything). Version counts per box from 1; `previousSeq` is the seq
// of this box's previous version.
export function planSave(entries: readonly EvidenceEntry[], box: ThinkingBox, content: BoxContent): ThinkingDraft | null {
  const latest = latestVersions(entries)[box];
  if (!contentChanged(box, latest ? contentOf(latest) : null, content)) return null;
  const c = normalise(box, content);
  return {
    kind: "thinking",
    box,
    version: latest ? latest.version + 1 : 1,
    previousSeq: latest ? latest.seq : null,
    text: c.text,
    because: c.because,
    frame: c.frame,
    evidence: c.evidence,
    ideaSource: "student",
    kept: false,
  };
}

// "I still think this" (plan amendment 19): a new version of the `think` box
// with the SAVED content unchanged and `kept: true`. Offered only when there
// is something to keep and a reason to say so: a saved version exists, what
// is on screen is that version, and at least one run has completed since it
// was saved. Null otherwise.
export function planKeep(entries: readonly EvidenceEntry[], onScreen: BoxContent): ThinkingDraft | null {
  const latest = latestVersions(entries).think;
  if (!latest) return null;
  if (contentChanged("think", contentOf(latest), onScreen)) return null;
  if (!deriveRuns(entries).some((r) => r.endedSeq > latest.seq)) return null;
  return {
    kind: "thinking",
    box: "think",
    version: latest.version + 1,
    previousSeq: latest.seq,
    text: latest.text,
    because: latest.because,
    frame: latest.frame,
    evidence: latest.evidence.map((e) => ({ ...e })),
    ideaSource: "student",
    kept: true,
  };
}

// ---- Pure: the runs a student can point to ----------------------------------------------

const show = (v: unknown): string => (typeof v === "string" && v ? v.toLowerCase() : "not set");

// "zones differ in drought (zone 1 mild drought, zone 2 no drought)", or "both
// zones set the same" — the setup difference in one line.
export function describeRun(run: RunRecord): string {
  const zones = run.setup.zones;
  if (zones.length < 2) return "one zone";
  const fields = [
    ["drought", "droughtLevel"],
    ["terrain", "terrainType"],
    ["vegetation", "vegetation"],
  ] as const;
  const parts: string[] = [];
  for (const [name, key] of fields) {
    const values = zones.map((z) => show(z[key]));
    if (new Set(values).size > 1) parts.push(`${name} (${values.map((v, i) => `zone ${i + 1} ${v}`).join(", ")})`);
  }
  return parts.length ? `zones differ in ${parts.join("; ")}` : "all zones set the same";
}

export const runLabel = (run: number): string => `Run ${run}`;

// Plan 020, unit PA4 ("3) number every started"): the label shows the run's STARTED number (evidence/runs.ts
// `startedRunNumbers`); `run` stays the record's number, which a citation writes.
export function runChoices(entries: readonly EvidenceEntry[]): { run: number; label: string; description: string; number: number }[] {
  const shown = shownNumbersOfCompleted(entries, wildfireRunLifecycle);
  return deriveRuns(entries).map((r) => {
    const number = shown.get(r.run) ?? r.run;
    return { run: r.run, label: runLabel(number), description: describeRun(r), number };
  });
}

// Plan 020, unit PA4: the label of a cited run (the record's number) as the student sees it (its started number).
export const shownRunLabel = (entries: readonly EvidenceEntry[], run: number): string => runLabel(shownNumbersOfCompleted(entries, wildfireRunLifecycle).get(run) ?? run);

// ---- Pure: attaching saved items to the idea (plan 005, unit V3) ------------------------------

// Every new student-facing string of the attachments (for the owner's review; not reviewed
// yet). Neutral; none of the words the pedagogy check forbids. The empty shelf reuses the
// shelf's own line, and the stance select's first option the frame's "choose…".
export const ATTACH_WORDS = {
  heading: "Saved runs attached to this idea",
  none: "None attached yet.",
  open: "Attach saved runs",
  needIdea: "Save what you think first, then attach saved runs to it.",
  picker: "Choose saved runs to attach",
  allAttached: "Every saved run is attached already.",
  attach: "Attach",
  cancel: "Cancel",
  detach: "Detach",
  removed: "removed from the shelf",
  remove: "Remove",
  ask: "You changed your idea. Do the attached runs still go with it?",
  askKeep: "Keep them with it",
  askLeave: "Leave them with the earlier idea",
} as const;
export const STANCE_WORDS: Readonly<Record<AttachmentStance, string>> = {
  supports: "supports it",
  against: "goes against it",
};
export const stanceLabel = (title: string): string => `${title}: ${STANCE_WORDS.supports} or ${STANCE_WORDS.against}`;
export const detachLabel = (title: string): string => `${ATTACH_WORDS.detach} ${title}`;
export const chosenEarlier = (runText: string): string => `Chosen earlier: ${runText}`;
export const removeLabel = (runText: string): string => `${ATTACH_WORDS.remove} ${runText}`;
export const historyAttached = (parts: readonly string[]): string => `attached: ${parts.join("; ")}`;

export type AttachmentDraft = Extract<EvidenceDraft, { kind: "attachment" }>;

export interface AttachPick {
  readonly item: string;
  readonly stance: AttachmentStance | null;
}

// The think version attachments are tied to now: the latest one, when what is on screen
// is that version unchanged. Null with no saved idea, or with unsaved edits (the student
// saves first, so an attachment never goes to a wording they are still changing).
export function attachTarget(entries: readonly EvidenceEntry[], onScreen: BoxContent): number | null {
  const latest = latestVersions(entries).think;
  if (!latest || contentChanged("think", contentOf(latest), onScreen)) return null;
  return latest.seq;
}

// What the picker lists: items on the shelf not attached to the current idea, newest first.
export function pickable(entries: readonly EvidenceEntry[]): readonly SavedEntry[] {
  const attached = new Set(currentAttachments(entries).map((a) => a.item));
  return [...shelf(entries)].reverse().filter((s) => !attached.has(s.item));
}

// The picker's confirm: one `attach` entry per pick, in the order given; null (cannot be
// confirmed) with no idea to attach to, no pick, a pick with no stance, a pick that is not
// pickable, or the same item twice.
export function planAttach(entries: readonly EvidenceEntry[], onScreen: BoxContent, picks: readonly AttachPick[]): AttachmentDraft[] | null {
  const target = attachTarget(entries, onScreen);
  if (target === null || picks.length === 0) return null;
  const allowed = new Set(pickable(entries).map((s) => s.item));
  if (new Set(picks.map((p) => p.item)).size !== picks.length) return null;
  if (picks.some((p) => p.stance === null || !ATTACHMENT_STANCES.includes(p.stance) || !allowed.has(p.item))) return null;
  return picks.map((p) => ({ kind: "attachment", op: "attach", item: p.item, stance: p.stance!, thinkingSeq: target }));
}

const attachedNow = (entries: readonly EvidenceEntry[], item: string): Attachment | undefined => currentAttachments(entries).find((a) => a.item === item);

// Detach one item from the current idea: a `detach` entry with its stance, tied to the
// latest version. Null when it is not attached.
export function planDetach(entries: readonly EvidenceEntry[], item: string): AttachmentDraft | null {
  const a = attachedNow(entries, item);
  const v = latestThink(entries);
  if (!a || v === null) return null;
  return { kind: "attachment", op: "detach", item, stance: a.stance, thinkingSeq: v };
}

// A stance change is a detach and an attach (K4); nothing when it is not attached or the
// stance is the same.
export function planStance(entries: readonly EvidenceEntry[], item: string, stance: AttachmentStance): AttachmentDraft[] {
  const a = attachedNow(entries, item);
  const off = planDetach(entries, item);
  if (!a || !off || a.stance === stance) return [];
  return [off, { kind: "attachment", op: "attach", item, stance, thinkingSeq: off.thinkingSeq }];
}

// Amendment 76: the box asks before saving when the save would make a new version of the
// think box (its content changed) and the idea has attachments. A new version that is not
// kept begins a new wording, which has no attachments of its own (evidence/saved.ts,
// `wordingOf`), so any such save would otherwise leave them silently behind.
export function asksBeforeSave(entries: readonly EvidenceEntry[], onScreen: BoxContent): boolean {
  return planSave(entries, "think", onScreen) !== null && currentAttachments(entries).length > 0;
}

// "Keep them with it", after the new version `newSeq` was appended: one `keep` entry per
// attachment of the version before it, with its stance, tied to the new version.
export function planKeepAttachments(entries: readonly EvidenceEntry[], newSeq: number): AttachmentDraft[] {
  const v = entries.find((e) => e.seq === newSeq);
  if (v?.kind !== "thinking" || v.box !== "think" || v.previousSeq === null) return [];
  return attachmentsOf(entries, v.previousSeq).map((a) => ({ kind: "attachment", op: "keep", item: a.item, stance: a.stance, thinkingSeq: newSeq }));
}

// The runs an old-slot citation names (K4: kept until the student removes it).
// Plan 016, unit L6c (b): through evidence/refs.ts (an `item` reference is not a run number of this page's simulation).
export const citedRuns = (evidence: readonly EvidenceRef[]): number[] => citedRunNumbers(evidence);

// ---- DOM ---------------------------------------------------------------------------------

export interface ThinkingValues {
  readonly think: BoxContent;
  readonly maybe: BoxContent;
}

export interface ThinkingFeature {
  values(): ThinkingValues;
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

const timeOf = (at: number): string => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function mountThinking(ctx: FeatureContext, record: EvidenceRecord): ThinkingFeature {
  const region = ctx.surface.thinking;
  ctx.surface.root.dataset.engine = "causal";
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", "What I think so far");

  const field = (id: string, label: string, rows: number): { wrap: DocumentFragment; area: HTMLTextAreaElement } => {
    const wrap = document.createDocumentFragment();
    const area = el("textarea", { id: `thinking-${id}`, rows: String(rows), "data-testid": `thinking-${id}` });
    wrap.append(el("label", { for: `thinking-${id}` }, label), area);
    return { wrap, area };
  };
  const select = (id: string, label: string, options: readonly [string, string][]): { wrap: DocumentFragment; sel: HTMLSelectElement } => {
    const wrap = document.createDocumentFragment();
    const sel = el("select", { id: `thinking-${id}`, "data-testid": `thinking-${id}` });
    sel.append(...options.map(([value, text]) => el("option", { value }, text)));
    wrap.append(el("label", { for: `thinking-${id}` }, label), sel);
    return { wrap, sel };
  };
  const status = (id: string): HTMLSpanElement =>
    el("span", { class: "thinking-status", role: "status", "aria-live": "polite", "data-testid": `thinking-${id}-status` });

  // -- the "think" box
  const thinkSet = el("fieldset", { class: "thinking-box", "data-box": "think" });
  thinkSet.append(el("legend", {}, "What I think"));
  const think = field("text", "Right now, I think…", 3);
  thinkSet.append(think.wrap);

  const frameSet = el("fieldset", { class: "thinking-frame" });
  frameSet.append(el("legend", {}, "Or start from a sentence"));
  const fVar = select("frame-variable", "If I increase", [["", "choose…"], ...FRAME_VARIABLES.map((v): [string, string] => [v, VARIABLE_LABELS[v]])]);
  const fOut = select("frame-outcome", "then", [["", "choose…"], ...FRAME_OUTCOMES.map((v): [string, string] => [v, OUTCOME_LABELS[v]])]);
  const fDir = select("frame-direction", "will", [["", "choose…"], ...FRAME_DIRECTIONS.map((v): [string, string] => [v, DIRECTION_LABELS[v]])]);
  frameSet.append(fVar.wrap, fOut.wrap, fDir.wrap);
  thinkSet.append(frameSet);

  const because = field("because", "because…", 2);
  thinkSet.append(because.wrap);

  // -- the attachments (V3), where the slot "the run that shows it" was
  const A = ATTACH_WORDS;
  const attached = el("div", { class: "thinking-attached", role: "group", "aria-labelledby": "thinking-attached-heading", "data-testid": "thinking-attached" });
  const attachedHeading = el("p", { id: "thinking-attached-heading", class: "thinking-attached-heading" }, A.heading);
  const attachedNone = el("p", { class: "thinking-attached-none", "data-testid": "thinking-attached-none" }, A.none);
  const attachedList = el("ul", { class: "thinking-attached-list", "data-testid": "thinking-attached-list" });
  const oldCitations = el("ul", { class: "thinking-attached-list thinking-citation-list", "data-testid": "thinking-old-citations" });
  const openPicker = el("button", { type: "button", class: "thinking-attach-open", "data-testid": "thinking-attach-open", "aria-expanded": "false", "aria-controls": "thinking-picker" }, A.open);
  const needIdea = el("p", { class: "thinking-attached-hint", "data-testid": "thinking-attach-hint" }, A.needIdea);
  const picker = el("div", { id: "thinking-picker", class: "thinking-picker", role: "group", "aria-label": A.picker, "data-testid": "thinking-picker" });
  picker.hidden = true;
  const pickerEmpty = el("p", { class: "thinking-picker-empty", "data-testid": "thinking-picker-empty" });
  const pickerList = el("ul", { class: "thinking-picker-list", "data-testid": "thinking-picker-list" });
  const pickerAttach = el("button", { type: "button", class: "thinking-primary", "data-testid": "thinking-picker-attach" }, A.attach);
  const pickerCancel = el("button", { type: "button", class: "thinking-secondary", "data-testid": "thinking-picker-cancel" }, A.cancel);
  const pickerRow = el("div", { class: "thinking-picker-actions" });
  pickerRow.append(pickerAttach, pickerCancel);
  picker.append(pickerEmpty, pickerList, pickerRow);
  attached.append(attachedHeading, attachedNone, attachedList, oldCitations, openPicker, needIdea, picker);
  const placeholders = el("div", { class: "thinking-placeholders", role: "group", "aria-label": "Other kinds of evidence, not available yet" });
  // The owner, 2026-12-03: "Remove the placeholder" ("A point in a finished run (soon)", the
  // design pass's rewording of "A point in a run (soon)"). A saved moment is a point in a run and
  // can be attached now.
  for (const text of ["A graph", "A snapshot"]) {
    const b = el("button", { type: "button", disabled: "", title: "Coming later" }, `${text} (soon)`);
    placeholders.append(b);
  }
  thinkSet.append(attached, placeholders);

  const thinkSave = el("button", { type: "button", class: "thinking-save", "data-testid": "thinking-save-think" }, "That's what I think");
  // Plan amendment 19. Disabled (so out of the tab order) until there is a
  // saved version, unchanged on screen, and a run has completed since.
  const thinkKeep = el("button", { type: "button", class: "thinking-save", "data-testid": "thinking-keep-think", disabled: "" }, "I still think this");
  const thinkStatus = status("think");
  const thinkRow = el("div");
  thinkRow.append(thinkSave, thinkKeep, thinkStatus);
  // Amendment 76: shown when a changed idea with attachments is about to be saved; until
  // it is answered the change is not saved.
  // While hidden its buttons are also disabled, so that no hidden control is enabled.
  const ask = el("div", { class: "thinking-ask", role: "group", "aria-labelledby": "thinking-ask-question", "data-testid": "thinking-ask" });
  const askKeep = el("button", { type: "button", class: "thinking-ask-button", "data-testid": "thinking-ask-keep" }, A.askKeep);
  const askLeave = el("button", { type: "button", class: "thinking-ask-button", "data-testid": "thinking-ask-leave" }, A.askLeave);
  ask.append(el("p", { id: "thinking-ask-question", class: "thinking-ask-question", "aria-live": "polite" }, A.ask), askKeep, askLeave);
  const showAsk = (shown: boolean): void => {
    ask.hidden = !shown;
    askKeep.disabled = askLeave.disabled = !shown;
  };
  showAsk(false);
  thinkSet.append(ask, thinkRow);

  // -- the "maybe" box
  const maybeSet = el("fieldset", { class: "thinking-box", "data-box": "maybe" });
  maybeSet.append(el("legend", {}, "Not sure yet"));
  const maybe = field("maybe", "Maybe…", 2);
  maybeSet.append(maybe.wrap);
  const maybeSave = el("button", { type: "button", class: "thinking-save", "data-testid": "thinking-save-maybe" }, "Keep it as a maybe");
  const maybeStatus = status("maybe");
  const maybeRow = el("div");
  maybeRow.append(maybeSave, maybeStatus);
  maybeSet.append(maybeRow);

  // -- history
  const history = el("details", { class: "thinking-history", "data-testid": "thinking-history" });
  const summary = el("summary", {}, "How my thinking has changed");
  const historyList = el("ol", { "data-testid": "thinking-history-list" });
  history.append(summary, historyList);

  region.replaceChildren(thinkSet, maybeSet, history);

  // ---- state in the DOM
  let frame: ThinkingFrame | null = null;
  const setFrameSelects = (f: ThinkingFrame | null): void => {
    fVar.sel.value = f?.variable ?? "";
    fOut.sel.value = f?.outcome ?? "";
    fDir.sel.value = f?.direction ?? "";
  };
  const onFrameChange = (): void => {
    if (fVar.sel.value && fOut.sel.value && fDir.sel.value) {
      frame = { variable: fVar.sel.value as FrameVariable, outcome: fOut.sel.value as FrameOutcome, direction: fDir.sel.value as FrameDirection };
      think.area.value = frameToText(frame);
    } else {
      frame = null;
    }
  };
  for (const s of [fVar.sel, fOut.sel, fDir.sel]) s.addEventListener("change", onFrameChange);
  // Editing the words by hand makes them the student's own: the frame goes.
  think.area.addEventListener("input", () => {
    if (frame) {
      frame = null;
      setFrameSelects(null);
    }
  });

  // The old slot's citation as it stands on screen (K4): the latest version's, until the
  // student removes it. A version saved now carries exactly this.
  let carried: EvidenceRef[] = [];

  const readContent = (box: ThinkingBox): BoxContent => {
    if (box === "maybe") return { text: maybe.area.value, because: "", frame: null, evidence: [] };
    return { text: think.area.value, because: because.area.value, frame, evidence: carried.map((e) => ({ ...e })) };
  };

  // ---- the attachments, drawn from the record
  const pageLabel = (page: string | null): string => {
    const p = ctx.sim.pages.list.find((x) => x.id === (ctx.sim.pages.retired?.[page ?? ""] ?? page)) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
    if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
    return page ?? "";
  };
  // An item's name: its card's title and page (features/saved-runs.ts), from its latest
  // `saved` entry, which stays in the record after it leaves the shelf.
  const titleOf = (entries: readonly EvidenceEntry[], item: string): string => {
    const saved = [...entries].reverse().find((e): e is SavedEntry => e.kind === "saved" && e.item === item);
    if (!saved) return item;
    const m = cardModel(entries, saved, null, { loadSeq: 0, liveStartedSeq: null, pageLabel, timeOf });
    return m.pageLabel ? `${m.title}, ${m.pageLabel}` : m.title;
  };
  const stanceSelect = (title: string, testid: string, item: string, value: AttachmentStance | ""): HTMLSelectElement => {
    const sel = el("select", { "aria-label": stanceLabel(title), "data-testid": testid, "data-item": item });
    const options: [string, string][] = [["", "choose…"], ...ATTACHMENT_STANCES.map((st): [string, string] => [st, STANCE_WORDS[st]])];
    // The picker's select starts at "choose…"; an attached item's always has a stance.
    sel.append(...options.filter(([v]) => v !== "" || value === "").map(([v, text]) => el("option", { value: v }, text)));
    sel.value = value;
    return sel;
  };
  // The picker's choices survive a redraw (a save on the shelf while it is open).
  const picks = new Map<string, { checked: boolean; stance: AttachmentStance | null }>();
  const currentPicks = (): AttachPick[] =>
    pickable(record.entries())
      .filter((s) => picks.get(s.item)?.checked)
      .map((s) => ({ item: s.item, stance: picks.get(s.item)?.stance ?? null }));

  // The lists are keyed by item: a redraw updates the rows in place and adds or removes
  // only the rows that changed, so the control a student is on is not replaced. Before a
  // row holding focus is removed, focus moves to the picker's button (else the save
  // button), so it never leaves the box: leaving the box saves it (on blur).
  const safeFocus = (): void => {
    for (const x of [openPicker, thinkSave]) {
      if (!x.disabled && !x.hidden) {
        x.focus();
        return;
      }
    }
  };
  const syncList = <R extends { readonly li: HTMLLIElement }>(
    list: HTMLElement,
    rows: Map<string, R>,
    keys: readonly string[],
    make: (key: string) => R,
    update: (row: R, key: string) => void,
  ): void => {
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
  const citationRows = new Map<string, { li: HTMLLIElement }>();
  const pickerRows = new Map<string, { li: HTMLLIElement; box: HTMLInputElement; label: HTMLLabelElement; sel: HTMLSelectElement }>();
  let pickIds = 0;

  const refreshAttachments = (): void => {
    const entries = record.entries();
    const onShelf = new Set(shelf(entries).map((s) => s.item));
    const current = currentAttachments(entries);
    const stanceOf = new Map(current.map((a) => [a.item, a.stance]));
    attachedNone.hidden = current.length > 0;
    syncList(
      attachedList,
      attachedRows,
      current.map((a) => a.item),
      (item) => {
        const li = el("li", { class: "thinking-attached-item", "data-testid": "thinking-attached-item", "data-item": item });
        const title = el("span", { class: "thinking-attached-title" });
        const sel = stanceSelect("", "thinking-attached-stance", item, "supports");
        sel.classList.add("thinking-stance");
        sel.addEventListener("change", () => {
          // The student's act: a stance change is a detach and an attach (K4).
          for (const d of planStance(record.entries(), item, sel.value as AttachmentStance)) record.append(d);
        });
        const off = el("button", { type: "button", class: "thinking-quiet", "data-testid": "thinking-attached-detach", "data-item": item }, A.detach);
        off.addEventListener("click", () => {
          // The student's act: one `detach` entry.
          const d = planDetach(record.entries(), item);
          if (d) record.append(d);
        });
        li.append(title, sel, off);
        return { li, title, sel, off };
      },
      (row, item) => {
        const name = titleOf(entries, item);
        const stance = stanceOf.get(item)!;
        row.li.dataset.stance = stance;
        row.title.textContent = onShelf.has(item) ? name : `${name} (${A.removed})`;
        row.sel.setAttribute("aria-label", stanceLabel(name));
        if (row.sel.value !== stance) row.sel.value = stance;
        row.off.setAttribute("aria-label", detachLabel(name));
      },
    );
    syncList(
      oldCitations,
      citationRows,
      citedRuns(carried).map(String),
      (key) => {
        const run = Number(key);
        const li = el("li", { class: "thinking-attached-item thinking-citation", "data-testid": "thinking-old-citation", "data-run": key });
        const rm = el("button", { type: "button", class: "thinking-quiet", "aria-label": removeLabel(shownRunLabel(record.entries(), run)), "data-testid": "thinking-old-citation-remove", "data-item": key }, A.remove);
        rm.addEventListener("click", () => {
          // The student's act: the citation leaves what is on screen; the next save of the
          // box (button or blur) writes a version without it.
          carried = carried.filter((e) => !(e.kind === "run" && e.run === run));
          refreshAttachments();
          refreshKeep();
        });
        li.append(el("span", { class: "thinking-attached-title" }, chosenEarlier(shownRunLabel(record.entries(), run))), rm);
        return { li };
      },
      () => undefined,
    );
    const target = attachTarget(entries, readContent("think"));
    if (target === null && !picker.hidden) closePicker();
    openPicker.disabled = target === null;
    needIdea.hidden = target !== null;
    const items = pickable(entries);
    for (const item of [...picks.keys()]) if (!items.some((s) => s.item === item)) picks.delete(item);
    pickerEmpty.hidden = items.length > 0;
    pickerEmpty.textContent = shelf(entries).length === 0 ? SAVED_RUNS_WORDS.empty : A.allAttached;
    syncList(
      pickerList,
      pickerRows,
      items.map((s) => s.item),
      (item) => {
        const id = `thinking-pick-${++pickIds}`;
        const li = el("li", { class: "thinking-picker-item", "data-testid": "thinking-picker-item", "data-item": item });
        const box = el("input", { type: "checkbox", id, "data-testid": "thinking-picker-check", "data-item": item });
        const label = el("label", { for: id, class: "thinking-picker-name" });
        const sel = stanceSelect("", "thinking-picker-stance", item, "");
        sel.classList.add("thinking-stance");
        box.addEventListener("change", () => {
          picks.set(item, { checked: box.checked, stance: picks.get(item)?.stance ?? null });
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
        const name = titleOf(entries, item);
        const got = picks.get(item) ?? { checked: false, stance: null };
        row.label.textContent = name;
        row.sel.setAttribute("aria-label", stanceLabel(name));
        row.box.checked = got.checked;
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
    pickerAttach.disabled = picker.hidden !== false || planAttach(record.entries(), readContent("think"), currentPicks()) === null;
  };
  const closePicker = (): void => {
    picker.hidden = true;
    openPicker.setAttribute("aria-expanded", "false");
    picks.clear();
  };
  openPicker.addEventListener("click", () => {
    if (picker.hidden) {
      picker.hidden = false;
      openPicker.setAttribute("aria-expanded", "true");
      refreshAttachments();
    } else {
      closePicker();
      refreshAttachments();
    }
  });
  pickerCancel.addEventListener("click", () => {
    closePicker();
    refreshAttachments();
    openPicker.focus();
  });
  pickerAttach.addEventListener("click", () => {
    // The student's act: one `attach` entry per selected item, none of them a version.
    const drafts = planAttach(record.entries(), readContent("think"), currentPicks());
    if (!drafts) return;
    openPicker.focus();
    closePicker();
    for (const d of drafts) record.append(d);
  });

  const refreshHistory = (): void => {
    const all = thinkingEntries(record.entries());
    const latest = latestVersions(all);
    const earlier = all.filter((e) => latest[e.box]!.seq !== e.seq).sort((a, b) => b.seq - a.seq);
    summary.textContent = earlier.length ? `How my thinking has changed (${earlier.length} earlier)` : "How my thinking has changed";
    if (!earlier.length) {
      historyList.replaceChildren(el("li", {}, "Nothing earlier yet. When you change what you think, the old version is kept here."));
      return;
    }
    historyList.replaceChildren(
      ...earlier.map((e) => {
        const li = el("li", { "data-box": e.box, "data-version": String(e.version) });
        li.append(
          el("span", { class: "when" }, `${e.box === "think" ? "Right now, I think" : "Maybe"} · version ${e.version} · ${timeOf(e.at)}`),
          el("span", {}, e.text || "(left empty)"),
        );
        if (e.kept) li.append(el("br"), el("span", {}, "kept after looking again"));
        if (e.because) li.append(el("br"), el("span", {}, `because ${e.because}`));
        const run = e.evidence.find((x) => x.kind === "run");
        if (run && run.kind === "run") li.append(el("br"), el("span", {}, `shown by ${shownRunLabel(record.entries(), run.run)}`));
        const its = e.box === "think" ? attachmentsOf(record.entries(), e.seq) : [];
        if (its.length) {
          const parts = its.map((a) => `${titleOf(record.entries(), a.item)} (${STANCE_WORDS[a.stance]})`);
          li.append(el("br"), el("span", { class: "thinking-history-attached", "data-testid": "thinking-history-attached" }, historyAttached(parts)));
        }
        return li;
      }),
    );
  };

  const refreshKeep = (): void => {
    thinkKeep.disabled = planKeep(record.entries(), readContent("think")) === null;
  };

  const save = (box: ThinkingBox, explicit: boolean): void => {
    const draft = planSave(record.entries(), box, readContent(box));
    const statusEl = box === "think" ? thinkStatus : maybeStatus;
    if (box === "think") {
      if (!draft) showAsk(false);
      else if (asksBeforeSave(record.entries(), readContent("think"))) {
        // Amendment 76: not saved until the student answers.
        showAsk(true);
        return;
      }
    }
    if (draft) {
      record.append(draft);
      statusEl.textContent = "Saved.";
      refreshHistory();
      refreshKeep();
    } else if (explicit) {
      statusEl.textContent = readContent(box).text || readContent(box).because ? "Already saved." : "Write something first.";
    }
  };
  // The answer to the ask. Saves what is on screen now (nothing when it is back to the saved
  // version). "Keep": the new version, then one `keep` entry per attachment; "leave": the new
  // version only, and the attachments stay with the earlier wording.
  const answerAsk = (keep: boolean): void => {
    thinkSave.focus();
    showAsk(false);
    const draft = planSave(record.entries(), "think", readContent("think"));
    if (!draft) return;
    const v = record.append(draft);
    if (keep) for (const d of planKeepAttachments(record.entries(), v.seq)) record.append(d);
    thinkStatus.textContent = "Saved.";
    refreshHistory();
    refreshKeep();
  };
  askKeep.addEventListener("click", () => answerAsk(true));
  askLeave.addEventListener("click", () => answerAsk(false));

  thinkSave.addEventListener("click", () => save("think", true));
  thinkKeep.addEventListener("click", () => {
    const draft = planKeep(record.entries(), readContent("think"));
    if (!draft) return;
    record.append(draft);
    thinkStatus.textContent = "Kept.";
    refreshHistory();
    refreshKeep();
  });
  thinkSet.addEventListener("input", refreshKeep);
  thinkSet.addEventListener("change", refreshKeep);
  // Whether the picker can be opened depends on the idea on screen being the saved one.
  const refreshTarget = (ev: Event): void => {
    if (ev.target === think.area || ev.target === because.area || [fVar.sel, fOut.sel, fDir.sel].includes(ev.target as HTMLSelectElement)) refreshAttachments();
  };
  thinkSet.addEventListener("input", refreshTarget);
  thinkSet.addEventListener("change", refreshTarget);
  maybeSave.addEventListener("click", () => save("maybe", true));
  // Save on blur: when focus leaves a whole box (moving between its own parts
  // does not count).
  for (const [set, box] of [[thinkSet, "think"], [maybeSet, "maybe"]] as const) {
    // "Saved." describes what was on screen when it was said; any edit retires it.
    const retire = (): void => {
      (box === "think" ? thinkStatus : maybeStatus).textContent = "";
    };
    set.addEventListener("input", retire);
    set.addEventListener("change", retire);
    set.addEventListener("focusout", (ev) => {
      const next = (ev as FocusEvent).relatedTarget as Node | null;
      if (!next || !set.contains(next)) save(box, false);
    });
  }
  // A run finishing can make "I still think this" possible (and renames an item saved while
  // it ran); the shelf and the attachments change with their own entries.
  record.subscribe((e) => {
    if (e.kind === "student-event" && e.name === "SimulationEnded") {
      refreshKeep();
      refreshAttachments();
    }
    if (e.kind === "saved" || e.kind === "unsaved" || e.kind === "attachment" || (e.kind === "thinking" && e.box === "think")) {
      refreshAttachments();
      if (e.kind === "attachment") refreshHistory();
    }
  });

  // ---- restore the latest version of each box from the record
  const latest = latestVersions(record.entries());
  if (latest.think) {
    think.area.value = latest.think.text;
    because.area.value = latest.think.because;
    frame = latest.think.frame;
    setFrameSelects(frame);
    carried = latest.think.evidence.map((e) => ({ ...e }));
  }
  if (latest.maybe) maybe.area.value = latest.maybe.text;
  refreshHistory();
  refreshKeep();
  refreshAttachments();

  const feature: ThinkingFeature = {
    values: () => ({ think: readContent("think"), maybe: readContent("maybe") }),
  };
  ctx.debug.thinking = {
    values: () => JSON.parse(JSON.stringify(feature.values())) as ThinkingValues,
    attachments: () => JSON.parse(JSON.stringify(currentAttachments(record.entries()))) as Attachment[],
    rect: () => ctx.surface.rectOf("thinking"),
  };
  return feature;
}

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
//  - Evidence: one slot, "the run that shows it", fillable with a completed run
//    from the record. The other reference kinds are disabled placeholders.
//  - This module computes no assistance stamp: the record's `assist` hook does.
//
// The first half of the file is pure (no DOM) and is what the unit tests cover.
import {
  FRAME_DIRECTIONS,
  FRAME_OUTCOMES,
  FRAME_VARIABLES,
  type EvidenceDraft,
  type EvidenceEntry,
  type EvidenceRef,
  type FrameDirection,
  type FrameOutcome,
  type FrameVariable,
  type RunRecord,
  type ThinkingBox,
  type ThinkingEntry,
  type ThinkingFrame,
} from "@hazbot/contracts";
import { deriveRuns } from "../sims/wildfire-model/run-data";
import type { EvidenceRecord } from "../evidence/record";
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

export function runChoices(entries: readonly EvidenceEntry[]): { run: number; label: string; description: string }[] {
  return deriveRuns(entries).map((r) => ({ run: r.run, label: runLabel(r.run), description: describeRun(r) }));
}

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

  const evidence = select("evidence-run", "The run that shows it", [["", "No run chosen yet"]]);
  const placeholders = el("div", { class: "thinking-placeholders", role: "group", "aria-label": "Other kinds of evidence, not available yet" });
  for (const text of ["A point in a run", "A graph", "A snapshot"]) {
    const b = el("button", { type: "button", disabled: "", title: "Coming later" }, `${text} (soon)`);
    placeholders.append(b);
  }
  thinkSet.append(evidence.wrap, placeholders);

  const thinkSave = el("button", { type: "button", class: "thinking-save", "data-testid": "thinking-save-think" }, "That's what I think");
  // Plan amendment 19. Disabled (so out of the tab order) until there is a
  // saved version, unchanged on screen, and a run has completed since.
  const thinkKeep = el("button", { type: "button", class: "thinking-save", "data-testid": "thinking-keep-think", disabled: "" }, "I still think this");
  const thinkStatus = status("think");
  const thinkRow = el("div");
  thinkRow.append(thinkSave, thinkKeep, thinkStatus);
  thinkSet.append(thinkRow);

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

  const refreshRuns = (): void => {
    const chosen = evidence.sel.value;
    const choices = runChoices(record.entries());
    const options = [el("option", { value: "" }, "No run chosen yet")];
    for (const c of choices) options.push(el("option", { value: String(c.run) }, `${c.label} — ${c.description}`));
    if (chosen && !choices.some((c) => String(c.run) === chosen)) options.push(el("option", { value: chosen }, runLabel(Number(chosen))));
    evidence.sel.replaceChildren(...options);
    evidence.sel.value = chosen;
  };

  const readContent = (box: ThinkingBox): BoxContent => {
    if (box === "maybe") return { text: maybe.area.value, because: "", frame: null, evidence: [] };
    const run = Number(evidence.sel.value);
    return {
      text: think.area.value,
      because: because.area.value,
      frame,
      evidence: evidence.sel.value && Number.isInteger(run) ? [{ kind: "run", run }] : [],
    };
  };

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
        if (run && run.kind === "run") li.append(el("br"), el("span", {}, `shown by ${runLabel(run.run)}`));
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
    if (draft) {
      record.append(draft);
      statusEl.textContent = "Saved.";
      refreshHistory();
      refreshKeep();
    } else if (explicit) {
      statusEl.textContent = readContent(box).text || readContent(box).because ? "Already saved." : "Write something first.";
    }
  };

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
  // A run finishing is the one thing that adds a choice to the evidence slot.
  record.subscribe((e) => {
    if (e.kind === "student-event" && e.name === "SimulationEnded") {
      refreshRuns();
      refreshKeep();
    }
  });

  // ---- restore the latest version of each box from the record
  refreshRuns();
  const latest = latestVersions(record.entries());
  if (latest.think) {
    think.area.value = latest.think.text;
    because.area.value = latest.think.because;
    frame = latest.think.frame;
    setFrameSelects(frame);
    const run = latest.think.evidence.find((x) => x.kind === "run");
    if (run && run.kind === "run") {
      if (!Array.from(evidence.sel.options).some((o) => o.value === String(run.run))) {
        evidence.sel.append(el("option", { value: String(run.run) }, runLabel(run.run)));
      }
      evidence.sel.value = String(run.run);
    }
  }
  if (latest.maybe) maybe.area.value = latest.maybe.text;
  refreshHistory();
  refreshKeep();

  const feature: ThinkingFeature = {
    values: () => ({ think: readContent("think"), maybe: readContent("maybe") }),
  };
  ctx.debug.thinking = {
    values: () => JSON.parse(JSON.stringify(feature.values())) as ThinkingValues,
    rect: () => ctx.surface.rectOf("thinking"),
  };
  return feature;
}

// Plan 005, unit V2: save a run or a paused moment, the shelf, and its cards
// (R1, R2, R4–R10, R26, R28; R3 as amended by 74 and the owner's B5; K6, K7,
// K8). Mounted only with `engine=causal` (B7, main.ts), and only for a
// simulation whose adapter has a run phase (`runPhase`); without it nothing
// of this exists.
//
// What the STUDENT does here, and nothing else does:
//  - "Save this run": while a run is running or paused, and after it ends
//    until the next run starts or the page changes (the save window, V1's
//    `runPhase`; amendment 74, B5). "Save this moment": while paused.
//  - Open a card (a <details>), and "Remove from shelf" (an `unsaved` entry;
//    both entries stay, content is kept).
// Neither Hazbot nor the page saves or removes anything, and nothing reacts
// to a save (plan boundaries; R6, R21): no policy row, prompt or engine rule
// reads these entries, and this module dispatches no action.
//
// The picture (K7, V0's method; packages/sim-host/src/bridge/capture.ts) is
// taken from a task: when a run ends by itself (the `SimulationEnded` entry,
// appended from the host's message handler), when a pause begins (the
// `SimulationStopped` entry), or at the press while a run is open. A
// finished run's picture and end state are held in memory for its window
// (K6), so a run saved after Restart and Setup still shows how it ended; a
// page reload loses them, and the window with them.
//
// The end state (K8): the host reports each state with the end events before
// it; `pairState` (evidence/saved.ts) names the run that sent it. It is kept
// for a run that started in this page load only: a run left open by a reload
// sent nothing this load can trust, and its card says it stopped early.
//
// Layout (index.html `.saved-runs`): our page's own column, in the strip
// right of Hazbot's home (grid column 1, row 1, bottom), OUTSIDE the thinking
// region (so that region's controls and rectangle are unchanged, as plan 009
// M5 kept them), clear of the "Next page" control and "Back to my view" (row
// 2) and never over the simulation's frame. No text input.
//
// The first half of the file is pure (no DOM, no clock) and is what the unit
// tests cover; the mounted half follows.
import type { ContentPiece, EvidenceEntry, SavedEntry, SimRunPhase } from "@hazbot/contracts";
import type { CaptureResult } from "@hazbot/sim-host";
import type { EvidenceRecord } from "../evidence/record";
import { openContentStore, saveItem, type ContentStore } from "../evidence/content";
import { createRunTracker } from "../evidence/runs";
import { NOT_REPRODUCIBLE_BEFORE_REPLAY, itemIdOf, itemOf, pairState, sessionAt, shelf, type StatePosition } from "../evidence/saved";
import { deriveRuns, wildfireRunData } from "../sims/wildfire-model/run-data";
import type { FeatureContext } from "../main";

// ---- Pure: the words ---------------------------------------------------------------------

// Every string a student sees here (for the owner's review; not reviewed yet).
// Neutral, and never the word "test" (the owner's rulings).
export const SAVED_RUNS_WORDS = {
  heading: "Saved runs",
  empty: "Nothing saved yet.",
  saveRun: "Save this run",
  saveMoment: "Save this moment",
  saving: "Saving…",
  saved: "Saved.",
  notSavedRun: "This run was not saved. The browser could not store it.",
  notSavedMoment: "This moment was not saved. The browser could not store it.",
  remove: "Remove from shelf",
  finished: "Finished run",
  stoppedEarly: "Stopped early",
  running: "Still running",
  moment: "Moment",
  pictureAlt: "The simulation as it was saved",
  noPicture: "Picture unavailable",
  noEndState: "No end state was kept.",
  graphLabel: "Area burned over time",
} as const;

export const runTitle = (n: number): string => `Run ${n}`;
export const runStartedTitle = (time: string): string => `Run started ${time}`;
export const momentTitle = (runTitleText: string): string => `Moment in ${runTitleText.charAt(0).toLowerCase()}${runTitleText.slice(1)}`;
export const burnedWords = (acres: number, status: CardStatus): string => {
  const a = `${Math.round(acres).toLocaleString("en-US")} acres`;
  if (status === "stopped-early") return `Burned ${a} before it stopped`;
  if (status === "moment") return `Burned ${a} by the pause`;
  return `Burned ${a}`;
};
export const windWords = (speed: number): string => `Wind ${speed} mph`;
export const zoneWords = (i: number, parts: readonly string[]): string => `Zone ${i + 1}: ${parts.join(", ")}`;

// ---- Pure: what the control offers ------------------------------------------------------

export interface Offer {
  // The run "Save this run" saves now, or null (not shown).
  readonly run: { readonly startedSeq: number; readonly item: string } | null;
  // The moment "Save this moment" saves now, or null (not shown).
  readonly moment: { readonly startedSeq: number; readonly pausedSeq: number; readonly item: string } | null;
}

// The save window (V1's run phase) less what is already on the shelf. Null
// items when the record holds no such run (never offered then).
export function offerOf(entries: readonly EvidenceEntry[], p: SimRunPhase): Offer {
  const onShelf = new Set(shelf(entries).map((e) => e.item));
  const run = p.saveable ? itemOf(entries, p.saveable.startedSeq) : null;
  const moment = p.phase === "paused" && p.startedSeq !== null && p.pausedSeq !== null ? itemOf(entries, p.startedSeq, p.pausedSeq) : null;
  return {
    run: run && !onShelf.has(run.item) ? { startedSeq: run.startedSeq, item: run.item } : null,
    moment: moment && !onShelf.has(moment.item) ? { startedSeq: moment.startedSeq, pausedSeq: moment.pausedSeq!, item: moment.item } : null,
  };
}

// True when a run has ended, its save window is still open, and it is not on
// the shelf: the page control's status line says the window closes at the
// page change (B5).
export function unsavedEndedRun(entries: readonly EvidenceEntry[], p: SimRunPhase): boolean {
  return p.saveable !== null && p.saveable.ended !== null && offerOf(entries, p).run !== null;
}

// ---- Pure: a card --------------------------------------------------------------------------

export type CardStatus = "finished" | "stopped-early" | "running" | "moment";

// How a run ended, by the record's own run tracker: completed, abandoned
// (Restart, Clear All, an end of another reason), or still open in the record.
export type RunEnd =
  | { readonly kind: "completed" | "abandoned"; readonly endSeq: number; readonly endData: unknown }
  | { readonly kind: "open" };

export function runEndOf(entries: readonly EvidenceEntry[], startedSeq: number): RunEnd | null {
  const tracker = createRunTracker();
  let seen = false;
  for (const e of entries) {
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started" && t.startedSeq === startedSeq) seen = true;
    if ((t.kind === "completed" || t.kind === "abandoned") && t.startedSeq === startedSeq) return { kind: t.kind, endSeq: e.seq, endData: e.data };
  }
  return seen ? { kind: "open" } : null;
}

export interface Outcome {
  readonly burnedAcres: number;
  readonly hours: number | null;
  // Per zone: the burn rates (thousands of acres per hour) as logged.
  readonly rates: readonly (readonly number[])[];
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const finite = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

// The outcome a `SimulationEnded` or `SimulationStopped` entry carries
// (upstream `getOutcomeData`), or null when it carries none.
export function outcomeOf(data: unknown): Outcome | null {
  const o = obj(data).outcome;
  if (typeof o !== "object" || o === null) return null;
  const zones = arr(obj(o).zones).map(obj);
  return {
    burnedAcres: zones.reduce((sum, z) => sum + (finite(z.burnedAcres) ?? 0), 0),
    hours: finite(obj(o).durationHours),
    rates: zones.map((z) => arr(z.burnRates).map((r) => finite(r) ?? 0)),
  };
}

export interface Graph {
  // Per zone, points [hour, thousands of acres burned so far].
  readonly zones: readonly (readonly (readonly [number, number])[])[];
  // The last hour drawn.
  readonly endHour: number;
}

// From the end state (`burnSamples`: per zone, [hour, thousands of acres]).
export function graphFromState(state: unknown): Graph | null {
  const samples = arr(obj(state).burnSamples);
  if (samples.length === 0) return null;
  const zones = samples.map((z) =>
    arr(z)
      .map((p) => arr(p))
      .filter((p) => finite(p[0]) !== null && finite(p[1]) !== null)
      .map((p) => [p[0] as number, p[1] as number] as const),
  );
  const endHour = Math.max(0, ...zones.flatMap((z) => z.map((p) => p[0])));
  return zones.some((z) => z.length > 0) ? { zones, endHour } : null;
}

// From a logged outcome: the rates added up hour by hour (the simulation
// samples the burn once an hour; `getOutcomeData`), from zero.
export function graphFromOutcome(o: Outcome | null): Graph | null {
  if (!o || o.rates.every((r) => r.length === 0)) return null;
  const zones = o.rates.map((rates) => {
    let total = 0;
    const pts: (readonly [number, number])[] = [[0, 0]];
    rates.forEach((r, i) => {
      total += r;
      pts.push([i + 1, Math.round(total * 10000) / 10000]);
    });
    return pts;
  });
  return { zones, endHour: Math.max(...o.rates.map((r) => r.length)) };
}

export interface CardModel {
  readonly item: string;
  readonly itemKind: "run" | "moment";
  readonly status: CardStatus;
  readonly title: string;
  readonly kindLabel: string;
  readonly page: string | null;
  readonly pageLabel: string;
  readonly setup: readonly string[];
  readonly burned: string;
  readonly graph: Graph | null;
  readonly hasState: boolean;
}

export interface CardContext {
  // This page load's `session` entry seq.
  readonly loadSeq: number;
  // The run open in this load (running or paused), or null.
  readonly liveStartedSeq: number | null;
  readonly pageLabel: (page: string | null) => string;
  // A clock time for a run with no completed ordinal ("10:42").
  readonly timeOf: (at: number) => string;
}

export function cardModel(entries: readonly EvidenceEntry[], saved: SavedEntry, state: unknown, c: CardContext): CardModel {
  const start = entries.find((e) => e.seq === saved.startedSeq);
  const completed = deriveRuns(entries).find((r) => r.startedSeq === saved.startedSeq);
  const runText = completed ? runTitle(completed.run) : runStartedTitle(c.timeOf(start?.at ?? 0));
  const setupData = wildfireRunData.readSetup(start?.kind === "student-event" ? start.data : null);
  const setup = [
    ...setupData.zones.map((z, i) => zoneWords(i, [z.terrainType, z.vegetation, z.droughtLevel].map((v) => (v === null || v === undefined ? "not set" : String(v))))),
    windWords(setupData.wind.speed),
  ];
  const hasState = state !== null && state !== undefined;
  const base = { item: saved.item, itemKind: saved.itemKind, page: saved.page, pageLabel: c.pageLabel(saved.page), setup, hasState };

  if (saved.itemKind === "moment") {
    const stop = entries.find((e) => e.seq === saved.pausedSeq);
    const o = outcomeOf(stop?.kind === "student-event" ? stop.data : null);
    return {
      ...base,
      status: "moment",
      title: momentTitle(runText),
      kindLabel: SAVED_RUNS_WORDS.moment,
      burned: o ? burnedWords(o.burnedAcres, "moment") : SAVED_RUNS_WORDS.noEndState,
      graph: graphFromOutcome(o),
    };
  }
  const end = runEndOf(entries, saved.startedSeq);
  const live = c.liveStartedSeq === saved.startedSeq && saved.startedSeq > c.loadSeq;
  const status: CardStatus = end?.kind === "completed" ? "finished" : end?.kind === "open" && live ? "running" : "stopped-early";
  const endOutcome = end && end.kind !== "open" ? outcomeOf(end.endData) : null;
  const outcome = endOutcome ?? (hasState ? outcomeOf(state) : null);
  const kindLabel = status === "finished" ? SAVED_RUNS_WORDS.finished : status === "running" ? SAVED_RUNS_WORDS.running : SAVED_RUNS_WORDS.stoppedEarly;
  return {
    ...base,
    status,
    title: runText,
    kindLabel,
    burned: status === "running" ? "" : outcome ? burnedWords(outcome.burnedAcres, status) : SAVED_RUNS_WORDS.noEndState,
    graph: status === "running" ? null : (hasState ? graphFromState(state) : null) ?? graphFromOutcome(outcome),
  };
}

// ---- DOM -------------------------------------------------------------------------------------

export interface SavedRuns {
  // For the page control's status line (B5).
  unsavedEndedRun(): boolean;
  dispose(): void;
}

// What the feature needs from the bridge (packages/sim-host, capture.ts).
export interface CapturePort {
  register(): boolean;
  take(): Promise<CaptureResult>;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};
const SVG = "http://www.w3.org/2000/svg";

function graphSvg(g: Graph): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "saved-card-graph");
  svg.setAttribute("viewBox", "0 0 100 30");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", SAVED_RUNS_WORDS.graphLabel);
  const maxX = Math.max(1, g.endHour);
  const maxY = Math.max(1e-9, ...g.zones.flatMap((z) => z.map((p) => p[1])));
  g.zones.forEach((z, i) => {
    const line = document.createElementNS(SVG, "polyline");
    line.setAttribute("points", z.map(([x, y]) => `${((x / maxX) * 100).toFixed(2)},${(29 - (y / maxY) * 28).toFixed(2)}`).join(" "));
    line.setAttribute("class", `saved-card-line saved-card-line-${i}`);
    line.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(line);
  });
  return svg;
}

export interface MountSavedRunsOptions {
  // Defaults to the browser's IndexedDB store for this simulation.
  readonly content?: ContentStore;
  // Where the panel goes (main.ts: the surface's root; index.html places it).
  readonly host?: HTMLElement;
}

export function mountSavedRuns(ctx: FeatureContext, record: EvidenceRecord, capture: CapturePort, o: MountSavedRunsOptions = {}): SavedRuns | null {
  const phases = ctx.sim.runPhase;
  if (!phases) return null;
  const lifecycle = ctx.sim.runLifecycle ?? null;
  const content = o.content ?? openContentStore(ctx.sim.key);
  const host = o.host ?? ctx.surface.root;
  const W = SAVED_RUNS_WORDS;

  // This load's `session` entry (the record appends it as it is created).
  const loadSeq = [...record.entries()].reverse().find((e) => e.kind === "session" && e.sessionId === record.sessionId)?.seq ?? 0;

  // ---- the phase, fed every entry in order, then each new one and each hello
  const phase = phases.create();
  const feed = (e: EvidenceEntry): SimRunPhase | null => {
    if (e.kind === "session") return phase.newSession();
    if (e.kind === "rung") return phase.pageChanged();
    if (e.kind === "student-event") return phase.observe(e.name, e.data, e.seq);
    return null;
  };
  for (const e of record.entries()) feed(e);

  // ---- held in memory for the save window (K6)
  let held: { startedSeq: number; picture: string | null; state: unknown } | null = null;
  let heldMoment: { pausedSeq: number; picture: string | null } | null = null;
  // Content read for the cards, by item.
  const cache = new Map<string, { picture: string | null; state: unknown }>();
  let busy = false;
  let statusText = "";
  let pendingState: (StatePosition & { state: unknown }) | null = null;

  // ---- the panel
  const root = el("section", { class: "saved-runs", "data-testid": "saved-runs", "aria-labelledby": "saved-runs-heading" });
  const heading = el("h2", { id: "saved-runs-heading", class: "saved-runs-heading" }, W.heading);
  const saveRow = el("div", { class: "saved-runs-save", "data-testid": "saved-runs-save" });
  const saveRun = el("button", { type: "button", class: "saved-runs-button", "data-testid": "saved-runs-save-run" }, W.saveRun);
  const saveMoment = el("button", { type: "button", class: "saved-runs-button", "data-testid": "saved-runs-save-moment" }, W.saveMoment);
  saveRow.append(saveRun, saveMoment);
  const status = el("p", { class: "saved-runs-status", role: "status", "aria-live": "polite", "data-testid": "saved-runs-status" });
  const empty = el("p", { class: "saved-runs-empty", "data-testid": "saved-runs-empty" }, W.empty);
  const list = el("ol", { class: "saved-runs-shelf", "data-testid": "saved-runs-shelf" });
  root.append(heading, saveRow, status, empty, list);
  host.append(root);

  const pageLabel = (page: string | null): string => {
    const p = ctx.sim.pages.list.find((x) => x.id === page) as { sourceActivity?: unknown; sourcePage?: unknown } | undefined;
    if (p && typeof p.sourceActivity === "number" && typeof p.sourcePage === "number") return `Activity ${p.sourceActivity}, page ${p.sourcePage}`;
    return page ?? "";
  };
  const timeOf = (at: number): string => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const liveStartedSeq = (): number | null => (phase.current.phase === "running" || phase.current.phase === "paused" ? phase.current.startedSeq : null);
  const cardContext = (): CardContext => ({ loadSeq, liveStartedSeq: liveStartedSeq(), pageLabel, timeOf });

  // ---- cards, keyed by item; an open card stays open across renders
  const shown = new Map<string, { li: HTMLLIElement; key: string }>();
  const loading = new Set<string>();
  const load = (item: string): void => {
    if (cache.has(item) || loading.has(item)) return;
    loading.add(item);
    void Promise.all([content.get(item, "picture"), content.get(item, "state")])
      .then(([picture, state]) => {
        cache.set(item, { picture: typeof picture?.value === "string" ? picture.value : null, state: state?.value ?? null });
      })
      .catch(() => cache.set(item, { picture: null, state: null }))
      .finally(() => {
        loading.delete(item);
        later();
      });
  };

  const cardOf = (saved: SavedEntry, model: CardModel, picture: string | null, open: boolean): HTMLLIElement => {
    const li = el("li", {
      class: "saved-card",
      "data-testid": "saved-card",
      "data-item": saved.item,
      "data-item-kind": saved.itemKind,
      "data-status": model.status,
      "data-page": saved.page ?? "",
      "data-has-state": String(model.hasState),
      "data-graph-end": model.graph ? String(model.graph.endHour) : "",
    });
    const details = el("details", { class: "saved-card-details" });
    details.open = open;
    const summary = el("summary", { class: "saved-card-summary" });
    const thumb = picture
      ? el("img", { class: "saved-card-thumb", src: picture, alt: W.pictureAlt, "data-testid": "saved-card-picture" })
      : el("span", { class: "saved-card-thumb saved-card-nopicture", "data-testid": "saved-card-nopicture" }, W.noPicture);
    const words = el("span", { class: "saved-card-words" });
    words.append(
      el("span", { class: "saved-card-title", "data-testid": "saved-card-title" }, model.title),
      el("span", { class: "saved-card-kind", "data-testid": "saved-card-kind" }, model.kindLabel),
      el("span", { class: "saved-card-page", "data-testid": "saved-card-page" }, model.pageLabel),
    );
    summary.append(thumb, words);
    // Design pass: an opened card grows its own thumbnail to the picture's full
    // shape (index.html), so the body holds no second copy of the picture. The
    // outcome and graph come before the setup, so they show first in the
    // panel's small box; the setup and "Remove from shelf" follow.
    const body = el("div", { class: "saved-card-body" });
    if (model.burned) body.append(el("p", { class: "saved-card-burned", "data-testid": "saved-card-burned" }, model.burned));
    if (model.graph) body.append(graphSvg(model.graph));
    const setup = el("p", { class: "saved-card-setup", "data-testid": "saved-card-setup" });
    model.setup.forEach((line, i) => {
      if (i > 0) setup.append(el("br"));
      setup.append(document.createTextNode(line));
    });
    body.append(setup);
    // Opened: the shelf's list scrolls so the card's top is at the list's top
    // (no animation). Presentation only; nothing is recorded.
    details.addEventListener("toggle", () => {
      if (details.open) list.scrollTop = li.offsetTop;
    });
    const remove = el("button", { type: "button", class: "saved-card-remove", "data-testid": "saved-card-remove" }, W.remove);
    remove.addEventListener("click", () => {
      // The student's act: one `unsaved` entry; the content is kept (K1).
      if (shelf(record.entries()).some((e) => e.item === saved.item)) record.append({ kind: "unsaved", item: saved.item });
    });
    body.append(remove);
    details.append(summary, body);
    li.append(details);
    return li;
  };

  const renderShelf = (): void => {
    const entries = record.entries();
    const items = [...shelf(entries)].reverse();
    empty.hidden = items.length > 0;
    const keep = new Set<string>();
    const ordered: HTMLLIElement[] = [];
    for (const saved of items) {
      keep.add(saved.item);
      load(saved.item);
      const got = cache.get(saved.item) ?? { picture: null, state: null };
      const model = cardModel(entries, saved, got.state, cardContext());
      const key = JSON.stringify([model, got.picture !== null, got.picture?.length ?? 0, cache.has(saved.item)]);
      const prev = shown.get(saved.item);
      if (prev && prev.key === key) {
        ordered.push(prev.li);
        continue;
      }
      const open = prev?.li.querySelector("details")?.open ?? false;
      const li = cardOf(saved, model, got.picture, open);
      shown.set(saved.item, { li, key });
      ordered.push(li);
    }
    for (const item of [...shown.keys()]) if (!keep.has(item)) shown.delete(item);
    list.replaceChildren(...ordered);
  };

  const renderControl = (): void => {
    const offer = offerOf(record.entries(), phase.current);
    saveRun.hidden = offer.run === null;
    saveMoment.hidden = offer.moment === null;
    saveRun.disabled = saveMoment.disabled = busy;
    saveRow.hidden = saveRun.hidden && saveMoment.hidden;
    status.textContent = statusText;
  };

  let queued = false;
  const later = (): void => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      renderControl();
      renderShelf();
    });
  };

  // ---- pictures: from a task (a message handler or a press), never a frame callback
  const takePicture = (): Promise<string | null> => capture.take().then((r) => (r.ok ? r.picture : null), () => null);

  // ---- the end state (K8)
  const tryPair = (): void => {
    if (!pendingState || !lifecycle) return;
    const entries = record.entries();
    const paired = pairState(entries, pendingState, loadSeq, lifecycle);
    if (paired.kind === "pending") return;
    const { state } = pendingState;
    pendingState = null;
    if (paired.kind !== "run" || paired.startedSeq <= loadSeq) return;
    if (held && held.startedSeq === paired.startedSeq) held.state = state;
    const sessionId = sessionAt(entries, paired.startedSeq);
    if (sessionId === null) return;
    const item = itemIdOf({ sessionId, startedSeq: paired.startedSeq, pausedSeq: null });
    // A run saved while it was open gets its end state when it ends.
    if (entries.some((e) => e.kind === "saved" && e.item === item)) {
      void content
        .put(item, "state", state)
        .then(() => {
          const got = cache.get(item);
          if (got) cache.set(item, { ...got, state });
          later();
        })
        .catch(() => undefined);
    }
  };

  const unsubscribeRecord = record.subscribe((e) => {
    const before = phase.current;
    const after = feed(e);
    if (after && e.kind === "student-event") {
      // A run ended by itself: its picture now, held for its window (K6).
      if (after.phase === "ended" && after.ended === "completed" && after.startedSeq !== null && before.phase !== "ended") {
        const startedSeq = after.startedSeq;
        held = { startedSeq, picture: null, state: null };
        void takePicture().then((picture) => {
          if (held?.startedSeq === startedSeq) held.picture = picture;
        });
      }
      // A pause began: the moment's picture now.
      if (after.phase === "paused" && after.pausedSeq !== null && after.pausedSeq !== before.pausedSeq) {
        const pausedSeq = after.pausedSeq;
        heldMoment = { pausedSeq, picture: null };
        void takePicture().then((picture) => {
          if (heldMoment?.pausedSeq === pausedSeq) heldMoment.picture = picture;
        });
      }
      // The window moved to another run: what was held for the old one goes.
      if (held && after.saveable?.startedSeq !== held.startedSeq) held = null;
    }
    if (e.kind === "rung" || e.kind === "session") held = heldMoment = null;
    // A new run: what was said about the last save no longer applies.
    if (after && after.phase === "running" && before.phase !== "running" && before.phase !== "paused") statusText = "";
    tryPair();
    later();
  });
  const unsubscribeState = ctx.host.subscribeState((report) => {
    pendingState = { ends: report.ends, endsAtHello: report.endsAtHello, state: report.state };
    tryPair();
  });
  // Once per document, on every hello (V0): the capture registers the
  // document; the phase goes idle, keeping the window (A9).
  const unsubscribeHello = ctx.host.subscribeHello(() => {
    capture.register();
    phase.handshake();
    later();
  });

  // ---- the student's presses
  const save = async (kind: "run" | "moment"): Promise<void> => {
    if (busy) return;
    const entries = record.entries();
    const offer = offerOf(entries, phase.current);
    const target = kind === "run" ? offer.run : offer.moment;
    if (!target) return;
    const pausedSeq = kind === "moment" && offer.moment ? offer.moment.pausedSeq : null;
    // The identity is taken at the press (K2).
    const id = itemOf(entries, target.startedSeq, pausedSeq);
    if (!id) return;
    const win = phase.current.saveable;
    const runEnded = kind === "run" && win !== null && win.startedSeq === target.startedSeq && win.endedSeq !== null;
    // The picture: the one held for this moment or ended run; else, while the
    // run is open, one taken now (from this press's task). An ended run whose
    // picture was not held has none: the screen no longer shows it.
    const heldPicture = kind === "moment" ? (heldMoment?.pausedSeq === pausedSeq ? heldMoment.picture : null) : held?.startedSeq === target.startedSeq ? held.picture : null;
    const picturePromise: Promise<string | null> = heldPicture !== null || runEnded ? Promise.resolve(heldPicture) : takePicture();
    const state = kind === "run" && held?.startedSeq === target.startedSeq ? held.state : null;
    busy = true;
    statusText = W.saving;
    renderControl();
    const picture = await picturePromise;
    const pieces: Partial<Record<ContentPiece, unknown>> = {};
    if (picture !== null) pieces.picture = picture;
    if (state !== null && state !== undefined) pieces.state = state;
    const outcome = await saveItem(record, content, { kind: "saved", ...id, reproducible: false, reason: NOT_REPRODUCIBLE_BEFORE_REPLAY }, pieces);
    busy = false;
    if (outcome.ok) {
      cache.set(id.item, { picture, state: state ?? null });
      statusText = W.saved;
    } else {
      statusText = kind === "run" ? W.notSavedRun : W.notSavedMoment;
      saveFailures.push({ item: id.item, reason: outcome.reason, detail: outcome.detail });
    }
    later();
  };
  const saveFailures: { item: string; reason: string; detail: string }[] = [];
  saveRun.addEventListener("click", () => void save("run"));
  saveMoment.addEventListener("click", () => void save("moment"));

  renderControl();
  renderShelf();

  const feature: SavedRuns = {
    unsavedEndedRun: () => unsavedEndedRun(record.entries(), phase.current),
    dispose() {
      unsubscribeRecord();
      unsubscribeState();
      unsubscribeHello();
      root.remove();
    },
  };
  // Debug: window.__hazbot.savedRuns (plain data only).
  ctx.debug.savedRuns = {
    status: () =>
      JSON.parse(
        JSON.stringify({
          phase: phase.current,
          loadSeq,
          busy,
          offer: offerOf(record.entries(), phase.current),
          unsavedEndedRun: feature.unsavedEndedRun(),
          held: held ? { startedSeq: held.startedSeq, picture: held.picture !== null, state: held.state !== null } : null,
          heldMoment: heldMoment ? { pausedSeq: heldMoment.pausedSeq, picture: heldMoment.picture !== null } : null,
          failures: saveFailures,
        }),
      ),
    heldPicture: () => held?.picture ?? null,
    cards: () => {
      const entries = record.entries();
      return JSON.parse(JSON.stringify([...shelf(entries)].reverse().map((s) => cardModel(entries, s, cache.get(s.item)?.state ?? null, cardContext()))));
    },
  };
  return feature;
}

// Plan 005, unit V8: the replay viewer (R11–R14, R14a; K11, K13; amendment 75).
//
// What the STUDENT does here, and nothing else does: on a saved item's card,
// "Replay" opens a viewer over the page with Play/Pause, a scrubber and Close.
// The replay runs in a SECOND frame of the simulation (sim-frame.ts,
// `createReplayFrame`, test id `replay-frame`) that has no LARA host and so is
// wired to nothing: the replay instance's own log reaches no record, and the
// record gets only `replay` entries (opened, sought once per settled seek,
// checked, closed; contracts evidence.ts). The live simulation is never
// touched: the viewer drives only its own frame, through the bridge's
// replayer (packages/sim-host, `bridge.run.replayer`, which refuses the live
// frame), and the live frame keeps its state underneath (R11). Hazbot never
// operates a replay; the viewer is the student's control.
//
// When Replay is offered (K12, R13): on a reproducible item whose stored
// build (the simulation's hashed script name, V7) is this build's; disabled,
// with the reason shown, while the live run is RUNNING (enabled when paused,
// ended or idle; amendment 75). An item that is not reproducible, or was
// saved on another build, is not offered Replay and says why.
//
// What exact means (K11): at the item's last tick the replay's model-state
// digest (evidence/digest.ts) equals the item's. The check is made each time
// the replay arrives at the last tick, and is recorded only on the browser
// engine the item was saved on (family and major version); elsewhere the
// viewer says "not checked on this browser" and records nothing. A card is
// labelled "this replay differs from the original" when the most recent
// recorded check differs (the fold `replayLabel`).
//
// Amendment 75, "while the replay viewer is open, everything else waits":
//  - the viewer is a modal dialog: the rest of the page is inert under it;
//  - `nextPage` (button or action) is refused while it is open
//    (features/page-change.ts, `replay-open`), so no `rung` entry falls inside;
//  - the engine is not evaluated while it is open, and every wait the engine
//    measures leaves the open interval out: `pauseForViewer` gives the engine
//    a clock that stands still while the viewer is open, timers that do not
//    run while it is open, and the record's entries with their times on that
//    clock. The interval is the record's own `replay` opened and closed
//    entries (`viewerIntervals`), so the computation is a pure fold over the
//    record. Nothing under engine/ is changed by it.
//
// Pacing (K13): seeks advance in slices of about 8 ms with a yield between
// (sim-host `driveReplay`); one tick alone can take a few hundred ms (V7), so
// a seek can pause the page that long. Play advances at least one tick per
// animation frame, paced by the clock so a whole run plays in about 10 s.
// Seeking forward advances; seeking backward loads the record again and
// advances from the first tick. Closing destroys the frame, mid-seek too.
//
// Plan 019, unit N2 (checkpoints): when the simulation's replay instance has
// checkpoints (sim-host `Replayer.checkpoint` / `restore`, present only when
// its run hook has them: wildfire patch 0006, flood patch 0003), the viewer
// keeps one at tick 0 and at every CHECKPOINT_EVERY-th tick the replay
// reaches, under CHECKPOINT_MAX checkpoints and CHECKPOINT_MAX_BYTES; at
// either cap it keeps every other one and doubles the interval. A backward
// seek puts the replay back to the nearest checkpoint at or before the tick
// asked for and advances from there; a forward seek past a checkpoint ahead
// of the replay starts from it. A checkpoint is the instance's own object,
// kept until the viewer closes or the record is loaded again. Without the
// members (or when a restore is refused) the viewer does as above.
//
// Plan 019, unit N3 (the replay is the simulation): when the simulation's
// member has a `replayView` (evidence/run-record.ts `SimReplayView`), the
// replay frame loads with the simulation's replay mode on (its own patch:
// wildfire 0007, flood 0004, which disables every control that would change
// the run) and is not inert, so the student flips the simulation's own tabs,
// opens a gauge and moves the camera as in a live run; the graphs follow the
// replayed tick, and the checkpoints carry them. The replay frame is still
// wired to nothing (R14): what the student does in it reaches no record, and
// no `replay` entry is added for it. Without the member, inert as before.
// The dialog exists only while the viewer is open: built at the opening,
// removed at the close (as features/resources.ts's view), so no closed
// <dialog> sits on a page that has saved runs.
//
// Plan 018, unit RR1: the piece's check and unpacking, the replay frame's
// query, the model time per tick and the digest come from the simulation's
// `runRecord` member (features/run-record.ts); this file imports nothing of
// any one simulation. The viewer works for any simulation that declares one.
//
// The first half of the file is pure (no DOM, no clock) and is what the unit
// tests cover; the mounted half follows.
import type { EvidenceDraft, EvidenceEntry, ReplayCheckedEntry, ReplayResult, SavedEntry } from "@hazbot/contracts";
import type { Bridge, Replayer, ReplayCheckpoint } from "@hazbot/sim-host";
import type { ContentStore } from "../evidence/content";
import { browserEngine, sameEngine, type BrowserEngine } from "../evidence/digest";
import { createReplayFrame } from "../sim-frame";
import { runRecordOf, type RunPiece, type RunPieceCommon, type SimRunRecord } from "./run-record";

// ---- Pure: the words -----------------------------------------------------------------------

// Every string a student sees here. Two are the plan's (K11): `differs` and
// `notChecked`. The rest are drafts for the owner's review (docs/completion/V8.md).
export const REPLAY_WORDS = {
  replay: "Replay",
  whileRunning: "Pause or finish the run to replay it.",
  otherBuild: "This can't be replayed: the simulation has changed since it was saved.",
  noRecord: "This can't be replayed: its replay record is missing.",
  play: "Play",
  pause: "Pause",
  close: "Close",
  scrubber: "Position in the run",
  loading: "Loading the replay…",
  seeking: "Moving to that point…",
  failed: "This replay could not be loaded.",
  stopped: "This replay stopped before the end.",
  exact: "This replay matches the original.",
  // K11, the plan's words.
  differs: "This replay differs from the original.",
  notChecked: "Not checked on this browser.",
} as const;

export const notReproducibleWords = (reason: string | null): string => `This can't be replayed: ${reason ?? "it was not saved with a replay record"}.`;
export const viewerTitle = (cardTitle: string): string => `Replay: ${cardTitle}`;
export const positionWords = (hour: number, ofHours: number): string => `Hour ${hour} of ${ofHours}`;

// ---- Pure: the record's own intervals (amendment 75) ----------------------------------------

export interface ViewerInterval {
  // The `opened` entry's time.
  readonly openedAt: number;
  // The `closed` entry's time, or the next `session` entry's (a page load
  // ends the viewer: a reload with it open appends no `closed`); null while open.
  readonly closedAt: number | null;
}

// Pure fold: the intervals during which the replay viewer was open.
export function viewerIntervals(entries: readonly EvidenceEntry[]): ViewerInterval[] {
  const out: { openedAt: number; closedAt: number | null }[] = [];
  let open: { openedAt: number; closedAt: number | null } | null = null;
  for (const e of entries) {
    if (e.kind === "replay" && e.op === "opened" && open === null) {
      open = { openedAt: e.at, closedAt: null };
      out.push(open);
    } else if (open !== null && ((e.kind === "replay" && e.op === "closed") || e.kind === "session")) {
      open.closedAt = e.at;
      open = null;
    }
  }
  return out;
}

export const viewerOpen = (entries: readonly EvidenceEntry[]): boolean => viewerIntervals(entries).at(-1)?.closedAt === null;

// How long the viewer was open before `t`.
export function openBefore(intervals: readonly ViewerInterval[], t: number): number {
  let ms = 0;
  for (const i of intervals) {
    if (i.openedAt >= t) break;
    ms += Math.min(i.closedAt ?? t, t) - i.openedAt;
  }
  return ms;
}

// The engine's time for wall time `t`: the open intervals left out. It stands
// still while the viewer is open, and elapsed(a, b) on it is (b − a) less
// the open time between them.
export const engineTime = (intervals: readonly ViewerInterval[], t: number): number => t - openBefore(intervals, t);

// ---- The engine's ports, with the open intervals left out (amendment 75) --------------------

type Cancel = () => void;
export interface PausePorts {
  readonly record: {
    entries(): readonly EvidenceEntry[];
    append(draft: EvidenceDraft): EvidenceEntry;
    subscribe(listener: (entry: EvidenceEntry) => void): () => void;
  };
  // The record's clock (wall time).
  now(): number;
  // Wall-clock timers.
  schedule(fn: () => void, ms: number): Cancel;
}

export interface PausedPorts extends PausePorts {
  // True while the record says the viewer is open.
  open(): boolean;
  // The intervals so far (plain data, for tests and the debug handle).
  intervals(): ViewerInterval[];
  dispose(): void;
}

// The ports the engine is created with (features/engine.ts): the same record
// seen on the engine's clock (each entry's `at` mapped through `engineTime`;
// with no interval yet the entries are the record's own, untouched), a `now`
// on that clock, and timers that wait in that clock's time (they do not run
// while the viewer is open and are re-armed with the time left when it
// closes). Subscribe to the record BEFORE the engine does, so the intervals
// are current when the engine hears an entry.
export function pauseForViewer(p: PausePorts): PausedPorts {
  const intervals: { openedAt: number; closedAt: number | null }[] = viewerIntervals(p.record.entries()).map((i) => ({ ...i }));
  const isOpen = (): boolean => intervals.at(-1)?.closedAt === null;
  const now = (): number => engineTime(intervals, p.now());
  const mapEntry = (e: EvidenceEntry): EvidenceEntry => (intervals.length === 0 ? e : ({ ...e, at: engineTime(intervals, e.at) } as EvidenceEntry));

  interface Pending {
    readonly due: number;
    readonly fn: () => void;
    cancelWall: Cancel | null;
  }
  const pending = new Set<Pending>();
  const arm = (t: Pending): void => {
    t.cancelWall?.();
    t.cancelWall = null;
    if (isOpen()) return; // re-armed when the viewer closes
    t.cancelWall = p.schedule(() => {
      t.cancelWall = null;
      if (!pending.has(t) || isOpen()) return;
      if (now() < t.due) {
        arm(t);
        return;
      }
      pending.delete(t);
      t.fn();
    }, Math.max(0, t.due - now()));
  };

  const unsubscribe = p.record.subscribe((e) => {
    const wasOpen = isOpen();
    if (e.kind === "replay" && e.op === "opened" && !wasOpen) intervals.push({ openedAt: e.at, closedAt: null });
    else if (wasOpen && ((e.kind === "replay" && e.op === "closed") || e.kind === "session")) intervals.at(-1)!.closedAt = e.at;
    const nowOpen = isOpen();
    if (!wasOpen && nowOpen) {
      for (const t of pending) {
        t.cancelWall?.();
        t.cancelWall = null;
      }
    } else if (wasOpen && !nowOpen) {
      for (const t of pending) arm(t);
    }
  });

  let cache: { length: number; intervals: number; closed: number | null; mapped: readonly EvidenceEntry[] } | null = null;
  const entries = (): readonly EvidenceEntry[] => {
    const all = p.record.entries();
    if (intervals.length === 0) return all;
    const closed = intervals.at(-1)!.closedAt;
    if (cache && cache.length === all.length && cache.intervals === intervals.length && cache.closed === closed) return cache.mapped;
    const mapped = all.map(mapEntry);
    cache = { length: all.length, intervals: intervals.length, closed, mapped };
    return mapped;
  };

  return {
    record: {
      entries,
      append: (draft) => mapEntry(p.record.append(draft)),
      subscribe: (listener) => p.record.subscribe((e) => listener(mapEntry(e))),
    },
    now,
    schedule(fn, ms) {
      const t: Pending = { due: now() + ms, fn, cancelWall: null };
      pending.add(t);
      arm(t);
      return () => {
        pending.delete(t);
        t.cancelWall?.();
        t.cancelWall = null;
      };
    },
    open: isOpen,
    intervals: () => intervals.map((i) => ({ ...i })),
    dispose() {
      unsubscribe();
      for (const t of pending) t.cancelWall?.();
      pending.clear();
    },
  };
}

// ---- Pure: what a card offers, and its label --------------------------------------------------

export type ReplayOffer =
  // Not offered; `why` is shown on the card (null: nothing to say yet).
  | { readonly shown: false; readonly why: string | null }
  // Offered; disabled with `why` shown, or enabled.
  | { readonly shown: true; readonly enabled: boolean; readonly why: string | null };

export interface ReplayOfferInput {
  readonly saved: Pick<SavedEntry, "reproducible" | "reason">;
  // The item's stored `replay` piece; undefined while it has not been read.
  readonly piece: unknown;
  // This build's identity (bridge.run.build()); null when it cannot be read now.
  readonly build: string | null;
  // The live run is running (not paused, not ended).
  readonly running: boolean;
  // Plan 018, RR1: the simulation's member; absent, the default simulation's.
  readonly member?: SimRunRecord | null;
}

export function replayOffer(x: ReplayOfferInput): ReplayOffer {
  if (!x.saved.reproducible) return { shown: false, why: notReproducibleWords(x.saved.reason) };
  if (x.piece === undefined || x.build === null) return { shown: false, why: null };
  const member = x.member ?? runRecordOf();
  const piece: unknown = x.piece;
  if (!member || !member.isPiece(piece)) return { shown: false, why: REPLAY_WORDS.noRecord };
  // V7: the patch series' identity is the build's script name (a content hash).
  if ((piece as RunPiece).build !== x.build) return { shown: false, why: REPLAY_WORDS.otherBuild };
  if (x.running) return { shown: true, enabled: false, why: REPLAY_WORDS.whileRunning };
  return { shown: true, enabled: true, why: null };
}

// The latest recorded check of an item (K11), or null. Only checks made on
// the save's engine are recorded, so this never reports another engine.
export function latestCheck(entries: readonly EvidenceEntry[], item: string): ReplayCheckedEntry | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind === "replay" && e.op === "checked" && e.item === item) return e;
  }
  return null;
}

// "differs" when the most recent check of the item differs; else null.
export const replayLabel = (entries: readonly EvidenceEntry[], item: string): "differs" | null =>
  latestCheck(entries, item)?.result === "differs" ? "differs" : null;

// ---- Pure: the check, and where a viewer opens ----------------------------------------------

export type CheckOutcome =
  | { readonly kind: "checked"; readonly result: ReplayResult }
  // Another browser engine than the save's: nothing compared, nothing recorded.
  | { readonly kind: "not-checked" };

export function checkOutcome(digest: string, piece: Pick<RunPieceCommon, "digest" | "engine">, here: BrowserEngine): CheckOutcome {
  if (!sameEngine(here, piece.engine)) return { kind: "not-checked" };
  return { kind: "checked", result: digest === piece.digest ? "exact" : "differs" };
}

// Where the viewer opens (R12): a run at its first tick, a moment at its own
// tick (its record ends there). The scrubber spans 0..last either way.
export const openingTick = (itemKind: "run" | "moment", lastTick: number): number => (itemKind === "moment" ? lastTick : 0);

export { tickTimes } from "../evidence/run-card";

const hourOf = (minutes: number): number => Math.floor(minutes / 60);

// The record's replay entries, built in a fixed key order (the exported bytes
// do not depend on how a draft was built).
export const replayDraft = {
  opened: (item: string, tick: number): EvidenceDraft => ({ kind: "replay", item, op: "opened", tick }),
  sought: (item: string, tick: number): EvidenceDraft => ({ kind: "replay", item, op: "sought", tick }),
  checked: (item: string, tick: number, result: ReplayResult, digest: string, engine: BrowserEngine): EvidenceDraft => ({
    kind: "replay",
    item,
    op: "checked",
    tick,
    result,
    digest,
    engine: { family: engine.family, major: engine.major },
  }),
  closed: (item: string, tick: number | null): EvidenceDraft => ({ kind: "replay", item, op: "closed", tick }),
};

// ---- Pure: the checkpoints a replay keeps (plan 019, unit N2) ---------------------------------

// A checkpoint at every this many ticks to begin with.
export const CHECKPOINT_EVERY = 10;
// At most this many checkpoints, holding at most this many bytes (as each
// instance counts them: wildfire about 33 bytes a cell, flood 64).
export const CHECKPOINT_MAX = 48;
export const CHECKPOINT_MAX_BYTES = 128 * 1024 * 1024;

export interface CheckpointStore {
  // The interval now (doubled at each thinning); Infinity once none can be kept.
  every(): number;
  // The tick at which the next checkpoint after `tick` falls due.
  nextDue(tick: number): number;
  // Keeps `cp` when one is due at its tick; returns whether it was kept.
  keep(cp: ReplayCheckpoint): boolean;
  // The kept checkpoint with the most ticks not more than `tick`, or null.
  atOrBefore(tick: number): ReplayCheckpoint | null;
  // The ticks kept, ascending, and the bytes held.
  ticks(): number[];
  bytes(): number;
  clear(): void;
}

export function createCheckpointStore(o: { every?: number; max?: number; maxBytes?: number } = {}): CheckpointStore {
  const first = o.every ?? CHECKPOINT_EVERY;
  const max = o.max ?? CHECKPOINT_MAX;
  const maxBytes = o.maxBytes ?? CHECKPOINT_MAX_BYTES;
  let every = first;
  let list: ReplayCheckpoint[] = [];
  const sum = (xs: readonly ReplayCheckpoint[]): number => xs.reduce((n, cp) => n + cp.bytes, 0);
  return {
    every: () => every,
    nextDue: (tick) => (Number.isFinite(every) ? (Math.floor(tick / every) + 1) * every : Number.POSITIVE_INFINITY),
    keep(cp) {
      if (!Number.isFinite(every) || cp.ticks % every !== 0 || list.some((k) => k.ticks === cp.ticks)) return false;
      if (cp.bytes > maxBytes) {
        // One alone is over the cap: keep none (today's behaviour).
        every = Number.POSITIVE_INFINITY;
        list = [];
        return false;
      }
      let next = [...list, cp].sort((a, b) => a.ticks - b.ticks);
      while (next.length > max || sum(next) > maxBytes) {
        every *= 2;
        next = next.filter((k) => k.ticks % every === 0);
      }
      list = next;
      return list.includes(cp);
    },
    atOrBefore(tick) {
      let best: ReplayCheckpoint | null = null;
      for (const cp of list) if (cp.ticks <= tick && (best === null || cp.ticks > best.ticks)) best = cp;
      return best;
    },
    ticks: () => list.map((cp) => cp.ticks),
    bytes: () => sum(list),
    clear() {
      list = [];
      every = first;
    },
  };
}

// How a settled seek reached its tick (the viewer's status; N2's measurements).
export interface SeekTrace {
  readonly from: number | null;
  readonly to: number;
  // "load": the record loaded again, from tick 0; "checkpoint": from a kept
  // checkpoint at `restoredAt`; "advance": on from where the replay was.
  readonly via: "load" | "checkpoint" | "advance";
  readonly restoredAt: number | null;
  readonly ms: number;
}

// ---- DOM: the viewer -------------------------------------------------------------------------

export type RunPort = Bridge["run"];

export interface ReplayViewerOptions {
  readonly record: { entries(): readonly EvidenceEntry[]; append(draft: EvidenceDraft): EvidenceEntry };
  readonly content: ContentStore;
  readonly run: RunPort;
  readonly simKey: string;
  // The simulation's frame title (the replay frame's accessible name).
  readonly frameTitle?: string;
  // Where the dialog goes; default document.body.
  readonly host?: HTMLElement;
  // The live frame, whose box the viewer covers. Plan 016, unit L6c: or a function giving it at the opening (on a page
  // with a companion, the frame of the model in view).
  readonly liveFrame?: HTMLElement | (() => HTMLElement | null);
  readonly userAgent?: string;
  // Told after every change of what the viewer shows (cards re-render).
  readonly onChange?: () => void;
  // True when the viewer may not open now (saved-runs.ts: the live run is
  // running; amendment 75). Checked again at the press.
  readonly blocked?: () => boolean;
  // Plan 018, RR1: the simulation's member; absent, that of `simKey`'s adapter.
  readonly member?: SimRunRecord;
  // Plan 025, SB-F: the picture of the replay frame as it stands (a data URL, or null when none could be taken);
  // default `captureReplayFrame` (the pictures at the peak and at the end's own mechanism, sim-host capture.ts).
  readonly captureFrame?: (frame: HTMLIFrameElement) => Promise<string | null>;
}

// Plan 025, unit SB-F (Amendment 1, SB-D16): "Create a card from this moment". Given to `open` only by a replay the
// storyboard starts (storyboard/sources.ts `replay`); the notebook's own Replay passes nothing and its viewer has no
// such button. The button shows while the replay is paused at a reached tick (phase "ready"), hidden otherwise.
export interface ReplayMomentOption {
  // The button's words (W-SB-create-from-moment) and the words shown when no picture could be taken.
  readonly label: string;
  readonly failed: string;
  // Given the moment and its picture: `tick` the replay's tick, `step` the run's own time step there (hours from the
  // start: the hour the position line shows). Resolves true when the card was made: the viewer then closes.
  create(m: { readonly item: string; readonly tick: number; readonly step: number; readonly picture: string }): Promise<boolean> | boolean;
}
export interface ReplayOpenOptions {
  readonly moment?: ReplayMomentOption;
}

// The default capture of a replay frame: sim-host's `createCapture` (one frame callback of the iframe's own
// requestAnimationFrame, copied and encoded inside it; K7, V0's method) over the replay frame, registered at the press
// (the replay frame has no LARA host and so says no hello). Loaded at the press: the package's index also loads the
// LARA host, which needs a window, and this module runs in node too (the replay script, the unit tests). The press's
// task continues here after the import; `take` is still called from a task, never from a frame callback.
export async function captureReplayFrame(frame: HTMLIFrameElement): Promise<string | null> {
  const { createCapture, createReachIn } = await import("@hazbot/sim-host");
  const capture = createCapture(createReachIn(frame));
  capture.register();
  return capture.take().then(
    (r) => (r.ok ? r.picture : null),
    () => null,
  );
}

export interface ReplayViewerStatus {
  readonly open: boolean;
  readonly item: string | null;
  readonly phase: "closed" | "loading" | "ready" | "seeking" | "playing" | "failed";
  readonly tick: number | null;
  readonly lastTick: number | null;
  readonly result: "exact" | "differs" | "not-checked" | null;
  readonly message: string;
}

export interface ReplayViewer {
  // Opens the viewer on an item (the card's Replay press). Resolves false when it cannot open. SB-F: `extras.moment`
  // adds "Create a card from this moment" (a replay the storyboard starts).
  open(saved: SavedEntry, title: string, extras?: ReplayOpenOptions): Promise<boolean>;
  close(): void;
  status(): ReplayViewerStatus;
  dispose(): void;
}

class Closed extends Error {}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

const READY_POLL_MS = 250;
const LOAD_LIMIT_MS = 600_000;
const RECORD_LOAD_LIMIT_MS = 120_000;
const SLICE_MS = 8;
// A whole run plays in about this long (Play; the scrubber seeks as fast as it can).
const PLAY_MS = 10_000;
const PLAY_MAX_TICKS = 4;
// The seeks a viewer's status reports, at most.
const SEEK_TRACES = 50;

export function createReplayViewer(o: ReplayViewerOptions): ReplayViewer {
  const W = REPLAY_WORDS;
  const ua = o.userAgent ?? navigator.userAgent;
  const member: SimRunRecord | null = o.member ?? runRecordOf({ key: o.simKey });

  // ---- the dialog: built at each opening, removed at the close (N3)
  interface ViewerDom {
    readonly dialog: HTMLDialogElement;
    readonly title: HTMLHeadingElement;
    readonly stage: HTMLDivElement;
    readonly playButton: HTMLButtonElement;
    readonly scrubber: HTMLInputElement;
    readonly position: HTMLSpanElement;
    readonly message: HTMLParagraphElement;
    // SB-F: present only when the opening was given `extras.moment`.
    readonly momentButton: HTMLButtonElement | null;
  }
  let dom: ViewerDom | null = null;
  const buildDialog = (moment: ReplayMomentOption | null): ViewerDom => {
    const dialog = el("dialog", { class: "replay-viewer", "data-testid": "replay-viewer", "aria-labelledby": "replay-viewer-title" });
    const head = el("div", { class: "replay-viewer-head" });
    const title = el("h2", { id: "replay-viewer-title", class: "replay-viewer-title", "data-testid": "replay-viewer-title" });
    const closeButton = el("button", { type: "button", class: "replay-viewer-close", "data-testid": "replay-close" }, W.close);
    head.append(title, closeButton);
    const stage = el("div", { class: "replay-viewer-stage", "data-testid": "replay-viewer-stage" });
    const controls = el("div", { class: "replay-viewer-controls" });
    const playButton = el("button", { type: "button", class: "replay-viewer-play", "data-testid": "replay-play" }, W.play);
    const scrubber = el("input", { type: "range", class: "replay-viewer-scrubber", "data-testid": "replay-scrubber", "aria-label": W.scrubber, min: "0", max: "0", step: "1", value: "0" });
    const position = el("span", { class: "replay-viewer-position", "data-testid": "replay-position" });
    controls.append(playButton, scrubber, position);
    const momentButton = moment ? el("button", { type: "button", class: "replay-viewer-moment", "data-testid": "replay-create-from-moment", hidden: "" }, moment.label) : null;
    if (momentButton && moment) {
      controls.append(momentButton);
      momentButton.addEventListener("click", () => void createFromMoment(moment));
    }
    const message = el("p", { class: "replay-viewer-message", role: "status", "aria-live": "polite", "data-testid": "replay-message" });
    dialog.append(head, stage, controls, message);
    wire({ dialog, closeButton, playButton, scrubber });
    (o.host ?? document.body).append(dialog);
    return { dialog, title, stage, playButton, scrubber, position, message, momentButton };
  };

  // ---- one opening's state
  interface Opening {
    readonly saved: SavedEntry;
    readonly piece: RunPiece;
    readonly record: { readonly ticks: number };
    readonly frame: HTMLIFrameElement;
    readonly replayer: Replayer;
    readonly times: number[];
    readonly lastTick: number;
    // Ticks the replay instance has reached since its last load; null before the first load.
    tick: number | null;
    phase: ReplayViewerStatus["phase"];
    result: ReplayViewerStatus["result"];
    text: string;
    // Bumped by every new seek, play and the close: a running drive stops at its next yield.
    generation: number;
    closed: boolean;
    // N2: the checkpoints kept since the record was last loaded, and how the
    // last drive began (for the seek's trace).
    readonly checkpoints: CheckpointStore;
    via: SeekTrace["via"];
    restoredAt: number | null;
  }
  let cur: Opening | null = null;

  const changed = (): void => {
    render();
    o.onChange?.();
  };

  const render = (): void => {
    const c = cur;
    const d = dom;
    if (!c || !d) return;
    const { dialog, playButton, scrubber, position, message } = d;
    const busy = c.phase === "loading" || c.phase === "seeking" || c.phase === "failed" || c.tick === null;
    playButton.textContent = c.phase === "playing" ? W.pause : W.play;
    playButton.disabled = busy || (c.phase !== "playing" && c.tick === c.lastTick);
    scrubber.disabled = c.phase === "loading" || c.phase === "failed" || c.tick === null;
    if (c.phase !== "seeking" && c.tick !== null) scrubber.value = String(c.tick);
    const shownTick = c.tick ?? 0;
    // Plan 026, unit S2: the simulation's own position words when its member gives them (evidence/run-record.ts
    // `SimRunRecord.positionWords`); else the shared "Hour h of H" (old value: always the shared).
    const ownPosition = member?.positionWords?.(c.times[shownTick] ?? 0, c.times[c.lastTick] ?? 0);
    position.textContent = typeof ownPosition === "string" && ownPosition !== "" ? ownPosition : positionWords(hourOf(c.times[shownTick] ?? 0), hourOf(c.times[c.lastTick] ?? 0));
    scrubber.setAttribute("aria-valuetext", position.textContent);
    message.textContent = c.text;
    dialog.dataset.phase = c.phase;
    dialog.dataset.tick = c.tick === null ? "" : String(c.tick);
    dialog.dataset.result = c.result ?? "";
    // SB-F: only while paused at a reached tick, and not while a picture is being taken.
    if (d.momentButton) {
      d.momentButton.hidden = !(c.phase === "ready" && c.tick !== null);
      d.momentButton.disabled = capturing;
    }
  };

  // SB-F: "Create a card from this moment": the picture of the replay frame as it stands, then the moment handed on.
  let capturing = false;
  const captureFrame = o.captureFrame ?? captureReplayFrame;
  const createFromMoment = async (moment: ReplayMomentOption): Promise<void> => {
    const c = cur;
    if (!c || capturing || c.closed || c.phase !== "ready" || c.tick === null) return;
    const tick = c.tick;
    capturing = true;
    render();
    const picture = await captureFrame(c.frame).catch(() => null);
    capturing = false;
    if (c.closed) return;
    if (picture === null) {
      c.text = moment.failed;
      changed();
      return;
    }
    const made = await Promise.resolve(moment.create({ item: c.saved.item, tick, step: hourOf(c.times[tick] ?? 0), picture })).catch(() => false);
    if (made && !c.closed) close();
    else changed();
  };

  const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
  // A yield that ends the drive once the viewer closed or another seek began.
  const yieldFor = (c: Opening, gen: number) => (): Promise<void> =>
    c.closed || c.generation !== gen ? Promise.reject(new Closed()) : new Promise<void>((r) => setTimeout(r, 0));

  // N2: a checkpoint of the replay where it is now, when one is due there.
  const keepCheckpoint = (c: Opening): void => {
    if (!c.replayer.checkpoint || c.tick === null || c.tick % c.checkpoints.every() !== 0) return;
    const cp = c.replayer.checkpoint();
    if (cp && cp.ticks === c.tick) c.checkpoints.keep(cp);
  };

  // N2: puts the replay back to a kept checkpoint; false (and the checkpoints
  // dropped) when the instance refuses it.
  const restoreTo = (c: Opening, cp: ReplayCheckpoint): boolean => {
    const refused = c.replayer.restore ? c.replayer.restore(cp) : "no restore";
    if (refused !== null) {
      checkpointFailures.push(refused);
      c.checkpoints.clear();
      return false;
    }
    c.tick = cp.ticks;
    c.via = "checkpoint";
    c.restoredAt = cp.ticks;
    return true;
  };

  // Advances the loaded replay to `to` (sliced). When `to` is behind: from the
  // nearest kept checkpoint at or before it (N2), or else loads the record
  // again first. `sliced`: in 8 ms slices with a yield between (a seek; K13);
  // otherwise in one call (Play's step to the next frame: one redraw of the
  // replay frame).
  const driveTo = async (c: Opening, to: number, gen: number, sliced = true): Promise<boolean> => {
    c.via = "advance";
    c.restoredAt = null;
    // N2: a kept checkpoint nearer `to` than the replay is (behind it, or ahead of it on the way).
    const near = c.tick === null ? null : c.checkpoints.atOrBefore(to);
    const useNear = near !== null && c.tick !== null && (to < c.tick || near.ticks > c.tick);
    if (!(useNear && restoreTo(c, near)) && (c.tick === null || to < c.tick)) {
      c.checkpoints.clear();
      const refused = await Promise.race([
        c.replayer.load(c.record),
        sleep(RECORD_LOAD_LIMIT_MS).then(() => "the replay instance did not finish loading the record"),
      ]);
      if (c.closed || c.generation !== gen) throw new Closed();
      if (refused !== null) {
        c.phase = "failed";
        c.text = W.failed;
        failures.push(refused);
        return false;
      }
      c.tick = 0;
      c.via = "load";
      keepCheckpoint(c);
    }
    // On to `to`, stopping at each tick a checkpoint falls due (N2; without
    // checkpoints, in one drive as before).
    while (to > c.tick!) {
      const stop = c.replayer.checkpoint ? Math.min(to, c.checkpoints.nextDue(c.tick!)) : to;
      const r = await c.replayer.advanceTo(stop, sliced ? { sliceMs: SLICE_MS, yieldTo: yieldFor(c, gen) } : {});
      if (c.closed || c.generation !== gen) throw new Closed();
      c.tick = r.progress?.ticks ?? c.tick;
      if (!r.ok) {
        c.phase = "failed";
        c.text = W.stopped;
        failures.push(r.reason ?? "the replay stopped");
        return false;
      }
      keepCheckpoint(c);
    }
    return true;
  };

  // At the item's last tick: the check (K11).
  const checkAtEnd = async (c: Opening): Promise<void> => {
    if (c.tick !== c.lastTick) return;
    const state = c.replayer.modelState();
    const digest = state && member ? await member.digest(state).catch(() => null) : null;
    if (c.closed) return;
    if (digest === null) {
      c.text = W.stopped;
      return;
    }
    const here = browserEngine(ua);
    const outcome = checkOutcome(digest, c.piece, here);
    if (outcome.kind === "not-checked") {
      c.result = "not-checked";
      c.text = W.notChecked;
      return;
    }
    c.result = outcome.result;
    c.text = outcome.result === "exact" ? W.exact : W.differs;
    o.record.append(replayDraft.checked(c.saved.item, c.lastTick, outcome.result, digest, here));
  };

  // A settled seek (the scrubber's `change`), or the opening's first move.
  const seek = async (c: Opening, to: number): Promise<void> => {
    const gen = ++c.generation;
    const from = c.tick;
    const began = performance.now();
    c.phase = "seeking";
    c.text = W.seeking;
    changed();
    try {
      const ok = await driveTo(c, to, gen);
      if (!ok) return changed();
      c.text = "";
      if (c.result !== null && c.tick !== c.lastTick) c.result = null;
      // The check first, so "ready" at the last tick always carries its result.
      await checkAtEnd(c);
      if (c.closed || c.generation !== gen) return;
      seekTraces.push({ from, to, via: c.via, restoredAt: c.restoredAt, ms: Math.round(performance.now() - began) });
      if (seekTraces.length > SEEK_TRACES) seekTraces.shift();
      c.phase = "ready";
      changed();
    } catch (e) {
      if (!(e instanceof Closed)) throw e;
    }
  };

  const play = async (c: Opening): Promise<void> => {
    const gen = ++c.generation;
    c.phase = "playing";
    c.text = "";
    c.result = null;
    changed();
    try {
      // Paced by the clock: the whole run would play in PLAY_MS; each frame
      // advances, in one call, to where the clock says it should be, at least
      // one tick. Measured (docs/completion/V8.md): one tick per frame played
      // a 248-tick run in about 76 s in headless Chromium, and 8 ms slices
      // toward the clock a 381-tick run in about 65 s: the visible replay
      // frame redraws after every call. At most PLAY_MAX_TICKS a frame, so
      // the page stays responsive (a Close press waited about 7 s for an
      // uncapped catch-up step under load).
      const from = c.tick ?? 0;
      const began = performance.now();
      const perTick = PLAY_MS / Math.max(1, c.lastTick);
      while (!c.closed && c.generation === gen && c.tick !== null && c.tick < c.lastTick) {
        const due = from + Math.floor((performance.now() - began) / perTick);
        const ok = await driveTo(c, Math.min(c.lastTick, c.tick + PLAY_MAX_TICKS, Math.max(c.tick + 1, due)), gen, false);
        if (!ok) return changed();
        render();
        await new Promise<void>((r) => requestAnimationFrame(() => r()));
      }
      if (c.closed || c.generation !== gen) return;
      await checkAtEnd(c);
      if (c.closed || c.generation !== gen) return;
      c.phase = "ready";
      changed();
    } catch (e) {
      if (!(e instanceof Closed)) throw e;
    }
  };

  const pausePlay = (c: Opening): void => {
    if (c.phase !== "playing") return;
    c.generation++;
    c.phase = "ready";
    changed();
  };

  // The dialog's controls, wired at each build.
  function wire(d: { dialog: HTMLDialogElement; closeButton: HTMLButtonElement; playButton: HTMLButtonElement; scrubber: HTMLInputElement }): void {
    d.playButton.addEventListener("click", () => {
      const c = cur;
      if (!c) return;
      if (c.phase === "playing") pausePlay(c);
      else if (c.phase === "ready" && c.tick !== null && c.tick < c.lastTick) void play(c);
    });
    // Moving the scrubber pauses play; only a settled position (`change`) seeks
    // and is recorded (K13: once per settled seek, not per scrub movement).
    d.scrubber.addEventListener("input", () => {
      const c = cur;
      if (c?.phase === "playing") pausePlay(c);
    });
    d.scrubber.addEventListener("change", () => {
      const c = cur;
      if (!c || c.closed || c.phase === "loading" || c.phase === "failed") return;
      const to = Math.max(0, Math.min(c.lastTick, Math.round(Number(d.scrubber.value))));
      o.record.append(replayDraft.sought(c.saved.item, to));
      void seek(c, to);
    });
    d.closeButton.addEventListener("click", () => close());
    // Escape: the dialog's own cancel, closed the same way.
    d.dialog.addEventListener("cancel", (ev) => {
      ev.preventDefault();
      close();
    });
  }

  const failures: string[] = [];
  // N2: restores an instance refused (the viewer then loaded the record again), and the last seeks.
  const checkpointFailures: string[] = [];
  const seekTraces: SeekTrace[] = [];

  async function open(saved: SavedEntry, cardTitle: string, extras: ReplayOpenOptions = {}): Promise<boolean> {
    if (cur || viewerOpen(o.record.entries()) || !member) return false;
    const line = await o.content.get(saved.item, "replay").catch(() => null);
    const piece = line?.value;
    if (!member.isPiece(piece)) return false;
    const record = member.unpack(piece);
    if (!record) return false;
    // Checked again at the press: never while the live run is running, and
    // never a piece of another build (K12; V7: the build's script name).
    if (cur || viewerOpen(o.record.entries()) || o.blocked?.() === true || piece.build !== o.run.build()) return false;
    const lastTick = record.ticks;
    const start = openingTick(saved.itemKind, lastTick);
    // The interval of amendment 75 begins here, before the frame exists.
    o.record.append(replayDraft.opened(saved.item, start));
    const d = (dom = buildDialog(extras.moment ?? null));
    const { dialog, title, stage, scrubber } = d;
    title.textContent = viewerTitle(cardTitle);
    scrubber.max = String(lastTick);
    scrubber.value = String(start);
    // Cover the live frame's box (the viewer is over the page; R11).
    const live = typeof o.liveFrame === "function" ? o.liveFrame() : o.liveFrame;
    const box = live?.getBoundingClientRect();
    if (box && box.width > 0 && box.height > 0) {
      dialog.style.left = `${Math.round(box.left)}px`;
      dialog.style.top = `${Math.round(box.top)}px`;
      dialog.style.width = `${Math.round(box.width)}px`;
      dialog.style.height = `${Math.round(box.height)}px`;
    }
    // N3: with the simulation's replay view, its replay mode on and the frame usable.
    const view = member.replayView;
    const query = member.replayQuery(piece.params, piece);
    const frame = createReplayFrame(stage, view ? view.query(query) : query, o.simKey, o.frameTitle, { interactive: !!view });
    const replayer = o.run.replayer(frame);
    const c: Opening = {
      saved,
      piece,
      record,
      frame,
      replayer: replayer!,
      times: member.tickMinutes(record),
      lastTick,
      tick: null,
      phase: "loading",
      result: null,
      text: W.loading,
      generation: 0,
      closed: false,
      checkpoints: createCheckpointStore(),
      via: "load",
      restoredAt: null,
    };
    cur = c;
    // (A browser without modal dialogs, such as the unit tests' jsdom, opens it plainly.)
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    changed();
    if (!replayer) {
      c.phase = "failed";
      c.text = W.failed;
      failures.push("no replayer for the replay frame");
      changed();
      return true;
    }
    void (async () => {
      const began = performance.now();
      while (!c.closed && !replayer.ready()) {
        if (performance.now() - began > LOAD_LIMIT_MS) {
          c.phase = "failed";
          c.text = W.failed;
          failures.push("the replay instance did not load");
          changed();
          return;
        }
        await sleep(READY_POLL_MS);
      }
      if (c.closed) return;
      loadTimes.push(Math.round(performance.now() - began));
      await seek(c, start);
    })();
    return true;
  }

  function close(): void {
    const c = cur;
    if (!c) return;
    c.closed = true;
    c.generation++;
    cur = null;
    // The frame is destroyed, mid-seek too (a running drive stops at its next yield).
    c.frame.remove();
    // N3: the dialog goes with it.
    const d = dom;
    dom = null;
    if (d) {
      if (d.dialog.open) {
        if (typeof d.dialog.close === "function") d.dialog.close();
        else d.dialog.removeAttribute("open");
      }
      d.dialog.remove();
    }
    // The interval of amendment 75 ends here.
    o.record.append(replayDraft.closed(c.saved.item, c.tick));
    o.onChange?.();
  }

  const loadTimes: number[] = [];

  const status = (): ReplayViewerStatus => {
    const c = cur;
    if (!c) return { open: false, item: null, phase: "closed", tick: null, lastTick: null, result: null, message: "" };
    return { open: true, item: c.saved.item, phase: c.phase, tick: c.tick, lastTick: c.lastTick, result: c.result, message: c.text };
  };

  return {
    open,
    close,
    status: () =>
      ({
        ...status(),
        failures: [...failures],
        loadMs: [...loadTimes],
        // N2 (read only, for the inspector of a spec): the checkpoints kept now, and the last seeks.
        checkpoints: cur ? { every: cur.checkpoints.every(), ticks: cur.checkpoints.ticks(), bytes: cur.checkpoints.bytes() } : null,
        checkpointFailures: [...checkpointFailures],
        seeks: [...seekTraces],
      }) as ReplayViewerStatus,
    dispose() {
      close();
    },
  };
}

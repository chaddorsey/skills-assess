import {
  ASSISTANCE_STATES,
  ATTACHMENT_OPS,
  ATTACHMENT_STANCES,
  CONTENT_PIECES,
  SAVED_ITEM_KINDS,
  type AttachmentStance,
  type EvidenceDraft,
  type PackedReplayRecord,
  type ReplayRead,
  type EvidenceEntry,
  type SavedEntry,
  type SavedItemKind,
  type SimRunLifecycle,
  type SimRunPhase,
  type SimRunPhases,
  type ThinkingEntry,
} from "@hazbot/contracts";
import { frameProblem } from "./frames";

// Saved runs (plan 005, unit V1; K1–K6, K8; V7: K9, K11, K12). Pure: no
// clock, no DOM, no content store (folds never read content). Five parts:
//  1. Identity (K2): an item's id from the record.
//  2. The runtime check for `saved`, `unsaved` and `attachment` entries, as
//     evidence/statement.ts is for `statement` (contracts exports no
//     function, K4): a draft being appended (createRecord) and a record file
//     being read (parseJsonl) are refused when malformed or not linked to the
//     record they join.
//  3. Folds: the shelf; the attachments of a wording of the idea (K4).
//  4. The phase over a whole record (K5, K6, B5) and the pairing of a state
//     report with its run (K8; assessment A9).
//  5. (V7) The replay piece, and whether an item is reproducible (K12).

type SavedRunDraft = Extract<EvidenceDraft, { kind: "saved" | "unsaved" | "attachment" }>;

// ---- 1. Identity (K2) ----------------------------------------------------------

export interface ItemIdentity {
  readonly item: string;
  readonly itemKind: SavedItemKind;
  readonly sessionId: string;
  readonly startedSeq: number;
  readonly pausedSeq: number | null;
  // The page the run happened on: its start entry's `rung`.
  readonly page: string | null;
}

// `run:<sessionId>:<startedSeq>`, or `moment:<sessionId>:<startedSeq>:<pausedSeq>`.
export function itemIdOf(x: { readonly sessionId: string; readonly startedSeq: number; readonly pausedSeq: number | null }): string {
  return x.pausedSeq === null ? `run:${x.sessionId}:${x.startedSeq}` : `moment:${x.sessionId}:${x.startedSeq}:${x.pausedSeq}`;
}

// The session in force at `seq`: the latest `session` entry before it.
export function sessionAt(entries: readonly EvidenceEntry[], seq: number): string | null {
  let id: string | null = null;
  for (const e of entries) {
    if (e.seq >= seq) break;
    if (e.kind === "session") id = e.sessionId;
  }
  return id;
}

// A run's start and pause, by each simulation's own event names: flood's and wildfire's `SimulationStarted` and
// `SimulationStopped`; the Lab's span start and pause, `StartedModel` and `StoppedModel` (plan 016, unit L6a; the Lab's
// run phase, sims/lab/run-phase.ts, opens a span at a `StartedModel` the span tracker starts it at).
// Plan 025, unit RP8 (the owner's decision of 2026-12-10, recorded in docs/completion/025-RP8.md): Evolution
// Readiness's `ModelStarted` and `ModelStopped` (contracts `ER_EVENTS`; plan 022 K8). No other simulation logs them.
const START_NAMES: ReadonlySet<string> = new Set(["SimulationStarted", "StartedModel", "ModelStarted"]);
const STOP_NAMES: ReadonlySet<string> = new Set(["SimulationStopped", "StoppedModel", "ModelStopped"]);
const isStart = (e: EvidenceEntry | undefined): boolean => e?.kind === "student-event" && START_NAMES.has(e.name);
const isStop = (e: EvidenceEntry | undefined): boolean => e?.kind === "student-event" && STOP_NAMES.has(e.name);

// The identity of the run opened at `startedSeq`, or of a moment of it paused
// at `pausedSeq`; null when the record holds no such start (or stop after it).
export function itemOf(entries: readonly EvidenceEntry[], startedSeq: number, pausedSeq: number | null = null): ItemIdentity | null {
  const start = entries.find((e) => e.seq === startedSeq);
  if (!isStart(start)) return null;
  if (pausedSeq !== null && !(pausedSeq > startedSeq && isStop(entries.find((e) => e.seq === pausedSeq)))) return null;
  const sessionId = sessionAt(entries, startedSeq);
  if (sessionId === null) return null;
  const ids = { sessionId, startedSeq, pausedSeq };
  return { item: itemIdOf(ids), itemKind: pausedSeq === null ? "run" : "moment", ...ids, page: start!.rung };
}

// ---- 2. The runtime check --------------------------------------------------------

// Every item saved before V7 was written as not reproducible, with this
// reason (K12), and stays so.
export const NOT_REPRODUCIBLE_BEFORE_REPLAY = "saved before replay existed";

const KEYS = {
  saved: ["kind", "item", "itemKind", "sessionId", "startedSeq", "pausedSeq", "page", "pieces", "reproducible", "reason", "assistance", "supportSeq"],
  unsaved: ["kind", "item", "assistance", "supportSeq"],
  attachment: ["kind", "op", "item", "stance", "thinkingSeq", "assistance", "supportSeq"],
} as const;
const STAMPS = ["seq", "at", "rung"];
// Plan 016, unit L3: optional fields (absent on every entry written before L3). `frame` on `saved`: the companion
// simulation the item came from (evidence/frames.ts); absent for the page's own. A saved Lab span's link to its run
// (savedRunLinkProblem, itemOf: a `StartedModel` start) is plan 016 L6a's.
const OPTIONAL: { readonly [kind: string]: readonly string[] } = { saved: ["frame"] };
// The record fills these from its assist hook when a draft leaves them out.
const FILLED = ["assistance", "supportSeq"];

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1;
const isText = (x: unknown): x is string => typeof x === "string" && x.trim() !== "";
const oneOf = (values: readonly string[], x: unknown): boolean => typeof x === "string" && values.includes(x);

const isSavedRunKind = (x: unknown): x is "saved" | "unsaved" | "attachment" => x === "saved" || x === "unsaved" || x === "attachment";

// Why `x` (an entry, or a draft without seq/at/rung and perhaps without its
// stamp) is not a well-formed entry of its kind; null when it is, or when it
// is not one of the three kinds.
export function savedRunProblem(x: unknown): string | null {
  if (!isRecord(x) || !isSavedRunKind(x.kind)) return null;
  const allowed: readonly string[] = KEYS[x.kind];
  const optional = OPTIONAL[x.kind] ?? [];
  const extra = Object.keys(x).find((k) => !allowed.includes(k) && !STAMPS.includes(k) && !optional.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a ${x.kind} entry`;
  const missing = allowed.find((k) => !(k in x) && !FILLED.includes(k));
  if (missing !== undefined) return `field "${missing}" is missing`;
  if ("assistance" in x && !oneOf(ASSISTANCE_STATES, x.assistance)) return "assistance is not an assistance state";
  if ("supportSeq" in x && x.supportSeq !== null && !isSeq(x.supportSeq)) return "supportSeq is neither null nor a seq";
  if (!isText(x.item)) return "item is missing or empty";
  if (x.kind === "unsaved") return null;
  if (x.kind === "attachment") {
    if (!oneOf(ATTACHMENT_OPS, x.op)) return "op is not attach, detach or keep";
    if (!oneOf(ATTACHMENT_STANCES, x.stance)) return "stance is not supports or against";
    if (!isSeq(x.thinkingSeq)) return "thinkingSeq is not a seq";
    return null;
  }
  if (!oneOf(SAVED_ITEM_KINDS, x.itemKind)) return "itemKind is not run or moment";
  if (!isText(x.sessionId)) return "sessionId is missing or empty";
  if (!isSeq(x.startedSeq)) return "startedSeq is not a seq";
  if (x.itemKind === "run" ? x.pausedSeq !== null : !isSeq(x.pausedSeq)) {
    return x.itemKind === "run" ? "a run has no pausedSeq" : "a moment needs pausedSeq";
  }
  if (x.item !== itemIdOf({ sessionId: x.sessionId, startedSeq: x.startedSeq, pausedSeq: x.pausedSeq as number | null })) {
    return "item is not the id of its session, start and pause";
  }
  if (x.page !== null && typeof x.page !== "string") return "page is neither null nor a page id";
  if (!Array.isArray(x.pieces) || x.pieces.some((p) => !oneOf(CONTENT_PIECES, p)) || new Set(x.pieces).size !== x.pieces.length) {
    return "pieces is not a list of distinct content pieces";
  }
  if (typeof x.reproducible !== "boolean") return "reproducible is not true or false";
  if (x.reproducible ? x.reason !== null : !isText(x.reason)) {
    return x.reproducible ? "a reproducible item has no reason" : "an item that is not reproducible needs a reason";
  }
  return frameProblem(x);
}

// Why `x` cannot follow `earlier` in a record; null when it can (or when it is
// not one of the three kinds).
//  - saved: its start (and pause) are in the record, as the run tracker opened
//    it, and its session and page are the start's (itemOf);
//  - unsaved: the item was saved earlier;
//  - attachment: the item was saved earlier, and `thinkingSeq` is a version of
//    the `think` box.
export function savedRunLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || !isSavedRunKind(x.kind)) return null;
  if (x.kind === "saved") {
    const id = itemOf(earlier, x.startedSeq as number, x.pausedSeq as number | null);
    if (id === null) return `startedSeq ${String(x.startedSeq)}${x.pausedSeq !== null ? ` / pausedSeq ${String(x.pausedSeq)}` : ""} is not a run${x.pausedSeq !== null ? " paused" : ""} in the record`;
    if (id.sessionId !== x.sessionId) return `the run started in session ${id.sessionId}, not ${String(x.sessionId)}`;
    if (id.page !== x.page) return `the run happened on page ${String(id.page)}, not ${String(x.page)}`;
    return null;
  }
  if (!earlier.some((e) => e.kind === "saved" && e.item === x.item)) return `item ${String(x.item)} was never saved`;
  if (x.kind === "attachment") {
    const v = earlier.find((e) => e.seq === x.thinkingSeq);
    if (v?.kind !== "thinking" || v.box !== "think") return `thinkingSeq ${String(x.thinkingSeq)} is not a version of the think box`;
  }
  return null;
}

// A checked draft rebuilt in its fixed key order, without its assistance
// stamp, so the exported bytes do not depend on how the draft was built. The
// record appends the stamp after these keys (`assistance`, `supportSeq`), as
// it does for a `sign-pick`.
export function orderedSavedRun(x: SavedRunDraft): object {
  if (x.kind === "unsaved") return { kind: x.kind, item: x.item };
  if (x.kind === "attachment") return { kind: x.kind, op: x.op, item: x.item, stance: x.stance, thinkingSeq: x.thinkingSeq };
  return {
    kind: x.kind,
    item: x.item,
    itemKind: x.itemKind,
    sessionId: x.sessionId,
    startedSeq: x.startedSeq,
    pausedSeq: x.pausedSeq,
    page: x.page,
    pieces: [...x.pieces],
    reproducible: x.reproducible,
    reason: x.reason,
    // Plan 016, L3: last, only when given.
    ...(x.frame !== undefined ? { frame: x.frame } : {}),
  };
}

// ---- 3. Folds ----------------------------------------------------------------------

// The shelf: items whose latest `saved`/`unsaved` entry is `saved`, in the
// order of that entry. Both entries stay in the record.
export function shelf(entries: readonly EvidenceEntry[]): readonly SavedEntry[] {
  const latest = new Map<string, SavedEntry | null>();
  for (const e of entries) {
    if (e.kind === "saved") {
      latest.delete(e.item);
      latest.set(e.item, e);
    } else if (e.kind === "unsaved") latest.set(e.item, null);
  }
  return [...latest.values()].filter((e): e is SavedEntry => e !== null);
}

// The version that began the wording `seq` belongs to: a version kept with
// "I still think this" (`kept: true`) has its previous version's wording.
// Plan 020, unit CL1: so has a version of a statement (`claim`) that changes
// only its form ("Still investigating", "Make this a Claim": the same words and
// run slot as the version before it), so its attachments stay with it. A
// version without `claim` (every one written before CL1) is read as before.
// Null when `seq` is not a version of the think box.
export function wordingOf(entries: readonly EvidenceEntry[], seq: number): number | null {
  const bySeq = new Map<number, EvidenceEntry>();
  for (const e of entries) bySeq.set(e.seq, e);
  let v = bySeq.get(seq);
  if (v?.kind !== "thinking" || v.box !== "think") return null;
  while (v.previousSeq !== null) {
    const prev = bySeq.get(v.previousSeq);
    if (prev?.kind !== "thinking") break;
    if (!v.kept && !formOnly(v, prev)) break;
    v = prev;
  }
  return v.seq;
}

// Plan 020, unit CL1: a statement's version that changes its form only.
function formOnly(v: ThinkingEntry, prev: ThinkingEntry): boolean {
  return v.claim !== undefined && prev.claim === v.claim && prev.form !== v.form && prev.text === v.text && JSON.stringify(prev.evidence) === JSON.stringify(v.evidence);
}

export interface Attachment {
  readonly item: string;
  readonly stance: AttachmentStance;
  // The `attachment` entry (attach or keep) that made it.
  readonly seq: number;
}

// The attachments of the wording that version `thinkingSeq` belongs to, in
// the order they were made: attach and keep entries tied to any version of
// that wording, minus detaches. One per item (a later attach or keep of the
// same item replaces it). An item later removed from the shelf stays.
export function attachmentsOf(entries: readonly EvidenceEntry[], thinkingSeq: number): readonly Attachment[] {
  const wording = wordingOf(entries, thinkingSeq);
  if (wording === null) return [];
  const current = new Map<string, Attachment>();
  for (const e of entries) {
    if (e.kind !== "attachment" || wordingOf(entries, e.thinkingSeq) !== wording) continue;
    current.delete(e.item);
    if (e.op !== "detach") current.set(e.item, { item: e.item, stance: e.stance, seq: e.seq });
  }
  return [...current.values()];
}

// The latest version of the think box (the idea as it stands), or null.
export function latestThink(entries: readonly EvidenceEntry[]): number | null {
  let seq: number | null = null;
  for (const e of entries) if (e.kind === "thinking" && e.box === "think") seq = e.seq;
  return seq;
}

// The current idea's attachments; empty when there is no idea yet.
export function currentAttachments(entries: readonly EvidenceEntry[]): readonly Attachment[] {
  const v = latestThink(entries);
  return v === null ? [] : attachmentsOf(entries, v);
}

// ---- 4. Phase over a record, and the state pairing ---------------------------------

// The phase at the end of `entries` (K5, K6, B5): every stream event observed
// in order, each `rung` entry a page change, each `session` entry a page load.
// Handshakes are not in the record; a live page feeds its own tracker those
// as they come (SimRunPhaseTracker.handshake).
export function phaseFromRecord(entries: readonly EvidenceEntry[], phases: SimRunPhases): SimRunPhase {
  const t = phases.create();
  for (const e of entries) {
    if (e.kind === "session") t.newSession();
    else if (e.kind === "rung") t.pageChanged();
    else if (e.kind === "student-event") t.observe(e.name, e.data, e.seq);
  }
  return t.current;
}

// Where a state report arrived among the end events (sim-host's StateReport,
// structurally).
export interface StatePosition {
  // End events the page's host had received before the state.
  readonly ends: number;
  // That count at the latest hello.
  readonly endsAtHello: number;
}

export type StatePairing =
  | { readonly kind: "run"; readonly startedSeq: number; readonly endedSeq: number }
  // The record has not yet appended the end event the report counts (a held
  // stream event): pair again after the next append.
  | { readonly kind: "pending" }
  | { readonly kind: "none"; readonly reason: "no-end-in-this-document" | "no-run-ended" };

// K8, with assessment A9. The host counts end events from its creation, which
// is this page load; `loadSeq` is this load's `session` entry, so the k-th end
// the host counted is the k-th end-event `student-event` after it. A state is
// paired with the run closed by the latest end, among ends 1..`ends`, that
// arrived in the state's own document (after the latest hello) and closed a
// run by the record's own run tracker: the simulation sends a run's state at
// its first end, and re-sends that same state when it unlocks questions. A
// state from a document that has logged no end (after a page change or the
// simulation's Reload) is paired with nothing, never with the run before.
export function pairState(
  entries: readonly EvidenceEntry[],
  report: StatePosition,
  loadSeq: number,
  lifecycle: SimRunLifecycle,
  endEvent = "SimulationEnded",
): StatePairing {
  if (report.ends <= report.endsAtHello) return { kind: "none", reason: "no-end-in-this-document" };
  const tracker = lifecycle.create();
  const closedBy: ({ startedSeq: number; endedSeq: number } | null)[] = [];
  for (const e of entries) {
    // Plan 018, X1 Defect 1: a load of the page (runs.ts, run-lifecycle.ts).
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (e.seq <= loadSeq || e.name !== endEvent) continue;
    closedBy.push(t.kind === "completed" || t.kind === "abandoned" ? { startedSeq: t.startedSeq, endedSeq: e.seq } : null);
  }
  if (closedBy.length < report.ends) return { kind: "pending" };
  for (let k = report.ends; k > report.endsAtHello; k--) {
    const run = closedBy[k - 1];
    if (run) return { kind: "run", ...run };
  }
  return { kind: "none", reason: "no-run-ended" };
}

// ---- 5. The replay piece and K12 (V7) --------------------------------------------------

// The `replay` content piece: the run's record as stored (packed; sim-host
// `packRun`), and what a replay needs beside it. `params` is the page's
// simulation parameters as they were at the save (the frame's own query), so
// a later edit of the page table cannot change what the item replays
// against. `build` names the simulation's build (the script its document
// loaded), standing for the patch series' identity. `digest` is the model
// state's at `ticks` (digest.ts); `engine` the browser engine it was taken on.
export const REPLAY_PIECE_FORMAT = 1;

export interface ReplayPiece extends PackedReplayRecord {
  readonly pieceFormat: number;
  readonly params: string;
  readonly build: string;
  readonly digest: string;
  readonly engine: { readonly family: string; readonly major: number };
}

// The reasons of K12, in the order it lists what a reproducible item was
// saved with; the first that applies is recorded.
export const NOT_REPRODUCIBLE = {
  noHook: "the simulation keeps no record of its runs",
  noRecord: "the simulation kept no record of this run",
  seeds: "the run's seeds were not recorded",
  otherRun: "the simulation's record is of another run",
  steps: "the step list is incomplete",
  inputs: "an input was not placed",
  islands: "the inactive islands were not recorded",
  params: "the page's simulation parameters were not recorded",
  build: "the simulation's build is unknown",
  state: "the model state could not be read",
  missing: "the replay record is missing",
} as const;

export interface ReplayFacts {
  // The hook's record at the save (sim-host), null when the simulation has
  // none, or "no-hook" when it has no run hook.
  readonly run: ReplayRead | null | "no-hook";
  // The data of the run's first `SimulationStarted` (its seeds).
  readonly started: unknown;
  readonly params: string | null;
  readonly build: string | null;
  // The digest of `run.state`, or null when it could not be taken.
  readonly digest: string | null;
}

export type Reproducibility = { readonly reproducible: true; readonly reason: null } | { readonly reproducible: false; readonly reason: string };

const isSeedValue = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= 0xffffffff;
const no = (reason: string): Reproducibility => ({ reproducible: false, reason });

// K12: reproducible when saved with both seeds (and they are the run's own,
// as its SimulationStarted logged them), a complete step list, every input
// placed, the inactive islands, the page's simulation parameters, and the
// build; and, so a replay can be checked, the model state's digest.
export function reproducibility(f: ReplayFacts): Reproducibility {
  if (f.run === "no-hook") return no(NOT_REPRODUCIBLE.noHook);
  const run = f.run;
  if (run === null) return no(NOT_REPRODUCIBLE.noRecord);
  if (!isSeedValue(run.islandSeed) || !isSeedValue(run.runSeed)) return no(NOT_REPRODUCIBLE.seeds);
  const started = isRecord(f.started) ? f.started : {};
  if (started.runSeed !== run.runSeed || started.islandSeed !== run.islandSeed) return no(NOT_REPRODUCIBLE.otherRun);
  const counted = (xs: readonly number[]): boolean => xs.length === run.ticks;
  if (!Number.isInteger(run.ticks) || !counted(run.steps) || !counted(run.burned) || !run.steps.every((x) => Number.isFinite(x) && x >= 0)) {
    return no(NOT_REPRODUCIBLE.steps);
  }
  if (!run.inputs.every((i) => Number.isInteger(i.tick) && i.tick >= 0 && i.tick <= run.ticks)) return no(NOT_REPRODUCIBLE.inputs);
  const cells = run.state.gridWidth * run.state.gridHeight;
  if (
    !Array.isArray(run.inactiveIslands) ||
    !Number.isInteger(run.builtIslands) ||
    run.inactiveIslands.length > run.builtIslands ||
    !run.inactiveIslands.every((i) => Number.isInteger(i) && i >= 0 && i < cells)
  ) {
    return no(NOT_REPRODUCIBLE.islands);
  }
  if (!isText(f.params)) return no(NOT_REPRODUCIBLE.params);
  if (!isText(f.build)) return no(NOT_REPRODUCIBLE.build);
  if (typeof f.digest !== "string" || !/^[0-9a-f]{64}$/.test(f.digest)) return no(NOT_REPRODUCIBLE.state);
  return { reproducible: true, reason: null };
}

export function isReplayPiece(x: unknown): x is ReplayPiece {
  if (!isRecord(x)) return false;
  return (
    x.pieceFormat === REPLAY_PIECE_FORMAT &&
    typeof x.steps === "string" &&
    typeof x.burned === "string" &&
    Number.isInteger(x.ticks) &&
    isSeedValue(x.islandSeed) &&
    isSeedValue(x.runSeed) &&
    Array.isArray(x.inputs) &&
    Array.isArray(x.inactiveIslands) &&
    isText(x.params) &&
    isText(x.build) &&
    typeof x.digest === "string" &&
    isRecord(x.engine)
  );
}

// Whether a saved item can be replayed, read from its entry and its `replay`
// piece: the entry's own reason when it was saved not reproducible (every
// item saved before V7: "saved before replay existed"); otherwise a missing
// or malformed piece is a reason too.
export function replayStatus(saved: SavedEntry, piece: unknown): Reproducibility {
  if (!saved.reproducible) return no(saved.reason ?? NOT_REPRODUCIBLE.missing);
  return isReplayPiece(piece) ? { reproducible: true, reason: null } : no(NOT_REPRODUCIBLE.missing);
}

// "reproducible", or "not reproducible: <reason>" (as the inspector words it).
export const reproducibleWords = (r: Reproducibility): string => (r.reproducible ? "reproducible" : `not reproducible: ${r.reason}`);

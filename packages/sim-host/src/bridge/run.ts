// A simulation's run hook, as the bridge takes it from the adapter's
// `runCapture` member (plan 005, V7; K8, K9, K13), and the pacing of a
// replay, which is ours, not the simulation's (K10: "the digest and the
// pacing are our code").
//
// The hook reads the live run's record and model state from the frame the
// bridge is made for, and drives a SEPARATE frame that holds a replay
// instance. It never drives the live simulation: the bridge refuses to make a
// replayer for its own frame (index.ts, `run.replayer`).
//
// Plan 018, unit RR1: any simulation's hook. The bridge knows only that a run
// read has a tick count and a model state (contracts `SimRunRead`); a record
// and a model state are otherwise the simulation's own (wildfire's
// `ReplayRead`, `ReplayRecord`, `RunModelState`; flood's in
// `../sims/flooding-model/run-hook.ts`).
import type { ReplayProgress, SimRunRead } from "@hazbot/contracts";
import type { Reach, ReachIn } from "./reach-in";

export interface SimRunHook {
  // The current (or last) run's record with the model state it reached, as
  // plain data; null before the simulation's first run.
  read(reach: ReachIn): Reach<SimRunRead | null>;
  // The model state now (K11).
  modelState(reach: ReachIn): Reach<unknown>;
  // The identity of the simulation's build: the name of the script the
  // simulation's document loaded (a content hash), or null.
  build(reach: ReachIn): Reach<string | null>;
  // Plan 019, unit N3 (optional): what the live page shows now, as the simulation reports it (plain data; the
  // simulation's own, read by its saved-runs member's `replayView.display`). A hook without it reads nothing.
  view?(reach: ReachIn): Reach<unknown>;
  readonly replay: {
    // True once the replay instance can take a record.
    ready(reach: ReachIn): Reach<boolean>;
    // Loads a record; resolves with null, or with why it cannot.
    load(reach: ReachIn, record: unknown): Promise<string | null>;
    // Advances towards `to` ticks for at most about `budgetMs` (at least one tick).
    advance(reach: ReachIn, to: number, budgetMs: number): Reach<ReplayProgress>;
    // Plan 019, unit N2 (optional; both or neither): a checkpoint of the loaded replay now, and
    // putting the loaded replay back to one. A hook without them keeps plan 005's behaviour: a
    // backward seek loads the record again and advances from the first tick.
    checkpoint?(reach: ReachIn): Reach<ReplayCheckpoint | null>;
    restore?(reach: ReachIn, checkpoint: ReplayCheckpoint): string | null;
  };
}

// Plan 019, unit N2: a replay instance's checkpoint. `handle` is the instance's own object (in
// the replay frame's realm), never copied or read here: the host only keeps it and gives it back
// to the same instance. `ticks` is the ticks completed when it was taken; `bytes` about what it
// holds (what the viewer counts against its memory cap).
export interface ReplayCheckpoint {
  readonly ticks: number;
  readonly bytes: number;
  readonly handle: unknown;
}

const fn = (x: unknown): boolean => typeof x === "function";

export function isRunHook(x: unknown): x is SimRunHook {
  const h = x as SimRunHook | null;
  if (!h || !fn(h.read) || !fn(h.modelState) || !fn(h.build) || !h.replay || !fn(h.replay.ready) || !fn(h.replay.load) || !fn(h.replay.advance)) return false;
  // N3: the view read is optional.
  if (h.view !== undefined && !fn(h.view)) return false;
  // N2: the checkpoint pair is optional, but both or neither.
  const c = h.replay.checkpoint;
  const r = h.replay.restore;
  return (c === undefined && r === undefined) || (fn(c) && fn(r));
}

// ---- Checkpoints through a replay global (plan 019, unit N2) ----------------------------

interface CheckpointGlobal {
  checkpoint?(): unknown;
  restore?(handle: unknown): unknown;
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

// The checkpoint pair of a hook whose replay instance is the global `name` (patch 0006 on
// wildfire, patch 0003 on flood: `checkpoint()` and `restore(cp)` beside `load` and
// `advance`). A build of the simulation without them gives no checkpoint (null), so the viewer
// keeps none and loads the record again, as before. Any simulation whose replay global has
// the same two functions can use it.
export function replayCheckpoints(name: string): Required<Pick<SimRunHook["replay"], "checkpoint" | "restore">> {
  return {
    checkpoint(reach) {
      const h = reach.global<CheckpointGlobal>(name, "no-replay-hook");
      if (!h.ok) return h;
      try {
        if (typeof h.value.checkpoint !== "function") return { ok: true, value: null };
        const cp = h.value.checkpoint();
        if (cp === null || cp === undefined) return { ok: true, value: null };
        if (!isRecord(cp) || !Number.isInteger(cp.ticks) || (cp.ticks as number) < 0 || typeof cp.bytes !== "number" || !Number.isFinite(cp.bytes) || cp.bytes < 0) {
          return { ok: false, reason: "no-replay-hook" };
        }
        return { ok: true, value: { ticks: cp.ticks as number, bytes: cp.bytes, handle: cp } };
      } catch {
        return { ok: false, reason: "no-replay-hook" };
      }
    },
    restore(reach, checkpoint) {
      const h = reach.global<CheckpointGlobal>(name, "no-replay-hook");
      if (!h.ok) return `the replay instance cannot be reached: ${h.reason}`;
      try {
        if (typeof h.value.restore !== "function") return "the replay instance cannot restore a checkpoint";
        const answer = h.value.restore(checkpoint.handle);
        return answer === null || answer === undefined ? null : String(answer);
      } catch (error) {
        return `the replay instance failed to restore the checkpoint: ${String((error as Error)?.message ?? error)}`;
      }
    },
  };
}

// ---- The live page's view through a run global (plan 019, unit N3) ---------------------

// The view read of a hook whose live run global is `name` (wildfire patch 0007, flood patch 0004: `view()` beside
// `current()` and `modelState()`), as plain data. A build without it reads null. Any simulation whose run global has
// the same function can use it.
export function runView(name: string): Required<Pick<SimRunHook, "view">> {
  return {
    view(reach) {
      const h = reach.global<{ view?(): unknown }>(name, "no-run-hook");
      if (!h.ok) return h;
      try {
        if (typeof h.value.view !== "function") return { ok: true, value: null };
        const v = h.value.view();
        // Plain data only: a copy made here, so nothing of the frame's realm is kept.
        return { ok: true, value: v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)) };
      } catch {
        return { ok: true, value: null };
      }
    },
  };
}

// ---- Pacing ---------------------------------------------------------------------------

export interface DriveOptions {
  // Slices of about this many milliseconds with a yield between (K13: 8);
  // absent: one go, no yield.
  readonly sliceMs?: number;
  readonly now?: () => number;
  readonly yieldTo?: () => Promise<void>;
}

export interface DriveResult {
  readonly ok: boolean;
  // The last progress the instance reported (or the reason it could not).
  readonly progress: ReplayProgress | null;
  readonly reason: string | null;
  readonly slices: number;
  // Time spent inside `advance` (re-simulating), and the longest one call.
  readonly computeMs: number;
  readonly longestSliceMs: number;
}

const defaultYield = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const defaultNow = (): number => (typeof performance !== "undefined" ? performance.now() : Date.now());

// Advances a loaded replay to `to` ticks. In slices, each call is given the
// slice less the mean time a tick has taken so far, so a slice ends before
// `sliceMs` unless one tick alone is longer.
export async function driveReplay(advance: (to: number, budgetMs: number) => Reach<ReplayProgress>, to: number, o: DriveOptions = {}): Promise<DriveResult> {
  const now = o.now ?? defaultNow;
  const yieldTo = o.yieldTo ?? defaultYield;
  let slices = 0;
  let computeMs = 0;
  let longestSliceMs = 0;
  let ticksSeen = 0;
  let progress: ReplayProgress | null = null;
  for (;;) {
    const meanTick = ticksSeen > 0 ? computeMs / ticksSeen : 0;
    const budget = o.sliceMs === undefined ? Number.POSITIVE_INFINITY : Math.max(0, o.sliceMs - meanTick);
    const t0 = now();
    const r = advance(to, budget);
    const took = now() - t0;
    slices += 1;
    computeMs += took;
    longestSliceMs = Math.max(longestSliceMs, took);
    if (!r.ok) return { ok: false, progress, reason: r.reason, slices, computeMs, longestSliceMs };
    const before = progress?.ticks ?? 0;
    progress = r.value;
    ticksSeen = progress.ticks;
    if (progress.ticks >= to) return { ok: true, progress, reason: null, slices, computeMs, longestSliceMs };
    if (progress.ticks <= before && slices > 1) return { ok: false, progress, reason: "the replay stopped before the tick asked for", slices, computeMs, longestSliceMs };
    if (o.sliceMs === undefined) return { ok: false, progress, reason: "the replay stopped before the tick asked for", slices, computeMs, longestSliceMs };
    await yieldTo();
  }
}

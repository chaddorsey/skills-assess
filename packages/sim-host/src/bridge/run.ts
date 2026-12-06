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
  readonly replay: {
    // True once the replay instance can take a record.
    ready(reach: ReachIn): Reach<boolean>;
    // Loads a record; resolves with null, or with why it cannot.
    load(reach: ReachIn, record: unknown): Promise<string | null>;
    // Advances towards `to` ticks for at most about `budgetMs` (at least one tick).
    advance(reach: ReachIn, to: number, budgetMs: number): Reach<ReplayProgress>;
  };
}

const fn = (x: unknown): boolean => typeof x === "function";

export function isRunHook(x: unknown): x is SimRunHook {
  const h = x as SimRunHook | null;
  return !!h && fn(h.read) && fn(h.modelState) && fn(h.build) && !!h.replay && fn(h.replay.ready) && fn(h.replay.load) && fn(h.replay.advance);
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

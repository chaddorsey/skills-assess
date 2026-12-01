// The dispatcher: the single gate (R13). Everything Hazbot or the surface does
// toward the student passes through `dispatch`:
//
//   validate → permission → (hold reachability) → queue → realise → record
//
// The evidence record is its only log (K7): every request ends as exactly one
// of `action-rejected`, `action-dispatched` or `action-expired`.
//
// This is the ONLY module that may import anything under ../realisers/
// (import-graph.test.ts). The port types are re-exported below for the code
// that wires them.

import type {
  Action,
  DispatchResult,
  Permissions,
  RejectionCode,
  Shield,
  SimVocabulary,
  Source,
} from "@hazbot/contracts";
import { createRealisers } from "../realisers/index";
import type { Realiser, RealiserContext, RealiserPorts, RealiserResult, RealiserTable } from "../realisers/types";
import { createCountingShield, createHoldManager, defaultTimers } from "./holds";
import type { ActiveHold, EventStreamPort, PassableShield, RecordPort, Timers } from "./holds";
import { checkPermission } from "./permissions";
import { createValidator, validateRequest } from "./validate";

export type {
  CharacterPort,
  GatePort,
  PortResult,
  Realiser,
  RealiserContext,
  RealiserMeta,
  RealiserPorts,
  RealiserResult,
  RealiserTable,
  SurfacePort,
} from "../realisers/types";
export type { ActiveHold, EventStreamPort, RecordPort, Timers } from "./holds";

// How long a character action may wait in the queue before it is dropped as
// stale, and how long one may run before the queue stops waiting for it.
export const DEFAULT_QUEUE_LIFETIME_MS = 15_000;
export const DEFAULT_MAX_REALISE_MS = 20_000;

// DispatchResult, plus the one ending the contracts' type has no code for.
export type DispatchOutcome =
  | DispatchResult
  | { readonly ok: false; readonly code: "expired"; readonly reason: string; readonly seq: number };

export interface DispatchHandle {
  // Settles when the request's fate is in the record: dispatched (ok),
  // rejected, or expired in the queue. `seq` is that entry's sequence number.
  readonly accepted: Promise<DispatchOutcome>;
  // Settles with the same outcome once the realisation has also finished: the
  // walk has arrived, the line has been spoken, the hold has ended. For a
  // request that was not dispatched it settles together with `accepted`.
  readonly completed: Promise<DispatchOutcome>;
  // The outcome if already known (always, for anything not queued), else null.
  outcome(): DispatchOutcome | null;
}

export interface DispatcherOptions {
  readonly record: RecordPort;
  readonly stream: EventStreamPort;
  // The ports the realisers act through. `gate` is supplied by the dispatcher.
  readonly context: RealiserPorts;
  readonly permissions?: Permissions;
  readonly now?: () => number;
  readonly timers?: Timers;
  // Replaces entries of the default table (tests; a lesson-specific realiser).
  readonly realisers?: Partial<RealiserTable>;
  // Defaults to an in-memory counting shield; Unit 13 passes the real one.
  readonly shield?: Shield;
  readonly queueLifetimeMs?: number;
  readonly maxRealiseMs?: number;
  // Plan 004, unit S7 (K3): the page's simulation's vocabulary; requests are
  // validated against it. The page always passes it (features/actions.ts).
  // Without it the dispatcher validates with `validateRequest`, the existing
  // export bound to wildfire, so the tests and engine test kits that build a
  // dispatcher are unchanged (amendment 90).
  readonly vocabulary?: SimVocabulary;
}

export interface Dispatcher {
  // Never throws. `request` is untrusted: `{source, action, owner?}`.
  dispatch(request: unknown): DispatchHandle;
  // Cancels every hold started with this owner. Returns how many.
  cancelOwner(owner: string): number;
  readonly holds: {
    active(): readonly ActiveHold[];
    covered(): readonly string[];
    subscribe(listener: () => void): () => void;
  };
  readonly shield: Shield;
  // Character actions waiting behind the one in progress.
  queued(): number;
  // Stops reading the stream, cancels holds, expires what is still queued.
  dispose(): void;
}

// Actions that animate the character run one at a time, in order, so a script
// reads as choreography. Everything else is realised at once.
//
// Unit E11: `setGraphRange` joins the queue. Pressing the graph's range control
// updates the data at once but the chart redraws a moment later (measured in
// e2e/graph.spec.ts: in the same task as the press `allData` already reads
// true while the drawn points are still the old 20-hour window). Queued, its
// `done` (the redraw settled) holds back whatever Hazbot does next — pointing
// at a line resolves the line as it is then drawn, not as it was.
export function isCharacterAction(action: Action): boolean {
  switch (action.type) {
    case "setGraphRange":
    case "moveTo":
    case "stepTo":
    case "lookAt":
    case "pointAt":
    case "emote":
    case "goHome":
      return true;
    case "say":
    case "setPrompt":
      return action.presenter === "hazbot";
    default:
      return false;
  }
}

const RECORDED_ACTION_LIMIT = 2_000;

// A rejected action is recorded as received, but the record is JSON: reduce
// whatever arrived to something that survives it, and bound its size.
function recordable(x: unknown): unknown {
  try {
    const json = JSON.stringify(x);
    if (json === undefined) return `<${typeof x}>`;
    if (json.length > RECORDED_ACTION_LIMIT) return { truncated: json.slice(0, RECORDED_ACTION_LIMIT) };
    return JSON.parse(json);
  } catch {
    return "<unserialisable>";
  }
}

const message = (e: unknown): string => {
  try {
    return e instanceof Error ? e.message : String(e);
  } catch {
    return "unknown error";
  }
};

interface Deferred {
  readonly promise: Promise<DispatchOutcome>;
  resolve(outcome: DispatchOutcome): void;
}
const deferred = (): Deferred => {
  let resolve!: (o: DispatchOutcome) => void;
  const promise = new Promise<DispatchOutcome>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

interface Job {
  readonly source: Source;
  readonly owner: string | undefined;
  readonly action: Action;
  readonly accepted: Deferred;
  readonly completed: Deferred;
  outcome: DispatchOutcome | null;
  // The last `seq` in the record when the job joined the queue.
  queuedAfterSeq: number;
  expiryTimer: unknown;
}

export function createDispatcher(options: DispatcherOptions): Dispatcher {
  const { record, stream } = options;
  const now = options.now ?? Date.now;
  const timers = options.timers ?? defaultTimers;
  const queueLifetimeMs = options.queueLifetimeMs ?? DEFAULT_QUEUE_LIFETIME_MS;
  const maxRealiseMs = options.maxRealiseMs ?? DEFAULT_MAX_REALISE_MS;
  const shield: PassableShield = options.shield ?? createCountingShield();
  const holds = createHoldManager({ shield, record, stream, now, timers });
  const validate = options.vocabulary ? createValidator(options.vocabulary).validateRequest : validateRequest;

  const context: RealiserContext = {
    ...options.context,
    gate: { cover: holds.cover, uncover: holds.uncover, hold: holds.start },
  };
  const table: RealiserTable = { ...createRealisers(context), ...options.realisers };

  const queue: Job[] = [];
  let busy = false;
  let disposed = false;

  const lastSeq = (): number => {
    const all = record.entries();
    return all.length > 0 ? all[all.length - 1]!.seq : 0;
  };

  const rejectEntry = (source: string, action: unknown, code: RejectionCode, reason: string): DispatchOutcome => {
    const entry = record.append({ kind: "action-rejected", source, action: recordable(action), code, reason });
    return { ok: false, code, reason, seq: entry.seq };
  };

  // Runs the realiser and writes the one record entry for the attempt.
  const realise = (job: Job): { outcome: DispatchOutcome; done: Promise<unknown> | undefined } => {
    let result: RealiserResult;
    try {
      const realiser = table[job.action.type] as Realiser;
      result = realiser(job.action, context, { source: job.source, owner: job.owner });
    } catch (e) {
      result = { ok: false, reason: `the realiser for ${job.action.type} threw: ${message(e)}` };
    }
    if (!result || result.ok !== true) {
      const reason =
        result && typeof result.reason === "string" && result.reason.length > 0
          ? result.reason
          : `the realiser for ${job.action.type} gave no reason`;
      return { outcome: rejectEntry(job.source, job.action, "refused", reason), done: undefined };
    }
    const entry = record.append({ kind: "action-dispatched", source: job.source, action: job.action });
    try {
      result.recorded?.(entry.seq);
    } catch {
      // The entry is written; a failing callback changes nothing about it.
    }
    return { outcome: { ok: true, seq: entry.seq }, done: result.done };
  };

  // Calls `then` once: when `done` settles either way, or — if `limitMs` is
  // given — when that much time has passed, whichever is first.
  const whenDone = (done: Promise<unknown> | undefined, limitMs: number | null, then: () => void): void => {
    if (!done || typeof done.then !== "function") {
      then();
      return;
    }
    let finished = false;
    let timer: unknown;
    const finish = (): void => {
      if (finished) return;
      finished = true;
      if (timer !== undefined) timers.clear(timer);
      then();
    };
    if (limitMs !== null) timer = timers.set(finish, limitMs);
    done.then(finish, finish);
  };

  const settle = (job: Job, outcome: DispatchOutcome): void => {
    job.outcome = outcome;
    job.accepted.resolve(outcome);
  };

  // Realises a job now. `after` runs when it has finished (or at once if it
  // was refused).
  const run = (job: Job, limitMs: number | null, after: () => void): void => {
    const { outcome, done } = realise(job);
    settle(job, outcome);
    if (!outcome.ok) {
      job.completed.resolve(outcome);
      after();
      return;
    }
    whenDone(done, limitMs, () => {
      job.completed.resolve(outcome);
      after();
    });
  };

  const pump = (): void => {
    if (busy) return;
    const job = queue.shift();
    if (!job) return;
    timers.clear(job.expiryTimer);
    busy = true;
    run(job, maxRealiseMs, () => {
      busy = false;
      pump();
    });
  };

  const expire = (job: Job, why: string): void => {
    const i = queue.indexOf(job);
    if (i < 0) return;
    queue.splice(i, 1);
    timers.clear(job.expiryTimer);
    const entry = record.append({
      kind: "action-expired",
      source: job.source,
      action: job.action,
      dispatchedSeq: job.queuedAfterSeq,
    });
    const outcome: DispatchOutcome = { ok: false, code: "expired", reason: why, seq: entry.seq };
    settle(job, outcome);
    job.completed.resolve(outcome);
  };

  const handleOf = (job: Job): DispatchHandle => ({
    accepted: job.accepted.promise,
    completed: job.completed.promise,
    outcome: () => job.outcome,
  });

  const settled = (outcome: DispatchOutcome): DispatchHandle => {
    const p = Promise.resolve(outcome);
    return { accepted: p, completed: p, outcome: () => outcome };
  };

  const sourceLabel = (request: unknown): string => {
    try {
      const s = (request as { source?: unknown } | null)?.source;
      return typeof s === "string" && s.length > 0 ? s.slice(0, 40) : "unknown";
    } catch {
      return "unknown";
    }
  };
  const actionOf = (request: unknown): unknown => {
    try {
      const a = (request as { action?: unknown } | null)?.action;
      return a === undefined ? request : a;
    } catch {
      return request;
    }
  };

  const dispatchUnsafe = (request: unknown): DispatchHandle => {
    if (disposed) {
      return settled(rejectEntry(sourceLabel(request), actionOf(request), "refused", "the dispatcher has been disposed"));
    }
    const valid = validate(request);
    if (!valid.ok) {
      return settled(rejectEntry(sourceLabel(request), actionOf(request), valid.code, valid.reason));
    }
    const { source, action, owner } = valid.value;
    const permitted = checkPermission(source, action, options.permissions);
    if (!permitted.ok) return settled(rejectEntry(source, action, permitted.code, permitted.reason));
    if (action.type === "hold") {
      const reachable = holds.check(action);
      if (!reachable.ok) return settled(rejectEntry(source, action, reachable.code, reachable.reason));
    }

    const job: Job = {
      source,
      owner,
      action,
      accepted: deferred(),
      completed: deferred(),
      outcome: null,
      queuedAfterSeq: 0,
      expiryTimer: undefined,
    };
    if (!isCharacterAction(action)) {
      run(job, null, () => {});
      return handleOf(job);
    }
    job.queuedAfterSeq = lastSeq();
    job.expiryTimer = timers.set(
      () => expire(job, `${action.type} waited ${queueLifetimeMs} ms in the queue without starting`),
      queueLifetimeMs,
    );
    queue.push(job);
    pump();
    return handleOf(job);
  };

  return {
    dispatch(request) {
      try {
        return dispatchUnsafe(request);
      } catch (e) {
        // Nothing above is expected to throw; if it does, say so in the record
        // rather than to the caller.
        try {
          return settled(
            rejectEntry(sourceLabel(request), actionOf(request), "refused", `internal error: ${message(e)}`),
          );
        } catch {
          return settled({ ok: false, code: "refused", reason: `internal error: ${message(e)}`, seq: 0 });
        }
      }
    },
    cancelOwner: (owner) => holds.cancelOwner(owner),
    holds: { active: holds.active, covered: holds.covered, subscribe: holds.subscribe },
    shield,
    queued: () => queue.length,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const job of [...queue]) expire(job, "the dispatcher was disposed before this could start");
      holds.dispose();
    },
  };
}

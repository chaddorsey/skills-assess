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
  FamilyOps,
  FamilyPort,
  GatePort,
  OwlHandle,
  OwlPicture,
  OwlPort,
  PageChangePort,
  PortResult,
  Realiser,
  RealiserContext,
  RealiserMeta,
  RealiserPorts,
  RealiserResult,
  RealiserTable,
  SignOrigin,
  SignPick,
  SurfacePort,
  TableHandle,
} from "../realisers/types";
export type { ActiveHold, EventStreamPort, RecordPort, Timers } from "./holds";

// How long a character action may wait in the queue before it is dropped as
// stale, and how long one may run before the queue stops waiting for it.
export const DEFAULT_QUEUE_LIFETIME_MS = 15_000;
export const DEFAULT_MAX_REALISE_MS = 20_000;

// Plan 008, unit A2 (amendment 6): the family's own queue and its limits,
// from docs/completion/FR-H.md (under heavy load an entrance took about
// 16-18 s, sign production about 19 s, the squabble 3-5 s on top).
export const FAMILY_QUEUE_LIFETIME_MS = 60_000;
export const FAMILY_MAX_REALISE_MS = 30_000;
export const FAMILY_DELIBERATE_MAX_REALISE_MS = 60_000;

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
  // Plan 008, unit A2: the family queue's limits (defaults above).
  readonly familyQueueLifetimeMs?: number;
  readonly familyMaxRealiseMs?: number;
  readonly familyDeliberateMaxRealiseMs?: number;
  // Plan 004, unit S7 (K3): the page's simulation's vocabulary; requests are
  // validated against it. The page always passes it (features/actions.ts).
  // Without it the dispatcher validates with `validateRequest`, the existing
  // export bound to wildfire, so the tests and engine test kits that build a
  // dispatcher are unchanged (amendment 90).
  readonly vocabulary?: SimVocabulary;
  // Plan 016, unit L2 (section 3.3): on a page hosting a companion (features/companion.ts), whether the model an action
  // addresses is in view: a reason to refuse it (`refused`, "that model is not in view ...") or null. Absent (every page
  // without companion=), nothing is checked, exactly as before.
  readonly inView?: (action: Action) => string | null;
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
  // Plan 008, unit A2: family actions waiting behind the one in progress.
  familyQueued(): number;
  // Stops reading the stream, cancels holds, expires what is still queued
  // (in both queues).
  dispose(): void;
}

// Actions that animate the character run one at a time, in order, so a script
// reads as choreography. The family's actions have a queue of their own
// (isFamilyAction, below). Everything else is realised at once.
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

// Plan 008, unit A2 (amendment 6): the family's actions run one at a time, in
// order, in a queue of their own beside Hazbot's; neither waits for the other.
export const FAMILY_ACTION_TYPES = [
  "familyEnter",
  "familyLeave",
  "familyDeliberate",
  "showSigns",
  "changeSign",
  "lowerSigns",
  "raiseSign",
  "siblingReact",
  "siblingLookAt",
  "siblingPointAt",
  // Plan 021, unit T2: the table set-up joins the family queue.
  "changeMyMind",
  // The owl (docs/completion/034-OWL.md) is family: its two actions take their turn in the family's queue.
  "owlAsk",
  "owlLeave",
  // Plan 033, unit O2: the pictured question.
  "owlAskPicture",
] as const satisfies readonly Action["type"][];
export function isFamilyAction(action: Action): boolean {
  return (FAMILY_ACTION_TYPES as readonly string[]).includes(action.type);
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

  // A queue: its jobs, and the one in progress (null when idle).
  interface Slot {
    readonly job: Job;
    finish(): void;
    readonly cancel: (() => void) | undefined;
    // Set when a later request took the queue over (familyLeave over a
    // deliberation): its ending then frees nothing.
    superseded: boolean;
  }
  interface Lane {
    // Words for an expiry reason: "the queue", "the family queue".
    readonly label: string;
    readonly jobs: Job[];
    current: Slot | null;
    readonly lifetimeMs: number;
    limitFor(action: Action): number;
  }
  const familyMaxRealiseMs = options.familyMaxRealiseMs ?? FAMILY_MAX_REALISE_MS;
  const familyDeliberateMaxMs = options.familyDeliberateMaxRealiseMs ?? FAMILY_DELIBERATE_MAX_REALISE_MS;
  const hazbotLane: Lane = {
    label: "the queue",
    jobs: [],
    current: null,
    lifetimeMs: queueLifetimeMs,
    limitFor: () => maxRealiseMs,
  };
  const familyLane: Lane = {
    label: "the family queue",
    jobs: [],
    current: null,
    lifetimeMs: options.familyQueueLifetimeMs ?? FAMILY_QUEUE_LIFETIME_MS,
    limitFor: (action) => (action.type === "familyDeliberate" ? familyDeliberateMaxMs : familyMaxRealiseMs),
  };
  // Hazbot's queue, by its old name.
  const queue = hazbotLane.jobs;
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
  const realise = (
    job: Job,
  ): { outcome: DispatchOutcome; done: Promise<unknown> | undefined; cancel?: (() => void) | undefined } => {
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
    return { outcome: { ok: true, seq: entry.seq }, done: result.done, cancel: result.cancel };
  };

  // Calls `then` once: when `done` settles either way, or — if `limitMs` is
  // given — when that much time has passed, whichever is first. Returns a
  // function that ends the wait now (as if `done` had settled).
  const whenDone = (done: Promise<unknown> | undefined, limitMs: number | null, then: () => void): (() => void) => {
    if (!done || typeof done.then !== "function") {
      then();
      return () => {};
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
    return finish;
  };

  const settle = (job: Job, outcome: DispatchOutcome): void => {
    job.outcome = outcome;
    job.accepted.resolve(outcome);
  };

  // Realises a job now. `after` runs when it has finished (or at once if it
  // was refused). Returns how to end the wait early and how to cancel what
  // the realiser started, or null when it was refused.
  const run = (
    job: Job,
    limitMs: number | null,
    after: () => void,
  ): { finish: () => void; cancel: (() => void) | undefined } | null => {
    const { outcome, done, cancel } = realise(job);
    settle(job, outcome);
    if (!outcome.ok) {
      job.completed.resolve(outcome);
      after();
      return null;
    }
    const finish = whenDone(done, limitMs, () => {
      job.completed.resolve(outcome);
      after();
    });
    return { finish, cancel };
  };

  // Starts the lane's next job unless one is in progress; when it has
  // finished, the next one starts.
  const pump = (lane: Lane): void => {
    if (lane.current) return;
    const job = lane.jobs.shift();
    if (!job) return;
    timers.clear(job.expiryTimer);
    // Held while the realiser runs, so a refusal's nested pump cannot start
    // a second job alongside it.
    const placeholder: Slot = { job, finish: () => {}, cancel: undefined, superseded: false };
    lane.current = placeholder;
    let ended = false;
    const slot: { s: Slot | null } = { s: null };
    const started = run(job, lane.limitFor(job.action), () => {
      ended = true;
      if (slot.s?.superseded) return;
      lane.current = null;
      pump(lane);
    });
    if (!ended && started) {
      slot.s = { job, finish: started.finish, cancel: started.cancel, superseded: false };
      lane.current = slot.s;
    }
  };

  // Plan 008, amendment 6: `familyLeave` cancels a deliberation in progress.
  // The leave is realised at once, ahead of anything queued; if it is
  // accepted, the deliberation's realisation is cancelled and its `completed`
  // settles now (its `action-dispatched` entry stands, nothing more is
  // recorded for it), and the leave holds the family queue until it is done.
  // A leave the family refuses changes nothing.
  const leaveOverDeliberation = (lane: Lane, running: Slot, job: Job): void => {
    let ended = false;
    let refused = false;
    const slot: { s: Slot | null } = { s: null };
    const started = run(job, lane.limitFor(job.action), () => {
      ended = true;
      if (refused || slot.s?.superseded) return;
      lane.current = null;
      pump(lane);
    });
    if (!started) {
      refused = true;
      return;
    }
    running.superseded = true;
    try {
      running.cancel?.();
    } catch {
      // The leave goes ahead whatever the cancel did.
    }
    running.finish();
    if (ended) {
      lane.current = null;
      pump(lane);
      return;
    }
    slot.s = { job, finish: started.finish, cancel: started.cancel, superseded: false };
    lane.current = slot.s;
  };

  const expire = (lane: Lane, job: Job, why: string): void => {
    const i = lane.jobs.indexOf(job);
    if (i < 0) return;
    lane.jobs.splice(i, 1);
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
    const hidden = options.inView?.(action) ?? null;
    if (hidden !== null) return settled(rejectEntry(source, action, "refused", hidden));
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
    const lane = isFamilyAction(action) ? familyLane : isCharacterAction(action) ? hazbotLane : null;
    if (!lane) {
      run(job, null, () => {});
      return handleOf(job);
    }
    const running = lane.current;
    if (lane === familyLane && action.type === "familyLeave" && running?.job.action.type === "familyDeliberate") {
      leaveOverDeliberation(lane, running, job);
      return handleOf(job);
    }
    job.queuedAfterSeq = lastSeq();
    job.expiryTimer = timers.set(
      () => expire(lane, job, `${action.type} waited ${lane.lifetimeMs} ms in ${lane.label} without starting`),
      lane.lifetimeMs,
    );
    lane.jobs.push(job);
    pump(lane);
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
    familyQueued: () => familyLane.jobs.length,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const lane of [hazbotLane, familyLane]) {
        for (const job of [...lane.jobs]) expire(lane, job, "the dispatcher was disposed before this could start");
      }
      holds.dispose();
    },
  };
}

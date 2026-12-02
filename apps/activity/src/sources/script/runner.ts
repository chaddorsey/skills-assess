// The script runner (R14, R15). It reaches the world only through the
// dispatcher: every action is a request with source "script" and this run's
// owner, so validation, permission, queueing and the evidence record all
// happen there. The runner realises nothing itself.
//
// Semantics:
//  - Steps run in order. An action step waits for the action's COMPLETION
//    before the next step, so "move, then point" reads as choreography. The one
//    exception is `hold`: it completes only when released, which would stall
//    the script behind its own gate, so a hold step waits only until the
//    dispatcher has accepted or rejected it and the script carries on.
//  - A rejected action does not stop the script; the rejection is already in
//    the evidence record.
//  - `wait for P` suspends until a matcher created at that moment, fed from
//    the event stream, is satisfied. `wait D` is a timer.
//  - `on P` handlers are armed when the run starts and fire their block each
//    time P becomes satisfied (a fresh matcher after each firing). Blocks of
//    one handler run one after another. A handler is disarmed when the run
//    ends, by finishing its top-level steps or by cancel. A script made only of
//    `on` blocks has no top-level steps, so it stays armed until cancel().
//  - Plan 008, amendment 8: a page predicate (PAGE_PREDICATE_NAMES, e.g.
//    `family.signPicked`) is not fed from the event stream but from the page
//    (`RunOptions.page`): `wait for` resolves on the first occurrence after the
//    wait begins, and `on` fires its block on each occurrence. A run given no
//    page port never sees one come true; the page refuses such a script before
//    it starts (features/script.ts), so that never happens there.
//  - cancel() stops at once: disarms handlers and waits, abandons what is in
//    flight, and calls cancelOwner(owner), so a run cancelled mid-wait leaves
//    no hold. A run that finishes by itself leaves its holds standing.

import type { Action, PagePredicateName, StreamEvent } from "@hazbot/contracts";
import { createMatcher } from "../../actions/predicates";
import { defaultTimers } from "../../actions/holds";
import type { EventStreamPort, Timers } from "../../actions/holds";
import { isPagePredicate, type Script, type ScriptPredicateName, type SimpleStep } from "./language";

export interface ScriptRequest {
  readonly source: "script";
  readonly action: Action;
  readonly owner: string;
}
// The part of the dispatcher's handle the runner uses.
export interface DispatchHandleLike {
  readonly accepted: Promise<unknown>;
  readonly completed: Promise<unknown>;
}

// The page's predicates (plan 008, amendment 8): `listener` is called once per
// occurrence of `predicate` from now until the returned function is called.
export interface PagePredicatePort {
  subscribe(predicate: PagePredicateName, listener: () => void): () => void;
}

export interface RunOptions {
  dispatch: (request: ScriptRequest) => DispatchHandleLike;
  stream: EventStreamPort;
  page?: PagePredicatePort;
  cancelOwner: (owner: string) => unknown;
  timers?: Timers;
  owner?: string;
}

export interface RunResult {
  readonly completed: boolean;
  readonly cancelled: boolean;
  // Steps executed (finished), counting those inside handler blocks.
  readonly steps: number;
}

export interface ScriptRun {
  readonly owner: string;
  readonly done: Promise<RunResult>;
  cancel(): void;
}

let runCounter = 0;

export function runScript(script: Script, options: RunOptions): ScriptRun {
  const timers = options.timers ?? defaultTimers;
  const owner = options.owner ?? `script-run-${++runCounter}`;
  let cancelled = false;
  let halted = false; // cancelled, or finished: handlers and blocks stop
  let steps = 0;
  let finish!: (r: RunResult) => void;
  const done = new Promise<RunResult>((resolve) => { finish = resolve; });
  let wake!: () => void;
  const haltSignal = new Promise<void>((resolve) => { wake = resolve; });
  const disarm: (() => void)[] = [];

  const raceHalt = async (p: Promise<unknown>): Promise<void> => {
    await Promise.race([p, haltSignal]);
  };

  const runStep = async (step: SimpleStep): Promise<void> => {
    if (halted) return;
    if (step.kind === "action") {
      let handle: DispatchHandleLike | null = null;
      try {
        handle = options.dispatch({ source: "script", action: step.action, owner });
      } catch {
        handle = null; // a throwing dispatcher is treated as a rejected action
      }
      if (handle) {
        const wait = step.action.type === "hold" ? handle.accepted : handle.completed;
        await raceHalt(wait.catch(() => undefined));
      }
    } else if (step.kind === "waitFor") {
      let unsub: (() => void) | undefined;
      const hit = new Promise<void>((resolve) => {
        unsub = occurrences(step.predicate, resolve);
      });
      // Registered with the run so that cancel() releases it synchronously.
      const cleanup = () => unsub?.();
      disarm.push(cleanup);
      try { await raceHalt(hit); } finally { cleanup(); }
    } else {
      let handle: unknown;
      const elapsed = new Promise<void>((resolve) => { handle = timers.set(resolve, step.ms); });
      const cleanup = () => timers.clear(handle);
      disarm.push(cleanup);
      try { await raceHalt(elapsed); } finally { cleanup(); }
    }
    if (!halted) steps++;
  };

  // Calls `fire` each time `predicate` becomes satisfied (a fresh matcher
  // after each, for a stream predicate) until the returned function is called.
  const occurrences = (predicate: ScriptPredicateName, fire: () => void): (() => void) => {
    if (isPagePredicate(predicate)) return options.page?.subscribe(predicate, fire) ?? (() => {});
    let matcher = createMatcher(predicate);
    return options.stream.subscribe((e: StreamEvent) => {
      if (!matcher(e)) return;
      matcher = createMatcher(predicate);
      fire();
    });
  };

  const arm = (predicate: ScriptPredicateName, block: readonly SimpleStep[]): void => {
    let chain: Promise<void> = Promise.resolve();
    const unsub = occurrences(predicate, () => {
      if (halted) return;
      chain = chain.then(async () => {
        for (const s of block) {
          if (halted) return;
          await runStep(s);
        }
      });
    });
    disarm.push(unsub);
  };

  const halt = () => {
    halted = true;
    for (const d of disarm.splice(0)) d();
    wake();
  };

  void (async () => {
    for (const s of script.steps) if (s.kind === "on") arm(s.predicate, s.steps);
    let topLevel = 0;
    for (const s of script.steps) {
      if (s.kind === "on") continue;
      topLevel++;
      await runStep(s);
      if (cancelled) break;
    }
    if (!cancelled && topLevel === 0 && script.steps.length > 0) await haltSignal;
    const wasCancelled = cancelled;
    halt();
    finish({ completed: !wasCancelled, cancelled: wasCancelled, steps });
  })();

  return {
    owner,
    done,
    cancel() {
      if (!cancelled) {
        cancelled = true;
        halt();
      }
      options.cancelOwner(owner);
    },
  };
}

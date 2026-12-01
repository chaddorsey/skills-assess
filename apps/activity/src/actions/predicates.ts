// The registry of predicates over the simulation's event stream (R18). A
// hold's `until` and a script's `wait for` name one of PREDICATE_NAMES; each
// name has exactly one implementation here. Release is decided only by this
// code reading the stream — never by a model call, never by a timer.
//
// Plan 004, unit S6: the matcher machinery here is generic; WHICH events
// stand for each moment is a simulation's table (`PredicateEvents`).
// Wildfire's is `sims/wildfire-model/predicates.ts`, and `PREDICATES` below
// is built from it; the wildfire adapter's `predicates` member is that object.
// A simulation without the member has no predicates: the page refuses its
// holds and its scripts' `wait for` and `on` (features/actions.ts,
// features/script.ts). `PredicateName` stays wildfire's (plan 004, K3).
//
// Wildfire's events, from its table (names and payloads are the simulation's
// own, from upstream/wildfire-model/LOGGED-EVENTS.md and the call sites at the
// pin, and from the captured stream fixtures/wildfire-model/log-stream-rung1.jsonl):
//
//   sim.runStarted          `SimulationStarted`. Start logs it both for a first
//                           start and for a resume after a pause
//                           (bottom-bar.tsx handleStart), so a resume counts.
//   sim.runEnded            `SimulationEnded` with `data.reason === "ByItself"`
//                           (the fire burned out). The other reasons
//                           (SimulationRestarted, SimulationReloaded,
//                           TopBarReloadButtonClicked) are a run thrown away,
//                           not a run ended. `SimulationStopped` is a pause.
//   sim.restarted           `SimulationRestarted` (the Restart button). Clear
//                           All logs `SimulationReloaded` instead and does not
//                           count: PREDICATE_NEEDS names only restart-button.
//   sim.sparkPlaced         `SparkPlaced`. `SparkButtonClicked` only arms the tool.
//   sim.setupChanged        `ZoneUpdated`, `WindUpdated` or `ZonesCountChanged`:
//                           the student changed a value in Terrain Setup.
//   sim.setupChangedThenRun a setup change (as above) FOLLOWED BY a
//                           `SimulationStarted`. A run start with no setup
//                           change before it does not count. One correction
//                           from the source: Terrain Setup edits are staged in
//                           the wizard and thrown away by Cancel, which logs
//                           `TerrainPanelClosed` with `reason: "cancel"`
//                           (terrain-panel.tsx handleCancel). That event
//                           forgets the change, so "edit, cancel, run" does
//                           not satisfy the predicate.
//
// Known limits, stated rather than hidden: `ZoneUpdated` is logged when a
// slider is released even if it lands on its old value, so a "change" is a
// touch of a setup control, not a proven difference; and sim.setupChanged
// (the one-step form) is satisfied at the edit, before OK is pressed.

import { PREDICATE_NAMES, PREDICATE_NEEDS } from "@hazbot/contracts";
import type { AnchorId, PredicateName, StreamEvent } from "@hazbot/contracts";
import { WILDFIRE_PREDICATE_EVENTS } from "../sims/wildfire-model/predicates";

// One event, and optionally one field of its data that must equal a value.
export interface EventMatch {
  readonly name: string;
  readonly field?: string;
  readonly equals?: unknown;
}

// A simulation's predicate table: the events that stand for each moment the
// predicates read. Each list matches when any one entry matches.
export interface PredicateEvents {
  // A run starts (a resume counts).
  readonly runStarted: readonly EventMatch[];
  // A run ends by itself.
  readonly runEnded: readonly EventMatch[];
  readonly restarted: readonly EventMatch[];
  readonly sparkPlaced: readonly EventMatch[];
  // The student changed the setup.
  readonly setupChanged: readonly EventMatch[];
  // A setup change made before it is thrown away.
  readonly setupCancelled: readonly EventMatch[];
  // No run is in progress after it.
  readonly runHalted: readonly EventMatch[];
}

// What is already known about the stream when a matcher is made. A matcher
// only sees events that arrive after it was created, so the one fact that
// changes what a predicate still needs — whether a run is in progress — is
// handed in. Defaults to "no run in progress".
export interface StreamContext {
  readonly running: boolean;
}

// A stateful matcher: feed it every event in order. It returns true once the
// predicate is satisfied and keeps returning true afterwards.
export interface Matcher {
  (event: StreamEvent): boolean;
  readonly satisfied: boolean;
  // The controls the student still has to reach for the predicate to come
  // true from here; always a subset of PREDICATE_NEEDS[name], empty once
  // satisfied or when nothing more is needed from the student.
  remaining(): readonly AnchorId[];
}

export type PredicateFactory = (context?: StreamContext) => Matcher;

export type PredicateTable = { readonly [P in PredicateName]: PredicateFactory };

const field = (data: unknown, key: string): unknown =>
  typeof data === "object" && data !== null ? (data as Record<string, unknown>)[key] : undefined;

const matchesOne = (e: StreamEvent, m: EventMatch): boolean =>
  e.name === m.name && (m.field === undefined || field(e.data, m.field) === m.equals);
const matchesAny = (e: StreamEvent, list: readonly EventMatch[]): boolean => list.some((m) => matchesOne(e, m));

export const SETUP_CHANGE_EVENTS: readonly string[] = WILDFIRE_PREDICATE_EVENTS.setupChanged.map((m) => m.name);

// Whether a run is in progress, folded from the stream.
export interface RunningTracker {
  observe(event: StreamEvent): void;
  readonly running: boolean;
}
export function createRunningTracker(initial = false, events: PredicateEvents = WILDFIRE_PREDICATE_EVENTS): RunningTracker {
  let running = initial;
  return {
    observe(e) {
      if (matchesAny(e, events.runStarted)) running = true;
      else if (matchesAny(e, events.runHalted)) running = false;
    },
    get running() {
      return running;
    },
  };
}

const NONE: readonly AnchorId[] = [];

// Builds a matcher from a step function (true when this event satisfies the
// predicate) and a function giving what is still needed before that.
function matcher(step: (e: StreamEvent) => boolean, remaining: () => readonly AnchorId[]): Matcher {
  let satisfied = false;
  const m = ((e: StreamEvent): boolean => {
    if (!satisfied && step(e)) satisfied = true;
    return satisfied;
  }) as Matcher;
  Object.defineProperty(m, "satisfied", { get: () => satisfied });
  Object.defineProperty(m, "remaining", { value: () => (satisfied ? NONE : remaining()) });
  return m;
}

// The predicates over one simulation's table.
export function createPredicates(events: PredicateEvents): PredicateTable {
  const single = (name: PredicateName, list: readonly EventMatch[]): PredicateFactory =>
    () => matcher((e) => matchesAny(e, list), () => PREDICATE_NEEDS[name]);
  return {
    "sim.runStarted": single("sim.runStarted", events.runStarted),
    "sim.runEnded": (context) => {
      // A run already in progress ends by itself: nothing more is needed from
      // the student. Otherwise Start is.
      const run = createRunningTracker(context?.running ?? false, events);
      return matcher(
        (e) => {
          run.observe(e);
          return matchesAny(e, events.runEnded);
        },
        () => (run.running ? NONE : PREDICATE_NEEDS["sim.runEnded"]),
      );
    },
    "sim.restarted": single("sim.restarted", events.restarted),
    "sim.sparkPlaced": single("sim.sparkPlaced", events.sparkPlaced),
    "sim.setupChanged": single("sim.setupChanged", events.setupChanged),
    "sim.setupChangedThenRun": () => {
      let changed = false;
      return matcher(
        (e) => {
          if (matchesAny(e, events.setupChanged)) changed = true;
          else if (matchesAny(e, events.setupCancelled)) changed = false;
          else if (matchesAny(e, events.runStarted)) return changed;
          return false;
        },
        () => (changed ? ["start-button"] : PREDICATE_NEEDS["sim.setupChangedThenRun"]),
      );
    },
  };
}

// Wildfire's predicates. Holds (actions/holds.ts) and scripts
// (sources/script/runner.ts) match with these; a page whose simulation has no
// `predicates` member refuses both before they get here.
export const PREDICATES: PredicateTable = createPredicates(WILDFIRE_PREDICATE_EVENTS);

export function isPredicateName(x: unknown): x is PredicateName {
  return typeof x === "string" && (PREDICATE_NAMES as readonly string[]).includes(x);
}

export function createMatcher(name: PredicateName, context?: StreamContext): Matcher {
  return PREDICATES[name](context);
}

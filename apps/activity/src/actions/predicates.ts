// The registry of predicates over the simulation's event stream (R18). A
// hold's `until` and a script's `wait for` name one of PREDICATE_NAMES; each
// name has exactly one implementation here. Release is decided only by this
// code reading the stream — never by a model call, never by a timer.
//
// Event names and payloads are the simulation's own, from
// upstream/wildfire-model/LOGGED-EVENTS.md and the call sites at the pin
// (src/components/bottom-bar.tsx, terrain-panel.tsx, wind-circular-control.tsx),
// and from the captured stream in fixtures/log-stream-rung1.jsonl:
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

export const SETUP_CHANGE_EVENTS: readonly string[] = ["ZoneUpdated", "WindUpdated", "ZonesCountChanged"];

const field = (data: unknown, key: string): unknown =>
  typeof data === "object" && data !== null ? (data as Record<string, unknown>)[key] : undefined;

const isRunStart = (e: StreamEvent): boolean => e.name === "SimulationStarted";
const isRunEnd = (e: StreamEvent): boolean =>
  e.name === "SimulationEnded" && field(e.data, "reason") === "ByItself";
const isSetupChange = (e: StreamEvent): boolean => SETUP_CHANGE_EVENTS.includes(e.name);
const isSetupCancel = (e: StreamEvent): boolean =>
  e.name === "TerrainPanelClosed" && field(e.data, "reason") === "cancel";

// Whether a run is in progress, folded from the stream. `SimulationStopped`
// (pause, or entering Fire Line mode) counts as not running: Start is needed
// again to go on.
export interface RunningTracker {
  observe(event: StreamEvent): void;
  readonly running: boolean;
}
export function createRunningTracker(initial = false): RunningTracker {
  let running = initial;
  return {
    observe(e) {
      if (e.name === "SimulationStarted") running = true;
      else if (
        e.name === "SimulationStopped" ||
        e.name === "SimulationEnded" ||
        e.name === "SimulationRestarted" ||
        e.name === "SimulationReloaded"
      ) {
        running = false;
      }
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

const single = (name: PredicateName, test: (e: StreamEvent) => boolean): PredicateFactory =>
  () => matcher(test, () => PREDICATE_NEEDS[name]);

export const PREDICATES: { readonly [P in PredicateName]: PredicateFactory } = {
  "sim.runStarted": single("sim.runStarted", isRunStart),
  "sim.runEnded": (context) => {
    // A fire already burning ends by itself: nothing more is needed from the
    // student. Otherwise Start is.
    const run = createRunningTracker(context?.running ?? false);
    return matcher(
      (e) => {
        run.observe(e);
        return isRunEnd(e);
      },
      () => (run.running ? NONE : PREDICATE_NEEDS["sim.runEnded"]),
    );
  },
  "sim.restarted": single("sim.restarted", (e) => e.name === "SimulationRestarted"),
  "sim.sparkPlaced": single("sim.sparkPlaced", (e) => e.name === "SparkPlaced"),
  "sim.setupChanged": single("sim.setupChanged", isSetupChange),
  "sim.setupChangedThenRun": () => {
    let changed = false;
    return matcher(
      (e) => {
        if (isSetupChange(e)) changed = true;
        else if (isSetupCancel(e)) changed = false;
        else if (isRunStart(e)) return changed;
        return false;
      },
      () => (changed ? ["start-button"] : PREDICATE_NEEDS["sim.setupChangedThenRun"]),
    );
  },
};

export function isPredicateName(x: unknown): x is PredicateName {
  return typeof x === "string" && (PREDICATE_NAMES as readonly string[]).includes(x);
}

export function createMatcher(name: PredicateName, context?: StreamContext): Matcher {
  return PREDICATES[name](context);
}

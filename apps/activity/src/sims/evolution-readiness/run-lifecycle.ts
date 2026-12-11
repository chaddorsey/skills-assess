// The Evolution Readiness run lifecycle (plan 022, unit ER3; K11 "Run lifecycle, run data, run phase"), from the
// shell's events (contracts ER_EVENTS, K8; shell/log.js). A tracker sees each `student-event` once, in order:
//
//  - A run OPENS at the first `ModelStarted` after a load or a reset: the tracker is armed when it is created, by a
//    `ModelLoaded` (the frame loaded a model) and by a `ModelReset`; an armed `ModelStarted` with no run open opens one
//    and disarms. A `ModelStarted` that is not armed opens nothing (after a model ended a run by itself, pressing
//    Play again is not a new run until the student resets: K11's wording, "after a load or reset").
//  - While a run is open, `ModelStopped {by: "student"}` pauses it and `ModelStarted` resumes it; neither opens or
//    closes one.
//  - The run COMPLETES on `ModelStopped {by: "model"}` (the model ended it: hawk-controllable after 20 s, the snow
//    gone in hawk-rabbit-evolution, ...) or on `ModelReset`.
//  - A load of the activity's page (a `session` entry, `observeSession`) ABANDONS the open run and arms the tracker
//    (the frame starts afresh at a load, as flood's and the Lab's do). So does a `ModelLoaded` while a run is open
//    (a new document in the frame, e.g. the host changed page: the run's model is gone). K11 names only the session;
//    without this a run left open by one page would swallow the next page's first ModelStarted as a resume.
//  - Every other event (OrganismsAdded, ControlChanged, MessageShown, ...) changes no run.
//
// Measured on the captured streams in run-lifecycle.test.ts: `fixtures/evolution-readiness/runs-start-reset.jsonl`
// gives 1 run, completed; `runs-start-model-stop.jsonl` gives 1 run, completed.

import type { SimRunLifecycle, SimRunTracker, SimRunTransition } from "@hazbot/contracts";

const NONE: SimRunTransition = { kind: "none" };

const stoppedBy = (data: unknown): unknown => (typeof data === "object" && data !== null ? (data as { by?: unknown }).by : undefined);

export function createErRunTracker(): SimRunTracker {
  // The seq of the entry that opened the run in progress.
  let open: number | null = null;
  // Whether the next ModelStarted (with no run open) opens a run.
  let armed = true;

  const close = (kind: "completed" | "abandoned"): SimRunTransition => {
    if (open === null) return NONE;
    const startedSeq = open;
    open = null;
    return { kind, startedSeq };
  };

  return {
    get openSeq() {
      return open;
    },
    observe(name, data, seq) {
      switch (name) {
        case "ModelLoaded":
          armed = true;
          return close("abandoned");
        case "ModelStarted":
          if (open !== null || !armed) return NONE;
          open = seq;
          armed = false;
          return { kind: "started", startedSeq: seq };
        case "ModelStopped":
          return stoppedBy(data) === "model" ? close("completed") : NONE;
        case "ModelReset":
          armed = true;
          return close("completed");
        default:
          return NONE;
      }
    },
    observeSession() {
      armed = true;
      return close("abandoned");
    },
  };
}

export const erRunLifecycle: SimRunLifecycle = { create: createErRunTracker };

// Flood's run lifecycle (plan 004, K6, unit S5). The slot S3 made; the adapter
// picks it up as `runLifecycle` with no change to adapter.ts.
//
// Grounded in flood's own code (INVENTORY §3, "What defines a run") and in
// streams captured from the local build (`fixtures/flooding-model/runs-*.jsonl`,
// docs/completion/S5.md). A tracker sees each `student-event` once, in order:
//
//  - SimulationStarted opens a run when none is open. A repeat while one is
//    open is a resume after a pause, not a new run: flood logs Started on
//    every Start click.
//  - SimulationEnded{reason: "ByItself"} completes the open run (the natural
//    end, day `simulationLength`). One that arrives with no run open opens
//    and closes nothing.
//  - After a natural end, a SimulationStarted with no Restart or Reload in
//    between is NOT a new run (K6): the student is re-watching or scrubbing
//    the finished run. Flood logs a Started for that click and never an end
//    for it, so opening a run there would leave a phantom run that the next
//    Restart would wrongly abandon.
//  - SimulationEnded with any other reason ("SimulationRestarted",
//    "SimulationReloaded", "TopBarReloadButtonClicked"), SimulationRestarted,
//    SimulationReloaded and TopBarReloadButtonClicked reset the simulation:
//    an open run is abandoned, and the "finished" state ends, so the next
//    Start opens a new run. With no run open (a fresh page, or after a
//    natural end) they abandon nothing; flood fires an Ended with empty
//    baselines when Restart is pressed before any run.
//  - Everything else changes no run: SimulationStopped (a pause; its
//    `outcome` is ignored for run derivation, K6), LeveeAdded / LeveeRemoved
//    (a levee change mid-run neither opens nor closes a run, K6), input and
//    tab changes, TimeSliderChanged, mouse events.
//
//  - A load of the activity's page (a `session` entry, `observeSession`; plan
//    018, X1 Defect 1) resets the simulation as Restart does: the
//    simulation's frame starts afresh, so the "finished" state ends and the
//    next Start opens a new run. Without this, a run started after a natural
//    end and a reload (with no Restart between) was no run at all: no
//    time-course entry, no moment, no revisit (X1's scratch run `x1-try5`).
//    Plan 018, GF1 (owner's answer G1-15): a run left OPEN at the load is
//    abandoned there (`observeSession` returns the `abandoned` transition);
//    before GF1 the next Start was read as its resume, and the run completed
//    with the first Start's settings. Every reader feeds its tracker each
//    `session` entry of the record, whatever its page: a load reloads every
//    page's frame.

import type { SimRunLifecycle, SimRunTracker, SimRunTransition } from "@hazbot/contracts";

const NONE: SimRunTransition = { kind: "none" };

// Events that reset the simulation to day 0 (Restart, bottom-bar Reload) or
// reload flood's page (top-bar reload).
const RESETS: ReadonlySet<string> = new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);

export function createFloodRunTracker(): SimRunTracker {
  // The seq of the entry that opened the run in progress.
  let open: number | null = null;
  // True from a natural end until the next Restart or Reload.
  let finished = false;

  const reset = (): SimRunTransition => {
    finished = false;
    if (open === null) return NONE;
    const startedSeq = open;
    open = null;
    return { kind: "abandoned", startedSeq };
  };

  return {
    get openSeq() {
      return open;
    },
    observe(name, data, seq) {
      if (name === "SimulationStarted") {
        if (open !== null || finished) return NONE;
        open = seq;
        return { kind: "started", startedSeq: seq };
      }
      if (name === "SimulationEnded") {
        const reason = (data as { reason?: unknown } | null | undefined)?.reason;
        if (reason !== "ByItself") return reset();
        finished = true;
        if (open === null) return NONE;
        const startedSeq = open;
        open = null;
        return { kind: "completed", startedSeq };
      }
      if (RESETS.has(name)) return reset();
      return NONE;
    },
    observeSession() {
      return reset();
    },
  };
}

export const floodRunLifecycle: SimRunLifecycle = { create: createFloodRunTracker };

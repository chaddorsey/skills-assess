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

import type { SimRunLifecycle, SimRunPhase, SimRunPhases, SimRunPhaseTracker, SimRunTracker, SimRunTransition } from "@hazbot/contracts";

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

// Plan 018, unit RR1: flood's run PHASE (contracts `SimRunPhases`; plan 005,
// V1), the adapter's `runPhase`, so saved runs and the shelf mount on flood.
// It wraps flood's run tracker above, so which entry opened a run (and so an
// item's id) is the record's own answer, and adds what the tracker does not say,
// as wildfire's phase does (sims/wildfire-model/run-lifecycle.ts):
//  - paused: a `SimulationStopped` while a run is open (flood's Pause). A
//    second stop while paused keeps the first.
//  - running again: a `SimulationStarted` while a run is open (a resume).
//  - ended: the tracker completed or abandoned the run.
//  - idle: a reset (Restart, Reload, the top bar's reload) with no run open, a
//    handshake, a page change, a page load.
// The save window is wildfire's (B5): the open run, or after it ends that run,
// until a new run starts, the page changes or the page loads. A page load also
// tells the tracker (`observeSession`: flood abandons a run open at a load).
// A Time slider move stops a running run without a `SimulationStopped`; the
// phase stays "running" until the next stream event says otherwise.
const IDLE: SimRunPhase = { phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null };

export function createFloodPhase(): SimRunPhaseTracker {
  const runs = createFloodRunTracker();
  let current: SimRunPhase = IDLE;
  const idle = (keepWindow: boolean): SimRunPhase => (current = { ...IDLE, saveable: keepWindow ? current.saveable : null });
  const open = (startedSeq: number, pausedSeq: number | null): SimRunPhase =>
    (current = {
      phase: pausedSeq === null ? "running" : "paused",
      startedSeq,
      pausedSeq,
      ended: null,
      saveable: { startedSeq, endedSeq: null, ended: null },
    });
  const ended = (t: SimRunTransition, seq: number): SimRunPhase | null => {
    if (t.kind !== "completed" && t.kind !== "abandoned") return null;
    const how = t.kind;
    return (current = { phase: "ended", startedSeq: t.startedSeq, pausedSeq: null, ended: how, saveable: { startedSeq: t.startedSeq, endedSeq: seq, ended: how } });
  };

  return {
    get current() {
      return current;
    },
    observe(name, data, seq) {
      const t = runs.observe(name, data, seq);
      if (t.kind === "started") return open(t.startedSeq, null);
      const end = ended(t, seq);
      if (end) return end;
      const openSeq = runs.openSeq;
      if (openSeq !== null) {
        if (name === "SimulationStarted") return open(openSeq, null);
        if (name === "SimulationStopped") return open(openSeq, current.phase === "paused" && current.startedSeq === openSeq ? current.pausedSeq : seq);
        return current;
      }
      if (RESETS.has(name)) return idle(true);
      return current;
    },
    handshake: () => idle(true),
    pageChanged: () => idle(false),
    newSession: () => {
      // The tracker's page-load rule (its seq is not used by flood's tracker).
      runs.observeSession?.(-1);
      return idle(false);
    },
  };
}

export const floodRunPhases: SimRunPhases = { create: createFloodPhase };

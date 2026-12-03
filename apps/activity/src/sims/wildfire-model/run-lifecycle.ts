// Wildfire's run lifecycle (plan 004, K6, unit S4): the existing run tracker,
// unchanged. `createRunTracker` stays in `evidence/runs.ts` because the engine
// imports it from there (K1, K5); this module only wraps it as the adapter's
// member, so the record, the derivation and the engine share one set of rules.
//
// Plan 005, unit V1 (K5, K6; owner's answer B5; assessment A9): wildfire's run
// PHASE, the adapter's optional `runPhase`. It wraps the same run tracker, so
// which entry opened a run (and so an item's id, K2) is always the record's
// own answer, and adds what the tracker does not say:
//  - paused: a `SimulationStopped` while a run is open. Both upstream sites
//    that log it (the Start/Pause button and the fire-line button) pause.
//    A second stop while paused keeps the first (the moment began there).
//  - running again: a `SimulationStarted` while a run is open (a resume).
//  - ended: the tracker completed or abandoned the run.
//  - idle: `SimulationRestarted` or `SimulationReloaded` with no run open, a
//    handshake, a page change, a page load.
// The save window (`saveable`) is the open run, or after it ends that run,
// until a new run starts, the page changes (a `rung` entry; B5) or the page
// loads (a `session` entry; K6: the picture and end state were in memory).
// A handshake does NOT close it (A9): the simulation's own Reload after a
// finished run leaves that run saveable, as Restart does (amendment 74).
//
// The tracker carries on across page loads, as the record's does
// (evidence/record.ts rebuilds it from the stored entries): a run left open
// by a page reload is still open to it, and a `SimulationStarted` after the
// reload resumes that run. The phase follows that reading, so its run ids
// agree with the derived runs.

import type { SimRunLifecycle, SimRunPhase, SimRunPhases, SimRunPhaseTracker } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";

export const wildfireRunLifecycle: SimRunLifecycle = { create: createRunTracker };

const IDLE: SimRunPhase = { phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null };

export function createWildfirePhase(): SimRunPhaseTracker {
  const runs = createRunTracker();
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

  return {
    get current() {
      return current;
    },
    observe(name, data, seq) {
      const t = runs.observe(name, data, seq);
      if (t.kind === "started") return open(t.startedSeq, null);
      if (t.kind === "completed" || t.kind === "abandoned") {
        const ended = t.kind;
        return (current = { phase: "ended", startedSeq: t.startedSeq, pausedSeq: null, ended, saveable: { startedSeq: t.startedSeq, endedSeq: seq, ended } });
      }
      const openSeq = runs.openSeq;
      if (openSeq !== null) {
        if (name === "SimulationStarted") return open(openSeq, null);
        if (name === "SimulationStopped") return open(openSeq, current.phase === "paused" && current.startedSeq === openSeq ? current.pausedSeq : seq);
        return current;
      }
      if (name === "SimulationRestarted" || name === "SimulationReloaded") return idle(true);
      return current;
    },
    handshake: () => idle(true),
    pageChanged: () => idle(false),
    newSession: () => idle(false),
  };
}

export const wildfireRunPhases: SimRunPhases = { create: createWildfirePhase };

// The Evolution Readiness run PHASE (plan 022, unit ER3; K11; contracts `SimRunPhases`). It wraps the run tracker
// (`run-lifecycle.ts`), so which entry opened a run is the record's own answer, and adds what the tracker does not say,
// as the Lab's phase does (sims/lab/run-phase.ts):
//  - running: a `ModelStarted` that opens a run, or resumes the open one.
//  - paused: a `ModelStopped {by: "student"}` while a run is open. A second stop while paused keeps the first.
//  - ended: the tracker completed the run (`ModelStopped {by: "model"}`, `ModelReset`) or abandoned it (a
//    `ModelLoaded` while a run was open).
//  - idle: a `ModelReset` with no run open, a handshake, a page change, a page load.
// The save window is `SimRunPhase`'s (contracts sim.ts; B5). Plan 025, unit RP6 (was: "Nothing can be saved on this
// simulation (no `runRecord`, K11), but the phase is what the page shows and what a later plan's saved runs would
// use."): with the adapter's `runRecord` (./run-record.ts) the shelf saves inside this window.

import type { SimRunPhase, SimRunPhases, SimRunPhaseTracker, SimRunTransition } from "@hazbot/contracts";
import { createErRunTracker } from "./run-lifecycle";

const IDLE: SimRunPhase = { phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null };

export function createErPhase(): SimRunPhaseTracker {
  const runs = createErRunTracker();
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
        if (name === "ModelStarted") return open(openSeq, null);
        if (name === "ModelStopped") return open(openSeq, current.phase === "paused" && current.startedSeq === openSeq ? current.pausedSeq : seq);
        return current;
      }
      if (name === "ModelReset") return idle(true);
      return current;
    },
    handshake: () => idle(true),
    pageChanged: () => idle(false),
    newSession: () => {
      runs.observeSession?.(-1);
      return idle(false);
    },
  };
}

export const erRunPhases: SimRunPhases = { create: createErPhase };

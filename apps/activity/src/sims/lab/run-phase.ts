// The Lab water model's run PHASE (plan 016, unit L1; section 6b.3, S5 `runPhase`; contracts `SimRunPhases`, plan 005
// V1). It wraps the Lab's span tracker (`run-lifecycle.ts`), so which entry opened a span is the record's own answer,
// and adds what the tracker does not say, as flood's phase does (sims/flooding-model/run-lifecycle.ts):
//  - running: a `StartedModel` that opens a span, or resumes the open one.
//  - paused: a `StoppedModel` while a span is open. A second stop while paused keeps the first (`pausedSeq`).
//  - ended: the tracker completed the span (`ReloadedModel`). The model itself never ends.
//  - idle: a `ReloadedModel` with no span open, a handshake, a page change, a page load.
// The save window is `SimRunPhase`'s (contracts sim.ts; B5): the open span, or after it ends that span, until a new
// span starts, the page changes or the page loads. A handshake makes the phase idle and keeps the window. A page load
// also tells the tracker (`observeSession`: the open span is abandoned).

import type { SimRunPhase, SimRunPhases, SimRunPhaseTracker, SimRunTransition } from "@hazbot/contracts";
import { createLabRunTracker } from "./run-lifecycle";

const IDLE: SimRunPhase = { phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null };

export function createLabPhase(): SimRunPhaseTracker {
  const spans = createLabRunTracker();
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
      const t = spans.observe(name, data, seq);
      if (t.kind === "started") return open(t.startedSeq, null);
      const end = ended(t, seq);
      if (end) return end;
      const openSeq = spans.openSeq;
      if (openSeq !== null) {
        if (name === "StartedModel") return open(openSeq, null);
        if (name === "StoppedModel") return open(openSeq, current.phase === "paused" && current.startedSeq === openSeq ? current.pausedSeq : seq);
        return current;
      }
      if (name === "ReloadedModel") return idle(true);
      return current;
    },
    handshake: () => idle(true),
    pageChanged: () => idle(false),
    newSession: () => {
      spans.observeSession?.(-1);
      return idle(false);
    },
  };
}

export const labRunPhases: SimRunPhases = { create: createLabPhase };

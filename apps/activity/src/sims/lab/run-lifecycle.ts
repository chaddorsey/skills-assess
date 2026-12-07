// The Lab water model's run lifecycle (plan 016, unit L1; section 6b.3, S5 `runLifecycle`): observation spans.
//
// The model has no end of its own (docs/completion/016-L0.md, "Does the model end on its own: no"), so a Lab "run" is
// an observation span the student opens and closes. A tracker sees each `student-event` once, in order (the six events
// our shell logs, contracts LAB_EVENTS):
//
//  - `StartedModel` opens a span when none is open; while one is open (paused by a `StoppedModel`, or running) it
//    resumes that span and opens nothing.
//  - `StoppedModel` pauses the open span; it neither opens nor closes one.
//  - `ReloadedModel` (Reset, or the Starting Water Level menu, which reloads the model first: INVENTORY.md section 4)
//    closes the open span as COMPLETED (owner decision OL6b, plan 016 section 6b.6: "Reset closes a span as
//    completed"); with no span open it closes nothing.
//  - A load of the activity's page (a `session` entry, `observeSession`) ABANDONS the open span: the model's frame
//    starts afresh at a load, as flood's does (plan 018, GF1).
//  - `SliderChanged`, `PulldownChanged`, `ButtonClicked` change no span (a rain change or a followed droplet mid-span
//    is part of the observation).
//
// Measured on the L0 fixtures (run-lifecycle.test.ts): `fixtures/lab/log-stream-a2p5.jsonl` gives two completed
// spans, {1, 5} and {8, 9}; `log-stream-a3p2.jsonl` none, with the span opened at 1 still open (paused).

import type { SimRunLifecycle, SimRunTracker, SimRunTransition } from "@hazbot/contracts";

const NONE: SimRunTransition = { kind: "none" };

export function createLabRunTracker(): SimRunTracker {
  // The seq of the entry that opened the span in progress.
  let open: number | null = null;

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
    observe(name, _data, seq) {
      if (name === "StartedModel") {
        if (open !== null) return NONE;
        open = seq;
        return { kind: "started", startedSeq: seq };
      }
      if (name === "ReloadedModel") return close("completed");
      return NONE;
    },
    observeSession() {
      return close("abandoned");
    },
  };
}

export const labRunLifecycle: SimRunLifecycle = { create: createLabRunTracker };

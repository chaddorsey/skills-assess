// Plan 031 iteration 3, I3-T5 (docs/completion/031-T.md). The owner, 2026-12-14: "On wildfire, the Start button blinked
// after I had already completed my first run and at a point where it wasn't even activated. Later, the robot pointed at
// the Graph button, but there was no ring shown."
//  - The blink: the only wildfire mover that rings Start is the plan-030 intro presenter's R-intro-runs (its port's
//    startAnchor "start-button"), raised at a run's close while fewer than INTRO_RUNS_N runs are closed. That presenter is
//    unit F's to rework; this unit does not restructure it. Here: Hazbot never points at, moves to or rings a DISABLED
//    control (the realisers refuse it), so a point at Start while it is disabled is not made.
//  - The point without a ring: the engine ladder's rung 2 at the Graph tab (moveTo, pointAt): it now rings the control
//    too (engine/ladder/targets.ts; ladder.test.ts).
import { describe, expect, it } from "vitest";
import { INTRO_RUNS_N, introNudgeAtClose } from "../evidence/intro-sequence";
import { createRealisers } from "./index";

describe("no point and no ring at a disabled control", () => {
  const ctx = (disabled: boolean) => {
    const calls: string[] = [];
    const context = {
      character: { moveTo: () => void calls.push("moveTo"), pointAt: () => void calls.push("pointAt"), lookAt: () => void calls.push("lookAt") },
      surface: { pulse: () => void calls.push("pulse"), clearPulse: () => undefined },
      resolveTarget: () => ({ x: 10, y: 10 }),
      anchorDisabled: () => disabled,
    };
    return { calls, context, realisers: createRealisers(context as never) };
  };
  const target = { kind: "anchor", id: "start-button" } as const;
  it("disabled: pointAt, moveTo and pulse are refused, naming why; lookAt is still made", () => {
    const { calls, context, realisers } = ctx(true);
    expect(realisers.pointAt({ type: "pointAt", target } as never, context as never, {} as never)).toEqual({ ok: false, reason: "anchor start-button is disabled" });
    expect(realisers.moveTo({ type: "moveTo", target } as never, context as never, {} as never).ok).toBe(false);
    expect(realisers.pulse({ type: "pulse", anchor: "start-button" } as never, context as never, {} as never)).toEqual({ ok: false, reason: "anchor start-button is disabled" });
    expect(realisers.lookAt({ type: "lookAt", target } as never, context as never, {} as never).ok).toBe(true);
    expect(calls).toEqual(["lookAt"]);
  });
  it("enabled: all are made, as before", () => {
    const { calls, context, realisers } = ctx(false);
    for (const t of ["lookAt", "moveTo", "pointAt"] as const) realisers[t]({ type: t, target } as never, context as never, {} as never);
    realisers.pulse({ type: "pulse", anchor: "start-button" } as never, context as never, {} as never);
    expect(calls).toEqual(["lookAt", "moveTo", "pointAt", "pulse"]);
  });
});

describe("unit F replaced the intro sequence's run nudge (plan 031 I3-F2)", () => {
  // Was (unit T, evidence): after one closed run with nothing saved, R-intro-runs pointed at Start, against the owner's
  // rule "the first-run nudge does not fire after a run has been completed". Unit F's I3-F2 replaced that wait: after
  // the first completed run the prompt is at "Save this run" (R-intro-save), never at Start.
  it("one closed run, nothing saved: R-intro-save (a point at Save this run), not a point at Start", () => {
    expect(INTRO_RUNS_N).toBeGreaterThanOrEqual(2);
    expect(introNudgeAtClose({ closed: 1, saved: 0, done: false, saveNudges: 0, supports: false })).toBe("R-intro-save");
  });
});

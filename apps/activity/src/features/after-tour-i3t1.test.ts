// Plan 031 iteration 3, I3-T1 (docs/completion/031-T.md). The owner, 2026-12-14: "After the tour, the robot points toward
// Start but Maps blinks instead. The robot stays pointing right after the tour; he should point at Start and Start
// should flash, but after the simulation is started, he should face forward until needed again."
//  - a finished page tour that ends on Play leaves its Play ring and Hazbot's point standing (tour.ts `linger`) until
//    the student's next act, then clears the ring and sends him home (where he faces forward);
//  - the tour's closing clearPulse/goHome are taken off only for such tours (tour-stops.ts holdLastStop);
//  - one Start point after the tour: R-first-run is not raised after the tour rang Start, and a pending one is dropped
//    by the tour's Start ring (flood-situations.ts, flood-scheduler.ts);
//  - clearing the rings ends every point's pose (realisers clearPulse -> faceForward).
// The Maps ring that blinked was flood's W4-relief display mark (marks.test.ts, "I3-T1").
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, StreamEvent } from "@hazbot/contracts";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { FLOOD_PAGE_TOURS } from "../sims/flooding-model/scripts";
import { replayFloodScaffold } from "../engine/external/flood-scheduler";
import { LiveRecord, idle } from "../engine/external/flood-situations.testkit";
import { createRealisers } from "../realisers/index";
import { createTour } from "./tour";
import { holdLastStop, shapeTour } from "./tour-stops";

const settle = async () => {
  for (let i = 0; i < 3000; i++) await Promise.resolve();
};

describe("holdLastStop: a tour ending on Play keeps its last ring and point", () => {
  it("the closing clearPulse and goHome go; nothing else changes", () => {
    const shaped = shapeTour(FLOOD_PAGE_TOURS["tour-a1p7"]!, "start-stop-button").text;
    const held = holdLastStop(shaped);
    const steps = (t: string) => t.split("\n").map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));
    expect(steps(shaped).slice(-3)).toEqual(["wait 3s", "clearPulse", "goHome"]);
    expect(steps(held).slice(-4)).toEqual(["moveTo anchor:start-stop-button", "pointAt anchor:start-stop-button", "pulse start-stop-button", "wait 3s"]);
    expect(steps(held)).toEqual(steps(shaped).slice(0, -2));
  });
});

describe("the tour lingers on its last stop until the student acts", () => {
  function harness(linger: boolean) {
    const entries: EvidenceEntry[] = [{ seq: 1, kind: "rung", enteredRung: "a1p7" } as unknown as EvidenceEntry];
    const streamListeners: ((e: StreamEvent) => void)[] = [];
    const sent: string[] = [];
    const told: string[] = [];
    const tour = createTour({
      record: { entries: () => entries, subscribe: () => () => {} },
      stream: { subscribe: (l) => (streamListeners.push(l), () => {}) },
      scripts: { "tour-a1p7": holdLastStop("lookAt anchor:start-stop-button\nmoveTo anchor:start-stop-button\npointAt anchor:start-stop-button\npulse start-stop-button\nwait 1s\nclearPulse\ngoHome\n") },
      vocabulary: floodAdapter.vocabulary,
      studentActs: floodAdapter.studentActs,
      dispatch: (r) => {
        sent.push(r.action.type);
        return { accepted: Promise.resolve({ ok: true }), completed: Promise.resolve({ ok: true }) };
      },
      cancelOwner: () => 0,
      ready: () => Promise.resolve(),
      timers: { set: (fn) => (queueMicrotask(fn), 0), clear: () => {} },
      defer: (fn) => fn(),
      rings: { ring: (a) => told.push(`ring ${a}`), unring: (w) => told.push(`unring: ${w}`) },
      captions: { rows: () => new Set(), show: () => {}, clear: (w) => told.push(`caption clear: ${w}`) },
      linger: () => linger,
    });
    return { tour, sent, told, act: (name: string) => streamListeners.forEach((l) => l({ name, at: 0 } as StreamEvent)) };
  }
  it("finished: Start stays rung and pointed at (no clearPulse, no goHome), the tour is idle; Start pressed: cleared and home", async () => {
    const h = harness(true);
    await settle();
    expect(h.tour.status().visits.map((v) => v.end)).toEqual(["finished"]);
    expect(h.tour.busy()).toBe(false);
    expect(h.tour.status().lingering).toBe(true);
    expect(h.sent).toEqual(["lookAt", "moveTo", "pointAt", "pulse"]);
    expect(h.told).toEqual(["ring start-stop-button"]);
    h.act("SimulationStarted");
    expect(h.sent.slice(4)).toEqual(["clearPulse", "goHome"]);
    expect(h.told.slice(1)).toEqual(["caption clear: the student's SimulationStarted", "unring: the student's SimulationStarted"]);
    expect(h.tour.status().lingering).toBe(false);
  });
  it("without linger the tour's end is as before (cleared at once)", async () => {
    const h = harness(false);
    await settle();
    expect(h.tour.status().lingering).toBe(false);
    expect(h.told).toEqual(["ring start-stop-button", "caption clear: the tour finished", "unring: the tour finished"]);
  });
});

describe("one Start point after the tour (R-first-run)", () => {
  const pulseStart = (r: LiveRecord) => r.record.append({ kind: "action-dispatched", source: "script", action: { type: "pulse", anchor: "start-stop-button" } } as never);
  it("raised before the tour (an act), it is dropped by the tour's Start ring", () => {
    const r = new LiveRecord("a2p1", "i3t1-pending");
    r.tab("maps");
    pulseStart(r);
    idle(r, 30_000).tab("graph");
    const out = replayFloodScaffold(r.entries(), { revisitAfterRuns: 0 });
    expect(out.decisions.filter((d) => d.candidate.row === "R-first-run").map((d) => [d.outcome, d.why])).toEqual([["suppressed", "the page tour pointed at it"]]);
  });
  it("not raised at all when the tour rang Start before the student's first act", () => {
    const r = new LiveRecord("a2p1", "i3t1-after");
    pulseStart(r);
    r.tab("maps");
    idle(r, 30_000).tab("graph");
    const out = replayFloodScaffold(r.entries(), { revisitAfterRuns: 0 });
    expect(out.candidates.filter((c) => c.row === "R-first-run")).toEqual([]);
  });
});

describe("clearing the rings ends a point's pose", () => {
  it("clearPulse asks the character to face forward", () => {
    let forward = 0;
    const realisers = createRealisers({ surface: { clearPulse: () => undefined } as never, character: { faceForward: () => void forward++ } as never } as never);
    const r = realisers.clearPulse({ type: "clearPulse" } as never, { surface: { clearPulse: () => undefined }, character: { faceForward: () => void forward++ } } as never, {} as never);
    expect(r.ok).toBe(true);
    expect(forward).toBe(1);
  });
});

// Plan 009, unit M2 (2026-12-02): when a tour may start (features/tour-ready.ts)
// and that a tour can never hold the page for ever (features/tour-mount.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EvidenceEntry, Point, Rect, StreamEvent, Target } from "@hazbot/contracts";
import { parseScript } from "../sources/script/language";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import {
  HARD_LIMIT_MS,
  READY_POLL_MS,
  SETTLE_LIMIT_MS,
  checkReady,
  placed,
  settled,
  startReady,
  tourTargets,
} from "./tour-ready";
import { mountTour } from "./tour-mount";

const FRAME: Rect = { x: 300, y: 16, width: 960, height: 702 };
const ZONE1: Target = { kind: "region", region: { name: "zone", index: 1 } };
const SPARK: Target = { kind: "anchor", id: "spark-button" } as Target;
const HOME: Target = { kind: "surface", id: "home" } as Target;
const script = (text: string) => {
  const r = parseScript(text, wildfireAdapter.vocabulary);
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r.script;
};

describe("the targets a tour names", () => {
  it("lookAt/pointAt targets and pulse anchors, in order, each once; goHome and clearPulse name none", () => {
    const s = script("lookAt region:zone:1\npointAt region:zone:1\npulse spark-button\nlookAt anchor:start-button\nclearPulse\ngoHome\n");
    expect(tourTargets(s)).toEqual([ZONE1, SPARK, { kind: "anchor", id: "start-button" }]);
  });
  it("A2P3's registered tour names Setup, both zones, the Spark and Start", () => {
    expect(tourTargets(script(wildfireAdapter.scripts!["tour-a2p3"]!)).map((t) => JSON.stringify(t))).toEqual([
      JSON.stringify({ kind: "anchor", id: "terrain-button" }),
      JSON.stringify({ kind: "region", region: { name: "zone", index: 0 } }),
      JSON.stringify(ZONE1),
      JSON.stringify(SPARK),
      JSON.stringify({ kind: "anchor", id: "start-button" }),
    ]);
  });
});

describe("placed and settled", () => {
  it("a point outside the simulation frame is not placed (the measured off-screen zone 1, (1448, 563)); a surface target needs only to resolve", () => {
    expect(placed([ZONE1, SPARK, HOME], [{ x: 1448, y: 563 }, { x: 400, y: 600 }, { x: 100, y: 800 }], FRAME)).toEqual([null, { x: 400, y: 600 }, { x: 100, y: 800 }]);
    expect(placed([ZONE1], [null], FRAME)).toEqual([null]);
  });
  it("settled: two consecutive checks with every target placed and none moved more than a pixel", () => {
    const a: Point[] = [{ x: 974, y: 338 }, { x: 400, y: 600 }];
    expect(settled(null, a)).toBe(false);
    expect(settled(a, a)).toBe(true);
    expect(settled(a, [{ x: 974.8, y: 338.9 }, { x: 400, y: 600 }])).toBe(true);
    expect(settled(a, [{ x: 976, y: 338 }, { x: 400, y: 600 }])).toBe(false);
    expect(settled([null, a[1]!], [null, a[1]!])).toBe(false);
    expect(settled([], [])).toBe(true); // a tour that names no target
  });
});

describe("checkReady", () => {
  const at = (pts: (Point | null)[]) => () => pts;
  it("waits while the page is not basically ready; settles on the second agreeing check after it is", () => {
    let s = startReady(0);
    let r = checkReady(s, 100, false, () => { throw new Error("not looked at before basic"); });
    expect(r.verdict).toBe("wait");
    s = r.state;
    r = checkReady(s, 200, true, at([{ x: 974, y: 338 }]));
    expect(r.verdict).toBe("wait");
    r = checkReady(r.state, 450, true, at([{ x: 974, y: 338 }]));
    expect(r.verdict).toBe("settled");
  });
  it("keeps waiting while a target is off the frame or moving (the canvas resize), then settles once it stays", () => {
    let r = checkReady(startReady(0), 0, true, at([null]));
    for (let t = 250; t < 15_000; t += 250) {
      r = checkReady(r.state, t, true, at([null]));
      expect(r.verdict).toBe("wait");
    }
    r = checkReady(r.state, 15_000, true, at([{ x: 974, y: 338 }]));
    expect(r.verdict).toBe("wait");
    r = checkReady(r.state, 15_250, true, at([{ x: 974, y: 338 }]));
    expect(r.verdict).toBe("settled");
  });
  it("the settle limit: SETTLE_LIMIT_MS after the page was first basically ready, the tour starts anyway", () => {
    let r = checkReady(startReady(0), 5_000, false, at([]));
    r = checkReady(r.state, 10_000, true, at([null]));
    r = checkReady(r.state, 10_000 + SETTLE_LIMIT_MS - 1, true, at([null]));
    expect(r.verdict).toBe("wait");
    r = checkReady(r.state, 10_000 + SETTLE_LIMIT_MS, true, at([null]));
    expect(r.verdict).toBe("settle-limit");
  });
  it("a page that stops being ready (a page change began) starts its settle clock again", () => {
    let r = checkReady(startReady(0), 0, true, at([null]));
    r = checkReady(r.state, 20_000, false, at([]));
    expect(r.state.basicSince).toBeNull();
    r = checkReady(r.state, 25_000, true, at([null]));
    r = checkReady(r.state, 25_000 + SETTLE_LIMIT_MS - 1, true, at([null]));
    expect(r.verdict).toBe("wait");
  });
  it("the hard limit: a page that never becomes ready starts the tour HARD_LIMIT_MS after it began to wait", () => {
    let r = checkReady(startReady(0), HARD_LIMIT_MS - 1, false, at([]));
    expect(r.verdict).toBe("wait");
    r = checkReady(r.state, HARD_LIMIT_MS, false, at([]));
    expect(r.verdict).toBe("hard-limit");
  });
  it("the limits, as justified in tour-ready.ts: 30 s to settle, 5 min in all, polled every 250 ms", () => {
    expect([SETTLE_LIMIT_MS, HARD_LIMIT_MS, READY_POLL_MS]).toEqual([30_000, 300_000, 250]);
  });
});

// mountTour as main.ts wires it, with fakes: the engine's `busy` is the tour's.
describe("a tour never holds the page for ever (mountTour, fake timers)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function page(o: { bridgeReady: () => boolean; locate: (t: Target) => Point | null }) {
    const entries: EvidenceEntry[] = [];
    const recordListeners = new Set<(e: EvidenceEntry) => void>();
    const append = (d: Record<string, unknown>) => {
      const e = { seq: entries.length + 1, at: Date.now(), rung: "a2p3", ...d } as unknown as EvidenceEntry;
      entries.push(e);
      for (const l of [...recordListeners]) l(e);
      return e;
    };
    append({ kind: "rung", enteredRung: "a2p3" });
    const streamListeners = new Set<(e: StreamEvent) => void>();
    const debug: Record<string, unknown> = {};
    const ctx = { sim: wildfireAdapter, debug, host: { subscribe: (l: (e: StreamEvent) => void) => (streamListeners.add(l), () => streamListeners.delete(l)) } };
    const actions = {
      record: { entries: () => entries, subscribe: (l: (e: EvidenceEntry) => void) => (recordListeners.add(l), () => recordListeners.delete(l)) },
      dispatcher: {
        dispatch: (r: { source: string; action: unknown }) => {
          const e = append({ kind: "action-dispatched", source: r.source, action: r.action });
          const out = Promise.resolve({ ok: true as const, seq: e.seq });
          return { accepted: out, completed: out };
        },
        cancelOwner: () => 0,
      },
      hazbotReady: Promise.resolve(true),
      locate: o.locate,
      frameBox: () => FRAME,
    };
    const tour = mountTour(ctx as never, actions as never, { ready: o.bridgeReady }, () => false, () => {}, "?tour=1")!;
    const status = () => (debug.tour as { status(): { state: string; visits: { end: string | null; startSeq: number | null }[]; readiness: { verdict: string }[] } }).status();
    const act = (name: string) => {
      for (const l of [...streamListeners]) l({ name, data: null, at: Date.now() } as StreamEvent);
    };
    return { tour, status, act, entries };
  }
  const tick = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
  };

  it("targets that never settle: the tour starts at the settle limit, plays to its end, and busy is released", async () => {
    const p = page({ bridgeReady: () => true, locate: () => null });
    await tick(0);
    expect(p.status().state).toBe("waiting");
    expect(p.tour.busy()).toBe(true);
    await tick(SETTLE_LIMIT_MS - READY_POLL_MS);
    expect(p.status().state).toBe("waiting");
    await tick(2 * READY_POLL_MS);
    expect(p.status().readiness).toEqual([{ script: "tour-a2p3", verdict: "settle-limit", waitedMs: expect.any(Number) }]);
    expect(p.status().visits[0]!.startSeq).not.toBeNull();
    await tick(60_000);
    expect(p.status().visits[0]!.end).toBe("finished");
    expect(p.tour.busy()).toBe(false);
  });

  it("a simulation that never becomes ready: the tour starts at the hard limit, plays, and busy is released", async () => {
    const p = page({ bridgeReady: () => false, locate: () => null });
    await tick(HARD_LIMIT_MS - READY_POLL_MS);
    expect(p.status().state).toBe("waiting");
    expect(p.tour.busy()).toBe(true);
    await tick(2 * READY_POLL_MS);
    expect(p.status().readiness.map((r) => r.verdict)).toEqual(["hard-limit"]);
    await tick(60_000);
    expect(p.status().visits[0]!.end).toBe("finished");
    expect(p.tour.busy()).toBe(false);
  });

  it("targets in the frame and still: the tour starts on the second agreeing check", async () => {
    const p = page({ bridgeReady: () => true, locate: () => ({ x: 600, y: 300 }) });
    await tick(0);
    await tick(READY_POLL_MS);
    expect(p.status().readiness.map((r) => r.verdict)).toEqual(["settled"]);
    expect(p.status().state).toBe("playing");
  });

  it("a check that throws does not leave the tour waiting: it starts at once (verdict error), plays, and busy is released", async () => {
    const p = page({ bridgeReady: () => { throw new Error("bridge broke"); }, locate: () => null });
    await tick(0);
    expect(p.status().readiness.map((r) => r.verdict)).toEqual(["error"]);
    await tick(60_000);
    expect(p.status().visits[0]!.end).toBe("finished");
    expect(p.tour.busy()).toBe(false);
  });

  it("a tour that never starts (the student acts while it waits): it ends stopped, unplayed, and busy is released at once", async () => {
    const p = page({ bridgeReady: () => true, locate: () => null });
    await tick(5_000);
    expect(p.tour.busy()).toBe(true);
    p.act("SparkButtonClicked");
    await tick(0);
    expect(p.status().visits[0]).toMatchObject({ end: "stopped", startSeq: null });
    expect(p.tour.busy()).toBe(false);
    // The wait then reaches its limit; nothing plays.
    const n = p.entries.length;
    await tick(SETTLE_LIMIT_MS + 60_000);
    expect(p.entries.length).toBe(n);
    expect(p.tour.busy()).toBe(false);
  });
});

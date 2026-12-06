// @vitest-environment jsdom
// Plan 018, unit F2: the facts mount's live reads (tiers=1 beside facts=1). A
// fake LARA host delivers the simulation's stream as main.ts wires it (the
// record hears each event first), a fake "simulation" holds the datasets as
// plain hourly series, a fake whole read and a fake incremental read copy from
// it, and the timer is driven by hand. Asserted:
//  - without tiers=1 (facts=1 alone) nothing of it exists: no timer, no
//    incremental read, no pause or cut entry, at a pause or a cut;
//  - with it: the incremental read runs only while a run is open; a cut writes
//    the kept series (`readAt: "cut"`) tied to the entry that cut the run, even
//    though the simulation has already emptied its series; a pause writes the
//    whole read (`readAt: "pause"`), not again at a pause that adds no hour;
//  - the amendment's item 5: a run left to end by itself has its kept series
//    equal to the time-course entry's series exactly;
//  - a cut with nothing kept writes nothing and says why; tiers=1 alone (no
//    facts=1) creates nothing.
import type { StreamEvent } from "@hazbot/contracts";
import type { FloodTimeCourseRead, FloodTimeCourseSinceRead } from "@hazbot/sim-host/sims/flooding-model";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { deriveSeenEnough } from "../claims/seen-enough-moments";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { curveArea, HEAVY_LONG } from "../sims/flooding-model/seen-enough.testkit";
import { createSurface } from "../surface";
import { LIVE_READ_INTERVAL_MS, mountFloodFacts } from "./flood-facts";

const PAGE = "a2p1";
const ON = "?sim=flooding-model&page=a2p1&facts=1&tiers=1";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };
const outcome = (hours: number) => ({ outcome: { timeInDays: hours / 24, timeInHours: hours, floodAreaAcres: 1 } });

// The simulation's datasets, as values (unrounded, as the reader copies them).
function fakeSim() {
  const sim = { area: [] as number[], gauges: [[], [], []] as number[][], reads: 0, sinceReads: 0 };
  const value = (h: number) => curveArea(HEAVY_LONG, h) + 0.0004;
  return {
    sim,
    advanceTo(hour: number) {
      for (let h = sim.area.length; h <= hour; h++) {
        sim.area.push(value(h));
        sim.gauges.forEach((g, k) => g.push(5 + k + value(h) / 700));
      }
    },
    clear() {
      sim.area = [];
      sim.gauges = [[], [], []];
    },
    read: (n: number): FloodTimeCourseRead => {
      sim.reads++;
      if (sim.area.length !== n) return { ok: false, reason: "wrong-length", detail: `area has ${sim.area.length} points, expected ${n}` };
      return { ok: true, points: n, holes: 0, nonFinite: 0, area: [...sim.area], gauges: sim.gauges.map((g) => [...g]) };
    },
    readSince: (from: number): FloodTimeCourseSinceRead => {
      sim.sinceReads++;
      const n = sim.area.length;
      if (n <= from) return { ok: true, from, points: from, holes: 0, nonFinite: 0, area: [], gauges: [[], [], []] };
      return { ok: true, from, points: n, holes: 0, nonFinite: 0, area: sim.area.slice(from), gauges: sim.gauges.map((g) => g.slice(from)) };
    },
  };
}

function fakeHost() {
  const listeners: ((e: StreamEvent) => void)[] = [];
  return {
    subscribe(l: (e: StreamEvent) => void) {
      listeners.push(l);
      return () => void listeners.splice(listeners.indexOf(l), 1);
    },
    emit(e: StreamEvent) {
      for (const l of [...listeners]) l(e);
    },
  };
}

// A hand-driven timer: `tick()` calls every running interval's function.
function fakeTimer() {
  const running = new Set<() => void>();
  let started = 0;
  return {
    every: (fn: () => void, ms: number) => {
      expect(ms).toBe(LIVE_READ_INTERVAL_MS);
      started++;
      running.add(fn);
      return () => void running.delete(fn);
    },
    tick: () => [...running].forEach((f) => f()),
    get running() {
      return running.size;
    },
    get started() {
      return started;
    },
  };
}

let t = 1_000;
let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

function setup(search = ON) {
  const host = fakeHost();
  const record: EvidenceRecord = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f2-live", runLifecycle: floodRunLifecycle });
  record.setRung(PAGE);
  host.subscribe((e) => void record.appendStreamEvent(e));
  const s = fakeSim();
  const timer = fakeTimer();
  const ctx = { sim: { key: "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never, host: host as never };
  const handle = mountFloodFacts(ctx, record, PAGE, search, s.read, { readSince: s.readSince, every: timer.every });
  // The simulation runs: hours pass, the page's interval fires once per `step` hours.
  const runTo = (hour: number, step = 12) => {
    for (let h = s.sim.area.length; h <= hour; h += step) {
      s.advanceTo(Math.min(h, hour));
      timer.tick();
    }
    s.advanceTo(hour);
  };
  return { host, record, s, timer, handle, runTo };
}
const kinds = (r: EvidenceRecord) => r.entries().map((e) => (e.kind === "student-event" ? e.name : e.kind === "time-course" ? `time-course${e.readAt ? `/${e.readAt}` : ""}` : e.kind));

describe("without tiers=1 nothing of the live reads exists", () => {
  it("facts=1 alone: no timer, no incremental read, nothing written at a pause or a cut (only F7's natural-end entry, as before)", () => {
    const { host, record, s, timer, handle, runTo } = setup("?sim=flooding-model&page=a2p1&facts=1");
    host.emit(ev("SimulationStarted", START));
    runTo(110);
    host.emit(ev("SimulationStopped", outcome(110)));
    host.emit(ev("SimulationStarted", START));
    s.clear();
    host.emit(ev("SimulationEnded", { reason: "SimulationRestarted", ...outcome(120) }));
    host.emit(ev("SimulationRestarted"));
    expect([timer.started, s.sim.sinceReads, s.sim.reads]).toEqual([0, 0, 0]);
    expect(kinds(record).filter((k) => k.startsWith("time-course"))).toEqual([]);
    expect(handle!.liveReadLog()).toEqual([]);
    expect(handle!.liveStatus()).toEqual({ reading: false, reads: 0, refused: 0, keptPoints: 0 });
  });
  it("tiers=1 without facts=1: the mount creates nothing", () => {
    const { handle, timer } = setup("?sim=flooding-model&page=a2p1&tiers=1");
    expect(handle).toBeNull();
    expect(timer.started).toBe(0);
  });
});

describe("with tiers=1 (and facts=1)", () => {
  it("reads only while a run is open; a cut writes the kept series, tied to the entry that cut the run", () => {
    const { host, record, s, timer, handle, runTo } = setup();
    expect(timer.running).toBe(0);
    host.emit(ev("SimulationStarted", START));
    expect(timer.running).toBe(1);
    runTo(120);
    const keptBefore = handle!.liveStatus().keptPoints;
    // The simulation empties its series before the cut's message arrives (M0).
    s.clear();
    host.emit(ev("SimulationEnded", { reason: "SimulationRestarted", ...outcome(121) }));
    host.emit(ev("SimulationRestarted"));
    expect(timer.running).toBe(0);
    expect(kinds(record)).toEqual(["session", "rung", "SimulationStarted", "SimulationEnded", "abandoned", "time-course/cut", "SimulationRestarted"]);
    const cut = record.entries().find((e) => e.kind === "student-event" && e.name === "SimulationEnded")!;
    const tc = record.entries().find((e) => e.kind === "time-course")!;
    expect(tc.kind === "time-course" && [tc.endedSeq, tc.readAt, tc.points]).toEqual([cut.seq, "cut", keptBefore]);
    expect(keptBefore).toBe(121); // hours 0..120, read at the last tick before the cut
    expect(handle!.liveReadLog()).toEqual([{ at: "cut", eventSeq: cut.seq, written: tc.seq, points: 121 }]);
    // The facts read it: hour 120, 1 hour stale against the cut's recorded hour 121, past the peak.
    expect(deriveSeenEnough(record.entries(), PAGE).reads.map((r) => [r.how, r.hour, r.staleHours, r.conditions.includes("A")])).toEqual([["cut", 120, 1, true]]);
  });

  it("a pause writes the whole read (readAt pause); a second pause with no hour added writes nothing", () => {
    const { host, record, s, handle, runTo } = setup();
    host.emit(ev("SimulationStarted", START));
    runTo(101);
    host.emit(ev("SimulationStopped", outcome(101)));
    host.emit(ev("SimulationStarted", START));
    host.emit(ev("SimulationStopped", outcome(101)));
    expect(s.sim.reads).toBe(1);
    const pauses = record.entries().filter((e) => e.kind === "time-course");
    expect(pauses.map((e) => e.kind === "time-course" && [e.readAt, e.points])).toEqual([["pause", 102]]);
    const log = handle!.liveReadLog();
    expect(log.map((l) => ("written" in l ? "written" : "notWritten" in l ? l.notWritten : "?"))).toEqual(["written", "no hour added since the last pause read"]);
  });

  it("the amendment's item 5: a run left to end by itself has its kept series equal to the time-course entry's series exactly", () => {
    const { host, record, handle, runTo } = setup();
    host.emit(ev("SimulationStarted", START));
    runTo(336, 13);
    host.emit(ev("SimulationEnded", { reason: "ByItself", ...outcome(336) }));
    const tc = record.entries().find((e) => e.kind === "time-course")!;
    expect(tc.kind === "time-course" && [tc.readAt, tc.points]).toEqual([undefined, 337]);
    expect(handle!.liveReadLog()).toEqual([{ at: "natural end", eventSeq: tc.kind === "time-course" ? tc.endedSeq : -1, keptPoints: 337, keptEqualsEntry: true }]);
    expect(handle!.liveStatus().reading).toBe(false);
  });

  it("the kept series is forgotten at the next run's start; a cut with nothing kept writes nothing and says why", () => {
    const { host, record, s, handle, runTo } = setup();
    host.emit(ev("SimulationStarted", START));
    runTo(50);
    s.clear();
    host.emit(ev("SimulationEnded", { reason: "SimulationReloaded", ...outcome(50) }));
    host.emit(ev("SimulationReloaded"));
    // Next run: Restart is pressed before the interval ever fires.
    host.emit(ev("SimulationStarted", START));
    expect(handle!.liveStatus().keptPoints).toBe(0);
    host.emit(ev("SimulationEnded", { reason: "SimulationRestarted", ...outcome(0) }));
    const lines = handle!.liveReadLog();
    expect(lines.at(-1)).toMatchObject({ at: "cut", notWritten: "the kept series holds no point" });
    expect(record.entries().filter((e) => e.kind === "time-course").length).toBe(1);
  });
});

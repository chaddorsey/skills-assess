// @vitest-environment jsdom
// Plan 011, unit F7: the facts mount records each run's time course. A fake
// LARA host delivers the simulation's stream as main.ts wires it (the record
// subscribes first, `features/actions.ts`; the facts mount after it), and a
// fake bridge read stands for `readFloodTimeCourse`. Asserted: one entry per
// run, after the run's end entry, only at a natural end; nothing read or written
// with the switch off, on wildfire, at an end by Restart, at a second end, after
// a reload; every guard writes nothing and says why; the read is the bridge's
// flood reader through `reach-in.ts` when no reader is given.
import type { StreamEvent } from "@hazbot/contracts";
import { readFloodTimeCourse, type FloodTimeCourseRead } from "@hazbot/sim-host/sims/flooding-model";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { deriveFloodFacts } from "../sims/flooding-model/facts/fold";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { createSurface } from "../surface";
import { mountFloodFacts, type TimeCourseReader } from "./flood-facts";

const PAGE = "a1p7";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const start = () => ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const naturalEnd = (hours = 3) => ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: hours / 24, timeInHours: hours, floodAreaAcres: 0 } });
const restartEnd = () => ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} });
const restart = () => ev("SimulationRestarted");

const series = (n = 4, k = 1): FloodTimeCourseRead => ({
  ok: true,
  points: n,
  holes: 0,
  nonFinite: 0,
  area: Array.from({ length: n }, (_, h) => h * k * 1.25),
  gauges: [Array.from({ length: n }, (_, h) => 5 + h), Array.from({ length: n }, (_, h) => 9 + h)],
});

// A host as the page wires it: the record hears each event first.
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
    listeners,
  };
}

let t = 1_000;
const newRecord = (store = createMemoryStore([], "flooding-model")): EvidenceRecord => {
  const r = createRecord({ store, now: () => ++t, sessionId: "f7-mount", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});

function setup(opts: { key?: string; search?: string; reader?: TimeCourseReader | "none"; record?: EvidenceRecord } = {}) {
  const host = fakeHost();
  const record = opts.record ?? newRecord();
  host.subscribe((e) => void record.appendStreamEvent(e));
  const calls: number[] = [];
  const reader: TimeCourseReader = opts.reader === "none" || opts.reader === undefined ? (n) => (calls.push(n), series(n)) : (n) => (calls.push(n), (opts.reader as TimeCourseReader)(n));
  const ctx = { sim: { key: opts.key ?? "flooding-model" } as never, surface: createSurface(app), debug: {} as Record<string, unknown> as never, host: host as never };
  const handle = mountFloodFacts(ctx, record, PAGE, opts.search ?? "?sim=flooding-model&page=a1p7&facts=1", reader);
  return { host, record, calls, handle, ctx };
}
const kinds = (r: EvidenceRecord) => r.entries().map((e) => (e.kind === "student-event" ? e.name : e.kind));

describe("the time course at a run's natural end (facts=1, flood)", () => {
  it("one time-course entry right after the run's end entry, tied to it by seq, read with hours + 1 points; the fold has it", () => {
    const { host, record, calls, handle } = setup();
    host.emit(start());
    host.emit(naturalEnd(3));
    expect(calls).toEqual([4]);
    expect(kinds(record)).toEqual(["session", "rung", "SimulationStarted", "SimulationEnded", "time-course"]);
    const [end, tc] = record.entries().slice(-2);
    expect(tc!.kind === "time-course" && tc!.endedSeq).toBe(end!.seq);
    expect(tc!.kind === "time-course" && tc!.actor).toBe("activity");
    expect(handle!.timeCourseLog()).toEqual([{ endedSeq: end!.seq, written: tc!.seq }]);
    const f = deriveFloodFacts(record.entries(), PAGE);
    expect(f.runs).toHaveLength(1);
    expect(f.runs[0]!.outcome.timeCourse).toMatchObject({ inRecord: true, entrySeq: tc!.seq, points: 4, peakAcres: 4, peakHour: 3, hoursFlooded: 3 }); // area 0, 1.25, 2.5, 3.75: the peak 3.75 is 4 whole acres; hours 1-3 are above 1 acre
    // It is not a student event and not a run.
    expect(record.entries().filter((e) => e.kind === "student-event")).toHaveLength(2);
    expect(handle!.facts().runs).toHaveLength(1);
  });

  it("at most once per run: a second natural end (a Start after the end with no Restart), a repeated end message, nothing more", () => {
    const { host, record, calls, handle } = setup();
    host.emit(start());
    const end = naturalEnd(3);
    host.emit(end);
    host.emit(start());
    host.emit(naturalEnd(3));
    // The same message again (a re-delivery): the record appends it again as an event, but no run ends there.
    host.emit(end);
    expect(record.entries().filter((e) => e.kind === "time-course")).toHaveLength(1);
    expect(calls).toEqual([4]);
    expect(handle!.timeCourseLog().map((l) => ("written" in l ? "written" : l.notWritten))).toEqual(["written", "the end closes no completed run", "the end closes no completed run"]);
  });

  it("two runs (Restart between): one entry each, the second compared with the first", () => {
    let k = 1;
    const { host, record } = setup({ reader: (n) => series(n, k) });
    host.emit(start());
    host.emit(naturalEnd(3));
    host.emit(restart());
    k = 2;
    host.emit(start());
    host.emit(naturalEnd(3));
    const tcs = record.entries().filter((e) => e.kind === "time-course");
    expect(tcs).toHaveLength(2);
    const f = deriveFloodFacts(record.entries(), PAGE);
    expect(f.runs.map((r) => (r.outcome.timeCourse.inRecord ? r.outcome.timeCourse.peakAcres : null))).toEqual([4, 8]);
    const second = f.runs[1]!.outcome.timeCourse;
    expect(second.inRecord && second.comparedWithPrevious).toEqual({ run: 1, same: false, differences: [{ quantity: "peak-acres", from: 4, to: 8, direction: "higher" }] });
  });

  it("an end by Restart, a Restart, a pause: nothing read, nothing written", () => {
    const { host, record, calls, handle } = setup();
    host.emit(start());
    host.emit(ev("SimulationStopped", { outcome: {} }));
    host.emit(restartEnd());
    host.emit(restart());
    expect(calls).toEqual([]);
    expect(record.entries().some((e) => e.kind === "time-course")).toBe(false);
    expect(handle!.timeCourseLog()).toEqual([]);
  });

  it("after a reload (a new page on the same stored record), a natural end heard with no run open writes nothing; the earlier entry is not duplicated", () => {
    const store = createMemoryStore([], "flooding-model");
    const first = setup({ record: newRecord(store) });
    first.host.emit(start());
    first.host.emit(naturalEnd(3));
    expect(first.record.entries().filter((e) => e.kind === "time-course")).toHaveLength(1);
    // The page reloads: a new record over the same store, a new mount.
    const again = setup({ record: newRecord(store) });
    again.host.emit(naturalEnd(3));
    expect(again.record.entries().filter((e) => e.kind === "time-course")).toHaveLength(1);
    expect(again.calls).toEqual([]);
    expect(again.handle!.timeCourseLog()).toEqual([{ endedSeq: again.record.entries().at(-1)!.seq, notWritten: "the end closes no completed run" }]);
  });

  it("every guard writes nothing and says why; the fold keeps inRecord: false with its reason", () => {
    const cases: [TimeCourseReader | null, StreamEvent, RegExp][] = [
      [() => ({ ok: false, reason: "no-stores", detail: "stores: unreachable" }), naturalEnd(3), /^no-stores: stores: unreachable$/],
      [() => ({ ok: false, reason: "wrong-length", detail: "area has 0 points, expected 4" }), naturalEnd(3), /^wrong-length/],
      [() => ({ ok: false, reason: "no-area-dataset", detail: "x" }), naturalEnd(3), /^no-area-dataset/],
      [() => ({ ok: false, reason: "hour-mismatch", detail: "x" }), naturalEnd(3), /^hour-mismatch/],
      [() => { throw new Error("boom"); }, naturalEnd(3), /^the read threw: Error: boom$/],
      // A read that does not fit the entry's check (wrong length for the points it claims).
      [() => ({ ok: true, points: 4, holes: 0, nonFinite: 0, area: [1, 2], gauges: [] }), naturalEnd(3), /time-course entry refused: area has 2 values/],
      [() => series(4), ev("SimulationEnded", { reason: "ByItself", outcome: {} }), /^the end message gives no timeInHours$/],
    ];
    for (const [reader, end, why] of cases) {
      const { host, record, handle } = setup({ reader: reader ?? undefined });
      host.emit(start());
      host.emit(end);
      expect(record.entries().some((e) => e.kind === "time-course"), String(why)).toBe(false);
      const log = handle!.timeCourseLog();
      expect(log).toHaveLength(1);
      expect("notWritten" in log[0]! ? log[0].notWritten : "", String(why)).toMatch(why);
      const tc = deriveFloodFacts(record.entries(), PAGE).runs[0]!.outcome.timeCourse;
      expect(tc.inRecord).toBe(false);
    }
  });

  it("with no frame and no reader given, nothing is read and nothing written", () => {
    const host = fakeHost();
    const record = newRecord();
    host.subscribe((e) => void record.appendStreamEvent(e));
    const ctx = { sim: { key: "flooding-model" } as never, debug: {} as never, host: host as never };
    const handle = mountFloodFacts(ctx, record, PAGE, "?facts=1")!;
    host.emit(start());
    host.emit(naturalEnd(3));
    expect(record.entries().some((e) => e.kind === "time-course")).toBe(false);
    expect(handle.timeCourseLog()).toEqual([{ endedSeq: 4, notWritten: "no bridge read on this page" }]);
  });

  it("with a frame and no reader given, the read is the bridge's flood reader through reach-in (a same-origin frame with the datasets)", () => {
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    const w = iframe.contentWindow as unknown as Record<string, unknown>;
    const pts = (f: (h: number) => number) => Array.from({ length: 4 }, (_, h) => ({ x: h / 24, y: f(h) }));
    w.stores = { floodAreaDataset: { points: pts((h) => h * 10) }, gaugeReadingDataset: { points: [pts(() => 5), pts(() => 6), pts(() => 9)] } };
    const host = fakeHost();
    const record = newRecord();
    host.subscribe((e) => void record.appendStreamEvent(e));
    const ctx = { sim: { key: "flooding-model" } as never, debug: {} as never, host: host as never, frame: iframe };
    mountFloodFacts(ctx, record, PAGE, "?facts=1");
    host.emit(start());
    host.emit(naturalEnd(3));
    const tc = record.entries().find((e) => e.kind === "time-course");
    expect(tc && tc.kind === "time-course" ? [tc.area, tc.gauges] : null).toEqual([[0, 10, 20, 30], [[5, 5, 5, 5], [6, 6, 6, 6], [9, 9, 9, 9]]]);
    // The datasets are untouched.
    expect((w.stores as any).floodAreaDataset.points).toHaveLength(4);
    expect(typeof readFloodTimeCourse).toBe("function");
  });
});

describe("the switch off, and other simulations", () => {
  const OFF = ["", "?sim=flooding-model&page=a1p7", "?sim=flooding-model&page=a1p7&facts=0", "?sim=flooding-model&page=a1p7&statements=1", "?sim=flooding-model&page=a1p7&Facts=1"];

  it("switch off: no host subscription, no read, no entry, even at a natural end", () => {
    for (const url of OFF) {
      const { host, record, calls, handle } = setup({ search: url });
      expect(handle, url).toBeNull();
      expect(host.listeners, url).toHaveLength(1); // the record's own
      host.emit(start());
      host.emit(naturalEnd(3));
      expect(calls, url).toEqual([]);
      expect(kinds(record), url).toEqual(["session", "rung", "SimulationStarted", "SimulationEnded"]);
    }
  });

  it("on wildfire with facts=1: refused, no subscription, no read, no entry (the wildfire engine never sees one)", () => {
    const { host, record, calls, handle, ctx } = setup({ key: "wildfire-model" });
    expect(handle).toBeNull();
    expect((ctx.debug as Record<string, unknown>).factsRefused).toMatch(/facts=1 is refused/);
    expect(host.listeners).toHaveLength(1);
    host.emit(start());
    host.emit(naturalEnd(3));
    expect(calls).toEqual([]);
    expect(record.entries().some((e) => e.kind === "time-course")).toBe(false);
  });
});

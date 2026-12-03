// Plan 011, unit F7: flood's time-course reader against fake frames shaped as
// unit F6 measured flood's own datasets (docs/completion/011-F6.md: `stores`
// with `floodAreaDataset.points` and `gaugeReadingDataset.points[0..2]`, one
// `{x: hour/24, y}` per hour). The fakes are class instances with getters, as
// the real stores are, frozen so that any write throws, and with methods that
// throw if called: the reader may only copy numbers out.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ReachIn } from "../../bridge/reach-in";
import { readFloodTimeCourse } from "./index";

class Point {
  constructor(private readonly hour: number, private readonly value: number) {}
  get x(): number {
    return this.hour / 24;
  }
  get y(): number {
    return this.value;
  }
}

class Dataset {
  constructor(readonly points: unknown) {
    Object.freeze(this);
  }
  getCurrentPoints(): never {
    throw new Error("the reader called getCurrentPoints()");
  }
  getCurrentPoint(): never {
    throw new Error("the reader called getCurrentPoint()");
  }
  reset(): never {
    throw new Error("the reader called reset()");
  }
}

const series = (values: readonly (number | null)[]): unknown[] => Object.freeze(values.map((v, h) => (v === null ? undefined : new Point(h, v)))) as unknown[];

function stores(area: unknown, gauges: unknown): Record<string, unknown> {
  return Object.freeze({
    floodAreaDataset: new Dataset(area),
    gaugeReadingDataset: new Dataset(gauges),
    simulation: Object.freeze({ timeInHours: 336, restart: () => { throw new Error("the reader called restart()"); } }),
  });
}

function reachWith(globals: Record<string, unknown>): { reach: ReachIn; names: string[] } {
  const names: string[] = [];
  const reach = {
    global: (name: string, missing: string) => {
      names.push(name);
      return globals[name] !== undefined ? { ok: true, value: globals[name] } : { ok: false, reason: missing };
    },
  } as unknown as ReachIn;
  return { reach, names };
}

const ramp = (n: number, f: (h: number) => number): number[] => Array.from({ length: n }, (_, h) => f(h));

describe("readFloodTimeCourse", () => {
  it("copies the area and every gauge series, by hour, as plain numbers; reads only `stores`", () => {
    const area = ramp(5, (h) => h * 1.5);
    const g = [ramp(5, (h) => 5 + h), ramp(5, (h) => 6 + h), ramp(5, (h) => 9.8 + h)];
    const { reach, names } = reachWith({ stores: stores(series(area), Object.freeze(g.map(series))) });
    const r = readFloodTimeCourse(reach, 5);
    expect(r).toEqual({ ok: true, points: 5, holes: 0, nonFinite: 0, area, gauges: g });
    expect(structuredClone(r)).toEqual(r);
    expect(names).toEqual(["stores"]);
  });

  it("reads F6's measured run 1 (docs/completion/011-F6-data/run1-series.json) back exactly", () => {
    const m = JSON.parse(readFileSync(new URL("../../../../../docs/completion/011-F6-data/run1-series.json", import.meta.url), "utf8")) as {
      area: { x: number; y: number }[];
      gauges: { x: number; y: number }[][];
    };
    const plain = (s: { x: number; y: number }[]) => Object.freeze(s.map((p) => Object.freeze({ ...p })));
    const { reach } = reachWith({ stores: stores(plain(m.area), Object.freeze(m.gauges.map(plain))) });
    const r = readFloodTimeCourse(reach, 337);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.points).toBe(337);
    expect(r.holes).toBe(0);
    expect(r.area).toEqual(m.area.map((p) => p.y));
    expect(r.gauges).toEqual(m.gauges.map((s) => s.map((p) => p.y)));
    // F6's numbers: the peak, 1,361.074 acres, at hour 95 (day 3.9583).
    expect(Math.max(...(r.area as number[]))).toBeCloseTo(1361.074, 3);
    expect(r.area.indexOf(Math.max(...(r.area as number[])))).toBe(95);
  });

  it("holes are copied as null and counted; non-finite values are written as null and counted apart", () => {
    const area = series([0, null, 2, 3]);
    const weird = Object.freeze([new Point(0, 1), { x: 1 / 24, y: Number.NaN }, { x: 2 / 24, y: "3" }, new Point(3, Infinity)]);
    const gauges = Object.freeze([series([1, 1, null, null]), weird]);
    const r = readFloodTimeCourse(reachWith({ stores: stores(area, gauges) }).reach, 4);
    expect(r).toEqual({ ok: true, points: 4, holes: 3, nonFinite: 3, area: [0, null, 2, 3], gauges: [[1, 1, null, null], [1, null, null, null]] });
  });

  it("a point whose x is not its hour / 24 refuses the whole read", () => {
    const area = Object.freeze([new Point(0, 0), { x: 5, y: 1 }, new Point(2, 0)]);
    const r = readFloodTimeCourse(reachWith({ stores: stores(area, Object.freeze([series([1, 1, 1])])) }).reach, 3);
    expect(r).toMatchObject({ ok: false, reason: "hour-mismatch" });
  });

  it("refuses, with a reason and no series, when the datasets are missing", () => {
    expect(readFloodTimeCourse(reachWith({}).reach, 337)).toMatchObject({ ok: false, reason: "no-stores" });
    expect(readFloodTimeCourse(reachWith({ stores: { gaugeReadingDataset: new Dataset([]) } }).reach, 337)).toMatchObject({ ok: false, reason: "no-area-dataset" });
    expect(readFloodTimeCourse(reachWith({ stores: { floodAreaDataset: new Dataset(series([1])) } }).reach, 1)).toMatchObject({ ok: false, reason: "no-gauge-dataset" });
    expect(readFloodTimeCourse(reachWith({ stores: stores(series([1]), Object.freeze([5])) }).reach, 1)).toMatchObject({ ok: false, reason: "no-gauge-dataset" });
    const r = readFloodTimeCourse(reachWith({}).reach, 337);
    expect("area" in r).toBe(false);
  });

  it("refuses a series of any other length than expected (after a Restart the datasets are empty)", () => {
    const full = series(ramp(337, () => 0));
    expect(readFloodTimeCourse(reachWith({ stores: stores(Object.freeze([]), Object.freeze([[], [], []])) }).reach, 337)).toMatchObject({ ok: false, reason: "wrong-length" });
    expect(readFloodTimeCourse(reachWith({ stores: stores(series(ramp(122, () => 1)), Object.freeze([series(ramp(122, () => 1))])) }).reach, 337)).toMatchObject({ ok: false, reason: "wrong-length" });
    expect(readFloodTimeCourse(reachWith({ stores: stores(full, Object.freeze([full, series([1])])) }).reach, 337)).toMatchObject({ ok: false, reason: "wrong-length", detail: "gauge 1 has 1 points, expected 337" });
    expect(readFloodTimeCourse(reachWith({ stores: stores(full, Object.freeze([full])) }).reach, 337).ok).toBe(true);
  });

  it("refuses an expected count that is not a whole number from 1", () => {
    for (const n of [0, -1, 1.5, Number.NaN, Infinity]) {
      expect(readFloodTimeCourse(reachWith({ stores: stores(series([1]), Object.freeze([])) }).reach, n)).toMatchObject({ ok: false, reason: "bad-expected-points" });
    }
  });

  it("never throws when reading `stores` throws (a cross-origin or torn-down frame)", () => {
    const hostile = Object.defineProperty({}, "floodAreaDataset", { get: () => { throw new Error("denied"); } });
    expect(readFloodTimeCourse(reachWith({ stores: hostile }).reach, 1)).toMatchObject({ ok: false, reason: "no-stores" });
  });

  it("the module names no frame window or document, and presses nothing", () => {
    const source = readFileSync(new URL("./time-course.ts", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
    expect(source).not.toMatch(/contentWindow|contentDocument|\bwindow\b|\bdocument\b|\.click\(|dispatchEvent|getCurrentPoints\(|postMessage/);
  });
});

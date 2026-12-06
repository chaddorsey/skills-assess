// Plan 018, unit F2: the incremental read (readFloodTimeCourseSince) against
// fake frames shaped as the simulation's datasets (as time-course.test.ts
// builds them: frozen class instances whose methods throw if called). Shown:
// slices appended in order equal the whole read exactly; the slice stops at
// the shortest series; a series shorter than `from` returns nothing new and
// never shortens the caller's copy; the guards are the whole read's.
import { describe, expect, it } from "vitest";
import type { ReachIn } from "../../bridge/reach-in";
import { readFloodTimeCourse, readFloodTimeCourseSince } from "./index";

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
  reset(): never {
    throw new Error("the reader called reset()");
  }
}
const series = (values: readonly (number | null)[]): unknown[] => Object.freeze(values.map((v, h) => (v === null ? undefined : new Point(h, v)))) as unknown[];
const reachOf = (area: unknown[], gauges: unknown[][]): ReachIn =>
  ({
    global: (name: string, missing: string) =>
      name === "stores" ? { ok: true, value: Object.freeze({ floodAreaDataset: new Dataset(area), gaugeReadingDataset: new Dataset(Object.freeze(gauges)) }) } : { ok: false, reason: missing },
  }) as unknown as ReachIn;
const ramp = (n: number, f: (h: number) => number): number[] => Array.from({ length: n }, (_, h) => f(h));

describe("readFloodTimeCourseSince", () => {
  const area = ramp(40, (h) => (h < 10 ? 0 : Math.sin(h / 7) * 100 + h / 3));
  const g = [ramp(40, (h) => 5 + h / 10), ramp(40, (h) => 6 + h / 9), ramp(40, (h) => 9.8 + h / 8)];

  it("slices taken as the series grows, appended in order, equal the whole read at the end exactly", () => {
    const kept = { area: [] as (number | null)[], gauges: [[], [], []] as (number | null)[][], holes: 0, nonFinite: 0 };
    for (const n of [0, 1, 7, 7, 15, 33, 40]) {
      const r = readFloodTimeCourseSince(reachOf(series(area.slice(0, n)), g.map((s) => series(s.slice(0, n)))), kept.area.length);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.from).toBe(kept.area.length);
      kept.area.push(...r.area);
      r.gauges.forEach((s, k) => kept.gauges[k]!.push(...s));
      kept.holes += r.holes;
      kept.nonFinite += r.nonFinite;
      expect(r.points).toBe(kept.area.length);
    }
    const whole = readFloodTimeCourse(reachOf(series(area), g.map(series)), 40);
    expect(whole.ok && { area: whole.area, gauges: whole.gauges, holes: whole.holes, nonFinite: whole.nonFinite }).toEqual(kept);
  });

  it("reads up to the shortest series (a gauge one point behind the area)", () => {
    const r = readFloodTimeCourseSince(reachOf(series(area.slice(0, 12)), [series(g[0]!.slice(0, 12)), series(g[1]!.slice(0, 11)), series(g[2]!.slice(0, 12))]), 4);
    expect(r).toMatchObject({ ok: true, from: 4, points: 11 });
    expect(r.ok && r.area).toEqual(area.slice(4, 11));
    expect(r.ok && r.gauges.map((s) => s.length)).toEqual([7, 7, 7]);
  });

  it("a series shorter than `from` (emptied at a cut) gives nothing new and keeps `points` at `from`", () => {
    expect(readFloodTimeCourseSince(reachOf(series([]), [series([]), series([]), series([])]), 114)).toEqual({ ok: true, from: 114, points: 114, holes: 0, nonFinite: 0, area: [], gauges: [[], [], []] });
  });

  it("holes and non-finite values are copied as null and counted, as the whole read does", () => {
    const withHole = [...area.slice(0, 6)] as (number | null)[];
    withHole[3] = null;
    const nan = [...g[0]!.slice(0, 6)];
    nan[4] = Number.NaN;
    const r = readFloodTimeCourseSince(reachOf(series(withHole), [series(nan), series(g[1]!.slice(0, 6)), series(g[2]!.slice(0, 6))]), 2);
    expect(r).toMatchObject({ ok: true, holes: 1, nonFinite: 1, points: 6 });
    expect(r.ok && r.area[1]).toBeNull();
    expect(r.ok && r.gauges[0]![2]).toBeNull();
  });

  it("refuses as the whole read does: no stores, no datasets, a point off its hour, a bad `from`", () => {
    expect(readFloodTimeCourseSince({ global: (_n: string, missing: string) => ({ ok: false, reason: missing }) } as unknown as ReachIn, 0)).toMatchObject({ ok: false, reason: "no-stores" });
    expect(readFloodTimeCourseSince(reachOf(null as unknown as unknown[], []), 0)).toMatchObject({ ok: false, reason: "no-area-dataset" });
    const shifted = Object.freeze([new Point(0, 1), new Point(2, 1)]) as unknown[];
    expect(readFloodTimeCourseSince(reachOf(shifted, [series([1, 1])]), 0)).toMatchObject({ ok: false, reason: "hour-mismatch" });
    expect(readFloodTimeCourseSince(reachOf(series([1]), [series([1])]), -1)).toMatchObject({ ok: false, reason: "bad-expected-points" });
  });
});

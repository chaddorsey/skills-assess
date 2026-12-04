// Flood's time-course reader (plan 011, unit F7; measured in unit F6,
// docs/completion/011-F6.md): a run's hourly flooded area and the three gauges'
// hourly river depths, read from the simulation's OWN datasets at the moment our
// page handles the simulation's `SimulationEnded` message (reason `ByItself`).
//
// What it reads, in the flood frame (through `ReachIn.global("stores")` only):
//   - `stores.floodAreaDataset.points`: one `{x: hour/24, y: acres}` per
//     simulated hour, written by the simulation on each `hourChange` with the
//     dataset's own factor (acres = floodArea * 0.00024709661477637757);
//   - `stores.gaugeReadingDataset.points[g]`: one `{x: days, y: feet}` per hour
//     for each gauge g (riverDepth * 3.281).
// It reads `points`, never `getCurrentPoints()` (that is cut at the time
// slider). It calls no method of the simulation, presses nothing, opens no tab
// and writes nothing into the frame: it copies numbers out.
//
// Guards (F6, "How F7 should take the read"): the datasets missing; a series
// whose length is not the expected number of points (hours + 1; a Restart
// empties the datasets, so a late read finds 0 or the next run's partial
// series); a point whose hour does not match its place; holes (copied as null
// and counted); non-finite values (written as null and counted apart).
// A guard that fails returns `{ok: false, reason}` and no series: the caller
// then writes nothing (never a made-up series).
//
// Plain data out (numbers, nulls, strings, arrays, plain objects). Importable
// in node.

import type { ReachIn } from "../../bridge/reach-in";

export type FloodTimeCourseRefusal =
  // The frame cannot be read, or has no `stores`.
  | "no-stores"
  // `stores.floodAreaDataset.points` is not there or not a list.
  | "no-area-dataset"
  // `stores.gaugeReadingDataset.points` is not there or not a list of lists.
  | "no-gauge-dataset"
  // The expected number of points is not a whole number from 1.
  | "bad-expected-points"
  // A series' length is not the expected number of points.
  | "wrong-length"
  // A point's `x` is a number that is not its hour / 24.
  | "hour-mismatch";

export type FloodTimeCourseRead =
  | {
      readonly ok: true;
      // The number of points in each series (hours 0..points-1).
      readonly points: number;
      // Points missing (null or undefined) in any series, copied as null.
      readonly holes: number;
      // Points present whose value is not a finite number, written as null.
      readonly nonFinite: number;
      // Acres as the flood area dataset holds them (its factor), unrounded; index = hour.
      readonly area: readonly (number | null)[];
      // Feet, per gauge in the dataset's order, unrounded; index = hour.
      readonly gauges: readonly (readonly (number | null)[])[];
    }
  | { readonly ok: false; readonly reason: FloodTimeCourseRefusal; readonly detail: string };

const isList = (v: unknown): v is ArrayLike<unknown> =>
  v !== null && typeof v === "object" && typeof (v as { length?: unknown }).length === "number" && Number.isInteger((v as { length: number }).length);

const refuse = (reason: FloodTimeCourseRefusal, detail: string): FloodTimeCourseRead => ({ ok: false, reason, detail });

// The tolerance for a point's x against hour / 24 (days): far below one hour.
const HOUR_TOLERANCE_DAYS = 1e-6;

interface Copied {
  readonly values: (number | null)[];
  readonly holes: number;
  readonly nonFinite: number;
  readonly mismatchAt: number | null;
}

function copySeries(points: ArrayLike<unknown>, n: number): Copied {
  const values: (number | null)[] = [];
  let holes = 0;
  let nonFinite = 0;
  let mismatchAt: number | null = null;
  for (let i = 0; i < n; i++) {
    const p = points[i] as { x?: unknown; y?: unknown } | null | undefined;
    if (p === null || p === undefined || typeof p !== "object") {
      holes++;
      values.push(null);
      continue;
    }
    const x = p.x;
    if (typeof x === "number" && Number.isFinite(x) && Math.abs(x - i / 24) > HOUR_TOLERANCE_DAYS && mismatchAt === null) mismatchAt = i;
    const y = p.y;
    if (typeof y === "number" && Number.isFinite(y)) values.push(y);
    else {
      nonFinite++;
      values.push(null);
    }
  }
  return { values, holes, nonFinite, mismatchAt };
}

// Reads the finished run's series. `expectedPoints` is the run's hours + 1
// (the end message's `outcome.timeInHours` + 1: 337 for a 14-day run).
export function readFloodTimeCourse(reach: ReachIn, expectedPoints: number): FloodTimeCourseRead {
  if (!(Number.isInteger(expectedPoints) && expectedPoints >= 1)) return refuse("bad-expected-points", `expected ${String(expectedPoints)} points`);
  const stores = reach.global<any>("stores", "unreachable");
  if (!stores.ok) return refuse("no-stores", `stores: ${stores.reason}`);
  let areaPoints: unknown;
  let gaugePoints: unknown;
  try {
    areaPoints = stores.value?.floodAreaDataset?.points;
    gaugePoints = stores.value?.gaugeReadingDataset?.points;
  } catch {
    return refuse("no-stores", "stores could not be read");
  }
  if (!isList(areaPoints)) return refuse("no-area-dataset", "floodAreaDataset.points is not a list");
  if (!isList(gaugePoints)) return refuse("no-gauge-dataset", "gaugeReadingDataset.points is not a list");
  const gaugeLists: ArrayLike<unknown>[] = [];
  for (let g = 0; g < gaugePoints.length; g++) {
    const list = gaugePoints[g];
    if (!isList(list)) return refuse("no-gauge-dataset", `gaugeReadingDataset.points[${g}] is not a list`);
    gaugeLists.push(list);
  }
  if (areaPoints.length !== expectedPoints) return refuse("wrong-length", `area has ${areaPoints.length} points, expected ${expectedPoints}`);
  for (let g = 0; g < gaugeLists.length; g++) {
    if (gaugeLists[g]!.length !== expectedPoints) return refuse("wrong-length", `gauge ${g} has ${gaugeLists[g]!.length} points, expected ${expectedPoints}`);
  }
  const area = copySeries(areaPoints, expectedPoints);
  const gauges = gaugeLists.map((list) => copySeries(list, expectedPoints));
  const mismatch = [area, ...gauges].find((c) => c.mismatchAt !== null);
  if (mismatch) return refuse("hour-mismatch", `a point's x is not its hour / 24 (at index ${mismatch.mismatchAt})`);
  return {
    ok: true,
    points: expectedPoints,
    holes: area.holes + gauges.reduce((n, c) => n + c.holes, 0),
    nonFinite: area.nonFinite + gauges.reduce((n, c) => n + c.nonFinite, 0),
    area: area.values,
    gauges: gauges.map((c) => c.values),
  };
}

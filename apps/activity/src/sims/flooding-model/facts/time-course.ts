// A run's time-course facts (plan 011, unit F7; decision D6), from the run's
// `time-course` entry (packages/contracts/src/evidence.ts, TimeCourseEntry).
// Pure: the stored series in, plain numbers out. Every number is read from the
// entry's stored values, which are already rounded to
// FLOOD_TIME_COURSE_FORMAT.decimals (3) places.
//
// Definitions (D6):
//  - peak: the highest stored area; its hour is the FIRST hour holding it;
//    `peakAcres` is that area rounded to whole acres (D6's resolution);
//  - flooded: an hour whose stored area is above 1 acre
//    (FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres). `hoursFlooded` counts them
//    (resolution one hour); `daysFlooded` is that count / 24; the first and
//    last such hours are given too (the hours between them need not all be
//    flooded: `hoursFlooded` counts only those that are);
//  - a gauge's peak: the highest stored depth (feet) and its first hour;
//  - a day is an hour / 24, rounded to four decimal places (hour 95 is day
//    3.9583); hours are exact.
//  - between two runs (`compareTimeCourses`): exactly two quantities are
//    compared, the peak in whole acres and the hours flooded; the outcomes are
//    "the same" only when both are equal. Gauge peaks and the peak's hour are
//    not compared.
// No score, level or verdict: an area, a depth, hours, days, counts, seqs.

import {
  FLOOD_TIME_COURSE_FORMAT,
  type FloodGaugePeakFacts,
  type FloodOutcomeComparison,
  type FloodOutcomeDifference,
  type FloodTimeCourseFacts,
  type TimeCourseEntry,
} from "@hazbot/contracts";

export const dayOfHour = (hour: number): number => Math.round((hour / 24) * 10_000) / 10_000;

// The highest stored value and the first index holding it; nulls are skipped.
function peakOf(series: readonly (number | null)[]): { value: number; hour: number } | null {
  let best: { value: number; hour: number } | null = null;
  for (let h = 0; h < series.length; h++) {
    const v = series[h];
    if (v === null || v === undefined) continue;
    if (best === null || v > best.value) best = { value: v, hour: h };
  }
  return best;
}

export function timeCourseFacts(e: TimeCourseEntry): Omit<FloodTimeCourseFacts, "comparedWithPrevious"> {
  const peak = peakOf(e.area);
  const above = FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres;
  const flooded: number[] = [];
  e.area.forEach((v, h) => {
    if (v !== null && v > above) flooded.push(h);
  });
  const first = flooded.length > 0 ? flooded[0]! : null;
  const last = flooded.length > 0 ? flooded[flooded.length - 1]! : null;
  const gauges: FloodGaugePeakFacts[] = e.gauges.map((g, gaugeIndex) => {
    const p = peakOf(g);
    return { gaugeIndex, peakFeet: p?.value ?? null, peakHour: p?.hour ?? null, peakDay: p === null ? null : dayOfHour(p.hour) };
  });
  return {
    inRecord: true,
    entrySeq: e.seq,
    points: e.points,
    holes: e.holes,
    nonFinite: e.nonFinite,
    peakAcres: peak === null ? null : Math.round(peak.value),
    peakHour: peak?.hour ?? null,
    peakDay: peak === null ? null : dayOfHour(peak.hour),
    hoursFlooded: flooded.length,
    daysFlooded: dayOfHour(flooded.length),
    firstFloodedHour: first,
    firstFloodedDay: first === null ? null : dayOfHour(first),
    lastFloodedHour: last,
    lastFloodedDay: last === null ? null : dayOfHour(last),
    gauges,
  };
}

// D6: the later run's outcome against the earlier's. Null when either has no
// peak (a series with no value): nothing is compared then.
export function compareTimeCourses(
  previousRun: number,
  earlier: Pick<FloodTimeCourseFacts, "peakAcres" | "hoursFlooded">,
  later: Pick<FloodTimeCourseFacts, "peakAcres" | "hoursFlooded">,
): FloodOutcomeComparison | null {
  if (earlier.peakAcres === null || later.peakAcres === null) return null;
  const differences: FloodOutcomeDifference[] = [];
  if (later.peakAcres !== earlier.peakAcres) {
    differences.push({ quantity: "peak-acres", from: earlier.peakAcres, to: later.peakAcres, direction: later.peakAcres > earlier.peakAcres ? "higher" : "lower" });
  }
  if (later.hoursFlooded !== earlier.hoursFlooded) {
    differences.push({ quantity: "hours-flooded", from: earlier.hoursFlooded, to: later.hoursFlooded, direction: later.hoursFlooded > earlier.hoursFlooded ? "longer" : "shorter" });
  }
  return { run: previousRun, same: differences.length === 0, differences };
}

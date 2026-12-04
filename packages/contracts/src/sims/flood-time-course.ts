// The time-course entry's format (plan 011, unit F7): the units, factors and
// rounding of the `time-course` evidence entry (evidence.ts, TimeCourseEntry),
// and the size bound a test holds every entry to. Types and const data only.
//
// Sources: unit F6's measurement (docs/completion/011-F6.md, "How it was
// measured" and "How F7 should take the read"): the simulation's flood area
// dataset holds `y = 0.00024709661477637757 * floodArea` (acres; 1/4047), its
// gauge dataset `y = riverDepth * 3.281` (feet), one point per simulated hour.
export const FLOOD_TIME_COURSE_FORMAT = {
  sim: "flooding-model",
  areaUnit: "acres",
  // The flood area dataset's own factor (acres per square metre, 1/4047). The
  // run's end outcome (`SimulationEnded.outcome.floodAreaAcres`) uses
  // 0.000247105 instead; the two differ by about 0.004%. The graph draws the
  // dataset's numbers (F6: max difference 0).
  areaFactor: 0.00024709661477637757,
  gaugeUnit: "feet",
  // Feet per metre, the gauge dataset's own factor.
  gaugeFactor: 3.281,
  // Every value is rounded to this many decimal places before it is stored:
  // 0.001 acre is about 4 square metres and 0.001 ft about 0.3 mm, far below
  // whole acres (D6's resolution) and below anything the graph can show, while
  // it bounds each number to at most four characters after the point.
  decimals: 3,
  // D6: a run's area is "flooded" at an hour when it is above this many acres
  // (the threshold unit S3 used). Applied to the stored (rounded) values.
  floodedAboveAcres: 1,
  // The most bytes one entry may take as JSON (the record's own
  // `JSON.stringify(entry)`), for a 14-day run (337 points) with three gauges.
  // Measured on F6's two real runs: see apps/activity/src/evidence/time-course.test.ts.
  maxEntryBytes: 16_000,
} as const;

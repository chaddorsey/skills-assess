import { FLOOD_TIME_COURSE_FORMAT, TIME_COURSE_READ_POINTS, type EvidenceDraft, type EvidenceEntry, type SimRunLifecycle, type TimeCourseReadPoint } from "@hazbot/contracts";
import { deriveRunCores } from "./runs";

type TimeCourseDraft = Extract<EvidenceDraft, { kind: "time-course" }>;

// The `time-course` entry (plan 011, unit F7; decision D8): its builder and
// its runtime check, modelled on opening.ts and statement.ts. The types in
// packages/contracts/src/evidence.ts (TimeCourseEntry) say what TypeScript
// can; this says the rest, for entries that arrive as data (a record file
// being read, parseJsonl) and a draft being appended (createRecord).
//
// What it requires:
//  - exactly the keys of TimeCourseEntry, in any order (the record writes them
//    in the fixed order of `orderedTimeCourse`), so no score, verdict, student
//    text or other field can ride along;
//  - `sim` "flooding-model", `actor` "activity", `endedSeq` a seq;
//  - `points` a whole number from 1; `holes` and `nonFinite` whole numbers
//    from 0;
//  - the units, factors and rounding of FLOOD_TIME_COURSE_FORMAT exactly;
//  - `area` and each of `gauges` a list of `points` values, each null or a
//    finite number already rounded to `decimals` places; the nulls in all the
//    series together number exactly `holes + nonFinite`;
//  - the entry as JSON no longer than FLOOD_TIME_COURSE_FORMAT.maxEntryBytes.
// And, against the record before it (`timeCourseLinkProblem`): `endedSeq` is an
// earlier `student-event` named SimulationEnded with reason ByItself, and no
// earlier `time-course` entry names the same `endedSeq` (at most one per run).
// Only `time-course` entries are looked at; every other kind passes untouched.
//
// Plan 018, unit F2: an optional last key `readAt` ("pause" or "cut") marks a
// series that is not a finished run's (evidence.ts). With it, `endedSeq` must
// name, for "pause", an earlier `SimulationStopped` student-event, and for
// "cut", an earlier student-event that resets the simulation (SimulationEnded
// with a reason other than ByItself, SimulationRestarted, SimulationReloaded,
// TopBarReloadButtonClicked); still at most one time-course entry per such
// entry. Without it, every rule above is exactly as before.

const KEYS = ["kind", "sim", "actor", "endedSeq", "points", "holes", "nonFinite", "areaUnit", "areaFactor", "gaugeUnit", "gaugeFactor", "decimals", "area", "gauges"] as const;
const OPTIONAL = ["readAt"];
const STAMPS = ["seq", "at", "rung"];
const CUT_EVENTS: ReadonlySet<string> = new Set(["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]);

const isRecord = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === "object" && !Array.isArray(x);
const isSeq = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 1;
const isCount = (x: unknown): boolean => Number.isInteger(x) && (x as number) >= 0;

const SCALE = 10 ** FLOOD_TIME_COURSE_FORMAT.decimals;
// Rounded to the format's decimals; -0 is written as 0.
export const roundValue = (v: number): number => {
  const r = Math.round(v * SCALE) / SCALE;
  return r === 0 ? 0 : r;
};

// Why a series is not a list of `points` stored values; null when it is.
function seriesProblem(name: string, s: unknown, points: number): string | null {
  if (!Array.isArray(s)) return `${name} is not a list`;
  if (s.length !== points) return `${name} has ${s.length} values, not points (${points})`;
  for (let i = 0; i < s.length; i++) {
    const v: unknown = s[i];
    if (v === null) continue;
    if (typeof v !== "number" || !Number.isFinite(v)) return `${name}[${i}] is neither null nor a finite number`;
    if (roundValue(v) !== v) return `${name}[${i}] is not rounded to ${FLOOD_TIME_COURSE_FORMAT.decimals} decimals`;
  }
  return null;
}

// Why `x` (an entry, or a draft without seq/at/rung) is not a well-formed
// `time-course` entry; null when it is, or when it is not one at all.
export function timeCourseProblem(x: unknown): string | null {
  if (!isRecord(x) || x.kind !== "time-course") return null;
  const extra = Object.keys(x).find((k) => !(KEYS as readonly string[]).includes(k) && !STAMPS.includes(k) && !OPTIONAL.includes(k));
  if (extra !== undefined) return `field "${extra}" is not part of a time-course entry`;
  const missing = KEYS.find((k) => !(k in x));
  if (missing !== undefined) return `field "${missing}" is missing`;
  const f = FLOOD_TIME_COURSE_FORMAT;
  if (x.sim !== f.sim) return `sim is not ${f.sim}`;
  if (x.actor !== "activity") return 'actor is not "activity"';
  if (!isSeq(x.endedSeq)) return "endedSeq is not a seq";
  if (!isSeq(x.points)) return "points is not a whole number from 1";
  if (!isCount(x.holes)) return "holes is not a whole number from 0";
  if (!isCount(x.nonFinite)) return "nonFinite is not a whole number from 0";
  if (x.areaUnit !== f.areaUnit || x.areaFactor !== f.areaFactor) return `the area is not in ${f.areaUnit} with the dataset's factor ${f.areaFactor}`;
  if (x.gaugeUnit !== f.gaugeUnit || x.gaugeFactor !== f.gaugeFactor) return `the gauges are not in ${f.gaugeUnit} with the factor ${f.gaugeFactor}`;
  if (x.decimals !== f.decimals) return `decimals is not ${f.decimals}`;
  if ("readAt" in x && !(TIME_COURSE_READ_POINTS as readonly unknown[]).includes(x.readAt)) return `readAt is not one of ${TIME_COURSE_READ_POINTS.join(", ")}`;
  const points = x.points as number;
  const area = seriesProblem("area", x.area, points);
  if (area !== null) return area;
  if (!Array.isArray(x.gauges)) return "gauges is not a list";
  for (let g = 0; g < x.gauges.length; g++) {
    const p = seriesProblem(`gauges[${g}]`, x.gauges[g], points);
    if (p !== null) return p;
  }
  const nulls = [x.area as unknown[], ...(x.gauges as unknown[][])].reduce((n, s) => n + s.filter((v) => v === null).length, 0);
  if (nulls !== (x.holes as number) + (x.nonFinite as number)) return `the series hold ${nulls} nulls, not holes + nonFinite (${String(x.holes)} + ${String(x.nonFinite)})`;
  const bytes = JSON.stringify(x).length;
  if (bytes > f.maxEntryBytes) return `the entry is ${bytes} bytes as JSON, more than ${f.maxEntryBytes}`;
  return null;
}

// Why a time-course entry cannot follow `earlier` in a record: `endedSeq` must
// be an earlier natural end (SimulationEnded, reason ByItself), and no earlier
// time-course entry may name it. Null when it can (or for another kind).
export function timeCourseLinkProblem(x: unknown, earlier: readonly EvidenceEntry[]): string | null {
  if (!isRecord(x) || x.kind !== "time-course") return null;
  const end = earlier.find((e) => e.seq === x.endedSeq);
  if ("readAt" in x) {
    const name = end?.kind === "student-event" ? end.name : null;
    const why = end?.kind === "student-event" ? (end.data as { reason?: unknown } | null | undefined)?.reason : undefined;
    if (x.readAt === "pause" && name !== "SimulationStopped") return `endedSeq ${String(x.endedSeq)} is not a pause (SimulationStopped) in the record`;
    if (x.readAt === "cut" && !(name !== null && (CUT_EVENTS.has(name) || (name === "SimulationEnded" && why !== "ByItself")))) {
      return `endedSeq ${String(x.endedSeq)} is not a cut (a SimulationEnded with another reason than ByItself, a Restart or a Reload) in the record`;
    }
    if (earlier.some((e) => e.kind === "time-course" && e.endedSeq === x.endedSeq)) return `the entry #${String(x.endedSeq)} already has a time-course entry`;
    return null;
  }
  const reason = end?.kind === "student-event" ? (end.data as { reason?: unknown } | null | undefined)?.reason : undefined;
  if (end === undefined || end.kind !== "student-event" || end.name !== "SimulationEnded" || reason !== "ByItself") {
    return `endedSeq ${String(x.endedSeq)} is not a natural end (SimulationEnded, ByItself) in the record`;
  }
  if (earlier.some((e) => e.kind === "time-course" && e.endedSeq === x.endedSeq)) return `the run ended at #${String(x.endedSeq)} already has a time-course entry`;
  return null;
}

// A checked draft rebuilt in its fixed key order (evidence.ts), so the
// exported bytes do not depend on how the draft was built.
export function orderedTimeCourse(x: TimeCourseDraft): object {
  return {
    kind: x.kind,
    sim: x.sim,
    actor: x.actor,
    endedSeq: x.endedSeq,
    points: x.points,
    holes: x.holes,
    nonFinite: x.nonFinite,
    areaUnit: x.areaUnit,
    areaFactor: x.areaFactor,
    gaugeUnit: x.gaugeUnit,
    gaugeFactor: x.gaugeFactor,
    decimals: x.decimals,
    area: x.area,
    gauges: x.gauges,
    // Plan 018, F2: only when present, last, so a natural end's bytes are as before.
    ...(x.readAt !== undefined ? { readAt: x.readAt } : {}),
  };
}

// What a read of the simulation's datasets gives (the bridge's
// `readFloodTimeCourse` when it succeeds; F6's measured series in tests).
export interface TimeCourseSeries {
  readonly points: number;
  readonly holes: number;
  readonly nonFinite: number;
  readonly area: readonly (number | null)[];
  readonly gauges: readonly (readonly (number | null)[])[];
}

// The draft for the run whose natural end is the entry `endedSeq`: every value
// rounded to the format's decimals, units and factors from the format.
// Plan 018, F2: `readAt` for a series read at a pause or kept until a cut.
export function timeCourseDraft(endedSeq: number, s: TimeCourseSeries, readAt?: TimeCourseReadPoint): TimeCourseDraft {
  const f = FLOOD_TIME_COURSE_FORMAT;
  const round = (v: number | null): number | null => (v === null ? null : roundValue(v));
  return {
    kind: "time-course",
    sim: f.sim,
    actor: "activity",
    endedSeq,
    points: s.points,
    holes: s.holes,
    nonFinite: s.nonFinite,
    areaUnit: f.areaUnit,
    areaFactor: f.areaFactor,
    gaugeUnit: f.gaugeUnit,
    gaugeFactor: f.gaugeFactor,
    decimals: f.decimals,
    area: s.area.map(round),
    gauges: s.gauges.map((g) => g.map(round)),
    ...(readAt !== undefined ? { readAt } : {}),
  };
}

// Whether the run whose natural end is `end` (an entry already in `entries`)
// wants a time-course entry: `end` must close a completed run by the
// simulation's lifecycle (a second end without a Restart, or an end heard after
// a reload, closes none) that has no time-course entry yet. Pure; the page's
// facts mount (features/flood-facts.ts) and the fixtures' record kit use it.
export function timeCourseWanted(
  entries: readonly EvidenceEntry[],
  end: EvidenceEntry,
  lifecycle: SimRunLifecycle,
): { ok: true } | { ok: false; reason: string } {
  if (!deriveRunCores(entries, lifecycle).some((r) => r.core.endedSeq === end.seq)) return { ok: false, reason: "the end closes no completed run" };
  if (entries.some((e) => e.kind === "time-course" && e.endedSeq === end.seq)) return { ok: false, reason: "the run already has a time-course entry" };
  return { ok: true };
}

// The points a run's series holds: the end message's `outcome.timeInHours` + 1
// (336 + 1 for a 14-day run); null when the message does not say.
export function expectedPointsOf(data: unknown): number | null {
  const h = (data as { outcome?: { timeInHours?: unknown } } | null | undefined)?.outcome?.timeInHours;
  return typeof h === "number" && Number.isInteger(h) && h >= 0 ? h + 1 : null;
}

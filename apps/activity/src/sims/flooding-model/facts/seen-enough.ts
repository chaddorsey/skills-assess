// Plan 018, unit F2: flood's live facts, part 1: `deriveLiveReads(entries, page)`
// (the reads, with the conditions each meets; the visits; the runs left open).
// Part 2, the seen-enough moments, is claims/seen-enough-moments.ts
// (`deriveSeenEnough(entries, page)`), because it evaluates the claims' reveal
// conditions (claims/reveal.ts) and only src/claims may import those
// (claims/unchanged.test.ts); the flood snapshot reaches it through
// claims/snapshot-part.ts as it reaches the claims part.
// Design section 4 items 1, 4, 5 (and item 2's moment, without its tier: unit
// F3 builds tiers on these). Pure: the same entries give the same facts; no
// page, no clock. It reads the record and nothing else; nothing reads it to act.
//
// What it reads.
//  - Every `time-course` entry (packages/contracts/src/evidence.ts): a run's
//    whole series at its natural end (plan 011 F7), the series read at a pause
//    (`readAt: "pause"`) and the series kept until a cut (`readAt: "cut"`),
//    both written by the page only with `tiers=1` (features/flood-facts.ts).
//    The cut's recorded outcome is never mixed into the series (the plan's
//    "Amendment 2026-12-05 (M0 and F2)", item 6): only its hour is read, for
//    `staleHours`.
//  - Each run's set-up (its SimulationStarted) for the claims' reveal
//    conditions and for the hour the rain stops (FLOOD_STORM_LENGTHS); for a
//    series read at the natural end, the set-up with the end's levees (as the
//    facts fold, decision D3); at a pause or a cut, the set-up alone.
//  - Runs and visits with the facts' rule (design section 4 item 6): one run
//    tracker per page, carried across a leave and a return, fed with that
//    page's student-events (as deriveFloodFacts filters by rung); a visit is
//    from a `rung` entry to the next one.
//
// The conditions (D13, unit F1's `seenEnough`). A series meets a condition when
// at SOME hour h up to its last hour L the condition holds of the series up to h
// (the student watched every hour up to L; a condition that held at hour 120 of
// a run cut at hour 200 was seen). Each is judged at h with v the highest area
// up to h and p the first hour holding it, "flooded" meaning above
// FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres (1 acre), and the rain's stop hour
// from the run's storm length (unknown: no stop hour):
//  - A, past the flood's peak: v is flooded, p < h, the area at h is below v,
//    and h is at or after the rain's stop hour when that is known (B1's rule
//    for a peak not yet bracketed). Never from elapsed time alone: with no
//    decline after a flooded peak, a series is not past it. One exception, for
//    a natural end only: when the WHOLE series never floods, A holds from the
//    rain's stop hour (or from L, if the stop is not known), as B1 ruled from a
//    run's whole curve; a paused or cut series cannot show that the flood will
//    not come, and a kept series may only under-claim (the plan's amendment of
//    2026-12-05 (M0 and F2), item 4).
//  - B, past the peak and still flooded: A at h, and the area at h is flooded.
//  - C, flooded after the rain stopped: the stop hour is known, h is at or
//    after it, and the area at h is flooded.
//  - D, the flood came and went: A at h, v flooded, the area at h not flooded.
//  - E, past the peak with a gauge above its baseline: A at h, and some gauge's
//    depth at h is above its depth at hour 0.
//  - water-table-at-surface (ST-F-034): the area at h is flooded. The time
//    course holds no saturation, so the water table cannot be read from it; the
//    design states the water table reaches the ground's top "no later than the
//    first flooding" (both at hour 39, 3 of 3 runs on a2p6,
//    docs/completion/018-M0.md section 4), so the first flooded hour is read as
//    a sign it has, which can only be late, never early. Flagged for the
//    orchestrator in docs/completion/018-F2.md.
// A read lists the conditions its series meets; a moment carries the FIRST hour
// at which its condition held in the series of the read that made it.
//
// Moments (design 4.1; the plan's F2 rules; built in claims/seen-enough-moments.ts). A run's read that meets a
// condition for the first time for that run adds it to the condition's runs;
// then, for each claim whose `seenEnough` is that condition, the claim's
// reveal conditions (claims/reveal.ts `evaluateReveal`, unchanged) are
// evaluated over the runs that have met the condition so far, on every page;
// if a revealing piece holds this run and the run has no moment for the claim,
// the run gets one, at this read. So: one moment per claim per run, at its
// first meeting; a pair claim only when both runs have met the condition (the
// moment is the later run's, `with` names the other); a claim across time
// periods only when runs in every arm have met it (reveal.ts's own f5 rule).
// A moment's `how` is the read's: "natural end", "pause" or "cut".
//
// No score, level or verdict: seqs, hours, counts, ids and booleans.

import {
  FLOOD_SEEN_ENOUGH_CONDITIONS,
  FLOOD_STORM_LENGTHS,
  FLOOD_TIME_COURSE_FORMAT,
  type AssistanceState,
  type EvidenceEntry,
  type FloodLeftOpenFacts,
  type FloodSeenEnoughHow,
  type FloodSeenEnoughRead,
  type FloodVisitFacts,
  type SeenEnoughCondition,
  type SimRunTracker,
  type StudentEventEntry,
  type TimeCourseEntry,
} from "@hazbot/contracts";
import { upgradeEntry } from "../../../evidence/upgrade";
import { floodRunData } from "../run-data";
import { createFloodRunTracker } from "../run-lifecycle";
import { floodRunSettings } from "./settings";

const FLOODED = FLOOD_TIME_COURSE_FORMAT.floodedAboveAcres;
const DISPLAYS: ReadonlySet<string> = new Set(["SidePanelTabChanged", "MapLayerChanged"]);
const SETTINGS: ReadonlySet<string> = new Set(["RainIntensityUpdated", "StormDurationUpdated", "StartingWaterLevelUpdated", "LeveeAdded", "LeveeRemoved"]);


const stopHourOf = (days: number | null): number | null => (days === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === days)?.rainStopHour ?? null));
const stormWord = (days: number | null): string | null => (days === null ? null : (FLOOD_STORM_LENGTHS.find((l) => l.days === days)?.word ?? null));

// The conditions one series meets (see the header), each with the first hour it
// held, in FLOOD_SEEN_ENOUGH_CONDITIONS order.
export function conditionsOfSeries(
  series: Pick<TimeCourseEntry, "points" | "area" | "gauges">,
  stopHour: number | null,
  how: FloodSeenEnoughHow,
): { readonly condition: SeenEnoughCondition; readonly hour: number }[] {
  const L = series.points - 1;
  const area = series.area;
  const first = new Map<SeenEnoughCondition, number>();
  const note = (c: SeenEnoughCondition, h: number, holds: boolean): void => {
    if (holds && !first.has(c)) first.set(c, h);
  };
  const flooded = (a: number | null | undefined): boolean => a !== null && a !== undefined && a > FLOODED;
  const gaugeUp = (h: number): boolean =>
    series.gauges.some((g) => g[0] !== null && g[0] !== undefined && g[h] !== null && g[h] !== undefined && g[h]! > g[0]!);
  let wholeMax = Number.NEGATIVE_INFINITY;
  for (let h = 0; h <= L; h++) if (area[h] !== null && area[h] !== undefined && area[h]! > wholeMax) wholeMax = area[h]!;
  const neverFloodedWhole = how === "natural end" && wholeMax !== Number.NEGATIVE_INFINITY && wholeMax <= FLOODED;
  let v = Number.NEGATIVE_INFINITY;
  let p = -1;
  for (let h = 0; h <= L; h++) {
    const a = area[h];
    if (a !== null && a !== undefined && a > v) {
      v = a;
      p = h;
    }
    const afterStop = stopHour === null || h >= stopHour;
    const A = neverFloodedWhole ? h >= (stopHour ?? L) : v > FLOODED && p < h && a !== null && a !== undefined && a < v && afterStop;
    note("A", h, A);
    note("B", h, A && flooded(a));
    note("C", h, stopHour !== null && h >= stopHour && flooded(a));
    note("D", h, A && v > FLOODED && a !== null && a !== undefined && a <= FLOODED);
    note("E", h, A && gaugeUp(h));
    note("water-table-at-surface", h, flooded(a));
  }
  return FLOOD_SEEN_ENOUGH_CONDITIONS.filter((c) => first.has(c)).map((c) => ({ condition: c, hour: first.get(c)! }));
}

// One series in the record, with what the moments need: the run's page, its
// number, its start's assistance stamp and its set-up values (claims/runs.ts
// spelling), and the first hour each condition held.
export interface LiveRead extends FloodSeenEnoughRead {
  readonly page: string;
  readonly run: number | null;
  readonly firstHours: readonly number[];
  readonly assistance: AssistanceState;
  readonly supportSeq: number | null;
  readonly values: { readonly "rain-amount": string | null; readonly "storm-length": string | null; readonly "starting-water-level": string | null; readonly "time-period": string | null };
  readonly levees: readonly string[];
}

// Every page's reads (for claims across pages and time periods); the visits
// and runs left open of `page` only.
export interface LiveReads {
  readonly reads: readonly LiveRead[];
  readonly visits: readonly FloodVisitFacts[];
  readonly leftOpen: readonly FloodLeftOpenFacts[];
}

interface RunInfo {
  readonly page: string;
  readonly start: StudentEventEntry;
  run: number | null;
  end: StudentEventEntry | null;
  running: boolean;
}

interface OpenVisit {
  readonly page: string;
  readonly enteredSeq: number;
  runsStarted: number;
  displayOpened: boolean;
  settingTouched: boolean;
}

const outcomeHour = (e: EvidenceEntry | undefined): number | null => {
  if (e === undefined || e.kind !== "student-event") return null;
  const h = (e.data as { outcome?: { timeInHours?: unknown } } | null | undefined)?.outcome?.timeInHours;
  return typeof h === "number" && Number.isInteger(h) && h >= 0 ? h : null;
};


export function deriveLiveReads(entries0: readonly EvidenceEntry[], page: string): LiveReads {
  const entries = entries0.map(upgradeEntry);
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const trackers = new Map<string, SimRunTracker>();
  const trackerOf = (p: string): SimRunTracker => {
    let t = trackers.get(p);
    if (t === undefined) trackers.set(p, (t = createFloodRunTracker()));
    return t;
  };
  const completed = new Map<string, number>();
  const runs = new Map<number, RunInfo>();
  const atEnd = new Map<number, number>();
  const atPause = new Map<number, number>();
  const atCut = new Map<number, number>();
  const reads: (Omit<LiveRead, "run"> & { readonly info: RunInfo })[] = [];
  const visits: FloodVisitFacts[] = [];
  const leftOpen: FloodLeftOpenFacts[] = [];
  let visit: OpenVisit | null = null;
  // Plan 018, GF1: per page, the run a load abandoned while it was open, until the next `rung` closes the visit.
  const openAtLoad = new Map<string, number>();

  const metBy = (startedSeq: number, beforeSeq: number): SeenEnoughCondition[] => {
    const s = new Set(reads.filter((r) => r.startedSeq === startedSeq && r.courseSeq < beforeSeq).flatMap((r) => r.conditions));
    return FLOOD_SEEN_ENOUGH_CONDITIONS.filter((c) => s.has(c));
  };
  const closeVisit = (leftSeq: number | null): void => {
    if (visit === null) return;
    visits.push({ enteredSeq: visit.enteredSeq, leftSeq, runsStarted: visit.runsStarted, displayOpened: visit.displayOpened, settingTouched: visit.settingTouched });
    const open = trackers.get(visit.page)?.openSeq ?? openAtLoad.get(visit.page) ?? null;
    if (leftSeq !== null && open !== null && visit.page === page) {
      leftOpen.push({ leftSeq, startedSeq: open, paused: runs.get(open)?.running === false, conditionsMet: metBy(open, leftSeq) });
    }
  };

  for (const e of entries) {
    if (e.kind === "rung") {
      closeVisit(e.seq);
      openAtLoad.clear();
      // Only this page's visits are kept; a visit to another page closes this one.
      visit = e.enteredRung === page ? { page, enteredSeq: e.seq, runsStarted: 0, displayOpened: false, settingTouched: false } : null;
      continue;
    }
    // Plan 018, X1 Defect 1: a load of the page reaches every page's lifecycle (run-lifecycle.ts). Plan 018, GF1: a
    // run left open at the load is abandoned there; the visit the load ends (closed at the next `rung`) still left
    // it open (`openAtLoad`).
    if (e.kind === "session") {
      for (const [p, t] of trackers) {
        const x = t.observeSession?.(e.seq);
        if (x?.kind === "abandoned") openAtLoad.set(p, x.startedSeq);
      }
    }
    if (e.kind === "student-event" && e.rung !== null) {
      const p = e.rung;
      const tracker = trackerOf(p);
      const t = tracker.observe(e.name, e.data, e.seq);
      if (t.kind === "started") {
        runs.set(t.startedSeq, { page: p, start: e, run: null, end: null, running: true });
        if (visit !== null && visit.page === p) visit.runsStarted++;
      } else if (t.kind === "completed") {
        const n = (completed.get(p) ?? 0) + 1;
        completed.set(p, n);
        const r = runs.get(t.startedSeq);
        if (r) {
          r.run = n;
          r.end = e;
        }
        atEnd.set(e.seq, t.startedSeq);
      } else if (t.kind === "abandoned") {
        atCut.set(e.seq, t.startedSeq);
      } else if (tracker.openSeq !== null) {
        const r = runs.get(tracker.openSeq);
        if (e.name === "SimulationStopped") {
          atPause.set(e.seq, tracker.openSeq);
          if (r) r.running = false;
        } else if (e.name === "SimulationStarted" && r) r.running = true;
      }
      if (visit !== null && visit.page === p && e.actor === "student") {
        if (DISPLAYS.has(e.name)) visit.displayOpened = true;
        if (SETTINGS.has(e.name)) visit.settingTouched = true;
      }
      continue;
    }
    // Plan 016, unit L4: flood's series only (a Lab read is `sim: "lab"`).
    if (e.kind === "time-course" && e.sim !== "lab") {
      const how: FloodSeenEnoughHow = e.readAt === undefined ? "natural end" : e.readAt;
      const startedSeq = (how === "natural end" ? atEnd : how === "pause" ? atPause : atCut).get(e.endedSeq);
      const info = startedSeq === undefined ? undefined : runs.get(startedSeq);
      if (startedSeq === undefined || info === undefined) continue;
      const hour = e.points - 1;
      const stop = stopHourOf(floodRunData.readSetup(info.start.data).stormDuration);
      let staleHours: number | null = null;
      if (how === "cut") {
        const cutHour = outcomeHour(bySeq.get(e.endedSeq));
        staleHours = cutHour !== null && cutHour >= hour ? cutHour - hour : null;
      }
      const met = conditionsOfSeries(e, stop, how);
      // The run's set-up as claims/runs.ts spells it; with the end's levees only at the natural end.
      const st = floodRunSettings(floodRunData.readSetup(info.start.data), how === "natural end" && info.end !== null ? floodRunData.readOutcome(info.end.data) : null);
      reads.push({
        page: info.page,
        seq: e.endedSeq,
        courseSeq: e.seq,
        startedSeq,
        how,
        hour,
        staleHours,
        conditions: met.map((m) => m.condition),
        firstHours: met.map((m) => m.hour),
        assistance: info.start.assistance,
        supportSeq: info.start.supportSeq,
        values: {
          "rain-amount": st["rain-amount"],
          "storm-length": stormWord(st["storm-length"]),
          "starting-water-level": st["starting-water-level"],
          "time-period": st["time-period"],
        },
        levees: st.levees.map((l) => JSON.stringify([l.x, l.y])),
        info,
      });
    }
  }
  closeVisit(null);

  // A run's completed-run number may be known only after the read (a pause
  // before its natural end): every read takes the run's number as the record has it.
  return { reads: reads.map(({ info, ...r }) => ({ ...r, run: info.run })), visits, leftOpen };
}

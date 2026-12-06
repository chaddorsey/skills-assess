// Plan 018, unit F2: flood's live facts (design section 4, items 1, 4, 5, and
// item 2's moment without its tier), as plain data. Built by
// apps/activity/src/sims/flooding-model/facts/seen-enough.ts
// (`deriveSeenEnough`) from the record alone; carried in the flood snapshot
// only under the option `tiers: true` (FloodSnapshot.seenEnough).
//
// No field is a score, a level or a verdict: seqs, hours, counts, claim ids,
// condition ids, booleans. A moment says only that a run's series, as the
// record holds it, met a claim's seen-enough condition (the conditions are the
// owner's, decision D13; `seenEnough` in the claim map, unit F1).
import type { SeenEnoughCondition } from "../claims/claim-state";

// How the series a moment was judged on was read: at a run's natural end
// (whole), at a pause (whole so far), or kept until a cut (may lag the cut).
export const FLOOD_SEEN_ENOUGH_HOW = ["natural end", "pause", "cut"] as const;
export type FloodSeenEnoughHow = (typeof FLOOD_SEEN_ENOUGH_HOW)[number];

// One series in the record (a `time-course` entry) of a run on the page, with
// the conditions it meets.
export interface FloodSeenEnoughRead {
  // The student-event the series belongs to: the natural end, the pause, or
  // the entry that cut the run.
  readonly seq: number;
  // The `time-course` entry.
  readonly courseSeq: number;
  // The `student-event` that opened the run.
  readonly startedSeq: number;
  readonly how: FloodSeenEnoughHow;
  // The series' last simulated hour (its points - 1).
  readonly hour: number;
  // For a cut only: the cut's recorded hour (its outcome's timeInHours) minus
  // `hour`, the hours of the run the kept series does not hold. Null for a
  // natural end or a pause, when the cut records no hour, and when the cut's
  // hour is BEFORE the series' last hour (a scrub during a pause moves the
  // recorded hour back: docs/completion/018-M0.md, section 1).
  readonly staleHours: number | null;
  // The conditions this series meets at some hour up to `hour`, in
  // FLOOD_SEEN_ENOUGH_CONDITIONS order.
  readonly conditions: readonly SeenEnoughCondition[];
}

// The first time a claim's condition was met by a run (with, for a claim that
// compares runs, the other run(s) that met it before), at the read that met it.
export interface FloodSeenEnoughMoment {
  readonly claim: string;
  readonly condition: SeenEnoughCondition;
  readonly startedSeq: number;
  // The run's number among the page's completed runs (as the card numbers
  // them), or null for a run that was cut or is still open.
  readonly run: number | null;
  // The read that made the moment (FloodSeenEnoughRead's `seq`, `courseSeq`).
  readonly seq: number;
  readonly courseSeq: number;
  // The first simulated hour at which the condition held in that read's series.
  readonly hour: number;
  readonly how: FloodSeenEnoughHow;
  readonly staleHours: number | null;
  // The start seqs of the other runs in the revealing pieces this run joined
  // at this read (a pair's other run), ascending; empty for a one-run claim.
  // For a claim across time periods, each run is its own piece: empty.
  readonly with: readonly number[];
}

// Design section 4 item 4: one visit to the page (from its `rung` entry to the
// next `rung` entry).
export interface FloodVisitFacts {
  readonly enteredSeq: number;
  // The next page's `rung` entry; null while the visit lasts.
  readonly leftSeq: number | null;
  // Runs opened during the visit (the flood lifecycle's `started`).
  readonly runsStarted: number;
  // A student's SidePanelTabChanged or MapLayerChanged during the visit.
  readonly displayOpened: boolean;
  // A student's RainIntensityUpdated, StormDurationUpdated,
  // StartingWaterLevelUpdated, LeveeAdded or LeveeRemoved during the visit.
  readonly settingTouched: boolean;
}

// Design section 4 item 5: the page was left with a run open (running or
// paused), by the facts' rule (a run stays open across a leave and return).
export interface FloodLeftOpenFacts {
  readonly leftSeq: number;
  readonly startedSeq: number;
  // The run was paused (its last SimulationStopped after its last
  // SimulationStarted) when the page was left.
  readonly paused: boolean;
  // The conditions the run's series met at any read before the leave.
  readonly conditionsMet: readonly SeenEnoughCondition[];
}

export interface FloodSeenEnough {
  readonly reads: readonly FloodSeenEnoughRead[];
  readonly moments: readonly FloodSeenEnoughMoment[];
  readonly visits: readonly FloodVisitFacts[];
  readonly leftOpen: readonly FloodLeftOpenFacts[];
}

// The conditions in a fixed order (claim-state.ts SeenEnoughCondition).
export const FLOOD_SEEN_ENOUGH_CONDITIONS = ["A", "B", "C", "D", "E", "water-table-at-surface"] as const satisfies readonly SeenEnoughCondition[];

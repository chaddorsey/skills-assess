// The budget (plan KE9; ENGINE_BUDGET in packages/contracts/src/engine.ts):
//  - at most `maxInterventionsPerPageVisit` episodes STARTED per page visit —
//    an episode counts once however many rungs it climbs; a superseding start
//    counts as a new one; a refused start does not count;
//  - at least `minQuietIntervalMs` between the END of one episode and the
//    START of the next (a start that supersedes an open episode is exempt:
//    there was no quiet to protect);
//  - while a run is in progress, no episode starts above rung
//    `maxRungDuringRun`, and none climbs above it.
//
// A page visit begins at each `rung` entry in the record (record.setRung,
// called when a page is mounted — so a reload is a new visit). A run is in
// progress from SimulationStarted until the run tracker of
// apps/activity/src/evidence/runs.ts closes it (SimulationEnded of any
// reason, SimulationRestarted, SimulationReloaded); a paused run is still in
// progress.
import { ENGINE_BUDGET, type LadderRung, type LadderStartRefusal } from "@hazbot/contracts";

export interface BudgetLimits {
  readonly maxInterventionsPerPageVisit: number;
  readonly minQuietIntervalMs: number;
  readonly maxRungDuringRun: LadderRung;
}

export interface BudgetSnapshot {
  readonly started: number;
  readonly remaining: number;
  // `now()` when the last episode of this page visit ended; null if none has.
  readonly lastEndedAt: number | null;
}

export interface Budget {
  // Null when a start at `rung` is allowed now; else why not.
  check(rung: LadderRung, now: number, runInProgress: boolean, superseding: boolean): LadderStartRefusal | null;
  // The highest rung an episode may climb to now.
  cap(runInProgress: boolean): LadderRung;
  started(): void;
  ended(at: number): void;
  newPageVisit(): void;
  snapshot(): BudgetSnapshot;
}

export function createBudget(limits: BudgetLimits = ENGINE_BUDGET): Budget {
  let started = 0;
  let lastEndedAt: number | null = null;
  return {
    check(rung, now, runInProgress, superseding) {
      // In this order: the reason that lasts longest is reported first.
      if (started >= limits.maxInterventionsPerPageVisit) return "budget";
      if (runInProgress && rung > limits.maxRungDuringRun) return "run-in-progress";
      if (!superseding && lastEndedAt !== null && now - lastEndedAt < limits.minQuietIntervalMs) return "quiet-interval";
      return null;
    },
    cap: (runInProgress) => (runInProgress ? limits.maxRungDuringRun : 7),
    started() {
      started++;
    },
    ended(at) {
      lastEndedAt = at;
    },
    newPageVisit() {
      started = 0;
      lastEndedAt = null;
    },
    snapshot: () => ({
      started,
      remaining: Math.max(0, limits.maxInterventionsPerPageVisit - started),
      lastEndedAt,
    }),
  };
}

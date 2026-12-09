import type { EvidenceEntry, EvidenceRef, SimRunCore, SimRunData, SimRunLifecycle, SimRunTracker } from "@hazbot/contracts";

// Runs (plan 004, K5, K6). Two parts:
//  - WILDFIRE's run tracker, `createRunTracker`, which stays here because the
//    engine imports it (engine/facts/index.ts, engine/ladder/index.ts) and
//    K1 lets only import lines change there. Wildfire's adapter wraps it as
//    its `runLifecycle` (sims/wildfire-model/run-lifecycle.ts).
//  - The GENERIC derivation: completed runs from any adapter's lifecycle,
//    each built into a record by that adapter's `runData`. No lifecycle
//    means zero runs. Nothing here knows a simulation's setup or outcome;
//    wildfire's are in sims/wildfire-model/run-data.ts.
//
// Wildfire's tracker, grounded in LOGGED-EVENTS.md:
//  - SimulationStarted opens a run (a repeat while open is a resume after a
//    pause, not a new run).
//  - SimulationEnded{reason:"ByItself"} completes it.
//  - SimulationEnded with any other reason, SimulationRestarted and
//    SimulationReloaded end an OPEN run by abandoning it. After a natural
//    burn-out the run is already closed, so the SimulationEnded{reason:
//    "SimulationRestarted"} logged by a later Restart, and the Restart itself,
//    change nothing.
export type RunTransition =
  | { readonly kind: "none" }
  | { readonly kind: "started"; readonly startedSeq: number }
  | { readonly kind: "completed"; readonly startedSeq: number }
  | { readonly kind: "abandoned"; readonly startedSeq: number };

export interface RunTracker {
  // `seq` is the seq of the entry that carries the event.
  observe(name: string, data: unknown, seq: number): RunTransition;
  readonly openSeq: number | null;
}

export function createRunTracker(): RunTracker {
  let open: number | null = null;
  const abandon = (): RunTransition => {
    if (open === null) return { kind: "none" };
    const startedSeq = open;
    open = null;
    return { kind: "abandoned", startedSeq };
  };
  return {
    get openSeq() {
      return open;
    },
    observe(name, data, seq) {
      switch (name) {
        case "SimulationStarted":
          if (open !== null) return { kind: "none" };
          open = seq;
          return { kind: "started", startedSeq: seq };
        case "SimulationEnded": {
          const reason = (data as { reason?: unknown } | null | undefined)?.reason;
          if (reason === "ByItself") {
            if (open === null) return { kind: "none" };
            const startedSeq = open;
            open = null;
            return { kind: "completed", startedSeq };
          }
          return abandon();
        }
        case "SimulationRestarted":
        case "SimulationReloaded":
          return abandon();
        default:
          return { kind: "none" };
      }
    },
  };
}

type StudentEntry = Extract<EvidenceEntry, { kind: "student-event" }>;

// A tracker that never opens a run: the record's and the derivation's
// behaviour for an adapter with no `runLifecycle` (K7: zero runs, and so no
// `abandoned` entry).
const NO_RUNS: SimRunTracker = {
  observe: () => ({ kind: "none" }),
  openSeq: null,
};

// A fresh tracker from a lifecycle, or the one that never opens a run.
export function trackerOf(lifecycle: SimRunLifecycle | null | undefined): SimRunTracker {
  return lifecycle ? lifecycle.create() : NO_RUNS;
}

// One completed run: its generic core and the entries that opened and closed it.
export interface CompletedRun {
  readonly core: SimRunCore;
  readonly start: StudentEntry;
  readonly end: StudentEntry;
}

// Pure: one per COMPLETED run, in order of completion. `supports` are the
// actions dispatched strictly between the start and end entries.
export function deriveRunCores(
  entries: readonly EvidenceEntry[],
  lifecycle: SimRunLifecycle | null | undefined,
): CompletedRun[] {
  if (!lifecycle) return [];
  const tracker = lifecycle.create();
  const starts = new Map<number, StudentEntry>();
  const runs: CompletedRun[] = [];
  for (const e of entries) {
    // Plan 018, X1 Defect 1: a load of the page (run-lifecycle.ts, flood's `observeSession`).
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") starts.set(t.startedSeq, e);
    else if (t.kind === "completed") {
      const start = starts.get(t.startedSeq);
      if (!start) continue;
      const supports: SimRunCore["supports"][number][] = [];
      for (const x of entries) {
        if (x.kind === "action-dispatched" && x.seq > start.seq && x.seq < e.seq) {
          supports.push({ seq: x.seq, source: x.source, type: x.action.type });
        }
      }
      runs.push({
        core: { run: runs.length + 1, rung: start.rung, startedSeq: start.seq, endedSeq: e.seq, supports },
        start,
        end: e,
      });
    }
  }
  return runs;
}

// Pure: each completed run built into the adapter's own record.
export function deriveRunsWith<Setup, Outcome, Run>(
  entries: readonly EvidenceEntry[],
  lifecycle: SimRunLifecycle | null | undefined,
  runData: SimRunData<Setup, Outcome, Run>,
): Run[] {
  return deriveRunCores(entries, lifecycle).map(({ core, start, end }) =>
    runData.record(core, runData.readSetup(start.data), runData.readOutcome(end.data)),
  );
}

// Plan 020, unit PA4 (the owner's answer of 2026-12-08, "3) number every started"): the number every STARTED run shows
// in the picker and the run labels, by the seq of the entry that opened it: 1, 2, 3 ... in order of starting, over the
// whole record, fed exactly as `deriveRunCores` feeds its tracker. A cut run keeps its own number, so it never shares one
// with the next run to complete. The record's `run` references are NOT renumbered: they stay the completed run's
// ordinal (`deriveRunCores`' `core.run`), which every reader of the record (reporting, the claims, replay, H2) reads.
// Only the words a student sees use this number. With no cut run the two numberings are the same.
export function startedRunNumbers(entries: readonly EvidenceEntry[], lifecycle: SimRunLifecycle | null | undefined): Map<number, number> {
  const out = new Map<number, number>();
  if (!lifecycle) return out;
  const tracker = lifecycle.create();
  for (const e of entries) {
    if (e.kind === "session") tracker.observeSession?.(e.seq);
    if (e.kind !== "student-event") continue;
    const t = tracker.observe(e.name, e.data, e.seq);
    if (t.kind === "started") out.set(t.startedSeq, out.size + 1);
  }
  return out;
}

// Plan 020, unit PA4: the shown number of each completed run, by its record number (`core.run`).
export function shownNumbersOfCompleted(entries: readonly EvidenceEntry[], lifecycle: SimRunLifecycle | null | undefined): Map<number, number> {
  const started = startedRunNumbers(entries, lifecycle);
  return new Map(deriveRunCores(entries, lifecycle).map(({ core }) => [core.run, started.get(core.startedSeq) ?? core.run]));
}

// Plan 020, unit PA4: the shown numbers of the runs an answer cites, in order: a `run` by its completed run's started
// number, a `runPoint` (an unfinished run) by its own started number. Other references show none.
export function shownCitedNumbers(entries: readonly EvidenceEntry[], refs: readonly EvidenceRef[], lifecycle: SimRunLifecycle | null | undefined): number[] {
  const started = startedRunNumbers(entries, lifecycle);
  const completed = shownNumbersOfCompleted(entries, lifecycle);
  return refs.flatMap((r) => {
    if (r.kind === "run") return [completed.get(r.run) ?? r.run];
    if (r.kind === "runPoint") {
      const n = started.get(r.startedSeq);
      return n === undefined ? [] : [n];
    }
    return [];
  });
}

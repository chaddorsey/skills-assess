// Plan 018, D8 (approved; its strict reading, plan 018 "Amendment 2026-12-05 (H1)", `D8-strict`): whether the open run
// is paused now and that pause's read is past the flood's peak (condition A, as T1's `paused-past-peak`). A pause is
// SimulationStopped; a resume is SimulationStarted while the run is open (run-lifecycle.ts). The read is the page's
// series at the pause (`time-course` with `readAt: "pause"`, written with `tiers=1`); with no such read, false.
// Plan 018, unit SC1: moved here unchanged from features/flood-statement.ts (which re-exports it), so the flood
// external (engine/external/flood.ts, which does not import the page's modules) reads a triad's pause the same way.
import type { EvidenceEntry } from "@hazbot/contracts";
import { deriveLiveReads } from "./facts/seen-enough";
import { floodRunLifecycle } from "./run-lifecycle";

export function floodPausedPastPeak(entries: readonly EvidenceEntry[]): boolean {
  const t = floodRunLifecycle.create();
  let lastStop: number | null = null;
  for (const e of entries) {
    if (e.kind === "session") t.observeSession?.(e.seq); // plan 018, X1 Defect 1 (run-lifecycle.ts)
    if (e.kind !== "student-event") continue;
    t.observe(e.name, e.data, e.seq);
    if (t.openSeq === null) lastStop = null;
    else if (e.name === "SimulationStopped") lastStop = e.seq;
    else if (e.name === "SimulationStarted") lastStop = null;
  }
  const open = t.openSeq;
  if (open === null || lastStop === null) return false;
  return deriveLiveReads(entries, "").reads.some((r) => r.how === "pause" && r.startedSeq === open && r.seq === lastStop && r.conditions.includes("A"));
}

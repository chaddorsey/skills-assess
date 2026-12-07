// Plan 019, unit A6: moved here unchanged from features/flood-statement.ts (which re-exports it), as unit SC1 moved
// `floodPausedPastPeak`, so flood's facts member (sims/flooding-model/facts/index.ts, `runOpen`) can name it without
// importing the page's features.
import type { EvidenceEntry } from "@hazbot/contracts";
import { floodRunLifecycle } from "./run-lifecycle";

// Whether a flood run is open now (started, not yet ended or reset), by flood's
// own lifecycle over the record's student events.
export function floodRunOpen(entries: readonly EvidenceEntry[]): boolean {
  const t = floodRunLifecycle.create();
  for (const e of entries) {
    if (e.kind === "student-event") t.observe(e.name, e.data, e.seq);
    else if (e.kind === "session") t.observeSession?.(e.seq); // plan 018, X1 Defect 1 (run-lifecycle.ts)
  }
  return t.openSeq !== null;
}

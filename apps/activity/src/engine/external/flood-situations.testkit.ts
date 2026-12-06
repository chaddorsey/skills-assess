// Test helper (plan 018, unit S1): SYNTHETIC flood records for the situations
// table and the scheduler, written by us (not captured from a student or the
// simulation), on unit F2's LiveRecord (sims/flooding-model/seen-enough.testkit.ts),
// whose clock advances one second per entry. `idle` adds a pause in the
// record's clock before the next entry (the student doing nothing), so the
// 20 s quiet interval can pass. Imported by tests only.
import type { EvidenceEntry } from "@hazbot/contracts";
import { LiveRecord } from "../../sims/flooding-model/seen-enough.testkit";

export { HEAVY_LONG, HEAVY_MEDIUM, LiveRecord, curveSeries, prefixOf } from "../../sims/flooding-model/seen-enough.testkit";

// Advance the record's clock by `ms` before the next entry (LiveRecord keeps its clock in `t`).
export function idle(r: LiveRecord, ms: number): LiveRecord {
  (r as unknown as { t: number }).t += ms;
  return r;
}

const posed = (r: LiveRecord, statementId: string): number =>
  r.record.append({ kind: "statement", statementId, presenter: "activity", words: "w", response: null, supportSeq: null } as never).seq;

// A card answer with no run cited (plan 018 I1's uncited stance).
export function stance(r: LiveRecord, statementId: string, response: "agree" | "disagree"): EvidenceEntry {
  const p = posed(r, statementId);
  return r.record.append({ kind: "statement", statementId, posedSeq: p, response, evidence: [], noEvidence: "not-seen-yet", prediction: null, assistance: "prompted-content", supportSeq: null } as never);
}

// A card answer citing runs.
export function cited(r: LiveRecord, statementId: string, response: "agree" | "disagree", runs: readonly number[]): EvidenceEntry {
  const p = posed(r, statementId);
  return r.record.append({ kind: "statement", statementId, posedSeq: p, response, evidence: runs.map((run) => ({ kind: "run", run })), prediction: null, assistance: "prompted-content", supportSeq: null } as never);
}

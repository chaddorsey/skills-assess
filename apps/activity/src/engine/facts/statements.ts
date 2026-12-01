// Plan 007, unit T5: what the statement row (policy/causal.ts, `decideStatement`)
// needs from the record beyond one page's facts and state. A pure fold over the
// WHOLE record (all pages): the first completed run (amendment 11: nothing is
// posed before it), the current visit to the page (a visit begins at the page's
// latest `rung` entry, as the ladder's budget counts visits), whether a
// statement was posed on it, and every statement posed so far.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import type { StatementSignals } from "../policy/causal";

export function statementSignals(entries: readonly EvidenceEntry[], page: string | null): StatementSignals {
  const trackers = new Map<string, ReturnType<typeof createRunTracker>>();
  let firstCompletedRunSeq: number | null = null;
  let visitSeq: number | null = null;
  let posedThisVisitSeq: number | null = null;
  const posed: string[] = [];
  for (const e of entries) {
    if (e.kind === "student-event" && firstCompletedRunSeq === null) {
      // Runs are tracked per page, as each page's facts track them.
      const key = e.rung ?? "";
      let t = trackers.get(key);
      if (!t) trackers.set(key, (t = createRunTracker()));
      if (t.observe(e.name, e.data, e.seq).kind === "completed") firstCompletedRunSeq = e.seq;
    } else if (e.kind === "rung" && e.enteredRung === page) {
      visitSeq = e.seq;
      posedThisVisitSeq = null;
    } else if (e.kind === "statement" && e.response === null) {
      if (!posed.includes(e.statementId)) posed.push(e.statementId);
      if (e.rung === page && posedThisVisitSeq === null) posedThisVisitSeq = e.seq;
    }
  }
  return { firstCompletedRunSeq, visitSeq, posedThisVisitSeq, posed };
}

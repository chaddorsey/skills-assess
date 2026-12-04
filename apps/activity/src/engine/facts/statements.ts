// Plan 007, unit T5: what the statement row (policy/causal.ts, `decideStatement`)
// needs from the record beyond one page's facts and state. A pure fold over the
// WHOLE record (all pages): the first completed run (amendment 11: nothing is
// posed before it), the current visit to the page (a visit begins at the page's
// latest `rung` entry, as the ladder's budget counts visits), whether a
// statement was posed on it, and every statement posed so far.
//
// Plan 007 amendment 18 (the owner's ruling S7): also whether the student has
// signalled a wish to test, which a procedure statement needs. Either
//  - a Wonder answer to a statement posed on THIS page (any visit) that no later
//    agree or disagree to the same posing has followed; or
//  - a `thinking` entry with a frame (a prediction built in the thinking box)
//    saved on this page during this visit.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import type { StatementSignals } from "../policy/causal";

export function statementSignals(entries: readonly EvidenceEntry[], page: string | null): StatementSignals {
  const trackers = new Map<string, ReturnType<typeof createRunTracker>>();
  let firstCompletedRunSeq: number | null = null;
  let visitSeq: number | null = null;
  let posedThisVisitSeq: number | null = null;
  const posed: string[] = [];
  // This page's posings, and per posing the latest wonder not followed by an agree or disagree.
  const posedHere = new Set<number>();
  const standingWonder = new Map<number, number | null>();
  let framedThisVisitSeq: number | null = null;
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
      framedThisVisitSeq = null;
    } else if (e.kind === "statement" && e.response === null) {
      if (!posed.includes(e.statementId)) posed.push(e.statementId);
      if (e.rung === page && posedThisVisitSeq === null) posedThisVisitSeq = e.seq;
      if (e.rung === page) posedHere.add(e.seq);
    } else if (e.kind === "statement" && posedHere.has(e.posedSeq)) {
      // Plan 012, unit G15: an opinion answer is neither a Wonder nor an agree
      // or disagree, so (S7's rule as written) it neither sets nor ends a
      // standing Wonder; it leaves the posing's state as it was.
      if (e.response === "opinion") continue;
      standingWonder.set(e.posedSeq, e.response === "wonder" ? e.seq : null);
    } else if (e.kind === "thinking" && e.rung === page && e.frame !== null) {
      framedThisVisitSeq = e.seq;
    }
  }
  const signals = [...standingWonder.values(), framedThisVisitSeq].filter((x): x is number => x !== null);
  const wishToTestSeq = signals.length === 0 ? null : Math.max(...signals);
  return { firstCompletedRunSeq, visitSeq, posedThisVisitSeq, posed, wishToTestSeq };
}

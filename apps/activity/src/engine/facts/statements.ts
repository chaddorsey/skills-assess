// Plan 007, unit T5: what the statement row (policy/causal.ts, `decideStatement`)
// needs from the record beyond one page's facts and state. A pure fold over the
// WHOLE record (all pages): the first completed run (amendment 11: nothing is
// posed before it), the current visit to the page (a visit begins at the page's
// latest `rung` entry, as the ladder's budget counts visits), whether a
// statement was posed on it, and every statement posed so far.
//
// Plan 020, unit WF2 (docs/completion/020-WF2.md): also the first run completed on THIS page during the current visit
// (`completedThisVisitSeq`), which the statement row now waits for, so nothing is posed at a page's entry.
//
// Plan 007 amendment 18 (the owner's ruling S7): also whether the student has
// signalled a wish to test, which a procedure statement needs. Either
//  - a Wonder answer to a statement posed on THIS page (any visit) that no later
//    agree or disagree to the same posing has followed; or
//  - a `thinking` entry with a frame (a prediction built in the thinking box)
//    saved on this page during this visit.
//
// Plan 020, unit WF7 (docs/completion/020-WF7.md; the starter words sheet's section 5 and D-8, approved by the owner's
// "build it"): with `claimReading: "cards"` only, a claim-card version made with the starter (its `starter` ids mapped to
// a frame, engine/facts/starter-frame.ts) saved on this page during this visit, of a card first written on this
// page (WE-6), counts as the framed save did. Without the option, exactly as before.
import type { EvidenceEntry } from "@hazbot/contracts";
import { createRunTracker } from "../../evidence/runs";
import type { StatementSignals } from "../policy/causal";
import { starterFrame } from "./starter-frame";

export interface StatementSignalOptions {
  readonly claimReading?: "page" | "cards";
}

export function statementSignals(entries: readonly EvidenceEntry[], page: string | null, options: StatementSignalOptions = {}): StatementSignals {
  const cards = options.claimReading === "cards";
  // Plan 020, WF7: the page each card was first written on (its first version in the record).
  const cardPage = new Map<string, string | null>();
  const trackers = new Map<string, ReturnType<typeof createRunTracker>>();
  let firstCompletedRunSeq: number | null = null;
  let visitSeq: number | null = null;
  let completedThisVisitSeq: number | null = null;
  let posedThisVisitSeq: number | null = null;
  const posed: string[] = [];
  // This page's posings, and per posing the latest wonder not followed by an agree or disagree.
  const posedHere = new Set<number>();
  const standingWonder = new Map<number, number | null>();
  let framedThisVisitSeq: number | null = null;
  // Plan 030 WP (the owner's BR3-budget = follow, "Yes: intro moves do not count against the limit": after the intro
  // triad is answered an ordinary statement card may follow in the same visit): a posing whose support is an intro
  // row's (`decisionKey` "intro:<row>:...", features/intro-sequence.ts) is not the visit's one posing. It still counts as
  // posed (`posed`: B3.3's hand-off, the intro triad's statements count as posed). Only intro=1 writes such a support,
  // so without it nothing here changes.
  const introSupports = new Set<number>();
  for (const e of entries) {
    if (e.kind === "support" && typeof e.decisionKey === "string" && e.decisionKey.startsWith("intro:")) {
      introSupports.add(e.seq);
      continue;
    }
    if (e.kind === "student-event") {
      // Runs are tracked per page, as each page's facts track them.
      const key = e.rung ?? "";
      let t = trackers.get(key);
      if (!t) trackers.set(key, (t = createRunTracker()));
      if (t.observe(e.name, e.data, e.seq).kind === "completed") {
        if (firstCompletedRunSeq === null) firstCompletedRunSeq = e.seq;
        // Plan 020, unit WF2: a run completed on THIS page since the visit began (a record with no `rung` entry for the page
        // is one visit).
        if (page !== null && e.rung === page && completedThisVisitSeq === null) completedThisVisitSeq = e.seq;
      }
    } else if (e.kind === "rung" && e.enteredRung === page) {
      visitSeq = e.seq;
      completedThisVisitSeq = null;
      posedThisVisitSeq = null;
      framedThisVisitSeq = null;
    } else if (e.kind === "statement" && e.response === null) {
      if (!posed.includes(e.statementId)) posed.push(e.statementId);
      if (e.rung === page && posedThisVisitSeq === null && !introSupports.has(e.supportSeq ?? -1)) posedThisVisitSeq = e.seq;
      if (e.rung === page) posedHere.add(e.seq);
    } else if (e.kind === "statement" && posedHere.has(e.posedSeq)) {
      // Plan 012, unit G15: an opinion answer is neither a Wonder nor an agree
      // or disagree, so (S7's rule as written) it neither sets nor ends a
      // standing Wonder; it leaves the posing's state as it was.
      if (e.response === "opinion") continue;
      standingWonder.set(e.posedSeq, e.response === "wonder" ? e.seq : null);
    } else if (e.kind === "thinking" && e.rung === page && e.frame !== null) {
      framedThisVisitSeq = e.seq;
    } else if (cards && e.kind === "thinking" && e.box === "think" && e.claim !== undefined) {
      if (!cardPage.has(e.claim)) cardPage.set(e.claim, e.rung);
      if (page !== null && e.rung === page && cardPage.get(e.claim) === page && starterFrame(e.starter) !== null) framedThisVisitSeq = e.seq;
    }
  }
  const signals = [...standingWonder.values(), framedThisVisitSeq].filter((x): x is number => x !== null);
  const wishToTestSeq = signals.length === 0 ? null : Math.max(...signals);
  return { firstCompletedRunSeq, visitSeq, completedThisVisitSeq, posedThisVisitSeq, posed, wishToTestSeq };
}

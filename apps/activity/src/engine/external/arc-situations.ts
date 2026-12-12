// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt = after-intro, BR4-E-author =
// after-intro; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json): the arc's two rows for the COMMON
// rows source (engine/external/rows-situations.ts), family-neutral, only with the arc option (intro on). Flood raises
// its own R-adapt and R-author inside its situations (flood-situations.ts, unchanged); this module raises the same two
// rows (their row records FLOOD_ADAPT_ROW and FLOOD_AUTHOR_ROW, so the common scheduler applies the same budget, the
// same "never during a run" and the same drops: an adaptation of the statement, a think-box entry on the page) at a
// run's CLOSE (the family's close, as the intro rows read it: on Evolution Readiness a pause or a completion), from the
// family's per-statement reading of that run (evidence/arc-close.ts ArcReader). Pure: it reads only the record so far.
//
//  - R-adapt, on a stage-2 page (evidence/arc-stages.ts stageOf on the curriculum's page list, after the early trigger):
//    one candidate per statement the run showed again after the student answered it (adaptAtRunClose), naming the
//    statement (the presenter points at "Test this" only on that statement's card). Once per statement per page visit.
//  - R-author, on a stage-3 page with nothing written on it (wroteOn): when the run showed none of the statements the
//    student holds AND the family can tell for each (authorAtRunClose "show-none"; "cannot-tell" raises nothing). Once
//    per page visit.
// On stage-1 pages and pages on no list neither is raised.
//
// Plan 030 LB (docs/completion/030-LB.md; the Lab face): `adaptAt` says WHEN R-adapt is raised.
//  - "run-close" (the default; Evolution Readiness, the owner's EA-adapt-moment = run-end; and, since plan 030 LB2, the
//    Lab face, the owner's LB-bring-back = run-end): at the close of the run that shows again a statement answered
//    before it (above).
//  - "answer" (the owner's C-adapt-when = as-built, flood's rule: "the point at 'Test this' comes right after the
//    student's second answer to a statement"): at an Agree or Disagree citing a run, when an EARLIER such answer to the
//    same statement exists and a run of the page that started between the two showed it (evidence/arc-stages.ts
//    adaptMomentAt, flood's own function, over the family's per-run readings of the page's closed runs so far). Used by
//    the Lab face in LB; since LB2 no port uses it (kept, tested, as the option the owner's LB-bring-back did not
//    choose; engine/external/lab-arc.test.ts). Nothing else changes: R-author is raised at a run's close in both modes.
import type { EvidenceEntry } from "@hazbot/contracts";
import { adaptAtRunClose, authorAtRunClose, type ArcReader } from "../../evidence/arc-close";
import { ARC_ADAPT_ANCHOR, ARC_AUTHOR_ANCHOR, adaptMomentAt, adaptedFrom, effectiveStage, stageOf, unpromptedAdaptations, wroteOn, type ArcStageBoundaries } from "../../evidence/arc-stages";
import { FLOOD_ADAPT_ROW, FLOOD_AUTHOR_ROW, type FloodCandidate, type FloodSituationRow } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export interface ArcRowsOptions {
  readonly pageOrder: readonly string[];
  readonly stages: ArcStageBoundaries;
  // The statements "Test this" may take up (evidence/claims.ts testFromIdsOf).
  readonly testFromIds: ReadonlySet<string>;
  readonly reader: ArcReader;
  // Plan 030 LB: when R-adapt is raised (see the header). Absent: "run-close", exactly as before.
  readonly adaptAt?: "run-close" | "answer";
}

export interface ArcRaiser {
  observe(e: EvidenceEntry, closes: readonly IntroClose[]): FloodCandidate[];
}

export function createArcRaiser(o: ArcRowsOptions): ArcRaiser {
  const seen: EvidenceEntry[] = [];
  let visit = 0;
  const once = new Set<string>();
  const answerMode = o.adaptAt === "answer";
  // Plan 030 LB ("answer" mode): the runs of each page closed so far (their opening seqs), read at an answer.
  const closedOn = new Map<string, number[]>();
  const first = (k: string): boolean => (once.has(`${visit}|${k}`) ? false : (once.add(`${visit}|${k}`), true));
  const make = (row: FloodSituationRow, e: EvidenceEntry, page: string, claim: string | null, anchor: string): FloodCandidate => ({
    row: row.id,
    situation: row.situation,
    folded: null,
    move: row.move,
    claim,
    page,
    triggerSeq: e.seq,
    at: e.at,
    card: row.card,
    check: "reach",
    moment: null,
    points: [anchor],
    signPair: null,
  });
  return {
    observe(e, closes) {
      seen.push(e);
      if (e.kind === "rung") visit++;
      const out: FloodCandidate[] = [];
      for (const c of closes) closedOn.set(c.page, [...(closedOn.get(c.page) ?? []), c.startedSeq]);
      // Plan 030 LB: R-adapt at the student's second answer (flood's rule, adaptMomentAt), in "answer" mode.
      if (answerMode && e.kind === "statement" && (e.response === "agree" || e.response === "disagree") && e.evidence.length > 0 && e.rung !== null) {
        const page = e.rung;
        const id = e.statementId;
        if (effectiveStage(stageOf(o.pageOrder, page, o.stages), unpromptedAdaptations(seen)) === 2 && o.testFromIds.has(id) && !adaptedFrom(seen, id)) {
          const moments = (closedOn.get(page) ?? []).filter((s) => o.reader(seen, page, s).shown.has(id)).map((startedSeq) => ({ claim: id, startedSeq }));
          if (adaptMomentAt(seen, e, moments, () => null) && first(`R-adapt|${page}|${id}`)) out.push(make(FLOOD_ADAPT_ROW, e, page, id, ARC_ADAPT_ANCHOR));
        }
      }
      for (const c of closes) {
        const stage = effectiveStage(stageOf(o.pageOrder, c.page, o.stages), unpromptedAdaptations(seen));
        if (stage === 2) {
          if (answerMode) continue;
          const reading = o.reader(seen, c.page, c.startedSeq);
          for (const id of adaptAtRunClose(seen, c.startedSeq, reading, o.testFromIds)) if (first(`R-adapt|${c.page}|${id}`)) out.push(make(FLOOD_ADAPT_ROW, e, c.page, id, ARC_ADAPT_ANCHOR));
        } else if (stage === 3 && !wroteOn(seen, c.page)) {
          const reading = o.reader(seen, c.page, c.startedSeq);
          if (authorAtRunClose(seen, reading) === "show-none" && first(`R-author|${c.page}`)) out.push(make(FLOOD_AUTHOR_ROW, e, c.page, null, ARC_AUTHOR_ANCHOR));
        }
      }
      return out;
    },
  };
}

// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt = after-intro, BR4-E-author =
// after-intro; docs/pedagogy/review/answers-2026-12-11-evo-round-4/responses.json): the arc's row for the COMMON
// rows source (engine/external/rows-situations.ts) and wildfire's engine page (engine/external/engine-arc.ts),
// family-neutral, only with the arc option (intro on). Flood raises its own R-author inside its situations
// (flood-situations.ts); this module raises the same row (its row record FLOOD_AUTHOR_ROW, so the common scheduler
// applies the same budget, the same "never during a run" and the same drop: a think-box entry on the page) at a run's
// CLOSE (the family's close, as the intro rows read it: on Evolution Readiness a pause or a completion), from the
// family's per-statement reading of that run (evidence/arc-close.ts ArcReader). Pure: it reads only the record so far.
//
//  - R-author, on a stage-3 page with nothing written on it (wroteOn): when the run showed none of the statements the
//    student holds AND the family can tell for each (authorAtRunClose "show-none"; "cannot-tell" raises nothing). Once
//    per page visit.
// On stage-1 and stage-2 pages and pages on no list nothing is raised.
//
// Plan 031 unit M (M2; the owner, 2026-12-15, verbatim: "2) Retire the nudge"; docs/completion/031-M.md): R-adapt (the
// wordless point at "Test this" at the close of a run that showed again a statement the student had answered citing a
// run, or, in the "answer" mode, at a second answer) is RETIRED and removed here, with the options `adaptAt` (which chose
// its moment) and `testFromIds` (the statements it could name). Was: this module raised R-adapt on stage-2 pages too.
import type { EvidenceEntry } from "@hazbot/contracts";
import { authorAtRunClose, type ArcReader } from "../../evidence/arc-close";
import { ARC_AUTHOR_ANCHOR, effectiveStage, stageOf, unpromptedAdaptations, wroteOn, type ArcStageBoundaries } from "../../evidence/arc-stages";
import { FLOOD_AUTHOR_ROW, type FloodCandidate, type FloodSituationRow } from "./flood-situations";
import type { IntroClose } from "./intro-situations";

export interface ArcRowsOptions {
  readonly pageOrder: readonly string[];
  readonly stages: ArcStageBoundaries;
  readonly reader: ArcReader;
}

export interface ArcRaiser {
  observe(e: EvidenceEntry, closes: readonly IntroClose[]): FloodCandidate[];
}

export function createArcRaiser(o: ArcRowsOptions): ArcRaiser {
  const seen: EvidenceEntry[] = [];
  let visit = 0;
  const once = new Set<string>();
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
      for (const c of closes) {
        const stage = effectiveStage(stageOf(o.pageOrder, c.page, o.stages), unpromptedAdaptations(seen));
        if (stage === 3 && !wroteOn(seen, c.page)) {
          const reading = o.reader(seen, c.page, c.startedSeq);
          if (authorAtRunClose(seen, reading) === "show-none" && first(`R-author|${c.page}`)) out.push(make(FLOOD_AUTHOR_ROW, e, c.page, null, ARC_AUTHOR_ANCHOR));
        }
      }
      return out;
    },
  };
}

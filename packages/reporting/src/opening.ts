// Items from the pre-simulation opening's answers (plan 010, unit C11), for any
// simulation whose record holds them (wildfire's and flood's extractors call
// it). Simulation-agnostic: the simulation supplies its completed runs.
//
// One item per question answered in a showing of the opening, from its latest
// saved version (earlier versions are the same answer before the student's
// last edit). Descriptor `answered-an-opening-question` (RECORDED_DESCRIPTORS):
// it bears on no indicator, so it enters no packet and no rule weighs it; the
// answer is "recorded and shown to the teacher as written, and feeds nothing
// else" (C11.md) until a model reads it. The item carries:
//  - `beforeAnyRun`: true when no run of the record (completed, or started
//    and abandoned) began before the answer's entry;
//  - `text`: the answer as written (the only place this layer reads student
//    text into an item; it is never sent to a scorer: such an item is in no
//    packet, and scorer.ts reads only packets' items);
//  - facet `question`: which of the two questions (`know` or `wonder`);
//  - the assistance stamp of the answer entry (`prompted-neutral`).

import type { EvidenceEntry, OpeningAnswerEntry } from "@hazbot/contracts";
import type { ItemDraft } from "./extract";
import type { CompletedRunRef } from "./statements";

export interface OpeningContext {
  // The page whose entries are read (the record's activity page).
  readonly page: string;
  // Every completed run of the record (any page).
  readonly runs: readonly CompletedRunRef[];
}

const isAnswer = (e: EvidenceEntry): e is OpeningAnswerEntry => e.kind === "opening" && e.phase === "answer";

export function openingDrafts(entries: readonly EvidenceEntry[], ctx: OpeningContext): ItemDraft[] {
  // Where every run began: completed runs, and runs cut short (`abandoned`).
  const starts = [...ctx.runs.map((r) => r.startedSeq), ...entries.flatMap((e) => (e.kind === "abandoned" ? [e.startedSeq] : []))];
  const firstStart = starts.length === 0 ? Infinity : Math.min(...starts);
  const latest = new Map<string, OpeningAnswerEntry>();
  for (const e of entries) {
    if (!isAnswer(e) || e.rung !== ctx.page) continue;
    const key = `${e.openingId}\u0000${e.shownSeq}\u0000${e.questionId}`;
    const cur = latest.get(key);
    if (cur === undefined || e.version > cur.version) latest.set(key, e);
  }
  return [...latest.values()]
    .sort((a, b) => a.seq - b.seq)
    .map((a) => ({
      descriptor: "answered-an-opening-question",
      seqs: [a.shownSeq, a.seq],
      act: a.seq,
      facets: { question: [a.questionId] },
      beforeAnyRun: a.seq < firstStart,
      text: a.text,
    }));
}

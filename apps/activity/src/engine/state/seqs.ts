import type { BetweenVersions, Facts } from "@hazbot/contracts";

// Ascending, without repeats.
export const sortedSeqs = (seqs: Iterable<number>): number[] => [...new Set(seqs)].sort((a, b) => a - b);

// Both ends of each run.
export const runSeqs = (runs: readonly { readonly startedSeq: number; readonly endedSeq: number }[]): number[] =>
  sortedSeqs(runs.flatMap((r) => [r.startedSeq, r.endedSeq]));

// What happened strictly after `from` and strictly before `to` (null = open).
export function between(facts: Facts, from: number, to: number | null): BetweenVersions {
  const inside = (s: number | null) => s !== null && s > from && (to === null || s < to);
  return {
    runsCompleted: facts.runs.filter((r) => inside(r.endedSeq)).map((r) => r.run),
    runsAbandoned: facts.abandoned.filter((a) => inside(a.endedSeq)).map((a) => a.startedSeq),
    supports: facts.supports.filter((s) => inside(s.supportSeq)).map((s) => s.supportSeq),
    elicitationsAnswered: sortedSeqs(
      facts.elicitations.filter((q) => inside(q.answeredSeq)).map((q) => q.answeredSeq!),
    ),
  };
}

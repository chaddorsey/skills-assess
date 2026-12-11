// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt and BR4-E-author = after-intro): the
// arc's two moments read at a run's CLOSE from a family's per-statement reading of that run, family-neutral and pure. Used
// by the rows path (engine/external/arc-situations.ts) for a family whose seen-enough moments are not per statement
// (Evolution Readiness: per page). Flood's own R-adapt and R-author (engine/external/flood-situations.ts adaptAt,
// authorAtClose) are unchanged and do not read this module.
import type { EvidenceEntry } from "@hazbot/contracts";
import { adaptedFrom, heldStatements } from "./arc-stages";

// What a family's reader says of ONE closed run of a page.
export interface ArcRunReading {
  // The statements the run showed.
  readonly shown: ReadonlySet<string>;
  // Whether the family can tell at all whether a run of this page showed statement `id`. False is "cannot tell": such a
  // statement never counts as not shown.
  canTell(id: string): boolean;
}
export type ArcReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number) => ArcRunReading;

// R-adapt at a run's close (the brief: "the point at 'Test this' when a later run shows again a statement the student has
// answered"; Part C C3 option (a)): the statements, latest answer first, that the student answered Agree or Disagree
// citing a run BEFORE this run started, that this run showed, that "Test this" may take up (`testFromIds`) and that the
// student has not adapted yet. The answer cites a run, as flood's adaptMomentAt reads an answer.
export function adaptAtRunClose(entries: readonly EvidenceEntry[], startedSeq: number, reading: ArcRunReading, testFromIds: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i]!;
    if (e.kind !== "statement" || e.seq >= startedSeq || (e.response !== "agree" && e.response !== "disagree") || e.evidence.length === 0) continue;
    const id = e.statementId;
    if (out.includes(id) || !reading.shown.has(id) || !testFromIds.has(id) || adaptedFrom(entries, id)) continue;
    out.push(id);
  }
  return out;
}

// R-author at a run's close (Part C C3: "a run that showed enough of NO statement the student holds"): "show-none" when
// the run showed none of the statements the student holds (answered Agree or Disagree, or adapted) and the family can
// tell for each; "shown" when it showed one; "cannot-tell" when some held statement cannot be read on the page. Only
// "show-none" raises the point.
export function authorAtRunClose(entries: readonly EvidenceEntry[], reading: ArcRunReading): "show-none" | "shown" | "cannot-tell" {
  const held = [...heldStatements(entries)];
  if (held.some((id) => reading.shown.has(id))) return "shown";
  if (held.some((id) => !reading.canTell(id))) return "cannot-tell";
  return "show-none";
}

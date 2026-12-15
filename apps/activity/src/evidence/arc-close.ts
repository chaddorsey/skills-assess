// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt and BR4-E-author = after-intro): the
// arc's moment read at a run's CLOSE from a family's per-statement reading of that run, family-neutral and pure. Used
// by the rows path (engine/external/arc-situations.ts) for a family whose seen-enough moments are not per statement
// (Evolution Readiness: per page). Flood's own R-author (engine/external/flood-situations.ts authorAtClose) is unchanged
// and does not read this module.
// Plan 031 unit M (M2; the owner, 2026-12-15, verbatim: "2) Retire the nudge"; docs/completion/031-M.md): R-adapt is
// retired, so `adaptAtRunClose` (R-adapt at a run's close) is removed. Plan 031 unit M (M1): the family's per-run reader
// (`ArcReader`) is also read by "Change my mind" on wildfire and Evolution Readiness (engine/external/counterclaims.ts).
import type { EvidenceEntry } from "@hazbot/contracts";
import { heldStatements } from "./arc-stages";

// What a family's reader says of ONE closed run of a page.
export interface ArcRunReading {
  // The statements the run showed.
  readonly shown: ReadonlySet<string>;
  // Whether the family can tell at all whether a run of this page showed statement `id`. False is "cannot tell": such a
  // statement never counts as not shown.
  canTell(id: string): boolean;
}
export type ArcReader = (entries: readonly EvidenceEntry[], page: string, startedSeq: number) => ArcRunReading;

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

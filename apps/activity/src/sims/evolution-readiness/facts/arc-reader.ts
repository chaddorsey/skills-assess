// Plan 030 EA (docs/completion/030-EA.md; the owner's round-4 answers BR4-E-adapt and BR4-E-author = after-intro):
// Evolution Readiness's port into the arc's shared rules (evidence/arc-stages.ts ArcRunReading): for ONE closed run of a
// page, the statements it SHOWED, and for a statement whether this simulation can tell at all whether a run of the page
// showed it. Pure.
//
// Which readers: facts/shown.ts (the per-statement readings of the population and trait mix; computable or approximate),
// facts/boxes.ts (the per-box readings on the three five-sunlight models, a1), facts/young.ts (EA: ST-E-014, 015 on a
// one-parent run); plan 030 ER2 (the owner's round-6 EA-E-places-three = fund, EA-E-inspect = fund): facts/young-places.ts
// (ST-E-019 over three-sunlight's recorded places) and facts/inspect.ts (ST-E-013, 016, 017 over the information tool's
// records, on three-sunlight). Evo's seen-enough moments (facts/seen-enough.ts) are per PAGE, not per statement, and are
// not read.
//
// canTell(id), for a statement held by the student:
//  - the page is not among the statement's reveal pages (reveal-evo.json `availableOn`, as the claim map carries it):
//    true; by the reveal, a run of this page does not show it, so "not shown" is a reading, not a guess;
//  - the page is among them and a reader above reads it there: true;
//  - the page is among them and no reader does: FALSE ("cannot tell"). R-author is then not raised: a statement with no
//    reader never counts as not shown (the brief's rule).
import { EVO_CLAIM_MAP, type EvidenceEntry } from "@hazbot/contracts";
import type { ArcRunReading } from "../../../evidence/arc-close";
import { ER_BOX_CLAIMS, erBoxesIntroReader } from "./boxes";
import { deriveErFacts, modelOfPage } from "./fold";
import { ER_SHOWN_RULES, erShownOnPage, shownPagesOf } from "./shown";
import { erYoungReads, erYoungShown } from "./young";
import { erYoungPlacesReads, erYoungPlacesShown } from "./young-places";
import { erInspectReads, erInspectShown } from "./inspect";

const PLACE_MODELS: ReadonlySet<string> = new Set(["five-sunlight-one-plant", "five-sunlight-three-plants", "five-sunlight-three-plants-graph"]);
const MAP_IDS: ReadonlySet<string> = new Set(EVO_CLAIM_MAP.claims.map((c) => c.id));

// Whether a reader of this simulation reads `id` on `page`.
export function erArcReads(id: string, page: string): boolean {
  if (!shownPagesOf(id).includes(page)) return false;
  if (ER_SHOWN_RULES.some((r) => r.claim === id && r.status !== "not-computable")) return true;
  if (erYoungReads(id, page)) return true;
  if (erYoungPlacesReads(id, page) || erInspectReads(id, page)) return true;
  return (ER_BOX_CLAIMS as readonly string[]).includes(id) && PLACE_MODELS.has(modelOfPage(page) ?? "");
}

// Whether a run of `page` can be read for `id` at all (see the header).
export function erArcCanTell(id: string, page: string): boolean {
  if (!MAP_IDS.has(id)) return false;
  if (!shownPagesOf(id).includes(page)) return true;
  return erArcReads(id, page);
}

// The reading of ONE closed run of `page` that started at `startedSeq`.
export function erArcReading(entries: readonly EvidenceEntry[], page: string, startedSeq: number): ArcRunReading {
  const facts = deriveErFacts(entries, page);
  const run = facts.runs.find((r) => r.startedSeq === startedSeq);
  const shown = new Set<string>();
  if (run !== undefined && run.closed) {
    for (const p of erShownOnPage(facts)) if (p.run === run.run) shown.add(p.claim);
    for (const id of erYoungShown(entries, page, startedSeq)) shown.add(id);
    for (const id of erYoungPlacesShown(entries, page, startedSeq)) shown.add(id);
    for (const id of erInspectShown(entries, page, startedSeq)) shown.add(id);
    if (PLACE_MODELS.has(modelOfPage(page) ?? "")) for (const id of erBoxesIntroReader(entries, page, startedSeq, null)) if (shownPagesOf(id).includes(page)) shown.add(id);
  }
  return { shown, canTell: (id) => erArcCanTell(id, page) };
}

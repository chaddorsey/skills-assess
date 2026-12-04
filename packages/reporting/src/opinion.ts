// Plan 012, unit G15b: the owner's ruling 10 of 2026-12-04 on the card's fourth
// answer, "Can't test -- this statement is an opinion." The owner's words: "But
// it should be recorded, since it's evidence of the student's discriminating
// between testable claims and opinions."
//
// One item per opinion answer on the record's activity page, descriptor
// `chose-the-opinion-answer` (RECORDED_DESCRIPTORS): it bears on no indicator,
// so it enters no packet and no rule weighs it; it changes no other item
// (statements.ts still makes none from an opinion answer). It says which
// statement (facet `statement`) and, as a fact from the triad tables, which
// triads of kind `opinion` or `cannot-be-tested-here` have that statement as a
// position (facet `untestableTriads`; empty when none; retired triads are not
// counted). It carries no verdict: no field says whether choosing it was apt.

import {
  FLOOD_CLAIM_PATHS,
  WILDFIRE_CLAIM_PATHS,
  type EvidenceEntry,
  type StatementOpinionEntry,
  type StatementPosedEntry,
} from "@hazbot/contracts";
import type { ItemDraft } from "./extract";

// The triad kinds whose third sign no run can settle (triads-<sim>.json `kinds`).
export const UNTESTABLE_TRIAD_KINDS: readonly string[] = ["opinion", "cannot-be-tested-here"];

// The ids of the active triads of those kinds that have `statementId` as a
// position, in the tables' order (wildfire, then flood).
export function untestableTriadsOf(statementId: string): string[] {
  return [...WILDFIRE_CLAIM_PATHS.triads, ...FLOOD_CLAIM_PATHS.triads]
    .filter((t) => !t.retired && UNTESTABLE_TRIAD_KINDS.includes(t.kind) && t.positions.some((p) => p.ref === statementId))
    .map((t) => t.id);
}

const isPosing = (e: EvidenceEntry): e is StatementPosedEntry => e.kind === "statement" && e.response === null;
const isOpinion = (e: EvidenceEntry): e is StatementOpinionEntry => e.kind === "statement" && e.response === "opinion";

export function opinionDrafts(entries: readonly EvidenceEntry[], ctx: { readonly page: string }): ItemDraft[] {
  const posings = new Set(entries.filter(isPosing).map((e) => e.seq));
  return entries
    .filter(isOpinion)
    .filter((a) => a.rung === ctx.page)
    .map((a) => ({
      descriptor: "chose-the-opinion-answer",
      seqs: posings.has(a.posedSeq) ? [a.posedSeq, a.seq] : [a.seq],
      act: a.seq,
      facets: { statement: [a.statementId], untestableTriads: untestableTriadsOf(a.statementId) },
    }));
}

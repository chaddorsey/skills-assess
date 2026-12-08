// Plan 019, unit G2c: the evidence item for a linked piece (plan 016 section
// 2.2, the owner's O3 (iv); the owner's "all recommendations" of 2026-12-07,
// item 1, docs/completion/019-G2-review.md). Shared by every host's extractor:
// nothing here names a simulation, a frame or a claim.
//
// A linked piece is found by the activity's own fold (apps/activity/src/claims/
// linked.ts `linkedPieces`), which the host's extractor is handed (it may not
// import src/claims itself: src/claims/unchanged.test.ts pins who may). The
// extractor passes each piece here as a row: the idea, the claim pair, and the
// record entries each side rests on. One item per idea piece on the page:
//  - an idea only (`source: "idea"`): the owner's words are "attached evidence
//    ... to one idea". A card answer citing items of both models is a linked
//    piece too, but it is not an idea; it makes no item here (best guess,
//    docs/completion/019-G2c.md);
//  - both sides attested (each has at least one entry): "linked in words with
//    nothing behind it" and "mechanism attested, effect only seen" make no item
//    (plan 016 section 2.2; Lab sheet row 14). The fold yields a piece only when
//    both sides carry attached items, so this is a guard, not a new rule;
//  - the idea's wording was written on the page the record is read for.
// The item rests on the idea's wording and every entry of both sides; its act
// is the latest of them (the attachment that completed the link). Facets name
// the two claims and the two simulations; no text is read.
import type { EvidenceEntry } from "@hazbot/contracts";
import type { ItemDraft } from "./extract";

export const LINKED_PIECE_DESCRIPTOR = "linked-mechanism-and-effect-with-evidence";

export interface LinkedPieceRow {
  readonly source: "idea" | "card";
  // The idea's wording (its first think version), or the card answer.
  readonly seq: number;
  readonly mechanism: string;
  readonly effect: string;
  readonly mechanismSim: string;
  readonly effectSim: string;
  // The record entries each side rests on: each item's `saved` entry and the
  // `attachment` entry that tied it to the idea.
  readonly mechanismSeqs: readonly number[];
  readonly effectSeqs: readonly number[];
}

export function linkedPieceDrafts(entries: readonly EvidenceEntry[], rows: readonly LinkedPieceRow[], ctx: { readonly page: string }): ItemDraft[] {
  const bySeq = new Map<number, EvidenceEntry>(entries.map((e) => [e.seq, e]));
  const out: ItemDraft[] = [];
  for (const r of rows) {
    if (r.source !== "idea" || r.mechanismSeqs.length === 0 || r.effectSeqs.length === 0) continue;
    const idea = bySeq.get(r.seq);
    if (idea === undefined || idea.kind !== "thinking" || idea.rung !== ctx.page) continue;
    const seqs = [r.seq, ...r.mechanismSeqs, ...r.effectSeqs];
    if (!seqs.every((s) => bySeq.has(s))) continue;
    out.push({
      descriptor: LINKED_PIECE_DESCRIPTOR,
      seqs,
      act: Math.max(...seqs),
      key: `${r.mechanism}>${r.effect}`,
      facets: { mechanism: [r.mechanism], effect: [r.effect], sims: [r.mechanismSim, r.effectSim] },
    });
  }
  return out;
}

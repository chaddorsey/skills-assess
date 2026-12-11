import type { AttachmentStance, EvidenceEntry } from "@hazbot/contracts";
import { cardMoveDescriptor, cardMoveKind, isCardVersion, newEvidenceBetween, type CardMoveDescriptor, type CardMoveKind, type CompletedRunRef } from "@hazbot/reporting";

// Plan 020, unit WF5 (docs/completion/020-WF5.md): the common card-move fold. Re-exported by evidence/claims.ts.
//
// The review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md, "Recommended package", step 1, approved
// by the owner on 2026-12-11 ("Please do, yes."; plan 020's last section). Every move made on a claim card, in record
// order, named as the approved reporting descriptors name it: the kinds and the descriptors come from ONE definition,
// packages/reporting/src/card-moves.ts, which reporting's notebookDrafts also reads (no second definition here).
// Simulation-agnostic and pure: no clock, no DOM, no text read. The wildfire engine reads it with
// `claimReading: "cards"` (engine/state/cards.ts); any other reader may.
//
// Moves:
//  - a card version: "new-card", "make-claim" ("Make this a Claim"), "still-investigating", or "edit" (an edit in place);
//    `descriptor` is made-a-claim-after-investigating / marked-a-claim-still-investigating / revised-a-claim-after-new-
//    evidence (an edit after a completed run of the page the edit was made on, or after a saved item was attached to the
//    card), or null (a new card; an edit with no new evidence). A version whose `previousSeq` names no version of the
//    same card is left out (reporting gives no item for it either);
//  - "attached": an `attachment` entry (op attach) tying a saved item to a version of the card, with the item's run:
//    `runStartedSeq` is the start seq of the run the item is, when the item is a whole run (not a paused moment) of the
//    page's own simulation (no companion `frame`), else null; `runPage` the page that run is on.
// `runs`: the record's completed runs, by page (as reporting's CompletedRunRef), used only to name revisions.

export interface CardMove {
  readonly seq: number;
  readonly claim: string;
  readonly kind: CardMoveKind | "attached";
  // The page the move was made on (the entry's rung).
  readonly page: string | null;
  // The page the card was first written on (its version 1's rung).
  readonly cardPage: string | null;
  readonly descriptor: CardMoveDescriptor | null;
  // For a revision: the ends of the runs and the attachment entries that came between it and the previous version.
  readonly evidenceSeqs: readonly number[];
  // "attached" only.
  readonly item?: string;
  readonly stance?: AttachmentStance;
  readonly runStartedSeq?: number | null;
  readonly runPage?: string | null;
}

export function cardMoves(entries: readonly EvidenceEntry[], runs: readonly CompletedRunRef[]): CardMove[] {
  const bySeq = new Map<number, EvidenceEntry>(entries.map((e) => [e.seq, e]));
  const firstPage = new Map<string, string | null>();
  for (const e of entries) if (isCardVersion(e) && !firstPage.has(e.claim)) firstPage.set(e.claim, e.rung);
  const saved = new Map<string, Extract<EvidenceEntry, { kind: "saved" }>>();
  const out: CardMove[] = [];
  for (const e of entries) {
    if (e.kind === "saved") {
      saved.set(e.item, e);
      continue;
    }
    if (isCardVersion(e)) {
      const prev = e.previousSeq === null ? undefined : bySeq.get(e.previousSeq);
      const kind = cardMoveKind(e, prev);
      if (kind === null) continue;
      const found = kind === "edit" && prev !== undefined && isCardVersion(prev) ? newEvidenceBetween(entries, prev, e, runs.filter((r) => r.page === e.rung)) : null;
      const descriptor = cardMoveDescriptor(kind, found);
      out.push({
        seq: e.seq,
        claim: e.claim,
        kind,
        page: e.rung,
        cardPage: firstPage.get(e.claim) ?? null,
        descriptor,
        evidenceSeqs: descriptor !== null && found !== null ? [...found.runs.map((r) => r.endedSeq), ...found.attachments.map((a) => a.seq)].sort((a, b) => a - b) : [],
      });
      continue;
    }
    if (e.kind === "attachment" && e.op === "attach") {
      const v = bySeq.get(e.thinkingSeq);
      if (v === undefined || !isCardVersion(v)) continue;
      const item = saved.get(e.item);
      const whole = item !== undefined && item.itemKind === "run" && item.pausedSeq === null && item.frame === undefined;
      out.push({
        seq: e.seq,
        claim: v.claim,
        kind: "attached",
        page: e.rung,
        cardPage: firstPage.get(v.claim) ?? null,
        descriptor: null,
        evidenceSeqs: [],
        item: e.item,
        stance: e.stance,
        runStartedSeq: whole ? item.startedSeq : null,
        runPage: item?.page ?? null,
      });
    }
  }
  return out;
}


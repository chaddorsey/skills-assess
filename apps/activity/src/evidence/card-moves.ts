import { CARD_FORM_MOVES, CARD_REVISION, type AttachmentStance, type CardMoveDescriptor, type CardMoveKind, type ClaimForm, type EvidenceEntry, type ThinkingEntry } from "@hazbot/contracts";

// Plan 020, unit WF5 (docs/completion/020-WF5.md): the common card-move fold. Re-exported by evidence/claims.ts.
//
// The review sheet docs/pedagogy/review/wildfire-engine-claim-cards-2026-12-11.md, "Recommended package", step 1, approved
// by the owner on 2026-12-11 ("Please do, yes."; plan 020's last section). Every move made on a claim card, in record
// order, named as the approved reporting descriptors name it: the kinds, the descriptors and what counts as new evidence
// come from ONE definition, the data in @hazbot/contracts (evidence.ts CARD_FORM_MOVES, CARD_REVISION), which reporting
// reads too (packages/reporting/src/card-moves.ts, for notebook.ts). This file may not import @hazbot/reporting
// (sims/reporting-boundary.test.ts: nothing outside a reporting/ folder may), so it reads the same table; the agreement
// test in card-moves.test.ts checks that both give the same moves on the same records.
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
// `runs`: the record's completed runs, by page (the shape of reporting's CompletedRunRef), used only to name revisions.

export interface CardRunRef {
  readonly run: number;
  readonly startedSeq: number;
  readonly endedSeq: number;
  readonly page: string | null;
}

type CardVersion = ThinkingEntry & { readonly claim: string; readonly form: ClaimForm };
const isCardVersion = (e: EvidenceEntry): e is CardVersion => e.kind === "thinking" && typeof e.claim === "string" && (e.form === "think" || e.form === "claim");

// The kind of move, by the contracts' table; null when the previous it names is not a version of the same card.
// Plan 031 unit N: a "Remove" version (contracts ThinkingEntry `removed`, on a pinned "I wonder" card) is no move: left out.
function kindOf(e: CardVersion, prev: EvidenceEntry | undefined): CardMoveKind | null {
  if (e.removed === true) return null;
  if (e.previousSeq === null) return "new-card";
  if (prev === undefined || !isCardVersion(prev) || prev.claim !== e.claim) return null;
  return CARD_FORM_MOVES.find((m) => m.from === prev.form && m.to === e.form)?.kind ?? CARD_REVISION.kind;
}

// The new evidence between an edit's previous version and it (CARD_REVISION.after): ends of the page's runs, and
// attachments (op attach) to any version of the card.
function newEvidence(entries: readonly EvidenceEntry[], prev: CardVersion, e: CardVersion, pageRuns: readonly CardRunRef[]): number[] {
  const between = (s: number): boolean => s > prev.seq && s < e.seq;
  const mine = new Set(entries.filter((x) => isCardVersion(x) && x.claim === e.claim).map((x) => x.seq));
  const ends = pageRuns.filter((r) => between(r.endedSeq)).map((r) => r.endedSeq);
  const attached = entries.filter((x) => x.kind === "attachment" && x.op === "attach" && mine.has(x.thinkingSeq) && between(x.seq)).map((x) => x.seq);
  return [...ends, ...attached].sort((a, b) => a - b);
}

function descriptorOf(kind: CardMoveKind, evidence: readonly number[]): CardMoveDescriptor | null {
  const form = CARD_FORM_MOVES.find((m) => m.kind === kind);
  if (form) return form.descriptor;
  return kind === CARD_REVISION.kind && evidence.length > 0 ? CARD_REVISION.descriptor : null;
}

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

export function cardMoves(entries: readonly EvidenceEntry[], runs: readonly CardRunRef[]): CardMove[] {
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
      const kind = kindOf(e, prev);
      if (kind === null) continue;
      const found = kind === CARD_REVISION.kind && prev !== undefined && isCardVersion(prev) ? newEvidence(entries, prev, e, runs.filter((r) => r.page === e.rung)) : [];
      const descriptor = descriptorOf(kind, found);
      out.push({
        seq: e.seq,
        claim: e.claim,
        kind,
        page: e.rung,
        cardPage: firstPage.get(e.claim) ?? null,
        descriptor,
        evidenceSeqs: descriptor === CARD_REVISION.descriptor ? found : [],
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


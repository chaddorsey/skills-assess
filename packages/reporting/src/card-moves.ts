// Plan 020, unit WF5 (docs/completion/020-WF5.md): the ONE definition of the moves on a claim card (plan 020 CL1),
// factored out of notebook.ts so that reporting's approved descriptors (plan 020 RP1, approved in RS3) and the activity's
// common card-move fold (apps/activity/src/evidence/claims.ts `cardMoves`, which the wildfire engine reads with
// `claimReading: "cards"`) name each move the same way. notebook.ts's results are unchanged by the factoring
// (apps/activity/src/evidence/card-moves.test.ts compares them with a baseline written before it).
//
// A card version is a `thinking` entry with a `claim` id and a `form` ("think" = "I think", "claim" = "I claim"). Against
// the version it names as previous (`previousSeq`), a version is:
//  - "new-card": it names none (version 1 of a card);
//  - "make-claim": "I think" -> "I claim" ("Make this a Claim"; descriptor made-a-claim-after-investigating);
//  - "still-investigating": "I claim" -> "I think" ("Still investigating"; descriptor marked-a-claim-still-investigating);
//  - "edit": the same form (an edit in place). It is revised-a-claim-after-new-evidence when a completed run of the page,
//    or a saved item attached to any version of the card, came between the previous version and it;
//  - null: the previous it names is not a version of the same card (reporting gives no item for it).
// Pure; reads no text.
import type { EvidenceEntry, ThinkingEntry } from "@hazbot/contracts";
import type { CompletedRunRef } from "./statements";

export type CardForm = "think" | "claim";
export type CardVersion = ThinkingEntry & { readonly claim: string; readonly form: CardForm };
export const isCardVersion = (e: EvidenceEntry): e is CardVersion => e.kind === "thinking" && typeof e.claim === "string" && (e.form === "think" || e.form === "claim");

export const CARD_MOVE_KINDS = ["new-card", "make-claim", "still-investigating", "edit"] as const;
export type CardMoveKind = (typeof CARD_MOVE_KINDS)[number];

export const MADE_A_CLAIM = "made-a-claim-after-investigating";
export const MARKED_STILL_INVESTIGATING = "marked-a-claim-still-investigating";
export const REVISED_AFTER_NEW_EVIDENCE = "revised-a-claim-after-new-evidence";
export type CardMoveDescriptor = typeof MADE_A_CLAIM | typeof MARKED_STILL_INVESTIGATING | typeof REVISED_AFTER_NEW_EVIDENCE;

// The kind of move version `e` is, against `prev` (the entry its `previousSeq` names; undefined when the record does not hold it).
export function cardMoveKind(e: CardVersion, prev: EvidenceEntry | undefined): CardMoveKind | null {
  if (e.previousSeq === null) return "new-card";
  if (prev === undefined || !isCardVersion(prev) || prev.claim !== e.claim) return null;
  if (prev.form === "think" && e.form === "claim") return "make-claim";
  if (prev.form === "claim" && e.form === "think") return "still-investigating";
  return "edit";
}

export interface NewEvidence {
  // The runs of `pageRuns` that ended between the two versions.
  readonly runs: readonly CompletedRunRef[];
  // The `attachment` entries (op attach) tied to any version of the card, made between the two versions.
  readonly attachments: readonly Extract<EvidenceEntry, { kind: "attachment" }>[];
}

// What came between an edit's previous version `prev` and the edit `e`: the completed runs of the page and the saved
// items attached to the card. An edit with either is revised-a-claim-after-new-evidence.
export function newEvidenceBetween(entries: readonly EvidenceEntry[], prev: CardVersion, e: CardVersion, pageRuns: readonly CompletedRunRef[]): NewEvidence {
  const between = (s: number): boolean => s > prev.seq && s < e.seq;
  const mine = new Set(entries.filter((x) => isCardVersion(x) && x.claim === e.claim).map((x) => x.seq));
  return {
    runs: pageRuns.filter((r) => between(r.endedSeq)),
    attachments: entries.filter((x): x is Extract<EvidenceEntry, { kind: "attachment" }> => x.kind === "attachment" && x.op === "attach" && mine.has(x.thinkingSeq) && between(x.seq)),
  };
}

// The approved descriptor a move is, or null (a new card; an edit with no new evidence between).
export function cardMoveDescriptor(kind: CardMoveKind, evidence: NewEvidence | null): CardMoveDescriptor | null {
  if (kind === "make-claim") return MADE_A_CLAIM;
  if (kind === "still-investigating") return MARKED_STILL_INVESTIGATING;
  if (kind === "edit" && evidence !== null && (evidence.runs.length > 0 || evidence.attachments.length > 0)) return REVISED_AFTER_NEW_EVIDENCE;
  return null;
}

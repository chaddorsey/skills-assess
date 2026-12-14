// Plan 020, unit WF5 (docs/completion/020-WF5.md): reporting's reading of the moves on a claim card (plan 020 CL1),
// factored out of notebook.ts. The definition itself (the kinds, which change of form is which, the descriptors, what
// counts as new evidence for a revision) is the data in @hazbot/contracts (evidence.ts CARD_FORM_MOVES, CARD_REVISION),
// which the activity's common card-move fold (apps/activity/src/evidence/card-moves.ts) reads too; the activity may not
// import this package outside a reporting/ folder. notebook.ts's results are unchanged by the factoring
// (apps/activity/src/evidence/card-moves.test.ts compares them with a baseline written before it). Pure; reads no text.
import { CARD_FORM_MOVES, CARD_REVISION, type CardMoveDescriptor, type CardMoveKind, type EvidenceEntry, type ThinkingEntry } from "@hazbot/contracts";
import type { CompletedRunRef } from "./statements";

export type CardForm = "think" | "claim";
export type CardVersion = ThinkingEntry & { readonly claim: string; readonly form: CardForm };
export const isCardVersion = (e: EvidenceEntry): e is CardVersion => e.kind === "thinking" && typeof e.claim === "string" && (e.form === "think" || e.form === "claim");

export const REVISED_AFTER_NEW_EVIDENCE = CARD_REVISION.descriptor;

// The kind of move version `e` is, against `prev` (the entry its `previousSeq` names; undefined when the record does not hold it).
// Plan 031 unit N: a "Remove" version (contracts ThinkingEntry `removed`, on a pinned "I wonder" card) is no move: null.
export function cardMoveKind(e: CardVersion, prev: EvidenceEntry | undefined): CardMoveKind | null {
  if (e.removed === true) return null;
  if (e.previousSeq === null) return "new-card";
  if (prev === undefined || !isCardVersion(prev) || prev.claim !== e.claim) return null;
  return CARD_FORM_MOVES.find((m) => m.from === prev.form && m.to === e.form)?.kind ?? CARD_REVISION.kind;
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
  const form = CARD_FORM_MOVES.find((m) => m.kind === kind);
  if (form) return form.descriptor;
  if (kind === CARD_REVISION.kind && evidence !== null && (evidence.runs.length > 0 || evidence.attachments.length > 0)) return CARD_REVISION.descriptor;
  return null;
}

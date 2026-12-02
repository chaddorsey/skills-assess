// Plan 008, unit A3 (amendment 7): a student's pick of a sibling's sign, as
// its own record entry. Appended with `append`, not `appendStreamEvent`: it is
// not a `student-event`, so no run tracker, uptake rule or LearnerState
// derivation sees it. The record stamps its assistance (record.ts).
import type { EvidenceEntry, IdeaId, SiblingId } from "@hazbot/contracts";
import type { EvidenceRecord } from "./record";

// The pick as the family reports it (features/family.ts, `onPick`).
export interface SignPickReport {
  readonly sibling: SiblingId;
  readonly slot: number;
  readonly text: string;
  readonly idea: IdeaId | null;
  readonly shownSeq: number | null;
}

export function recordSignPick(record: EvidenceRecord, pick: SignPickReport): EvidenceEntry {
  return record.append({
    kind: "sign-pick",
    actor: "student",
    sibling: pick.sibling,
    slot: pick.slot,
    idea: pick.idea,
    text: pick.text,
    shownSeq: pick.shownSeq,
  });
}

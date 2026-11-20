import type { EvidenceEntry, Facts, LearnerState, StudentEventEntry, ThinkingEntry } from "@hazbot/contracts";
import { upgradeEntry } from "../../evidence/upgrade";
import { claimState } from "./claim";
import { evidenceIndex, evidenceItems } from "./evidence";
import { noticingState } from "./noticing";
import { inquiryOf } from "./pages";
import { processState } from "./process";
import { reasoningState } from "./reasoning";

export { evidenceIndex } from "./evidence";
export { mergeAcrossPages } from "./merge";

// The learner state of REQ §4.3 for one page: a pure fold over the record's
// entries and the facts derived from them (plan KE5's discipline: no clock,
// no DOM, no randomness; the same inputs give the same state, byte for byte).
// `facts` must be deriveFacts(entries, rung) for the same entries and rung.
// Only entries stamped with `rung` are read (all when `rung` is null), as
// facts read them, and entries from before KE4 are upgraded on the way in.
//
// Persistence across reloads is the record's: it is stored entry by entry and
// reloaded on start (evidence/record.ts), and this fold over the reloaded
// entries gives the same state. What carries between PAGES is folded by
// mergeAcrossPages (merge.ts).
export function deriveState(entries: readonly EvidenceEntry[], facts: Facts, rung: string | null): LearnerState {
  if (facts.rung !== rung) throw new Error(`deriveState: facts are for rung ${String(facts.rung)}, not ${String(rung)}`);
  const mine = entries.map(upgradeEntry).filter((e) => rung === null || e.rung === rung);
  const events = mine.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const thinking = mine.filter((e): e is ThinkingEntry => e.kind === "thinking");
  const inquiry = inquiryOf(rung);

  const state: Omit<LearnerState, "evidence"> = {
    rung,
    inquiry,
    targetVariable: facts.targetVariable,
    process: processState(facts, events, thinking, inquiry),
    reasoning: reasoningState(facts, thinking),
    claim: claimState(facts, thinking),
    noticing: noticingState(facts, mine),
    help: { supports: facts.supports, elicitations: facts.elicitations },
  };
  return { ...state, evidence: evidenceItems(evidenceIndex(state), mine) };
}

import { WILDFIRE_IDEA_NODES, type EvidenceEntry, type Facts, type IdeaNodeRow, type LearnerState, type StudentEventEntry, type ThinkingEntry } from "@hazbot/contracts";
import { upgradeEntry } from "../../evidence/upgrade";
import { claimState } from "./claim";
import { evidenceIndex, evidenceItems } from "./evidence";
import { ideaState, type StatementTable } from "./ideas";
import { noticingState } from "./noticing";
import { inquiryOf } from "./pages";
import { processState } from "./process";
import { reasoningState } from "./reasoning";
import { shownByHits } from "./shown-by";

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
//
// `table` (optional, plan 007): the statement table. Given, the state also has
// `ideas` (state/ideas.ts); not given, it has no `ideas` key. With a table the
// `shown-by` items of unit T5 are derived too, from the facts and `nodes` (the
// generated node table by default; state/shown-by.ts); without one they are not.
export function deriveState(
  entries: readonly EvidenceEntry[],
  facts: Facts,
  rung: string | null,
  table?: StatementTable,
  nodes: readonly IdeaNodeRow[] = WILDFIRE_IDEA_NODES,
): LearnerState {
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
  const withEvidence = { ...state, evidence: evidenceItems(evidenceIndex(state), mine) };
  // `ideas` exists only when a statement table is given (plan 007 amendment
  // 13): without one the key is absent, not undefined, and the state is what
  // it was before.
  return table === undefined ? withEvidence : { ...withEvidence, ideas: ideaState(mine, table, shownByHits(facts, mine, nodes)) };
}

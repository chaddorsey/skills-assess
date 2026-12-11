import { WILDFIRE_IDEA_NODES, type EvidenceEntry, type Facts, type IdeaNodeRow, type LearnerState, type StudentEventEntry, type ThinkingEntry } from "@hazbot/contracts";
import { upgradeEntry } from "../../evidence/upgrade";
import { cardReading, framedCards, pageThinking } from "./cards";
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
//
// `options.claimReading` (plan 020, unit WF5; docs/completion/020-WF5.md): "page" (the default; every caller before
// WF5) reads every `think` version on the page as one standing claim, exactly as before. "cards" reads the page's
// claim cards card by card (state/cards.ts): on a page that holds a card version the state gets `cards`, and the claim
// and the process notes read only the page's own cards (WE-6) through it. On a page without a card version it is
// exactly "page".
export interface DeriveStateOptions {
  readonly claimReading?: "page" | "cards";
}

export function deriveState(
  entries: readonly EvidenceEntry[],
  facts: Facts,
  rung: string | null,
  table?: StatementTable,
  nodes: readonly IdeaNodeRow[] = WILDFIRE_IDEA_NODES,
  options: DeriveStateOptions = {},
): LearnerState {
  if (facts.rung !== rung) throw new Error(`deriveState: facts are for rung ${String(facts.rung)}, not ${String(rung)}`);
  const all = entries.map(upgradeEntry);
  const mine = all.filter((e) => rung === null || e.rung === rung);
  const events = mine.filter((e): e is StudentEventEntry => e.kind === "student-event");
  const thinking = mine.filter((e): e is ThinkingEntry => e.kind === "thinking");
  const inquiry = inquiryOf(rung);
  // Plan 020, WF5: null unless claimReading is "cards" and the page holds a card version.
  const cards = options.claimReading === "cards" ? cardReading(all, facts, rung) : null;
  const read = cards === null ? thinking : pageThinking(thinking, cards);

  const state: Omit<LearnerState, "evidence"> = {
    rung,
    inquiry,
    targetVariable: facts.targetVariable,
    process: processState(facts, events, read, inquiry, cards ?? undefined),
    // Plan 020, unit WF7: with the cards reading, the page's own starter-made card versions are read as framed (D-8).
    reasoning: reasoningState(facts, cards === null ? thinking : framedCards(thinking, cards)),
    claim: claimState(facts, read),
    noticing: noticingState(facts, mine),
    help: { supports: facts.supports, elicitations: facts.elicitations },
  };
  const withEvidence = { ...state, evidence: evidenceItems(evidenceIndex(state), mine) };
  // Plan 020, WF5: `cards` exists only with the cards reading on a page with cards; otherwise the key is absent.
  const withCards = cards === null ? withEvidence : { ...withEvidence, cards };
  // `ideas` exists only when a statement table is given (plan 007 amendment
  // 13): without one the key is absent, not undefined, and the state is what
  // it was before.
  return table === undefined ? withCards : { ...withCards, ideas: ideaState(mine, table, shownByHits(facts, mine, nodes)) };
}

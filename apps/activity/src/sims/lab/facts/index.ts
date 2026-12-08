// Plan 016, unit L4 (section 6b.3, S8): the Lab water model's facts member, the one object the features read the Lab's
// facts through (`adapter.facts`):
//  - `fold(entries, page)`: the page's facts (./fold.ts `deriveLabFacts`; contracts `LabFacts`);
//  - `runOpen(entries)`: whether a span is open now (./fold.ts `labRunOpen`);
//  - `seenEnough`: the rules (contracts LAB_SEEN_ENOUGH_RULES) and `holding(read, page)`, the rules whose condition
//    holds at one read (./seen-enough.ts); the page's facts mount writes a "moment" read when one first holds;
//  - `series`: the in-frame reader, `read(reach)` (sim-host's `readLabState`, packages/sim-host/src/sims/lab/read.ts:
//    one read of the model's state through the shell's frame, no patch), and `draft(endedSeq, read, readAt)`, the
//    record's `time-course` draft of one read (evidence/time-course.ts `labTimeCourseDraft`).
// No `pausedPastPeak`: the Lab model has no peak (and no end).
import { LAB_SEEN_ENOUGH_RULES, type SimFacts } from "@hazbot/contracts";
import { readLabState } from "@hazbot/sim-host/sims/lab";
import { labTimeCourseDraft } from "../../../evidence/time-course";
import { deriveLabFacts, labRunOpen, labSeenEnoughMoments } from "./fold";
import { labRulesHolding } from "./seen-enough";

export interface LabFactsMember extends SimFacts<ReturnType<typeof deriveLabFacts>> {
  // Plan 019, unit G2d: `moments(entries, map)`, the record's moments in the common revisit rule's shape (./fold.ts
  // `labSeenEnoughMoments`), read by the card's revisit=1 on a Lab page (features/flood-statement.ts).
  readonly seenEnough: { readonly rules: typeof LAB_SEEN_ENOUGH_RULES; readonly holding: typeof labRulesHolding; readonly moments: typeof labSeenEnoughMoments };
  readonly series: { readonly read: typeof readLabState; readonly draft: typeof labTimeCourseDraft };
}

export const labFacts: LabFactsMember = {
  fold: deriveLabFacts,
  runOpen: labRunOpen,
  seenEnough: { rules: LAB_SEEN_ENOUGH_RULES, holding: labRulesHolding, moments: labSeenEnoughMoments },
  series: { read: readLabState, draft: labTimeCourseDraft },
};

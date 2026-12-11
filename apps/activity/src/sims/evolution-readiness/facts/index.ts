// Plan 023, unit EC7 (decision D6; S8): the Evolution Readiness facts member, the one object the features read the
// facts through (`adapter.facts`, attached for real by unit EC9: plan 023 section 6.3; until then through
// curricula/evolution-readiness/attached.ts):
//  - `fold(entries, page)`: the page's facts (./fold.ts `deriveErFacts`): runs, settings, the model's verdicts, states
//    and seen-enough moments;
//  - `runOpen(entries)`: whether a run is running now (./runs.ts `erRunOpen`);
//  - `seenEnough`: the rules (./seen-enough.ts ER_SEEN_ENOUGH_RULES);
//  - `verdicts`: the reader of the model's own messages (./verdicts.ts `readVerdict`);
//  - `state`: the reader of a plan 022 K10 state (./state-read.ts `readErState`) and the one mapping from a record
//    entry (`stateOfEntry`).
// No `pausedPastPeak` (no model here has a peak the student pauses past) and no `series` (the in-frame reader is plan
// 022 ER4's `graphRead`; the fold reaches no sim-host code).
import type { SimFacts } from "@hazbot/contracts";
import { deriveErFacts, type ErFacts } from "./fold";
import { erRunOpen } from "./runs";
import { ER_SEEN_ENOUGH_RULES } from "./seen-enough";
import { readErState, stateOfEntry } from "./state-read";
import { readVerdict } from "./verdicts";

export interface ErFactsMember extends SimFacts<ErFacts> {
  readonly seenEnough: { readonly rules: typeof ER_SEEN_ENOUGH_RULES };
  readonly verdicts: { readonly read: typeof readVerdict };
  readonly state: { readonly read: typeof readErState; readonly ofEntry: typeof stateOfEntry };
}

export const erFacts: ErFactsMember = {
  fold: deriveErFacts,
  runOpen: erRunOpen,
  seenEnough: { rules: ER_SEEN_ENOUGH_RULES },
  verdicts: { read: readVerdict },
  state: { read: readErState, ofEntry: stateOfEntry },
};

export { deriveErFacts, type ErFacts } from "./fold";
export { ER_SETTING_IDS } from "./settings";
export { ER_VERDICT_OUTCOMES } from "./verdicts";
export { ER_STATE_OUTCOMES } from "./state-read";
export { ER_INTERVENTION_CLASSES, type ErIntervention, type ErInterventionClass } from "./interventions";

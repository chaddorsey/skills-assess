// Plan 023, unit EC7 (decision D6; S8): the Evolution Readiness facts member, the one object the features read the
// facts through (`adapter.facts`, attached for real by unit EC9: plan 023 section 6.3; until then through
// curricula/evolution-readiness/attached.ts):
//  - `fold(entries, page)`: the page's facts (./fold.ts `deriveErFacts`): runs, settings, the model's verdicts, states
//    and seen-enough moments;
//  - `runOpen(entries)`: whether a run is running now (./runs.ts `erRunOpen`);
//  - `seenEnough`: the rules (./seen-enough.ts ER_SEEN_ENOUGH_RULES);
//  - `verdicts`: the reader of the model's own messages (./verdicts.ts `readVerdict`);
//  - `state`: the reader of a plan 022 K10 state (./state-read.ts `readErState`) and the one mapping from a record
//    entry (`stateOfEntry`);
//  - `shown` (plan 028, unit CR): whether the student's runs showed each of the 14 claims that read the field's
//    population or trait mix (./shown.ts): the rules, one page's pieces, and the whole record's facts.
//  - `rise` (plan 028, unit LO): the reader of ST-E-021, a slow mountain rise against a fast one (./rise.ts): one page's
//    reading and the whole record's. Additive; nothing reads it at run time yet.
// No `pausedPastPeak` (no model here has a peak the student pauses past) and no `series` (the in-frame reader is plan
// 022 ER4's `graphRead`; the fold reaches no sim-host code).
import type { SimFacts } from "@hazbot/contracts";
import { deriveErFacts, type ErFacts } from "./fold";
import { erRunOpen } from "./runs";
import { ER_SEEN_ENOUGH_RULES } from "./seen-enough";
import { readErState, stateOfEntry } from "./state-read";
import { readVerdict } from "./verdicts";
import { ER_SHOWN_RULES, deriveErShown, erShownOnPage } from "./shown";
import { deriveErRise, erRiseOnPage } from "./rise";
import { ER_BOX_RULES, erBoxesIntroReader, erBoxesOnPage } from "./boxes";

export interface ErFactsMember extends SimFacts<ErFacts> {
  readonly seenEnough: { readonly rules: typeof ER_SEEN_ENOUGH_RULES };
  readonly verdicts: { readonly read: typeof readVerdict };
  readonly state: { readonly read: typeof readErState; readonly ofEntry: typeof stateOfEntry };
  readonly shown: { readonly rules: typeof ER_SHOWN_RULES; readonly onPage: typeof erShownOnPage; readonly derive: typeof deriveErShown };
  readonly boxes: { readonly rules: typeof ER_BOX_RULES; readonly onPage: typeof erBoxesOnPage; readonly introReader: typeof erBoxesIntroReader };
  readonly rise: { readonly onPage: typeof erRiseOnPage; readonly derive: typeof deriveErRise };
}

export const erFacts: ErFactsMember = {
  fold: deriveErFacts,
  runOpen: erRunOpen,
  seenEnough: { rules: ER_SEEN_ENOUGH_RULES },
  verdicts: { read: readVerdict },
  state: { read: readErState, ofEntry: stateOfEntry },
  shown: { rules: ER_SHOWN_RULES, onPage: erShownOnPage, derive: deriveErShown },
  boxes: { rules: ER_BOX_RULES, onPage: erBoxesOnPage, introReader: erBoxesIntroReader },
  rise: { onPage: erRiseOnPage, derive: deriveErRise },
};

export { deriveErFacts, type ErFacts } from "./fold";
export { ER_SETTING_IDS } from "./settings";
export { ER_VERDICT_OUTCOMES } from "./verdicts";
export { ER_STATE_OUTCOMES } from "./state-read";
export { ER_SHOWN_CLAIMS, type ErShownFact, type ErShownPiece } from "./shown";
export { ER_BOX_CLAIMS, type ErBoxPiece } from "./boxes";
export { ER_RISE_CLAIM, type ErRiseFact, type ErRisePiece, type ErRunRise } from "./rise";
export { ER_INTERVENTION_CLASSES, type ErIntervention, type ErInterventionClass } from "./interventions";

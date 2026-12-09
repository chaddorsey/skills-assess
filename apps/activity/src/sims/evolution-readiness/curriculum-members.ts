// Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md): the adapter members plan 022 assigns
// to the curriculum session (plan 022 section 6), gathered for ONE spread into the adapter. Unit EC9 adds the spread
// `...erCurriculumMembers` to ./adapter.ts (plan 023 section 6.3, edit 1); until then the curriculum's tests read them
// through curricula/evolution-readiness/attached.ts, which spreads this object over the registry's adapter.
//  - unit EC7: `facts` (S8, ./facts/index.ts) and `starterVocabulary` (S9, ./starter-vocabulary.ts);
//  - later: `curriculum` and `scripts` (unit EC9).
import { erFacts } from "./facts/index";
import { ER_STARTER_VOCABULARY } from "./starter-vocabulary";

export const erCurriculumMembers = {
  facts: erFacts,
  starterVocabulary: ER_STARTER_VOCABULARY,
} as const;

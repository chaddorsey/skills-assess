// Plan 023 (docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md): the adapter members plan 022 assigns
// to the curriculum session (plan 022 section 6), gathered for ONE spread into the adapter: ./adapter.ts spreads
// `...erCurriculumMembers` after plan 022's members (plan 023 section 6.3, edit 1; unit EC9).
//  - unit EC7: `facts` (S8, ./facts/index.ts) and `starterVocabulary` (S9, ./starter-vocabulary.ts);
//  - unit EC9: `curriculum` (curricula/evolution-readiness/index.ts) and `scripts` (S10, ./scripts.ts).
import { erCurriculum } from "../../curricula/evolution-readiness/index";
import { erFacts } from "./facts/index";
import { erScripts } from "./scripts";
import { ER_STARTER_VOCABULARY } from "./starter-vocabulary";

export const erCurriculumMembers = {
  curriculum: erCurriculum,
  facts: erFacts,
  starterVocabulary: ER_STARTER_VOCABULARY,
  scripts: erScripts,
} as const;

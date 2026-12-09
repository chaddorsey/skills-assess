// Plan 023, decision D14 (unit EC2): the adapter the curriculum's tests use until unit EC9 attaches the curriculum for
// real. Plan 022 owns sims/evolution-readiness/adapter.ts and pages.json, and edits them in its units ER3 and ER4;
// attaching early would conflict at each. So this module exports the registry's adapter with this plan's members
// spread over it, exactly as section 6.3's named edits will make it:
//  - edit 2: the 21 curriculum pages appended after plan 022's 24 (`{id, title, sourceActivity, sourcePage: null,
//    embedRef: null, params: {model}}`, none removed);
//  - edit 1: this plan's members after plan 022's (`curriculum` now; `facts`, `starterVocabulary`, `scripts` as units
//    EC7 and EC9 add them, in sims/evolution-readiness/curriculum-members.ts). Unit EC7: `...erCurriculumMembers`
//    (`facts`, `starterVocabulary`) spread after `curriculum`.
// Nothing at run time imports this file; the registry (sims/index.ts) is unchanged until EC9.
import { ER_PAGE_TABLE, type ErPage, type SimAdapter } from "@hazbot/contracts";
import { erAdapter, type ErParts } from "../../sims/evolution-readiness/adapter";
import { erCurriculumMembers } from "../../sims/evolution-readiness/curriculum-members";
import { erCurriculum } from "./index";

// An appended page row, as section 6.3 edit 2 writes it into pages.json.
export interface ErCurriculumPage extends ErPage {
  readonly sourceActivity: number;
  readonly sourcePage: null;
  readonly embedRef: null;
}

// Section 6.3 edit 2's rows: one per page table row, in its order. The title names the paper's activity and says the
// page is provisional (D11).
export const ER_CURRICULUM_PAGES: readonly ErCurriculumPage[] = ER_PAGE_TABLE.map((r) => ({
  id: r.id,
  title: `${r.sourceActivity}. ${r.activityTitle} (${r.id}; PROVISIONAL)`,
  sourceActivity: r.sourceActivity,
  sourcePage: null,
  embedRef: null,
  params: { model: r.incarnation },
}));

export const erAttachedAdapter: SimAdapter<ErParts> = {
  ...erAdapter,
  pages: { ...erAdapter.pages, list: [...erAdapter.pages.list, ...ER_CURRICULUM_PAGES] },
  curriculum: erCurriculum,
  ...erCurriculumMembers,
};

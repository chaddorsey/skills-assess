// Plan 023, decision D14 (unit EC2; unit EC9 made it a re-export): until unit EC9 this module built the adapter the
// curriculum's tests used, the registry's adapter with this plan's members spread over it, because plan 022 owned
// sims/evolution-readiness/adapter.ts and pages.json. Unit EC9 made section 6.3's named edits for real (adapter.ts
// spreads `...erCurriculumMembers`; pages.json carries the 21 curriculum rows), so this is now a thin re-export of the
// real adapter, kept because tests import it (curricula/facts-member.test.ts, ./index.test.ts, ./members.test.ts,
// sims/evolution-readiness/facts/member.test.ts). Nothing at run time imports it.
import { ER_PAGE_TABLE, type ErPage, type SimAdapter } from "@hazbot/contracts";
import { erAdapter, type ErParts } from "../../sims/evolution-readiness/adapter";

// An appended page row, as section 6.3 edit 2 wrote it into pages.json.
export interface ErCurriculumPage extends ErPage {
  readonly sourceActivity: number;
  readonly sourcePage: null;
  readonly embedRef: null;
}

// Section 6.3 edit 2's rows: one per page table row, in its order. The title names the paper's activity and says the
// page is provisional (D11). index.test.ts checks that pages.json's last 21 rows are exactly these.
export const ER_CURRICULUM_PAGES: readonly ErCurriculumPage[] = ER_PAGE_TABLE.map((r) => ({
  id: r.id,
  title: `${r.sourceActivity}. ${r.activityTitle} (${r.id}; PROVISIONAL)`,
  sourceActivity: r.sourceActivity,
  sourcePage: null,
  embedRef: null,
  params: { model: r.incarnation },
}));

// The real adapter (was: erAdapter with the pages appended, `curriculum` and `...erCurriculumMembers` spread over it).
export const erAttachedAdapter: SimAdapter<ErParts> = erAdapter;

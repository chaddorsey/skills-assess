// Plan 019, unit A1: the Connected Bio curriculum (Concord sequence 573), named by the Connected Bio adapter
// (`sims/connected-bio-spaces/adapter.ts`, `curriculum`). Every content member is absent: its 51 authored statements
// are all inferred and none is approved (plan 019 OD12), so no statement, claim or triad runs there.
//
// Plan 019, unit F7 (OD12: Connected Bio gets only what needs no content: family, Hazbot and the record): the one
// member that needs no owner content is K1, the page table, as ids only (plan 019 section 3.3, K1 column C "ids
// only"): the 21 embedding pages of sequence 573, contracts' CBIO_PAGE_IDS, the ids the adapter's pages already carry.
// It makes explicit which pages the curriculum covers (`curricula/index.ts` `reaches`: a curriculum without a page
// table reaches every simulation that names it, so this changes no behaviour). No statement, claim, triad, wording,
// gloss, resource or other student-facing member is added, not even as a draft: approving Connected Bio's statements
// is the owner's alone (OD12).
//
// Data only (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import { CBIO_PAGE_IDS, type Curriculum } from "@hazbot/contracts";

export const CBIO_CURRICULUM_ID = "connected-bio-573";

export const cbioCurriculum: Curriculum = {
  id: CBIO_CURRICULUM_ID,
  title: "Connected Bio (Concord sequence 573)",
  // K1 (unit F7): page ids only.
  pages: { ids: [...CBIO_PAGE_IDS] },
};

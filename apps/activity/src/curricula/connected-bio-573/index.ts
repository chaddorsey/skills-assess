// Plan 019, unit A1: the Connected Bio curriculum (Concord sequence 573), named by the Connected Bio adapter
// (`sims/connected-bio-spaces/adapter.ts`, `curriculum`). Every member is absent: its 51 authored statements are all
// inferred and none is approved (plan 019 OD12), so no statement, claim or triad runs there.
//
// Data only (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import type { Curriculum } from "@hazbot/contracts";

export const CBIO_CURRICULUM_ID = "connected-bio-573";

export const cbioCurriculum: Curriculum = {
  id: CBIO_CURRICULUM_ID,
  title: "Connected Bio (Concord sequence 573)",
};

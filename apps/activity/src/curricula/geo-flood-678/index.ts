// Plan 019, unit A1: the flood curriculum (Concord sequence 678, "GEO flood": the nine pages that embed the Flood
// Explorer, and the two that embed the Lab water model), named by the flood adapter and by the Lab adapter
// (`sims/flooding-model/adapter.ts`, `sims/lab/adapter.ts`, `curriculum`). Members are added by plan 019's units A2 to
// A7; at A1 every member is absent.
//
// Data only: everything under sims/ may import this file, so it imports nothing from features/, realisers/,
// actions/dispatcher or the stage (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import type { Curriculum } from "@hazbot/contracts";

export const FLOOD_CURRICULUM_ID = "geo-flood-678";

export const floodCurriculum: Curriculum = {
  id: FLOOD_CURRICULUM_ID,
  title: "GEO flood (Concord sequence 678)",
};

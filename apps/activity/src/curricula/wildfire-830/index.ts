// Plan 019, unit A1: the wildfire curriculum (Concord sequence 830, the wildfire module's Activity 2 pages), named by
// the wildfire adapter (`sims/wildfire-model/adapter.ts`, `curriculum`). Members are added by plan 019's units A2 to
// A7, each moving a table that a feature used to choose by the simulation's key; at A1 every member is absent.
//
// Data only: everything under sims/ may import this file, so it imports nothing from features/, realisers/,
// actions/dispatcher or the stage (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import type { Curriculum } from "@hazbot/contracts";

export const WILDFIRE_CURRICULUM_ID = "wildfire-830";

export const wildfireCurriculum: Curriculum = {
  id: WILDFIRE_CURRICULUM_ID,
  title: "Wildfire Explorer (Concord sequence 830)",
};

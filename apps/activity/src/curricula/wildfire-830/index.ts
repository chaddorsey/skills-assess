// Plan 019, unit A1: the wildfire curriculum (Concord sequence 830, the wildfire module's Activity 2 pages), named by
// the wildfire adapter (`sims/wildfire-model/adapter.ts`, `curriculum`). Members are added by plan 019's units A2 to
// A7, each moving a table that a feature used to choose by the simulation's key; at A1 every member is absent.
//
// Data only (tables from contracts, and from this folder: unit R2's resource table): everything under sims/ may import this file, so it imports nothing from features/, realisers/,
// actions/dispatcher or the stage (actions/import-graph.test.ts, "nothing under sims/ realises an action").
import {
  WILDFIRE_AFFORDANCES,
  WILDFIRE_CLAIM_AFFORDANCES,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  WILDFIRE_OPENING,
  WILDFIRE_PAGE_TABLE,
  WILDFIRE_SCAFFOLD_WORDS,
  WILDFIRE_SIGN_WORDINGS,
  WILDFIRE_STATEMENT_IDS,
  WILDFIRE_STATEMENTS,
  WILDFIRE_TRIADS,
  type Curriculum,
  type CurriculumParts,
} from "@hazbot/contracts";
import type { ResourceOffer } from "../resource-types";
import { WILDFIRE_RESOURCES } from "./resources";

// Plan 019, unit R2: the type of the member whose type lives in the app (contracts CurriculumParts).
export interface WildfireCurriculumParts extends CurriculumParts {
  readonly resources: readonly ResourceOffer[];
}

export const WILDFIRE_CURRICULUM_ID = "wildfire-830";

// Unit A2 (K12): the order of the three wildfire pages "Next page" follows: Concord's own (src/rungs/rungs.json), plan
// 009 amendment 10 (the owner, 2026-12-02: "Concord's own sequence"). Moved unchanged from features/page-change.ts,
// which re-exports it.
export const WILDFIRE_PAGE_ORDER = ["a2p3", "a2p4", "a2p5"] as const;

export const wildfireCurriculum: Curriculum<WildfireCurriculumParts> = {
  id: WILDFIRE_CURRICULUM_ID,
  title: "Wildfire Explorer (Concord sequence 830)",
  // K1 (unit A2): the wildfire page table's pages.
  pages: { ids: WILDFIRE_PAGE_TABLE.map((r) => r.id) },
  // K2 (unit A3): the approved statements (contracts' generated tables, unchanged) and the sign wordings.
  statements: { table: WILDFIRE_STATEMENTS, ids: WILDFIRE_STATEMENT_IDS, signWordings: WILDFIRE_SIGN_WORDINGS },
  // K3 (unit A4): the triad bank (contracts' generated WILDFIRE_TRIADS, unchanged).
  triads: WILDFIRE_TRIADS,
  // K4 (unit A2 for the affordance tours; unit A3 for the claims machinery, read with the "wildfire-fold" set).
  claims: {
    map: WILDFIRE_CLAIM_MAP,
    paths: WILDFIRE_CLAIM_PATHS,
    affordances: WILDFIRE_AFFORDANCES,
    claimAffordances: WILDFIRE_CLAIM_AFFORDANCES,
    reading: "wildfire-fold",
    engine: "causal",
  },
  // K11 (unit A2): contracts' WILDFIRE_OPENING, unchanged (page a2p3).
  opening: WILDFIRE_OPENING,
  // K12 (unit A2).
  pageOrder: WILDFIRE_PAGE_ORDER,
  // K5 (unit R2): the wildfire resource wording, rows W5-W-* and W6-W-* (contracts' generated WILDFIRE_SCAFFOLD_WORDS,
  // from docs/pedagogy/store/authored/scaffold-wording-wildfire.json; the owner's R1 marks, docs/completion/019-R1.md).
  wording: WILDFIRE_SCAFFOLD_WORDS,
  // K8 (unit R2): the resource cards and the "About this model" note, read by features/resources.ts behind
  // resources=1 (pictures only with pictures=1, internal testing).
  resources: WILDFIRE_RESOURCES,
};

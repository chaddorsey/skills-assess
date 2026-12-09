// Plan 019, unit A3: every curriculum, as data. The registry of simulations (sims/index.ts) reaches the adapters, which
// reach sim-host, the page's DOM and JSON modules; the claims machinery, the engine's external, flood's facts and the
// reporting extractor may reach none of those (actions/import-graph.test.ts, sims/flooding-model/facts/boundary.test.ts,
// sims/flooding-model/reporting/extractor-stances.test.ts). So code that is given only a simulation's key and must stay
// page-free finds the curriculum here, by the simulation its claims map is of (the generated map names it: `map.sim`).
// A new curriculum is added to this list and named by its simulation's adapter.
import type { Curriculum } from "@hazbot/contracts";
import { wildfireCurriculum } from "./wildfire-830/index";
import { floodCurriculum } from "./geo-flood-678/index";
import { cbioCurriculum } from "./connected-bio-573/index";
import { labFace } from "./geo-flood-678/lab";
import { erCurriculum } from "./evolution-readiness/index";

// Plan 016, unit L5: and the flood curriculum's Lab face, whose claims map is of the Lab (`sim: "lab"`; 6b.2 Addition 1).
// Plan 023, unit EC2: and Evolution Readiness's curriculum (PROVISIONAL; every content member in `drafts`), placed before
// the Lab's face as a new key goes before `lab` (CURRICULUM-PATTERN.md lesson 3). Was
// `[wildfireCurriculum, floodCurriculum, cbioCurriculum, labFace]`. It has no claims member until unit EC5, so
// `curriculumOfClaimsSim` finds nothing new; the adapter names it only at unit EC9 (plan 023 D14).
export const CURRICULA: readonly Curriculum[] = [wildfireCurriculum, floodCurriculum, cbioCurriculum, erCurriculum, labFace];

// The curriculum whose claims map is of simulation `sim`, or null.
export function curriculumOfClaimsSim(sim: string): Curriculum | null {
  return CURRICULA.find((c) => c.claims?.map.sim === sim) ?? null;
}

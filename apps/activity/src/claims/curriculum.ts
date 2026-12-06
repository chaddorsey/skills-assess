// Plan 019, unit A3: how the claims machinery finds what it reads for a simulation. Every table it used to choose with
// a two-way ternary on the simulation's key (wildfire's table, else flood's) is now a member of
// the simulation's curriculum (curricula/<id>/index.ts): the map, the paths, the affordances, the claim affordances,
// the statements and the pages. A simulation's key reaches its curriculum through the curricula's own registry
// (curricula/registry.ts: the curriculum whose claims map is of that simulation), never through the adapters, which
// the claims machinery may not reach (see registry.ts).
//
// What is NOT content is how the record shows a setting, a tool, a display or an experience: that is code, one reading
// set per simulation's fold. The curriculum's claims member names its set (`claims.reading`), as the wildfire adapter
// names its engine (`engine: { name: "causal" }`): "wildfire-fold" reads runs through engine/facts (zones, fire lines,
// helitack), "flood-fold" through sims/flooding-model/facts (page settings, levees, the consulted fold). The branches
// that differ by set test the set's name or the flags below, never the simulation's key. A new curriculum names one of
// these sets, or a new set is added here with its branches.
import type { Curriculum, CurriculumClaims, CurriculumStatements } from "@hazbot/contracts";
import { curriculumOfClaimsSim } from "../curricula/registry";

// The registry is fixed at load, so each simulation's curriculum is looked up once (the folds call these in loops).
const found = new Map<string, Curriculum | null>();
const curriculum = (sim: string): Curriculum | null => {
  if (!found.has(sim)) found.set(sim, curriculumOfClaimsSim(sim));
  return found.get(sim)!;
};

export const CLAIMS_READINGS = {
  // Settings vary per zone of a run (terrain, vegetation, drought, spark position); no setting is fixed per page.
  "wildfire-fold": { zones: true, fixedPerPage: [] as readonly string[] },
  // One value per run; the time period is fixed by each page (docs/sims/flooding-model/INVENTORY.md: "Time period only
  // comes from the preset."), so a claim varying it is read across pages as separate-page pieces.
  "flood-fold": { zones: false, fixedPerPage: ["time-period"] as readonly string[] },
} as const;
export type ClaimsReading = keyof typeof CLAIMS_READINGS;

// The curriculum's claims member for a simulation; a stated error when there is none (the claims machinery runs only
// on a simulation whose curriculum declares a claims map).
export function claimsOf(sim: string): CurriculumClaims {
  const claims = curriculum(sim)?.claims;
  if (!claims) throw new Error(`the simulation "${sim}" has no claims member in its curriculum`);
  return claims;
}

export function readingOf(sim: string): ClaimsReading {
  const r = claimsOf(sim).reading;
  if (!Object.hasOwn(CLAIMS_READINGS, r)) throw new Error(`the curriculum of "${sim}" names the claims reading "${r}", which is not one of ${Object.keys(CLAIMS_READINGS).join(", ")}`);
  return r as ClaimsReading;
}

export const readingFlags = (sim: string) => CLAIMS_READINGS[readingOf(sim)];

export function statementsOf(sim: string): CurriculumStatements {
  const s = curriculum(sim)?.statements;
  if (!s) throw new Error(`the simulation "${sim}" has no statements member in its curriculum`);
  return s;
}

export function pageIdsOf(sim: string): readonly string[] {
  const p = curriculum(sim)?.pages;
  if (!p) throw new Error(`the simulation "${sim}" has no page table in its curriculum`);
  return p.ids;
}

// Whether the curriculum's statements are posed by an engine's policy (wildfire's causal engine: `claims.engine`). One
// without has no engine rules and no engine policy; its chooser is external (plan 014) or the situations table (plan
// 018 S1).
export const hasEngine = (sim: string): boolean => claimsOf(sim).engine !== undefined;

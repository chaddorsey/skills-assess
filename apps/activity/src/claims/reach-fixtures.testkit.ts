// Test helper (plan 012, units G8 and G10): for every fixture the claim folds
// are checked on (./load.testkit.ts), what is within reach on the page the
// record ends on, and the menu for each claim within reach. Imported by tests only.
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  type ClaimMap,
  type ClaimMapSim,
  type ClaimPaths,
  type ClaimsWithinReach,
  type EvidenceEntry,
  type TransitionMenu,
} from "@hazbot/contracts";
import { deriveAffordanceUse } from "./affordances";
import { deriveExperiences } from "./experiences";
import type { LoadedFixture } from "./load.testkit";
import { deriveTransitionMenu, type MenuOptions } from "./menu";
import { deriveClaimsWithinReach } from "./reach";
import { deriveClaimStates } from "./state";

export const mapOf = (sim: ClaimMapSim): ClaimMap => (sim === "wildfire-model" ? WILDFIRE_CLAIM_MAP : FLOOD_CLAIM_MAP);
export const pathsOf = (sim: ClaimMapSim): ClaimPaths => (sim === "wildfire-model" ? WILDFIRE_CLAIM_PATHS : FLOOD_CLAIM_PATHS);

// The page the record ends on: the last entry's page.
export const lastPage = (entries: readonly EvidenceEntry[]): string | null => entries.at(-1)?.rung ?? null;

export function reachOf(sim: ClaimMapSim, entries: readonly EvidenceEntry[], page: string | null = lastPage(entries)): ClaimsWithinReach {
  const map = mapOf(sim);
  return deriveClaimsWithinReach(map, pathsOf(sim), deriveClaimStates(entries, map)!, deriveExperiences(entries, map)!, page);
}

export function menusOf(sim: ClaimMapSim, reach: ClaimsWithinReach, options: MenuOptions = {}): Record<string, TransitionMenu> {
  return Object.fromEntries(reach.withinReach.map((id) => [id, deriveTransitionMenu(mapOf(sim), pathsOf(sim), reach, id, options)]));
}

export function outputOf(f: LoadedFixture): { page: string | null; reach: ClaimsWithinReach; menus: Record<string, TransitionMenu> } {
  const entries = f.entries();
  const reach = reachOf(f.sim, entries);
  // Plan 012, G14: with the affordance facts, so each menu carries its tours; plan 012 R1: with G7's
  // facts, so each triad's experience names are evaluated through the approved mapping.
  return { page: reach.page, reach, menus: menusOf(f.sim, reach, { affordanceUse: deriveAffordanceUse(entries, f.sim), experiences: deriveExperiences(entries, mapOf(f.sim))! }) };
}

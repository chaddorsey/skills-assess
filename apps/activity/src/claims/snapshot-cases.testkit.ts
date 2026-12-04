// Test helper (plan 012, unit G11): the snapshots the claims part is checked
// on. For every record the claim folds are checked on (./load.testkit.ts), the
// snapshot a script or a model is shown on the page the record ends on:
//  - wildfire: buildSnapshot (engine/external/snapshot.ts) with the engine's
//    facts and learner state where the causal policy supports the page (a2p3,
//    a2p5) and null elsewhere, a ladder replayed from the record, `now` 1;
//  - flood: buildFloodSnapshot (plan 011, F4).
// `claims` (optional) is what G11 adds: the claim table supplied. Without it
// these are the snapshots as they were before G11, and their bytes are pinned
// by fixtures/claims-map/snapshots/*.snapshot.json, written from the code at
// HEAD 6a41e9a BEFORE unit G11 changed any builder (snapshot-unchanged.test.ts).
// Imported by tests only.
import {
  FLOOD_CLAIM_MAP,
  FLOOD_CLAIM_PATHS,
  WILDFIRE_CLAIM_MAP,
  WILDFIRE_CLAIM_PATHS,
  type EngineSnapshot,
  type EvidenceEntry,
  type FloodSnapshot,
  type MenuInterest,
} from "@hazbot/contracts";
import { createLadder } from "../engine/ladder/index";
import { deriveFacts } from "../engine/facts/index";
import { deriveState } from "../engine/state/index";
import { buildSnapshot } from "../engine/external/snapshot";
import { buildFloodSnapshot } from "../sims/flooding-model/facts/snapshot";
import { buildClaimsPart } from "./snapshot-part";
import { loadedFixtures, type LoadedFixture } from "./load.testkit";
import { lastPage } from "./reach-fixtures.testkit";

export const SNAPSHOTS_DIR_NAME = "fixtures/claims-map/snapshots/";
const CAUSAL_PAGES = new Set(["a2p3", "a2p5"]);

export interface ClaimsSupplied {
  readonly interest?: MenuInterest;
  // Plan 012, G12: the claims whose menus are carried ("all": every claim within reach).
  readonly menusFor?: readonly string[] | "all";
}

// `menusFor` as the builder takes it: "all" is every claim within reach on the page.
const menusOf = (claims: ClaimsSupplied, sim: "wildfire-model" | "flooding-model", entries: readonly EvidenceEntry[], page: string | null): { menusFor?: readonly string[] } => {
  if (claims.menusFor === undefined) return {};
  if (claims.menusFor !== "all") return { menusFor: claims.menusFor };
  const [map, paths] = sim === "wildfire-model" ? [WILDFIRE_CLAIM_MAP, WILDFIRE_CLAIM_PATHS] : [FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS];
  return { menusFor: buildClaimsPart(entries, page, { map, paths }).reach.withinReach };
};

export function wildfireSnapshotOf(entries: readonly EvidenceEntry[], page: string | null, claims?: ClaimsSupplied): EngineSnapshot {
  const supported = page !== null && CAUSAL_PAGES.has(page);
  const facts = supported ? deriveFacts(entries, page) : null;
  const state = supported && facts !== null ? deriveState(entries, facts, page) : null;
  const ladder = createLadder({
    dispatch: () => {
      throw new Error("no dispatch in a snapshot");
    },
    append: () => {
      throw new Error("no append in a snapshot");
    },
    now: () => 0,
    schedule: () => () => undefined,
    history: entries,
  });
  return buildSnapshot({
    now: 1,
    page,
    supported,
    facts,
    state,
    ladder: ladder.state(),
    questionsAsked: 0,
    openQuestion: null,
    entries,
    ...(claims ? { claims: { map: WILDFIRE_CLAIM_MAP, paths: WILDFIRE_CLAIM_PATHS, ...(claims.interest ? { interest: claims.interest } : {}), ...menusOf(claims, "wildfire-model", entries, page) } } : {}),
  });
}

export function floodSnapshotOf(entries: readonly EvidenceEntry[], page: string, claims?: ClaimsSupplied): FloodSnapshot {
  return claims
    ? buildFloodSnapshot(entries, page, { map: FLOOD_CLAIM_MAP, paths: FLOOD_CLAIM_PATHS, ...(claims.interest ? { interest: claims.interest } : {}), ...menusOf(claims, "flooding-model", entries, page) })
    : buildFloodSnapshot(entries, page);
}

export interface SnapshotCase {
  readonly name: string;
  readonly sim: LoadedFixture["sim"];
  readonly page: string | null;
  readonly entries: () => EvidenceEntry[];
  readonly snapshot: (claims?: ClaimsSupplied) => EngineSnapshot | FloodSnapshot;
}

export function snapshotCases(): SnapshotCase[] {
  return loadedFixtures().map((f) => {
    const entries = f.entries();
    const page = lastPage(entries);
    return {
      name: f.name,
      sim: f.sim,
      page,
      entries: f.entries,
      snapshot: (claims?: ClaimsSupplied) => (f.sim === "wildfire-model" ? wildfireSnapshotOf(entries, page, claims) : floodSnapshotOf(entries, page!, claims)),
    };
  });
}

export const snapshotText = (s: unknown): string => JSON.stringify(s, null, 2) + "\n";

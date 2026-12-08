// Plan 019, unit G2a (docs/completion/019-G2a.md): the route groups ANY-F-034-routes and ANY-F-035-routes (plan 016 L5
// sheet row 12 (a), approved by the owner on 2026-12-07, docs/pedagogy/review/lab-link-2026-12-07.md), read by reach.
//
// NOT ENTERED in FLOOD_CLAIM_PATHS by G2a: entering them changes the committed reach fixtures and the flood snapshot
// schemas (a bail-out of the G2a brief; the fixture rewrite was refused by the permission system). The generator can
// enter them (scripts/pedagogy-claims-paths-table.mjs `withEnteredRoutes`, tested in scripts/pedagogy-flood-routes.test.mjs);
// the authored key and the regenerated table are a patch in docs/completion/019-G2a.md. This test builds the routed
// paths in memory from the authored groups (as the generator does) and shows what reach does with them:
//  - today (DE-F-24, DE-F-25 awaiting review, the Lab edges order-only): both routes complete, reach unchanged;
//  - once DE-F-24 / DE-F-25 gate (the owner's review): WITHOUT the groups a Lab-first record (no Flood Explorer effect
//    attested) is shut out of ST-F-034 / ST-F-035 ("requires"); WITH them it is within reach by the mechanism-first route.
import { readFileSync } from "node:fs";
import { FLOOD_CLAIM_MAP, FLOOD_CLAIM_PATHS, type ClaimPaths } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { deriveExperiences } from "./experiences";
import { deriveClaimsWithinReach } from "./reach";
import { deriveClaimStates } from "./state";
import { LiveRecord } from "../sims/flooding-model/seen-enough.testkit";

type Group = { id: string; from: string; routes: { id: string; edge: string }[] };
type LabEdge = { id: string; from: string; to: string; kind: string; basis: string; strength: "order-only" };
const deps = JSON.parse(readFileSync(new URL("../../../../docs/pedagogy/store/authored/dependencies-flood.json", import.meta.url), "utf8")) as {
  labProposals: { status: string; anyOf: Group[]; edges: LabEdge[] };
};
const GROUPS = ["ANY-F-034-routes", "ANY-F-035-routes"];

// The generator's rule (withEnteredRoutes then edgesOf), in memory.
function routed(base: ClaimPaths): ClaimPaths {
  const edges = [...base.edges];
  const anyOf = [...base.anyOf];
  for (const g of deps.labProposals.anyOf.filter((x) => GROUPS.includes(x.id))) {
    anyOf.push({ id: g.id, from: g.from, routes: g.routes.map((r) => r.id) });
    for (const r of g.routes) {
      const route = { group: g.id, route: r.id };
      const i = edges.findIndex((e) => e.id === r.edge);
      if (i >= 0) {
        edges[i] = { ...edges[i]!, route };
        continue;
      }
      const e = deps.labProposals.edges.find((x) => x.id === r.edge)!;
      edges.push({ id: e.id, from: e.from, to: e.to, toKind: "experience", kind: e.kind, basis: e.basis, strength: e.strength, pushedDown: false, route, gates: false, awaitingReview: null } as never);
    }
  }
  return { ...base, edges, anyOf };
}
// The owner's review of DE-F-24 and DE-F-25 (not given): the two edges gate.
const reviewed = (p: ClaimPaths): ClaimPaths => ({ ...p, edges: p.edges.map((e) => (e.id === "DE-F-24" || e.id === "DE-F-25" ? { ...e, gates: true, awaitingReview: null } : e)) });

// A Lab-first student on the page of the mechanism: nothing in the Flood Explorer yet (no run, no stance on ST-F-011
// or ST-F-014).
// (A flood record holding only the page's entry: its rung.)
const reachOn = (paths: ClaimPaths, page: string) => {
  const entries = new LiveRecord(page, "g2a-lab-first").record.entries();
  return deriveClaimsWithinReach(FLOOD_CLAIM_MAP, paths, deriveClaimStates(entries, FLOOD_CLAIM_MAP)!, deriveExperiences(entries, FLOOD_CLAIM_MAP)!, page);
};
const claim = (paths: ClaimPaths, page: string, id: string) => reachOn(paths, page).claims.find((c) => c.id === id)!;

describe("the route groups for ST-F-034 and ST-F-035 (L5 sheet row 12 (a))", () => {
  it("the authored groups are approved, and today's committed table holds neither (not entered: see the header)", () => {
    expect(deps.labProposals.status).toBe("APPROVED");
    expect(deps.labProposals.anyOf.map((g) => [g.id, g.routes.map((r) => [r.id, r.edge])])).toEqual([
      ["ANY-F-034-routes", [["effect-first", "DE-F-24"], ["mechanism-first", "DE-F-L01"]]],
      ["ANY-F-035-routes", [["effect-first", "DE-F-25"], ["mechanism-first", "DE-F-L02"]]],
    ]);
    expect(FLOOD_CLAIM_PATHS.anyOf.map((g) => g.id)).toEqual(["ANY-F-028-routes"]);
  });

  it("today (DE-F-24, DE-F-25 awaiting review): both routes complete, and reach of ST-F-034 and ST-F-035 is what it was", () => {
    const p = routed(FLOOD_CLAIM_PATHS);
    for (const [id, page, group] of [["ST-F-034", "a2p6", "ANY-F-034-routes"], ["ST-F-035", "a3p4", "ANY-F-035-routes"]] as const) {
      const c = claim(p, page, id);
      expect(c.anyOf).toEqual([{ group, routes: [{ route: "effect-first", edges: [], complete: true }, { route: "mechanism-first", edges: [], complete: true }], completeRoutes: ["effect-first", "mechanism-first"] }]);
      const before = claim(FLOOD_CLAIM_PATHS, page, id);
      expect([c.inReach, c.outOfReachBecause]).toEqual([before.inReach, before.outOfReachBecause]);
    }
  });

  it("once DE-F-24 gates: without the group a Lab-first record is shut out of ST-F-034; with it, within reach by mechanism-first", () => {
    const shut = claim(reviewed(FLOOD_CLAIM_PATHS), "a2p6", "ST-F-034");
    expect(shut.inReach).toBe(false);
    expect(shut.outOfReachBecause).toContainEqual({ kind: "requires", edge: "DE-F-24", to: "ST-F-011", status: "not-observed" });
    const open = claim(reviewed(routed(FLOOD_CLAIM_PATHS)), "a2p6", "ST-F-034");
    expect(open.requires).toEqual([]);
    expect(open.anyOf[0]!.completeRoutes).toEqual(["mechanism-first"]);
    expect(open.outOfReachBecause.filter((o) => o.kind === "requires" || o.kind === "any-of")).toEqual([]);
  });

  it("once DE-F-25 gates: the same for ST-F-035 (effect-first ST-F-014 not met; mechanism-first enough)", () => {
    const shut = claim(reviewed(FLOOD_CLAIM_PATHS), "a3p4", "ST-F-035");
    expect(shut.outOfReachBecause).toContainEqual({ kind: "requires", edge: "DE-F-25", to: "ST-F-014", status: "not-observed" });
    const open = claim(reviewed(routed(FLOOD_CLAIM_PATHS)), "a3p4", "ST-F-035");
    expect(open.anyOf[0]!.completeRoutes).toEqual(["mechanism-first"]);
    expect(open.outOfReachBecause.filter((o) => o.kind === "requires" || o.kind === "any-of")).toEqual([]);
  });
});

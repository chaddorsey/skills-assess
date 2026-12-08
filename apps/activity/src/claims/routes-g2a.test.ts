// Plan 019, unit G2a (docs/completion/019-G2a.md): the route groups ANY-F-034-routes and ANY-F-035-routes (plan 016 L5
// sheet row 12 (a), approved by the owner on 2026-12-07, docs/pedagogy/review/lab-link-2026-12-07.md), read by reach.
//
// ENTERED in FLOOD_CLAIM_PATHS by unit G3a (owner, 2026-12-08, hand-over item 1: docs/completion/019-G3a.md), which
// applied docs/completion/019-G2a-routes.patch and re-pinned the reach fixtures and flood snapshot schemas. G2a had held
// the groups back (the fixture rewrite was refused by the permission system). The generator enters them
// (scripts/pedagogy-claims-paths-table.mjs `withEnteredRoutes`, tested in scripts/pedagogy-flood-routes.test.mjs).
// This test builds the routed paths in memory from the authored groups (as the generator does), checks the committed
// table is exactly that, and shows what reach does with and without them ("without" = the committed table with the two
// groups and their routes taken out, `unrouted`):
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
// The table without the two groups: what FLOOD_CLAIM_PATHS was before unit G3a entered them.
function unrouted(p: ClaimPaths): ClaimPaths {
  const added = deps.labProposals.anyOf.filter((x) => GROUPS.includes(x.id)).flatMap((g) => g.routes.map((r) => r.edge));
  const own = new Set(deps.labProposals.edges.map((e) => e.id));
  const edges = p.edges.filter((e) => !(own.has(e.id) && added.includes(e.id))).map((e) => (e.route && GROUPS.includes(e.route.group) ? { ...e, route: null } : e));
  return { ...p, edges, anyOf: p.anyOf.filter((g) => !GROUPS.includes(g.id)) };
}
const BEFORE = unrouted(FLOOD_CLAIM_PATHS);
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
  // Unit G3a (owner, 2026-12-08, hand-over item 1; was "the authored groups are approved, and today's committed table
  // holds neither (not entered: see the header)", ending `expect(FLOOD_CLAIM_PATHS.anyOf.map((g) => g.id)).toEqual(["ANY-F-028-routes"])`).
  it("the authored groups are approved, and the committed table holds both, exactly as the generator's rule enters them", () => {
    expect(deps.labProposals.status).toBe("APPROVED");
    expect(deps.labProposals.anyOf.map((g) => [g.id, g.routes.map((r) => [r.id, r.edge])])).toEqual([
      ["ANY-F-034-routes", [["effect-first", "DE-F-24"], ["mechanism-first", "DE-F-L01"]]],
      ["ANY-F-035-routes", [["effect-first", "DE-F-25"], ["mechanism-first", "DE-F-L02"]]],
    ]);
    expect(FLOOD_CLAIM_PATHS.anyOf.map((g) => g.id)).toEqual(["ANY-F-028-routes", "ANY-F-034-routes", "ANY-F-035-routes"]);
    expect(BEFORE.anyOf.map((g) => g.id)).toEqual(["ANY-F-028-routes"]);
    expect(BEFORE.edges.some((e) => e.id === "DE-F-L01" || e.id === "DE-F-L02")).toBe(false);
    expect(routed(BEFORE)).toEqual(FLOOD_CLAIM_PATHS);
  });

  it("today (DE-F-24, DE-F-25 awaiting review): both routes complete, and reach of ST-F-034 and ST-F-035 is what it was", () => {
    // Unit G3a: was `routed(FLOOD_CLAIM_PATHS)` and `claim(FLOOD_CLAIM_PATHS, …)` (the table held neither group then).
    const p = FLOOD_CLAIM_PATHS;
    for (const [id, page, group] of [["ST-F-034", "a2p6", "ANY-F-034-routes"], ["ST-F-035", "a3p4", "ANY-F-035-routes"]] as const) {
      const c = claim(p, page, id);
      expect(c.anyOf).toEqual([{ group, routes: [{ route: "effect-first", edges: [], complete: true }, { route: "mechanism-first", edges: [], complete: true }], completeRoutes: ["effect-first", "mechanism-first"] }]);
      const before = claim(BEFORE, page, id);
      expect([c.inReach, c.outOfReachBecause]).toEqual([before.inReach, before.outOfReachBecause]);
    }
  });

  it("once DE-F-24 gates: without the group a Lab-first record is shut out of ST-F-034; with it, within reach by mechanism-first", () => {
    // Unit G3a: was `reviewed(FLOOD_CLAIM_PATHS)` and `reviewed(routed(FLOOD_CLAIM_PATHS))` (the table held neither group then).
    const shut = claim(reviewed(BEFORE), "a2p6", "ST-F-034");
    expect(shut.inReach).toBe(false);
    expect(shut.outOfReachBecause).toContainEqual({ kind: "requires", edge: "DE-F-24", to: "ST-F-011", status: "not-observed" });
    const open = claim(reviewed(FLOOD_CLAIM_PATHS), "a2p6", "ST-F-034");
    expect(open.requires).toEqual([]);
    expect(open.anyOf[0]!.completeRoutes).toEqual(["mechanism-first"]);
    expect(open.outOfReachBecause.filter((o) => o.kind === "requires" || o.kind === "any-of")).toEqual([]);
  });

  it("once DE-F-25 gates: the same for ST-F-035 (effect-first ST-F-014 not met; mechanism-first enough)", () => {
    // Unit G3a: was `reviewed(FLOOD_CLAIM_PATHS)` and `reviewed(routed(FLOOD_CLAIM_PATHS))`.
    const shut = claim(reviewed(BEFORE), "a3p4", "ST-F-035");
    expect(shut.outOfReachBecause).toContainEqual({ kind: "requires", edge: "DE-F-25", to: "ST-F-014", status: "not-observed" });
    const open = claim(reviewed(FLOOD_CLAIM_PATHS), "a3p4", "ST-F-035");
    expect(open.anyOf[0]!.completeRoutes).toEqual(["mechanism-first"]);
    expect(open.outOfReachBecause.filter((o) => o.kind === "requires" || o.kind === "any-of")).toEqual([]);
  });
});

// Plan 018 unit P1 (the owner's answer c8, 2026-12-05; docs/completion/018-P1.md): the prerequisite layer never gates.
// Its needs-idea / needs-reading edges are a table of their own (FLOOD_CLAIM_PREREQUISITES), never part of ClaimPaths,
// which is all reach and the menus read; and every edge in it has gates false.
import { readFileSync } from "node:fs";
import { FLOOD_CLAIM_PATHS, FLOOD_CLAIM_PREREQUISITES, WILDFIRE_CLAIM_PATHS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";

describe("the prerequisite layer never gates (plan 018 P1, c8)", () => {
  it("59 nodes and 41 needs edges, every edge with gates false, each from a flood statement to a node of the layer", () => {
    expect(FLOOD_CLAIM_PREREQUISITES.prerequisites).toHaveLength(59);
    expect(FLOOD_CLAIM_PREREQUISITES.needs).toHaveLength(41);
    expect(FLOOD_CLAIM_PREREQUISITES.needs.filter((x) => (x.gates as boolean) !== false)).toEqual([]);
    const nodes = new Map(FLOOD_CLAIM_PREREQUISITES.prerequisites.map((x) => [x.id, x.kind]));
    for (const x of FLOOD_CLAIM_PREREQUISITES.needs) {
      expect(x.from.startsWith("ST-F-"), x.id).toBe(true);
      expect(`needs-${nodes.get(x.to)}`, x.id).toBe(x.kind);
    }
  });

  it("no needs edge or prerequisite node is in the paths reach reads, and reach.ts and menu.ts do not import the layer", () => {
    for (const p of [FLOOD_CLAIM_PATHS, WILDFIRE_CLAIM_PATHS]) {
      expect(p.edges.filter((e) => e.id.startsWith("NE-") || e.to.includes("-PRE-"))).toEqual([]);
      expect("needs" in p || "prerequisites" in p).toBe(false);
    }
    for (const f of ["reach.ts", "menu.ts", "pick.ts"]) {
      expect(readFileSync(new URL(`./${f}`, import.meta.url), "utf8"), f).not.toMatch(/CLAIM_PREREQUISITES|claim-prerequisites|NE-F-|K-F-PRE-/);
    }
  });
});

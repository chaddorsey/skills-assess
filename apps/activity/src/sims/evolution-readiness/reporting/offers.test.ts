// Plan 023, unit EC10: the offer of each of the 21 curriculum pages, and the graph table held to plan 022's
// incarnations.json (which offers.ts does not import: it reads no JSON).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ER_INCARNATION_IDS, ER_PAGE_TABLE, EVO_PROPOSED_STATEMENTS } from "@hazbot/contracts";
import { ER_INCARNATION_GRAPH, erOffer } from "./offers";
import { ER_SETTING_IDS } from "./dimensions";

const INCARNATIONS = JSON.parse(readFileSync(new URL("../incarnations.json", import.meta.url), "utf8")) as { incarnations: { id: string; graph: string }[] };

describe("the Evolution Readiness offers", () => {
  it("ER_INCARNATION_GRAPH is incarnations.json's `graph`, for exactly the 24 incarnations", () => {
    expect(Object.keys(ER_INCARNATION_GRAPH).sort()).toEqual([...ER_INCARNATION_IDS].sort());
    expect(ER_INCARNATION_GRAPH).toEqual(Object.fromEntries(INCARNATIONS.incarnations.map((i) => [i.id, i.graph])));
  });

  it("each of the 21 pages offers runs, the 12 settings, its statements of EVO_PROPOSED_STATEMENTS, and its graph", () => {
    expect(ER_PAGE_TABLE).toHaveLength(21);
    for (const row of ER_PAGE_TABLE) {
      const o = erOffer(row.id);
      expect(o.activity).toEqual({ sim: "evolution-readiness", page: row.id });
      expect(o.runs).toBe(true);
      expect(o.zones).toBe(false);
      expect(o.settings.map((s) => s.name)).toEqual([...ER_SETTING_IDS]);
      for (const s of o.settings) expect(s.dimension, s.name).not.toBeNull();
      const mine = EVO_PROPOSED_STATEMENTS.filter((s) => (s.pages as readonly string[]).includes(row.id));
      expect(o.statements, row.id).toEqual(mine.map((s) => ({ id: s.id, misconception: s.nodeKind === "misconception" })));
      expect(o.statements.length, row.id).toBeGreaterThan(0);
      expect(o.competing).toEqual([]);
      expect(o.displays.includes("graph"), row.id).toBe(ER_INCARNATION_GRAPH[row.incarnation] !== "none");
      expect(o.displays).toContain("pause");
    }
  });
});

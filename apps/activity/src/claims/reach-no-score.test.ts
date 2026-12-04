// Plan 012, units G8, G9 and G10: no field of ClaimsWithinReach,
// TransitionMenu, the moves table (MOVES, MOVES_NOT_BUILT, CONCORD_MOVES) or
// the generated paths (ClaimPaths) is a score, level, rank, weight or verdict,
// asserted over what they hold, on the pattern of ./no-score.test.ts.
// NUMERIC_FIELDS is maintained BY HAND: every numeric path, with what the
// number is. The walk covers within reach and the menus of every fixture of
// ./load.testkit.ts, with and without interest and switches.
import { CONCORD_MOVES, FLOOD_CLAIM_PATHS, MOVES, MOVES_NOT_BUILT, WILDFIRE_CLAIM_PATHS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { loadedFixtures } from "./load.testkit";
import { menusOf, reachOf } from "./reach-fixtures.testkit";

export const NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["menus[].items[].rung", "ladder rung: the least help the move gives (LADDER_RUNGS index, 0-7), a property of the move"],
  ["moves[].rung", "ladder rung: the least help the move gives (LADDER_RUNGS index, 0-7), a property of the move"],
]);

function numericPaths(value: unknown, path = "", out = new Set<string>()): Set<string> {
  if (typeof value === "number") out.add(path);
  else if (Array.isArray(value)) for (const v of value) numericPaths(v, `${path}[]`, out);
  else if (value !== null && typeof value === "object") for (const [k, v] of Object.entries(value)) numericPaths(v, path === "" ? k : `${path}.${k}`, out);
  return out;
}

function outputs(): unknown[] {
  const all: unknown[] = [];
  for (const f of loadedFixtures()) {
    const reach = reachOf(f.sim, f.entries());
    all.push({ reach, menus: Object.values(menusOf(f.sim, reach)) });
    all.push({ menus: Object.values(menusOf(f.sim, reach, { interest: { settings: ["drought", "storm-length"], statements: ["ST-W-001"] }, switches: { "engine=causal": false } })) });
  }
  all.push({ moves: MOVES, notBuilt: MOVES_NOT_BUILT, concord: CONCORD_MOVES, paths: [WILDFIRE_CLAIM_PATHS, FLOOD_CLAIM_PATHS] });
  return all;
}

describe("no field of within reach, the menu, the moves table or the paths is a score, level, rank, weight or verdict", () => {
  const all = outputs();
  it("every numeric field is listed, with its meaning", () => {
    const unlisted = new Set<string>();
    for (const o of all) for (const p of numericPaths(o)) if (!NUMERIC_FIELDS.has(p)) unlisted.add(p);
    expect([...unlisted]).toEqual([]);
  });
  it("every listed field is reached", () => {
    const reached = new Set(all.flatMap((o) => [...numericPaths(o)]));
    expect([...NUMERIC_FIELDS.keys()].filter((k) => !reached.has(k))).toEqual([]);
  });
  it("every meaning is a ladder rung of a move, and names no score", () => {
    for (const meaning of NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^ladder rung: the least help the move gives/);
      expect(meaning).not.toMatch(/score|percent|average|\bmean\b|proficien|competen|verdict|rating|weight|strength of/i);
    }
  });
  it("no key is a score, level, rank, weight, count or verdict word, and nothing names a next move", () => {
    const keys = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v !== null && typeof v === "object") for (const [k, x] of Object.entries(v)) (keys.add(k), walk(x));
    };
    for (const o of all) walk(o);
    const bad = [...keys].filter((k) => /^(score|level|percent|percentage|average|grade|rank|ranking|priority|weight|count|total|correct|incorrect|good|bad|should|next|nextMove|recommended|best|choice|chosen|verdict|mastery|met|threshold)$/i.test(k));
    expect(bad).toEqual([]);
  });
  it("the check bites: an added score is caught", () => {
    expect([...numericPaths({ reach: { claims: [{ score: 3 }] } })].filter((p) => !NUMERIC_FIELDS.has(p))).toEqual(["reach.claims[].score"]);
  });
});

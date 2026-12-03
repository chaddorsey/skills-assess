import { readdirSync, readFileSync } from "node:fs";
import { ACTION_SPECS, type ActionType } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "./export";

// Plan 007, completion metric: "No `action-dispatched` entry of tier `operate`
// in any fixture or spec record (a test over the fixtures)". Hazbot, the page
// and the family never operate a simulation. The record fixtures are the ten
// files plan 007 amendment 8 lists (nine) plus T2's evidence-statement.jsonl;
// the other .jsonl files under fixtures/ are simulation log streams, which
// hold no dispatched actions.
const ROOT = new URL("../../../../fixtures/wildfire-model/", import.meta.url);
const files = [
  "evidence-two-runs.jsonl",
  "evidence-statement.jsonl",
  ...readdirSync(new URL("engine/", ROOT))
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) => `engine/${f}`),
];

describe("no record fixture holds an action of tier operate", () => {
  // Plan 005, unit V4 added engine/saved-and-attached.jsonl: ten became eleven
  // (the owner's leave, 2026-12-02).
  it("covers the eleven record fixtures", () => {
    expect(files).toHaveLength(11);
  });
  for (const file of files) {
    it(file, () => {
      const entries = parseJsonl(readFileSync(new URL(file, ROOT), "utf8"));
      expect(entries.length).toBeGreaterThan(0);
      const operated = entries.filter((e) => e.kind === "action-dispatched" && ACTION_SPECS[e.action.type as ActionType].tier === "operate");
      expect(operated).toEqual([]);
    });
  }
});

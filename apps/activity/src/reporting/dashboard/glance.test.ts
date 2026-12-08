// Plan 019, unit G8: the dashboard's at-a-glance arrangement, on SYNTHETIC records only (the repository's synthetic
// wildfire fixtures, and hand-made indicator views). No student data.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CRITICAL_THINKING_RUBRIC } from "@hazbot/contracts";
import { parseRecordJsonl, readCtRuleSet } from "@hazbot/reporting";
import { buildGlance, countsLine, evidenceLog, indicatorByKey, LEVELS, levelIndex, NO_LEVEL_YET, summaryLine, tileState } from "./glance";
import { buildDashboard, type IndicatorView } from "./model";

const RULES = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
const NOW = 1796090000000;
const fixture = (path: string) => parseRecordJsonl(readFileSync(new URL(`../../../../../fixtures/${path}`, import.meta.url), "utf8"));

describe("the summary line and the state of an indicator", () => {
  it("names how many indicators have a provisional level, and the highest with its indicators", () => {
    expect(summaryLine(9, 3, { level: "Analyzing", index: 1, indicators: ["2.1"] })).toBe("3 of 9 indicators have a provisional level; highest: Analyzing (2.1)");
    expect(summaryLine(9, 2, { level: "Integrating", index: 2, indicators: ["1.1", "3.2"] })).toBe("2 of 9 indicators have a provisional level; highest: Integrating (1.1, 3.2)");
    expect(summaryLine(9, 0, null)).toBe("0 of 9 indicators have a provisional level");
    expect(summaryLine(9, 1, { level: "Exploring", index: 0, indicators: ["1.2"] })).toBe("1 of 9 indicators has a provisional level; highest: Exploring (1.2)");
  });

  it("the levels are the rubric's four, in its order; a level's index is its place there", () => {
    expect(LEVELS).toEqual(["Exploring", "Analyzing", "Integrating", "Extending"]);
    expect(LEVELS).toEqual(CRITICAL_THINKING_RUBRIC.levels);
    expect(levelIndex("Extending")).toBe(3);
    expect(levelIndex(null)).toBe(-1);
    expect(levelIndex("Excellent")).toBe(-1);
  });

  it("a level wins; otherwise the indicator's own status, so 'seen' without a level is its own state", () => {
    const lv = { level: "Analyzing", rule: "r", reason: "x", basis: ["i"], cells: [] };
    expect(tileState({ status: "seen", level: lv })).toBe("level");
    expect(tileState({ status: "seen", level: null })).toBe("seen");
    expect(tileState({ status: "not-yet-seen", level: null })).toBe("not-yet-seen");
    expect(tileState({ status: "no-opportunity", level: null })).toBe("no-opportunity");
    expect(tileState({ status: "opportunity-unknown", level: null })).toBe("opportunity-unknown");
  });

  it("counts each indicator once by its status, in a fixed order, leaving out the empty ones", () => {
    const s = (status: IndicatorView["status"]) => ({ status });
    expect(countsLine([s("seen"), s("no-opportunity"), s("seen"), s("opportunity-unknown")])).toBe("2 seen · 1 no chance yet · 1 chance not known");
    expect(countsLine([])).toBe("");
  });
});

describe("the glance of a synthetic wildfire a2p5 record with a statement (fixtures/wildfire-model/evidence-statement.jsonl)", () => {
  const view = buildDashboard(fixture("wildfire-model/evidence-statement.jsonl"), "wildfire-model", RULES, NOW);
  const g = buildGlance(view);
  const ct = view.frameworks.find((f) => f.hasLevels)!;

  it("groups the nine indicators under the rubric's four subskills, in rubric order", () => {
    expect(g.subskills.map((s) => [s.id, s.name])).toEqual(CRITICAL_THINKING_RUBRIC.subskills.map((s) => [s.id, s.name]));
    expect(g.subskills.flatMap((s) => s.tiles.map((t) => t.id))).toEqual(CRITICAL_THINKING_RUBRIC.indicators.map((i) => i.id));
    expect(g.total).toBe(9);
  });

  it("every tile's level is the model's level, unchanged; the summary counts them", () => {
    const tiles = g.subskills.flatMap((s) => s.tiles);
    for (const t of tiles) expect(t.level).toBe(ct.indicators.find((i) => i.id === t.id)!.level?.level ?? null);
    // As measured on this fixture on 2026-12-08: 1.1 Analyzing, 1.2 Exploring, 1.3 Analyzing, 4.1 Analyzing.
    expect(tiles.filter((t) => t.state === "level").map((t) => `${t.id}:${t.level}`)).toEqual(["1.1:Analyzing", "1.2:Exploring", "1.3:Analyzing", "4.1:Analyzing"]);
    expect(g.summary).toBe("4 of 9 indicators have a provisional level; highest: Analyzing (1.1, 1.3, 4.1)");
  });

  it("each subskill heads with its highest provisional level, or 'no level yet'", () => {
    expect(g.subskills.map((s) => s.headline)).toEqual(["highest: Analyzing", NO_LEVEL_YET, NO_LEVEL_YET, "highest: Analyzing"]);
    expect(g.subskills[0]!.highest).toEqual({ level: "Analyzing", index: 1, indicators: ["1.1", "1.3"] });
  });

  it("marks the indicators whose missing levels need a model (K4) and never gives them a level from that", () => {
    const tiles = new Map(g.subskills.flatMap((s) => s.tiles).map((t) => [t.id, t]));
    expect(tiles.get("2.1")!.needsModel).toBe(true);
    expect(tiles.get("3.2")!.needsModel).toBe(true);
    expect(tiles.get("2.1")!.level).toBeNull();
  });

  it("a level carries its rule's rubric cells, with the rubric's descriptor text exactly as stored", () => {
    const i11 = ct.indicators.find((i) => i.id === "1.1")!;
    const rule = RULES.rules.find((r) => r.id === i11.level!.rule)!;
    expect(i11.level!.cells.map((c) => [c.part, c.level])).toEqual(rule.cells.map((c) => [c.part, c.level]));
    for (const c of i11.level!.cells) {
      const stored = CRITICAL_THINKING_RUBRIC.cells.find((x) => x.part === c.part && x.level === c.level)!;
      expect(c.text).toBe(stored.text);
      expect(c.text.length).toBeGreaterThan(0);
    }
  });

  it("the systems-reasoning band carries evidence counts and statuses only, never a level (ruling S5)", () => {
    const sys = g.systems!;
    expect(sys.framework.hasLevels).toBe(false);
    expect(sys.cards.map((c) => c.id)).toEqual(["S1", "S2", "S3", "S4", "S5", "S6"]);
    for (const c of sys.cards) {
      expect(Object.keys(c).sort()).toEqual(["id", "items", "key", "name", "pagesWithChance", "status", "words"]);
      expect(c.items).toBe(sys.framework.indicators.find((i) => i.id === c.id)!.items.length);
      for (const l of LEVELS) expect(JSON.stringify(c)).not.toContain(l);
    }
    // No systems indicator appears among the levelled tiles.
    expect(g.subskills.flatMap((s) => s.tiles).some((t) => t.id.startsWith("S"))).toBe(false);
  });

  it("the evidence log lists each item once, in record order, with every indicator it bears on", () => {
    const log = evidenceLog(view.frameworks);
    const all = view.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.id)));
    expect(log.map((r) => r.item.id).sort()).toEqual([...new Set(all)].sort());
    for (let k = 1; k < log.length; k++) expect(log[k]!.item.at).toBeGreaterThanOrEqual(log[k - 1]!.item.at);
    for (const r of log) for (const on of r.on) expect(view.frameworks.flatMap((f) => f.indicators).find((i) => i.id === on)!.items.some((x) => x.id === r.item.id)).toBe(true);
  });

  it("finds an indicator by key for the evidence panel, and null for a key the view lacks", () => {
    expect(indicatorByKey(view.frameworks, "critical-thinking/2.1")!.indicator.id).toBe("2.1");
    expect(indicatorByKey(view.frameworks, "systems-reasoning/S5")!.framework.hasLevels).toBe(false);
    expect(indicatorByKey(view.frameworks, "critical-thinking/9.9")).toBeNull();
  });

  it("is a function of its input: two glances are equal", () => {
    expect(buildGlance(buildDashboard(fixture("wildfire-model/evidence-statement.jsonl"), "wildfire-model", RULES, NOW))).toEqual(g);
  });
});

describe("the glance of a record with no level", () => {
  it("an empty record: nothing levelled, every subskill 'no level yet'", () => {
    const g = buildGlance(buildDashboard([], "flooding-model", RULES, NOW));
    expect(g.levelled).toBe(0);
    expect(g.highest).toBeNull();
    expect(g.summary).toBe("0 of 9 indicators have a provisional level");
    expect(g.subskills.every((s) => s.headline === NO_LEVEL_YET && s.highest === null)).toBe(true);
  });
});

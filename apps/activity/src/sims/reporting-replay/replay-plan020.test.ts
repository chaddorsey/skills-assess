// Plan 020, unit RS4 (the owner's "RS3-limits: fix both as a small unit", decisions review round 3, 2026-12-09;
// docs/completion/020-RS4.md): the offline replay reads a record holding plan 020's evidence with the offer the record
// shows, as the dashboard does (reporting/dashboard/pipeline.ts `floodSwitchesOf`), instead of refusing it with "the
// activity offer gives no opportunity" (docs/completion/020-RS3.md, "Not verified", first item).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { rate, readCtRuleSet, readRecord, reportFile, type Rating } from "@hazbot/reporting";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { planClaimAttach, planClaimDetach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion } from "../../evidence/claims";
import { buildDashboard } from "../../reporting/dashboard/model";
import { floodSwitchesOf, mergeFloodSwitches } from "../../reporting/dashboard/pipeline";
import { floodExtractor } from "../flooding-model/reporting/extractor";
import { floodOffer } from "../flooding-model/reporting/offers";
import { floodRunLifecycle } from "../flooding-model/run-lifecycle";
import { repositoryFixtureInputs, ruleSetFile } from "./fixtures";
import { formatReplay, replay, type ReplayInput } from "./replay";

const RULES = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(3), "utf8")));
const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };

// The record of extractor-notebook.test.ts (unit RP1): on a2p1, the page's question, a sub-question, a claim card
// revised after two runs, attached and detached.
function notebookRecord(): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-rs4", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  const run = (): void => {
    r.appendStreamEvent({ name: "SimulationStarted", data: START, at: 0 });
    r.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    r.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: 0 });
  };
  r.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
  r.append(planSubQuestion(r.entries(), "Does the ground matter?")!);
  r.append(planNewClaim(r.entries(), { text: "Heavy rain makes a bigger flood.", evidence: [] })!);
  r.append(planStillInvestigating(r.entries(), "claim-1")!);
  run();
  r.append(planClaimEdit(r.entries(), "claim-1", { text: "Heavy rain makes a bigger flood.", evidence: [{ kind: "run", run: 1 }] })!);
  r.append(planMakeClaim(r.entries(), "claim-1")!);
  r.append(planClaimAttach(r.entries(), "claim-1", "question")!);
  r.append(planClaimAttach(r.entries(), "claim-1", "subq-1")!);
  run();
  r.append(planClaimEdit(r.entries(), "claim-1", { text: "Heavy rain floods more land.", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }] })!);
  r.append(planClaimDetach(r.entries(), "claim-1", "question")!);
  return [...r.entries()];
}

const INPUT: ReplayInput = { source: "synthetic rs4", sim: "flooding-model", page: "a2p1", learner: "learner-rs4", sessionId: "synthetic-rs4", entries: notebookRecord() };
const levels = (rs: readonly Rating[]) =>
  rs.filter((r) => r.scope.kind === "activity" && r.state === "level").map((r) => `${r.indicator} ${(r as { level: string }).level} ${r.rule}`);

describe("the offline replay over a plan 020 record (RS4)", () => {
  it("before RS4 (no switch passed), rating the record is refused; this is the refusal RS4 removes", () => {
    const record = readRecord(INPUT.entries, INPUT.sessionId, { sim: INPUT.sim, page: INPUT.page }, { [INPUT.sessionId]: INPUT.learner });
    const items = floodExtractor.extract(record);
    expect(() => rate(RULES, { offers: [floodOffer("a2p1")], records: [record], items })).toThrow(/no opportunity/);
  });

  it("replays it under rule set 3, with exactly the levels the dashboard gives the same record", () => {
    const r = replay([INPUT], RULES);
    const mine = levels(r.records[0]!.ratings);
    expect(mine).toEqual([
      "1.1 Analyzing 1.1-analyzing-wrote-a-sub-question-unaided",
      "1.2 Exploring 1.2-exploring-sought-information",
      "1.3 Analyzing 1.3-analyzing-made-a-claim-after-investigating",
      "2.2 Exploring 2.2-exploring-attached-a-claim-with-evidence",
      "3.2 Analyzing 3.2-analyzing-cited-a-run-in-own-idea",
    ]);
    const view = buildDashboard(INPUT.entries, "flooding-model", RULES, 1796090000000);
    expect(view.problems).toEqual([]);
    const ct = view.frameworks.find((f) => f.id === "critical-thinking")!;
    const dash = ct.indicators.filter((i) => i.level !== null && i.level !== undefined).map((i) => `${i.id} ${i.level!.level} ${i.level!.rule}`);
    expect(dash).toEqual(mine);
    // The printed replay is the same on two runs.
    expect(formatReplay(replay([INPUT], RULES))).toBe(formatReplay(r));
  });

  it("the switches it reads are the dashboard's, and no repository fixture shows one (so the fixtures' offers are unchanged)", () => {
    expect(floodSwitchesOf("a2p1", INPUT.entries)).toEqual({ statements: false, thinking: true, question: "fixed", notebook: true });
    for (const f of repositoryFixtureInputs().filter((x) => x.sim === "flooding-model")) {
      expect(floodOffer(f.page, mergeFloodSwitches([floodSwitchesOf(f.page, f.entries)])), f.source).toEqual(floodOffer(f.page));
    }
  });

  it("merges several records' switches on one page: any record's switch is on; open beats fixed; counterclaims are the union", () => {
    expect(mergeFloodSwitches([])).toEqual({});
    expect(mergeFloodSwitches([{ statements: false, thinking: false }, {}])).toEqual({});
    expect(
      mergeFloodSwitches([
        { statements: true, question: "fixed", counterclaims: ["ST-F-009"] },
        { thinking: true, question: "open", notebook: true, counterclaims: ["ST-F-005", "ST-F-009"] },
      ]),
    ).toEqual({ statements: true, thinking: true, question: "open", notebook: true, counterclaims: ["ST-F-005", "ST-F-009"] });
    expect(mergeFloodSwitches([{ question: "fixed" }, {}])).toEqual({ question: "fixed" });
  });
});

// The second RS3 limit: the report file (packages/reporting/src/report-file.ts) carried the set's `status` and
// `reviewed` only, so the report pages (scripts/ct-pages.mjs) said "reviewed rules" under rule set 3.
describe("the report file carries the rule set's `approved` record (RS4)", () => {
  it("under rule set 3: the twelve approved rules, the date and the owner's answer, whole", () => {
    const r = replay([INPUT], RULES);
    const file = reportFile(r.report, r.profile, RULES);
    expect(file.ruleSet.approved).toEqual(RULES.approved);
    expect(file.ruleSet.approved!.rules).toHaveLength(12);
    expect(file.ruleSet.approved!.on).toBe("2026-12-09");
    expect(Object.keys(file.ruleSet)).toEqual(["id", "version", "status", "reviewed", "approved"]);
  });

  it("under rule set 2 (no `approved`): the field is absent, as before", () => {
    const rs2 = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(2), "utf8")));
    const r = replay(repositoryFixtureInputs(), rs2);
    expect("approved" in reportFile(r.report, r.profile, rs2).ruleSet).toBe(false);
  });
});


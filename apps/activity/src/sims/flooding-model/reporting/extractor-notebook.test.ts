// Plan 020, unit RP1 (docs/completion/020-RP1.md): flood's extractor makes the items of plan 020's evidence (reporting's
// notebook.ts) from a record the app's own plans wrote (the question, a sub-question, claims as cards). Unit RS3
// (docs/completion/020-RS3.md): those descriptors are approved (the owner's decisions review, round 2, 2026-12-09), so
// the items bear on their indicators, rule set 3 weighs them, the dashboard rates them with the offer it infers from
// the record, and its draft list is empty. Records without plan 020's evidence (the flood fixtures) give no such item.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { DESCRIPTORS, RECORDED_DESCRIPTORS, rate, readCtRuleSet, readRecord, type EvidenceItem } from "@hazbot/reporting";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { planClaimAttach, planClaimDetach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion } from "../../../evidence/claims";
import { buildDashboard } from "../../../reporting/dashboard/model";
import { plan020Switches } from "../../../reporting/dashboard/pipeline";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodExtractor } from "./extractor";
import { floodOffer } from "./offers";
import { FLOOD_STREAM_FIXTURES, floodFixtureRecord } from "./fixtures.testkit";

const rules = (v: number) => readCtRuleSet(JSON.parse(readFileSync(new URL(`../../../../../../packages/reporting/rules/ct-rules-${v}.json`, import.meta.url), "utf8")));
const RULES = rules(3);
const RULES2 = rules(2);
const START = { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] };

function notebookRecord(): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => (t += 1000), sessionId: "synthetic-rp1", runLifecycle: floodRunLifecycle });
  r.setRung("a2p1");
  const run = (): void => {
    r.appendStreamEvent({ name: "SimulationStarted", data: START, at: 0 });
    r.appendStreamEvent({ name: "SimulationEnded", data: { reason: "ByItself" }, at: 0 });
    r.appendStreamEvent({ name: "SimulationRestarted", data: {}, at: 0 });
  };
  r.append({ kind: "question-set", source: "activity", activity: "a2", text: null });
  r.append(planSubQuestion(r.entries(), "Does the ground matter?")!);
  r.append(planNewClaim(r.entries(), { text: "Heavy rain makes a bigger flood.", evidence: [] })!); // claim-1, "I claim"
  r.append(planStillInvestigating(r.entries(), "claim-1")!); // -> "I think"
  run(); // run 1
  r.append(planClaimEdit(r.entries(), "claim-1", { text: "Heavy rain makes a bigger flood.", evidence: [{ kind: "run", run: 1 }] })!); // the slot, after run 1
  r.append(planMakeClaim(r.entries(), "claim-1")!); // -> "I claim"
  r.append(planClaimAttach(r.entries(), "claim-1", "question")!);
  r.append(planClaimAttach(r.entries(), "claim-1", "subq-1")!);
  run(); // run 2
  r.append(planClaimEdit(r.entries(), "claim-1", { text: "Heavy rain floods more land.", evidence: [{ kind: "run", run: 1 }, { kind: "run", run: 2 }] })!);
  r.append(planClaimDetach(r.entries(), "claim-1", "question")!);
  return [...r.entries()];
}

const extract = (entries: readonly EvidenceEntry[], page = "a2p1"): readonly EvidenceItem[] =>
  floodExtractor.extract(readRecord(entries, "synthetic-rp1", { sim: "flooding-model", page }, { "synthetic-rp1": "learner-1" }));

// The descriptors plan 020 added: nine rated (DESCRIPTORS' last rows) and two recorded only.
const PLAN020 = new Set<string>([...DESCRIPTORS.slice(-9), ...RECORDED_DESCRIPTORS.slice(-2)].map((d) => d.id));
const ind = (i: EvidenceItem) => i.bearsOn.map((b) => b.indicator);

describe("flood's extractor: plan 020's evidence, approved (RP1, RS3)", () => {
  it("makes the items from a record the app's plans wrote, bearing on their approved indicators; none is a draft", () => {
    const items = extract(notebookRecord());
    const mine = items.filter((i) => PLAN020.has(i.descriptor));
    expect(mine.map((i) => [i.descriptor, ind(i), i.facets ?? null])).toEqual([
      ["wrote-a-sub-question", ["1.1"], null],
      ["marked-a-claim-still-investigating", ["1.1"], null],
      ["revised-a-claim-after-new-evidence", ["1.3"], { after: ["run-completed"], form: ["think"] }],
      ["made-a-claim-after-investigating", ["3.2", "1.3"], { evidence: ["run"] }],
      ["attached-a-claim-with-evidence", ["3.2", "2.2"], { target: ["question"], evidence: ["run"] }],
      ["attached-a-claim-with-evidence", ["3.2", "2.2"], { target: ["sub-question"], evidence: ["run"] }],
      ["revised-a-claim-after-new-evidence", ["1.3"], { after: ["run-completed"], form: ["claim"] }],
      ["detached-a-claim-after-new-evidence", ["1.3"], { target: ["question"], evidenceThen: ["run"], since: ["new-version", "run-completed"] }],
    ]);
    expect(items.some((i) => "draft" in i)).toBe(false);
    // The page showing its own question (source "activity") is no item.
    expect(items.some((i) => i.descriptor === "wrote-own-question" || i.descriptor === "chose-a-question-to-investigate")).toBe(false);
  });

  it("the offer the dashboard infers from the record opens them; rule set 3 rates them, rule set 2's levels stay where they were", () => {
    const entries = notebookRecord();
    expect(plan020Switches("a2p1", entries)).toEqual({ question: "fixed", notebook: true });
    const record = readRecord(entries, "synthetic-rp1", { sim: "flooding-model", page: "a2p1" }, { "synthetic-rp1": "learner-1" });
    const items = floodExtractor.extract(record);
    const offer = floodOffer("a2p1", { statements: false, thinking: true, ...plan020Switches("a2p1", entries) });
    const levels = (rs: typeof RULES) =>
      rate(rs, { offers: [offer], records: [record], items })
        .ratings.filter((r) => r.scope.kind === "activity" && r.state === "level")
        .map((r) => `${r.indicator} ${(r as { level: string }).level} ${r.rule}`);
    expect(levels(RULES)).toEqual(LEVELS_3);
    // Without the new items, rule set 2 gives what it gave before RS3; every rule set 3 level not from a new rule is one of them.
    const old = rate(RULES2, { offers: [offer], records: [record], items: items.filter((i) => !PLAN020.has(i.descriptor)) })
      .ratings.filter((r) => r.scope.kind === "activity" && r.state === "level")
      .map((r) => `${r.indicator} ${(r as { level: string }).level} ${r.rule}`);
    const newRules = new Set(RULES.approved!.rules);
    for (const l of LEVELS_3.filter((x) => !newRules.has(x.split(" ")[2]!))) expect(old).toContain(l);
    // Without the inferred switches the offer gives the new items no opportunity, and rating them is refused.
    expect(() => rate(RULES, { offers: [floodOffer("a2p1", { thinking: true })], records: [record], items })).toThrow(/no opportunity/);
  });

  it("the dashboard rates them under rule set 3, lists them under their indicators, and its draft list is empty", () => {
    const view = buildDashboard(notebookRecord(), "flooding-model", RULES, 1796090000000);
    expect(view.problems).toEqual([]);
    expect(view.draft).toEqual([]);
    const listed = new Set(view.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.descriptor))));
    for (const d of ["wrote-a-sub-question", "marked-a-claim-still-investigating", "revised-a-claim-after-new-evidence", "made-a-claim-after-investigating", "attached-a-claim-with-evidence", "detached-a-claim-after-new-evidence"]) {
      expect(listed.has(d), d).toBe(true);
    }
  });

  it("a record without plan 020's evidence gives none of these items (every flood stream fixture)", () => {
    expect(FLOOD_STREAM_FIXTURES.length).toBeGreaterThan(3);
    for (const f of FLOOD_STREAM_FIXTURES) {
      const items = floodExtractor.extract(floodFixtureRecord(f));
      expect(items.filter((i) => PLAN020.has(i.descriptor) || "draft" in i)).toEqual([]);
    }
  });
});

// Under rule set 3, activity scope. 3.2 is rule set 2's rule (listed first at Analyzing): the claim's versions cite run 1.
const LEVELS_3 = [
  "1.1 Analyzing 1.1-analyzing-wrote-a-sub-question-unaided",
  "1.2 Exploring 1.2-exploring-sought-information",
  "1.3 Analyzing 1.3-analyzing-made-a-claim-after-investigating",
  "2.2 Exploring 2.2-exploring-attached-a-claim-with-evidence",
  "3.2 Analyzing 3.2-analyzing-cited-a-run-in-own-idea",
];

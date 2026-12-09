// Plan 020, unit RP1 (docs/completion/020-RP1.md): flood's extractor makes the DRAFT descriptors' items (reporting's
// notebook.ts) from a record the app's own plans wrote (the question, a sub-question, claims as cards), each marked
// draft and bearing on no indicator; the dashboard lists them with what the review sheet proposes; and the ratings are
// what they would be without them. Records without plan 020's evidence (the flood fixtures) give no draft item.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry } from "@hazbot/contracts";
import { draftDescriptorById, rate, readCtRuleSet, readRecord, type EvidenceItem } from "@hazbot/reporting";
import { createRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { planClaimAttach, planClaimDetach, planClaimEdit, planMakeClaim, planNewClaim, planStillInvestigating, planSubQuestion } from "../../../evidence/claims";
import { buildDashboard } from "../../../reporting/dashboard/model";
import { floodRunLifecycle } from "../run-lifecycle";
import { floodExtractor } from "./extractor";
import { floodOffer } from "./offers";
import { FLOOD_STREAM_FIXTURES, floodFixtureRecord } from "./fixtures.testkit";

const RULES = readCtRuleSet(JSON.parse(readFileSync(new URL("../../../../../../packages/reporting/rules/ct-rules-2.json", import.meta.url), "utf8")));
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

describe("flood's extractor: plan 020's evidence as draft items (RP1)", () => {
  it("makes the draft items from a record the app's plans wrote, each marked draft, bearing on nothing", () => {
    const items = extract(notebookRecord());
    const drafts = items.filter((i) => draftDescriptorById(i.descriptor) !== undefined);
    expect(drafts.map((i) => [i.descriptor, i.facets ?? null])).toEqual([
      ["wrote-a-sub-question", null],
      ["marked-a-claim-still-investigating", null],
      ["revised-a-claim-after-new-evidence", { after: ["run-completed"], form: ["think"] }],
      ["made-a-claim-after-investigating", { evidence: ["run"] }],
      ["attached-a-claim-with-evidence", { target: ["question"], evidence: ["run"] }],
      ["attached-a-claim-with-evidence", { target: ["sub-question"], evidence: ["run"] }],
      ["revised-a-claim-after-new-evidence", { after: ["run-completed"], form: ["claim"] }],
      ["detached-a-claim", { target: ["question"], evidenceThen: ["run"], since: ["new-version", "run-completed"] }],
    ]);
    for (const i of drafts) {
      expect(i.bearsOn).toEqual([]);
      expect((i as { draft?: unknown }).draft).toBe(true);
    }
    // The page showing its own question (source "activity") is no item.
    expect(items.some((i) => i.descriptor === "wrote-own-question" || i.descriptor === "chose-a-question-to-investigate")).toBe(false);
  });

  it("the ratings are exactly those of the same items without the draft ones", () => {
    const entries = notebookRecord();
    const record = readRecord(entries, "synthetic-rp1", { sim: "flooding-model", page: "a2p1" }, { "synthetic-rp1": "learner-1" });
    const items = floodExtractor.extract(record);
    const offer = floodOffer("a2p1", { statements: false, thinking: true });
    const withDrafts = rate(RULES, { offers: [offer], records: [record], items });
    const without = rate(RULES, { offers: [offer], records: [record], items: items.filter((i) => draftDescriptorById(i.descriptor) === undefined) });
    expect(JSON.stringify(withDrafts)).toBe(JSON.stringify(without));
  });

  it("the dashboard lists them, with what the review sheet proposes", () => {
    const view = buildDashboard(notebookRecord(), "flooding-model", RULES, 1796090000000);
    expect(view.draft.map((d) => [d.item.descriptor, d.proposed])).toEqual([
      ["wrote-a-sub-question", ["1.1"]],
      ["marked-a-claim-still-investigating", ["1.1"]],
      ["revised-a-claim-after-new-evidence", ["1.3"]],
      ["made-a-claim-after-investigating", ["3.2", "1.3"]],
      ["attached-a-claim-with-evidence", ["3.2", "2.2"]],
      ["attached-a-claim-with-evidence", ["3.2", "2.2"]],
      ["revised-a-claim-after-new-evidence", ["1.3"]],
      ["detached-a-claim", ["1.3"]],
    ]);
    expect(view.draft[0]!.item.description).toBe(draftDescriptorById("wrote-a-sub-question")!.description);
    // No indicator lists a draft item.
    const listed = view.frameworks.flatMap((f) => f.indicators.flatMap((i) => i.items.map((x) => x.descriptor)));
    expect(listed.filter((d) => draftDescriptorById(d) !== undefined)).toEqual([]);
  });

  it("a record without plan 020's evidence gives no draft item (every flood stream fixture)", () => {
    expect(FLOOD_STREAM_FIXTURES.length).toBeGreaterThan(3);
    for (const f of FLOOD_STREAM_FIXTURES) {
      const items = floodExtractor.extract(floodFixtureRecord(f));
      expect(items.filter((i) => draftDescriptorById(i.descriptor) !== undefined || "draft" in i)).toEqual([]);
    }
  });
});

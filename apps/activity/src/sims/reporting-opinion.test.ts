// Plan 012, unit G15b: what the reporting side makes of an opinion answer
// ("Can't test -- this statement is an opinion."), on wildfire's extractor,
// over a record written through the app's own record and the card's drafts.
// The owner's ruling 10 of 2026-12-04: "it should be recorded, since it's
// evidence of the student's discriminating between testable claims and
// opinions." So: one unscored item per opinion answer (recorded descriptor
// `chose-the-opinion-answer`: which statement, and the triads of kind opinion
// or cannot-be-tested-here that have it as a position); in no packet; every
// other item, the ratings and the profile are those of the same record
// without the answer.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WILDFIRE_STATEMENTS, type EvidenceEntry } from "@hazbot/contracts";
import { assembleReport, groupIntoPackets, itemProblem, rate, readCtRuleSet, type EvidenceItem, type RecordRead } from "@hazbot/reporting";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { opinionDraft, posingDraft } from "../features/statement";
import { ruleSetFile } from "./reporting-replay/fixtures";
import { wildfireExtractor } from "./wildfire-model/reporting/extractor";
import { asRecord } from "./wildfire-model/reporting/fixtures.testkit";
import { wildfireOffer } from "./wildfire-model/reporting/offers";

const RULES = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(2), "utf8")));
const DESC = "chose-the-opinion-answer";

function wildfire(withOpinion: boolean): EvidenceEntry[] {
  let t = 1795000000000;
  const r = createRecord({ store: createMemoryStore(), now: () => (t += 1000), sessionId: "synthetic-wildfire" });
  r.setRung("a2p5");
  const ev = (name: string, data: unknown) => r.appendStreamEvent({ name, data, at: (t += 1000) });
  const zones = ["Mild Drought", "Mild Drought"].map((d) => ({ terrainType: "Plains", vegetation: "Shrub", droughtLevel: d }));
  ev("SimulationStarted", { zones, wind: { speed: 0, direction: 0 }, sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0 }, { x: 0.75, y: 0.5, zoneIdx: 1 }] });
  ev("SimulationEnded", { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } });
  for (const id of ["ST-W-015", "ST-W-012"]) {
    const posing = r.append(posingDraft(WILDFIRE_STATEMENTS.find((x) => x.id === id)!));
    if (withOpinion) r.append(opinionDraft({ seq: posing.seq, statementId: id }));
  }
  return [...r.entries()];
}

const mine = (items: readonly EvidenceItem[]) => items.filter((i) => i.descriptor === DESC);

describe("an opinion answer as an evidence item (G15b)", () => {
  it("wildfire: one unscored item per answer, naming the statement and its untestable triads (a fact), bearing on nothing", () => {
    const entries = wildfire(true);
    const items = mine(wildfireExtractor.extract(asRecord(entries)));
    expect(items.map((i) => i.facets)).toEqual([
      { statement: ["ST-W-015"], untestableTriads: ["TR-W-07"] },
      { statement: ["ST-W-012"], untestableTriads: [] },
    ]);
    for (const i of items) {
      expect(itemProblem(i)).toBeNull();
      expect(i).toMatchObject({ kind: "E3", bearsOn: [], assistance: "prompted-content" });
      expect("text" in i || "beforeAnyRun" in i).toBe(false);
    }
  });

  it("feeds no rule: no packet holds it; every other item, the ratings and the profile are those of the record without it", () => {
    const run = (record: RecordRead) => {
      const items = wildfireExtractor.extract(record);
      const { ratings, profile } = rate(RULES, { offers: [wildfireOffer("a2p5")], records: [record], items });
      return { items, ratings, profile, report: assembleReport({ records: [record], items, ratings }) };
    };
    const a = run(asRecord(wildfire(true)));
    const b = run(asRecord(wildfire(false)));
    expect(mine(a.items)).toHaveLength(2);
    expect(groupIntoPackets(a.items, "activity").flatMap((p) => p.items).filter((i) => i.descriptor === DESC)).toEqual([]);
    // The other items are the same descriptors on the same kinds of entry (seqs shift by the answers' entries).
    expect(a.items.filter((i) => i.descriptor !== DESC).map((i) => [i.descriptor, i.kind, i.bearsOn])).toEqual(b.items.map((i) => [i.descriptor, i.kind, i.bearsOn]));
    const view = (r: typeof a) => r.ratings.map((x) => [x.scope.kind, x.indicator, x.state, (x as { level?: string }).level ?? null, x.basis.length]);
    expect(view(a)).toEqual(view(b));
    expect(JSON.stringify(a.profile)).toBe(JSON.stringify(b.profile));
    expect(a.report.learners.flatMap((l) => l.activities.flatMap((x) => x.indicators.flatMap((s) => s.itemIds))).some((id) => id.includes(DESC))).toBe(false);
  });
});

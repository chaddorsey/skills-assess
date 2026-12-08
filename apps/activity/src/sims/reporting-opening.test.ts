// Plan 010, unit C11: what the reporting side makes of an opening answer, on
// wildfire's and flood's extractors, over records written through the app's
// own record and opening state (features/opening.ts), so the entries are the
// ones the page writes.
//  - One item per question answered (its latest version), descriptor
//    `answered-an-opening-question`, marked `beforeAnyRun` (true when the
//    answer precedes every run of the record, false when a run began before),
//    carrying the text as written and the answer's stamp (`prompted-neutral`).
//  - It bears on no indicator: in no packet, and the ratings and the systems
//    profile of the same record with and without the opening are the same.
//  - The report accepts it; no indicator section lists it.
//  - An opening dismissed with empty answers yields no item.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FLOOD_OPENING, WILDFIRE_OPENING, type EvidenceEntry, type OpeningContent, type StreamEvent } from "@hazbot/contracts";
import { assembleReport, groupIntoPackets, itemProblem, rate, readCtRuleSet, type ActivityOffer, type EvidenceItem, type RecordRead } from "@hazbot/reporting";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createOpeningState } from "../features/opening";
import { floodExtractor } from "./flooding-model/reporting/extractor";
import { floodOffer } from "./flooding-model/reporting/offers";
import { floodRecord, floodStream } from "./flooding-model/reporting/fixtures.testkit";
import { floodRunLifecycle } from "./flooding-model/run-lifecycle";
import { ruleSetFile } from "./reporting-replay/fixtures";
import { wildfireExtractor } from "./wildfire-model/reporting/extractor";
import { asRecord } from "./wildfire-model/reporting/fixtures.testkit";
import { wildfireOffer } from "./wildfire-model/reporting/offers";

const RULES = readCtRuleSet(JSON.parse(readFileSync(ruleSetFile(2), "utf8")));
const OPENING = "answered-an-opening-question";

type Answers = { know?: readonly string[]; wonder?: readonly string[] } | null;

// The opening as the page writes it: shown, each answer's versions, dismissed.
function writeOpening(r: EvidenceRecord, content: OpeningContent, answers: Answers): void {
  if (answers === null) return;
  const st = createOpeningState(r, content, "modal");
  st.show();
  for (const t of answers.know ?? []) st.save("know", t);
  for (const t of answers.wonder ?? []) st.save("wonder", t);
  st.dismiss();
}

let clock = 1795000000000;
const ev = (r: EvidenceRecord, name: string, data: unknown) => r.appendStreamEvent({ name, data, at: (clock += 1000) });
function wildfireRun(r: EvidenceRecord, drought = "Mild Drought"): void {
  const zones = [drought, "Mild Drought"].map((d) => ({ terrainType: "Plains", vegetation: "Shrub", droughtLevel: d }));
  ev(r, "SimulationStarted", { zones, wind: { speed: 0, direction: 0 }, sparks: [{ x: 0.25, y: 0.5, zoneIdx: 0 }, { x: 0.75, y: 0.5, zoneIdx: 1 }] });
  ev(r, "SimulationEnded", { reason: "ByItself", outcome: { durationMinutes: 60, zones: [] } });
}

function wildfire(answers: Answers, runFirst = false): EvidenceEntry[] {
  let t = 1795000000000;
  const r = createRecord({ store: createMemoryStore(), now: () => (t += 1000), sessionId: "synthetic-wildfire" });
  r.setRung("a2p3");
  if (runFirst) wildfireRun(r);
  writeOpening(r, WILDFIRE_OPENING, answers);
  wildfireRun(r);
  wildfireRun(r, "Severe Drought");
  ev(r, "ChartTabShown", null);
  return [...r.entries()];
}

function flood(answers: Answers): EvidenceEntry[] {
  let t = 1796084130000;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "synthetic-flood", runLifecycle: floodRunLifecycle });
  r.setRung("a1p7");
  writeOpening(r, FLOOD_OPENING, answers);
  for (const e of floodStream("runs-start-end.jsonl") as StreamEvent[]) r.appendStreamEvent(e);
  return [...r.entries()];
}

const wfItems = (entries: readonly EvidenceEntry[]) => wildfireExtractor.extract(asRecord(entries));
const flItems = (entries: readonly EvidenceEntry[]) => floodExtractor.extract(floodRecord(entries, "synthetic-flood", "a1p7"));
const opening = (items: readonly EvidenceItem[]) => items.filter((i) => i.descriptor === OPENING);

const ANSWERS = { know: ["Lightning.", "Lightning and dry grass."], wonder: ["Why does wind matter so much?"] };

describe("an opening answer as an evidence item", () => {
  it("wildfire: one item per question (its latest version), given before any run, as written, prompted-neutral, bearing on nothing", () => {
    const entries = wildfire(ANSWERS);
    const items = opening(wfItems(entries));
    expect(items).toHaveLength(2);
    const answers = entries.filter((e) => e.kind === "opening" && e.phase === "answer");
    const shown = entries.find((e) => e.kind === "opening" && e.phase === "shown")!;
    const firstStart = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStarted")!;
    expect(items.map((i) => i.text)).toEqual(["Lightning and dry grass.", "Why does wind matter so much?"]);
    for (const i of items) {
      expect(itemProblem(i)).toBeNull();
      expect(i).toMatchObject({ kind: "E5", bearsOn: [], beforeAnyRun: true, assistance: "prompted-neutral" });
      expect(i.seqs[0]).toBe(shown.seq);
      expect(i.seqs[1]).toBeLessThan(firstStart.seq);
    }
    expect(items.map((i) => i.facets)).toEqual([{ question: ["know"] }, { question: ["wonder"] }]);
    // The latest version, not the first.
    expect(items[0]!.seqs[1]).toBe(answers.filter((a) => a.kind === "opening" && a.phase === "answer" && a.questionId === "know").at(-1)!.seq);
  });

  it("wildfire: an answer given after a run began is marked not before any run", () => {
    const items = opening(wfItems(wildfire(ANSWERS, true)));
    expect(items).toHaveLength(2);
    for (const i of items) expect(i.beforeAnyRun).toBe(false);
  });

  it("flood: the same, before the record's first run", () => {
    const entries = flood({ know: ["Heavy rain for days."], wonder: ["Can levees make it worse?"] });
    const items = opening(flItems(entries));
    expect(items.map((i) => [i.text, i.beforeAnyRun, i.facets])).toEqual([
      ["Heavy rain for days.", true, { question: ["know"] }],
      ["Can levees make it worse?", true, { question: ["wonder"] }],
    ]);
    for (const i of items) expect(itemProblem(i)).toBeNull();
  });

  it("dismissed with the answers empty: no item", () => {
    expect(opening(wfItems(wildfire({ know: ["  "], wonder: [] })))).toEqual([]);
    expect(opening(flItems(flood({})))).toEqual([]);
  });

  it("feeds no rule: no packet holds it, and the ratings and profile are those of the same record without the opening", () => {
    // Plan 019, unit G7: a1p7's own drafted offer (flooding-model/reporting/offers.ts). It equals the stand-in used
    // before G7, which was:
    //   // No flood offer is written for a1p7 (...offers.ts has a2p1 and a4p5 only); a1p7's pages.json parameters
    //   // (tabs [maps,graph], maxLevees 0) are a2p1's, so a2p1's offer is used with a1p7's name.
    //   const floodA1p7: ActivityOffer = { ...floodOffer("a2p1"), activity: { sim: "flooding-model", page: "a1p7" } };
    const floodA1p7: ActivityOffer = floodOffer("a1p7");
    expect(floodA1p7).toEqual({ ...floodOffer("a2p1"), activity: { sim: "flooding-model", page: "a1p7" } });
    const cases: [string, RecordRead, RecordRead, ActivityOffer, (r: RecordRead) => readonly EvidenceItem[]][] = [
      ["wildfire-model", asRecord(wildfire(ANSWERS)), asRecord(wildfire(null)), wildfireOffer("a2p3"), (r) => wildfireExtractor.extract(r)],
      ["flooding-model", floodRecord(flood(ANSWERS), "synthetic-flood", "a1p7"), floodRecord(flood(null), "synthetic-flood", "a1p7"), floodA1p7, (r) => floodExtractor.extract(r)],
    ];
    for (const [sim, withIt, without, offer, extract] of cases) {
      const run = (record: RecordRead) => {
        const items = extract(record);
        const { ratings, profile } = rate(RULES, { offers: [offer], records: [record], items });
        return { items, ratings, profile, report: assembleReport({ records: [record], items, ratings }) };
      };
      const a = run(withIt);
      const b = run(without);
      expect(opening(a.items).length, sim).toBe(2);
      expect(groupIntoPackets(a.items, "activity").flatMap((p) => p.items).filter((i) => i.descriptor === OPENING), sim).toEqual([]);
      const view = (r: typeof a) => r.ratings.map((x) => [x.scope.kind, x.indicator, x.state, (x as { level?: string }).level ?? null, x.basis.length]);
      expect(view(a), sim).toEqual(view(b));
      expect(view(a).length, sim).toBeGreaterThan(0);
      const prof = (r: typeof a) => r.profile.map((x) => [x.scope.kind, x.indicator, x.itemIds.length, x.distinctPieces, x.opportunity]);
      expect(prof(a), sim).toEqual(prof(b));
      // The report holds the items, and no indicator section lists them.
      const ids = new Set(opening(a.report.items).map((i) => i.id));
      expect(ids.size, sim).toBe(2);
      const listed = a.report.learners.flatMap((l) => [...l.activities, ...l.simulations].flatMap((s) => s.indicators.flatMap((x) => x.itemIds)));
      expect(listed.filter((id) => ids.has(id)), sim).toEqual([]);
    }
  });
});

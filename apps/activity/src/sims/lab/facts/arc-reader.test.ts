// Plan 030 LB (docs/completion/030-LB.md): the Lab's per-run readers for the arc (./arc-reader.ts), on SYNTHETIC records
// built through the app's own evidence record (every value invented; the reads have the shape of contracts
// LabTimeCourseEntry and are checked by evidence/time-course.ts as the page's would be). Each reader has a MUTATION
// check: one field of one read moved across the reader's threshold flips the answer (so a reader that ignored that field
// would fail here). The real browser-recorded runs are read by ./arc-reader-recorded.test.ts.
import { LAB_CLAIM_MAP, LAB_SEEN_ENOUGH_RULES, LAB_START_LEVEL_PAIR, LAB_TEMPLATE_HIGH, LAB_TEMPLATE_LOW, type LabStateRead, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { labTimeCourseDraft } from "../../../evidence/time-course";
import { labRunLifecycle } from "../run-lifecycle";
import { deriveLabFacts } from "./fold";
import { labArcCanTell, labArcReading, labArcReads, labRunShown, labStartLevelPairShown } from "./arc-reader";

const PERM = "state/low-res/permeability.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

function labRecord(page: string): EvidenceRecord {
  let t = 1796700000000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "lab-arc-reader", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
}
const wt = (ticks: number, standing: number, template: string, bankRainInRiver = 0): LabStateRead => ({
  ticks,
  template,
  bankColumns: 253,
  saturatedBankColumns: standing + 3,
  standingBankColumns: standing,
  riverTopY: -21,
  farmStanding: null,
  pavementStanding: null,
  bankRainInRiver,
});
const perm = (ticks: number, farm: number, pavement: number): LabStateRead => ({
  ticks,
  template: PERM,
  bankColumns: null,
  saturatedBankColumns: null,
  standingBankColumns: null,
  riverTopY: null,
  farmStanding: farm,
  pavementStanding: pavement,
  bankRainInRiver: null,
});

// One span: Start (its setup), a "moment" read (optional), Stop and a "pause" read, Reset. Returns the span's startedSeq.
function span(r: EvidenceRecord, setup: { rainProbability: number; template: string | null }, reads: { moment?: LabStateRead; pause: LabStateRead }): number {
  const start = r.appendStreamEvent(ev("StartedModel", setup))!;
  if (reads.moment) r.append(labTimeCourseDraft(start.seq, reads.moment, "moment"));
  const stop = r.appendStreamEvent(ev("StoppedModel", setup))!;
  r.append(labTimeCourseDraft(stop.seq, reads.pause, "pause"));
  r.appendStreamEvent(ev("ReloadedModel", setup));
  return start.seq;
}
const LOW = { rainProbability: 0.5, template: LAB_TEMPLATE_LOW };
const HIGH = { rainProbability: 0.5, template: LAB_TEMPLATE_HIGH };

describe("plan 030 LB: which Lab statements have a per-run reader, and where", () => {
  it("every Lab statement of the claim map has one on its reveal's page; nothing elsewhere", () => {
    expect(LAB_CLAIM_MAP.claims.map((c) => c.id)).toEqual(["ST-F-010", "ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]);
    const table = LAB_CLAIM_MAP.claims.map((c) => [c.id, labArcReads(c.id, "a2p5"), labArcReads(c.id, "a3p2")]);
    expect(table).toEqual([
      ["ST-F-010", true, false],
      ["ST-F-034", true, false],
      ["ST-F-035", false, true],
      ["ST-F-043", true, false],
      ["ST-F-044", true, false],
    ]);
    // The four single-read readers are exactly the seen-enough rules; the fifth is the pair reader.
    expect(LAB_SEEN_ENOUGH_RULES.map((r) => r.claim).sort()).toEqual(["ST-F-034", "ST-F-035", "ST-F-043", "ST-F-044"]);
    expect(LAB_START_LEVEL_PAIR).toEqual({ claim: "ST-F-010", page: "a2p5", low: LAB_TEMPLATE_LOW, high: LAB_TEMPLATE_HIGH });
  });

  it("canTell: off a statement's reveal page, true; on it with a reader, true; a statement with no Lab claim record, false", () => {
    expect(labArcCanTell("ST-F-035", "a2p5")).toBe(true);
    expect(labArcCanTell("ST-F-034", "a2p5")).toBe(true);
    expect(labArcCanTell("ST-F-010", "a2p5")).toBe(true);
    expect(labArcCanTell("ST-F-001", "a2p5")).toBe(false);
    expect(labArcReading([], "a3p2", 1).canTell("ST-F-034")).toBe(true);
  });
});

describe("plan 030 LB: the single-read readers, per span", () => {
  it("a3p2, ST-F-035: a span whose read has more water standing on the pavement than on the farm; mutation: equal counts do not", () => {
    const r = labRecord("a3p2");
    const one = span(r, { rainProbability: 0.5, template: null }, { moment: perm(295, 33, 170), pause: perm(320, 30, 160) });
    const two = span(r, { rainProbability: 0.5, template: null }, { pause: perm(40, 2, 2) });
    expect([...labRunShown(r.entries(), "a3p2", one)]).toEqual(["ST-F-035"]);
    expect([...labRunShown(r.entries(), "a3p2", two)]).toEqual([]);
    // Mutation: the one read of span two moved across the threshold (pavement 3 > farm 2): now shown.
    const m = labRecord("a3p2");
    const three = span(m, { rainProbability: 0.5, template: null }, { pause: perm(40, 2, 3) });
    expect([...labRunShown(m.entries(), "a3p2", three)]).toEqual(["ST-F-035"]);
    // Any read of the span counts, not only its first: a moment read that does not hold, then a pause read that does.
    const four = span(m, { rainProbability: 0.5, template: null }, { moment: perm(100, 5, 5), pause: perm(320, 30, 160) });
    expect([...labRunShown(m.entries(), "a3p2", four)]).toEqual(["ST-F-035"]);
    // The ordinary card's moments are unchanged: the FIRST read on the page only.
    expect(deriveLabFacts(r.entries(), "a3p2").moments.map((x) => [x.claim, x.startedSeq])).toEqual([["ST-F-035", one]]);
  });

  it("a3p2's run, read on a2p5: no span of a2p5, nothing shown", () => {
    const r = labRecord("a3p2");
    const one = span(r, { rainProbability: 0.5, template: null }, { pause: perm(295, 33, 170) });
    expect([...labRunShown(r.entries(), "a2p5", one)]).toEqual([]);
  });

  it("a2p5, ST-F-034 and ST-F-044 (water at the surface on a bank at High) per span, also a LATER span; mutation: standing 0 does not, nor at Low", () => {
    const r = labRecord("a2p5");
    const one = span(r, HIGH, { moment: wt(1040, 2, LAB_TEMPLATE_HIGH), pause: wt(1100, 5, LAB_TEMPLATE_HIGH) });
    const two = span(r, HIGH, { pause: wt(1200, 7, LAB_TEMPLATE_HIGH) });
    const three = span(r, HIGH, { pause: wt(300, 0, LAB_TEMPLATE_HIGH) });
    const four = span(r, LOW, { pause: wt(1200, 7, LAB_TEMPLATE_LOW) });
    expect([...labRunShown(r.entries(), "a2p5", one)].sort()).toEqual(["ST-F-034", "ST-F-044"]);
    // The ordinary card's moment is span one's only; the arc's reader also sees span two.
    expect([...labRunShown(r.entries(), "a2p5", two)].sort()).toEqual(["ST-F-034", "ST-F-044"]);
    expect([...labRunShown(r.entries(), "a2p5", three)]).toEqual([]);
    // At Low the water-table rule does not hold (it is the High template's), whatever the count.
    expect(labRunShown(r.entries(), "a2p5", four).has("ST-F-034")).toBe(false);
  });

  it("a2p5, ST-F-043 (bank rain in the river) at any level; mutation: bankRainInRiver 0 does not", () => {
    const r = labRecord("a2p5");
    const one = span(r, LOW, { moment: wt(183, 0, LAB_TEMPLATE_LOW, 1), pause: wt(200, 0, LAB_TEMPLATE_LOW, 3) });
    const two = span(r, HIGH, { pause: wt(150, 0, LAB_TEMPLATE_HIGH, 0) });
    expect([...labRunShown(r.entries(), "a2p5", one)]).toEqual(["ST-F-043"]);
    expect([...labRunShown(r.entries(), "a2p5", two)]).toEqual([]);
  });
});

describe("plan 030 LB: ST-F-010's two-run reader (LAB_START_LEVEL_PAIR)", () => {
  it("Low then High, same rain: High standing at 1040, Low dry at 1100 -> the LATER span (High) showed it; the earlier did not", () => {
    const r = labRecord("a2p5");
    const low = span(r, LOW, { pause: wt(1100, 0, LAB_TEMPLATE_LOW) });
    const high = span(r, HIGH, { moment: wt(1040, 2, LAB_TEMPLATE_HIGH), pause: wt(1060, 3, LAB_TEMPLATE_HIGH) });
    expect(labRunShown(r.entries(), "a2p5", high).has("ST-F-010")).toBe(true);
    expect(labRunShown(r.entries(), "a2p5", low).has("ST-F-010")).toBe(false);
  });

  it("High then Low: the Low span (later) showed it", () => {
    const r = labRecord("a2p5");
    const high = span(r, HIGH, { pause: wt(1040, 2, LAB_TEMPLATE_HIGH) });
    const low = span(r, LOW, { pause: wt(1300, 0, LAB_TEMPLATE_LOW) });
    expect(labRunShown(r.entries(), "a2p5", low).has("ST-F-010")).toBe(true);
    expect(labRunShown(r.entries(), "a2p5", high).has("ST-F-010")).toBe(false);
  });

  it("mutations: the Low read one tick earlier than the High's first standing read; the Low run wet; other rain; both Low; no rain recorded -> not shown", () => {
    const base = (lowTicks: number, lowStanding: number, lowRain: number | null, highTemplate = LAB_TEMPLATE_HIGH): boolean => {
      const r = labRecord("a2p5");
      span(r, { rainProbability: 0.5, template: highTemplate }, { pause: wt(1040, 2, highTemplate) });
      const low = span(r, { rainProbability: lowRain as number, template: LAB_TEMPLATE_LOW }, { pause: wt(lowTicks, lowStanding, LAB_TEMPLATE_LOW) });
      return labRunShown(r.entries(), "a2p5", low).has("ST-F-010");
    };
    expect(base(1040, 0, 0.5)).toBe(true);
    expect(base(1039, 0, 0.5)).toBe(false);
    expect(base(1040, 1, 0.5)).toBe(false);
    expect(base(1040, 0, 0.7)).toBe(false);
    expect(base(1040, 0, 0.5, LAB_TEMPLATE_LOW)).toBe(false);
    expect(base(1040, 0, null)).toBe(false);
  });

  it("the High run never wet: not shown; labStartLevelPairShown reads the spans the fold gives", () => {
    const r = labRecord("a2p5");
    span(r, HIGH, { pause: wt(500, 0, LAB_TEMPLATE_HIGH) });
    const low = span(r, LOW, { pause: wt(1300, 0, LAB_TEMPLATE_LOW) });
    const facts = deriveLabFacts(r.entries(), "a2p5");
    expect(labStartLevelPairShown(facts.spans, facts.spans.find((s) => s.startedSeq === low)!)).toBe(false);
  });
});

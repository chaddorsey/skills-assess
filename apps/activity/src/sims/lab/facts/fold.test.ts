// Plan 016, unit L4 (section 6b.3, done-when): the Lab's facts member over records built through the app's own evidence
// record: the a2p5 capture of L0 (`fixtures/lab/log-stream-a2p5.jsonl`) gives two spans with the settings of their
// opening `StartedModel`s; a record with no Lab event gives an empty fold; the Lab's `time-course` reads are tied to
// their spans and the seen-enough moments are the first read at which each page's condition holds; flood's facts of the
// companion record equal flood's facts of the same record without its Lab entries; every flood time-course entry in
// the fixtures still validates and keeps its bytes.
import { readdirSync, readFileSync } from "node:fs";
import type { EvidenceEntry, LabStateRead, StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "../../../evidence/export";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { COMPANION_FIXTURE, labStream, ROOT } from "../../../evidence/frames.testkit";
import { labTimeCourseDraft, orderedTimeCourse, timeCourseLinkProblem, timeCourseProblem } from "../../../evidence/time-course";
import { floodFacts } from "../../flooding-model/facts/index";
import { labRunLifecycle } from "../run-lifecycle";
import { labAdapter } from "../adapter";
import { labFacts } from "./index";
import { deriveLabFacts, labRunOpen } from "./fold";
import { labConditionHolds, labRulesHolding } from "./seen-enough";

const HIGH = "state/low-res/water-table-high.json";
const LOW = "state/low-res/water-table-low.json";
const PERM = "state/low-res/permeability.json";
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });

function labRecord(page: string): EvidenceRecord {
  let t = 1796600000000;
  const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++t, sessionId: "lab-facts-test", runLifecycle: labRunLifecycle });
  r.setRung(page);
  return r;
}
const lastSeq = (r: EvidenceRecord): number => r.entries().at(-1)!.seq;
// Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md): + bankRainInRiver (0 unless given; null on the permeability template).
const wt = (ticks: number, standing: number, template = HIGH, bankRainInRiver = 0): LabStateRead => ({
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

describe("the Lab's facts member (plan 016, unit L4)", () => {
  it("the adapter names it; fold, runOpen, seen-enough and the in-frame reader are the Lab's own", () => {
    expect(labAdapter.facts).toBe(labFacts);
    expect(labFacts.fold).toBe(deriveLabFacts);
    expect(labFacts.runOpen).toBe(labRunOpen);
    expect(labFacts.seenEnough.holding).toBe(labRulesHolding);
    expect(labFacts.series.draft).toBe(labTimeCourseDraft);
    expect("pausedPastPeak" in labFacts).toBe(false);
  });

  it("the a2p5 capture: span 1 {rainProbability 0.5, the low template}, span 2 {1, the high template}, both completed, none open", () => {
    const r = labRecord("a2p5");
    for (const e of labStream()) r.appendStreamEvent(e);
    const f = deriveLabFacts(r.entries(), "a2p5");
    expect(f.spans.map((s) => [s.run, s.status, s.settings])).toEqual([
      [1, "completed", { rainProbability: 0.5, template: LOW }],
      [2, "completed", { rainProbability: 1, template: HIGH }],
    ]);
    expect(f.moments).toEqual([]);
    expect(labRunOpen(r.entries())).toBe(false);
    // On another page the same record has no span.
    expect(deriveLabFacts(r.entries(), "a3p2").spans).toEqual([]);
  });

  it("a record with no Lab event gives an empty fold", () => {
    const r = labRecord("a2p5");
    expect(deriveLabFacts(r.entries(), "a2p5")).toEqual({ sim: "lab", page: "a2p5", spans: [], moments: [] });
    expect(deriveLabFacts([], "a3p2")).toEqual({ sim: "lab", page: "a3p2", spans: [], moments: [] });
    expect(labRunOpen([])).toBe(false);
  });

  it("reads tie to their spans (pause and moment to the open span, cut to the span the Reset closed); ST-F-034's moment is the first read at High with standing water on a bank", () => {
    const r = labRecord("a2p5");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: HIGH }));
    const start = lastSeq(r);
    r.appendStreamEvent(ev("StoppedModel", { rainProbability: 0.5, template: HIGH }));
    const pause = r.append(labTimeCourseDraft(lastSeq(r), wt(976, 0), "pause"));
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: HIGH }));
    const resume = lastSeq(r);
    const moment = r.append(labTimeCourseDraft(resume, wt(1037, 2), "moment"));
    expect(labRunOpen(r.entries())).toBe(true);
    r.appendStreamEvent(ev("ReloadedModel", { rainProbability: 0.5, template: HIGH }));
    const cut = r.append(labTimeCourseDraft(lastSeq(r), wt(1098, 9), "cut"));
    const f = deriveLabFacts(r.entries(), "a2p5");
    expect(f.spans).toHaveLength(1);
    expect(f.spans[0]!.reads.map((x) => [x.readAt, x.courseSeq, x.ticks])).toEqual([
      ["pause", pause.seq, 976],
      ["moment", moment.seq, 1037],
      ["cut", cut.seq, 1098],
    ]);
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ST-F-034's moment only): ST-F-044 reuses the condition, so the same read is its moment too.
    expect(f.moments).toEqual([
      { claim: "ST-F-034", condition: "water-table-at-surface", run: 1, at: 1037, how: "state-read", startedSeq: start, courseSeq: moment.seq, readAt: "moment" },
      { claim: "ST-F-044", condition: "water-table-at-surface", run: 1, at: 1037, how: "state-read", startedSeq: start, courseSeq: moment.seq, readAt: "moment" },
    ]);
  });

  it("ST-F-035's moment on a3p2: the first read with more standing on the pavement than on the farm (L0 lab3: 170 against 33 at tick 295)", () => {
    const r = labRecord("a3p2");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5 }));
    r.appendStreamEvent(ev("StoppedModel", { rainProbability: 0.5 }));
    r.append(labTimeCourseDraft(lastSeq(r), perm(120, 40, 40), "pause"));
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5 }));
    const m = r.append(labTimeCourseDraft(lastSeq(r), perm(295, 33, 170), "moment"));
    const f = deriveLabFacts(r.entries(), "a3p2");
    expect(f.moments.map((x) => [x.claim, x.condition, x.run, x.at, x.courseSeq])).toEqual([["ST-F-035", "pavement-standing-over-farm", 1, 295, m.seq]]);
    // The a2p5 rule never holds on a3p2's reads, nor ST-F-035's on a2p5.
    expect(deriveLabFacts(r.entries(), "a2p5").moments).toEqual([]);
  });

  it("the conditions, read by read", () => {
    expect(labConditionHolds("water-table-at-surface", wt(1037, 1))).toBe(true);
    expect(labConditionHolds("water-table-at-surface", wt(1037, 0))).toBe(false);
    expect(labConditionHolds("water-table-at-surface", wt(1037, 5, LOW))).toBe(false);
    expect(labConditionHolds("pavement-standing-over-farm", perm(295, 33, 170))).toBe(true);
    expect(labConditionHolds("pavement-standing-over-farm", perm(600, 0, 0))).toBe(false);
    expect(labConditionHolds("pavement-standing-over-farm", wt(10, 3))).toBe(false);
    // Unit G4 (owner, 2026-12-08, P1 (a); docs/completion/019-G4.md; was ["ST-F-034"]).
    expect(labRulesHolding(wt(1037, 1), "a2p5").map((x) => x.claim)).toEqual(["ST-F-034", "ST-F-044"]);
    expect(labRulesHolding(wt(1037, 1), "a3p2")).toEqual([]);
  });

  it("plan 019 unit G4: bank-rain-in-river (ST-F-043) holds at a read with bank rain in the river, at any starting level", () => {
    const LOW = "state/low-res/water-table-low.json";
    expect(labConditionHolds("bank-rain-in-river", wt(244, 0, LOW, 1))).toBe(true);
    expect(labConditionHolds("bank-rain-in-river", wt(244, 0, LOW, 0))).toBe(false);
    expect(labConditionHolds("bank-rain-in-river", perm(295, 33, 170))).toBe(false);
    expect(labRulesHolding(wt(244, 0, LOW, 3), "a2p5").map((x) => x.claim)).toEqual(["ST-F-043"]);
    expect(labRulesHolding(wt(1037, 1, HIGH, 3), "a2p5").map((x) => x.claim)).toEqual(["ST-F-034", "ST-F-044", "ST-F-043"]);
    // Its moment in a record: the first read of the span with bank rain in the river.
    const r = labRecord("a2p5");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: LOW }));
    const start = lastSeq(r);
    const m = r.append(labTimeCourseDraft(start, wt(244, 0, LOW, 2), "moment"));
    expect(deriveLabFacts(r.entries(), "a2p5").moments.map((x) => [x.claim, x.condition, x.at, x.courseSeq])).toEqual([["ST-F-043", "bank-rain-in-river", 244, m.seq]]);
  });

  it("plan 019 unit G4: an entry written before G4 (no bankRainInRiver) is still accepted and exported without the key; a bad value is refused", () => {
    const r = labRecord("a2p5");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5, template: HIGH }));
    const e = r.append(labTimeCourseDraft(lastSeq(r), wt(1037, 1), "moment"));
    const { seq: _s, at: _a, rung: _r, bankRainInRiver: _b, ...older } = e as EvidenceEntry & { bankRainInRiver: unknown };
    expect(timeCourseProblem(older)).toBeNull();
    expect(JSON.stringify(orderedTimeCourse(older as never))).not.toContain("bankRainInRiver");
    expect(timeCourseProblem({ ...older, bankRainInRiver: -1 })).toBe("bankRainInRiver is neither null nor a whole number from 0");
    expect(timeCourseProblem({ ...older, bankRainInRiver: 2 })).toBeNull();
  });
});

describe("the Lab's time-course variant (evidence/time-course.ts)", () => {
  it("is written in its fixed key order, and refused when malformed or not tied to its kind of student-event", () => {
    const r = labRecord("a3p2");
    r.appendStreamEvent(ev("StartedModel", { rainProbability: 0.5 }));
    const started = lastSeq(r);
    const e = r.append(labTimeCourseDraft(started, perm(295, 33, 170), "moment"));
    const { seq: _s, at: _a, rung: _r, ...body } = e;
    // Unit G4 (owner, 2026-12-08, P2 (a); docs/completion/019-G4.md; was without "bankRainInRiver"): + "bankRainInRiver", last.
    expect(Object.keys(body)).toEqual(["kind", "sim", "actor", "endedSeq", "readAt", "ticks", "template", "bankColumns", "saturatedBankColumns", "standingBankColumns", "riverTopY", "farmStanding", "pavementStanding", "bankRainInRiver"]);
    expect(() => r.append(labTimeCourseDraft(started, perm(296, 33, 170), "moment"))).toThrow(/already has a Lab time-course entry read at moment/);
    expect(() => r.append(labTimeCourseDraft(started, perm(296, 33, 170), "pause"))).toThrow(/is not a StoppedModel/);
    expect(timeCourseProblem({ ...body, points: 3 })).toBe('field "points" is not part of a Lab time-course entry');
    expect(timeCourseProblem({ ...body, readAt: "end" })).toBe("readAt is not one of pause, cut, moment");
    expect(timeCourseProblem({ ...body, farmStanding: null })).toBe("farmStanding, pavementStanding are not all null or all present");
    expect(timeCourseProblem({ ...body, ticks: -1 })).toBe("ticks is not a whole number from 0");
    expect(timeCourseLinkProblem({ ...body, endedSeq: 999 }, r.entries())).toBe("endedSeq 999 is not a StartedModel in the record");
  });

  it("every flood time-course entry in the fixtures still validates, links and keeps its bytes", () => {
    const dir = new URL("fixtures/flooding-model/", ROOT);
    const files = readdirSync(dir).filter((f) => f.endsWith(".jsonl") || f.endsWith(".entries.json"));
    const lists = [
      ...files.map((f) => {
        const text = readFileSync(new URL(f, dir), "utf8");
        return f.endsWith(".jsonl") ? (text.split("\n").filter((l) => l.trim() !== "").map((l) => JSON.parse(l)) as EvidenceEntry[]) : (JSON.parse(text) as EvidenceEntry[]);
      }),
      JSON.parse(readFileSync(new URL("fixtures/claims-map/tiers-a2p1.entries.json", ROOT), "utf8")) as EvidenceEntry[],
    ];
    let n = 0;
    for (const entries of lists) {
      entries.forEach((e, i) => {
        if (e.kind !== "time-course") return;
        n++;
        expect(timeCourseProblem(e)).toBeNull();
        expect(timeCourseLinkProblem(e, entries.slice(0, i))).toBeNull();
        const { seq: _s, at: _a, rung: _r, ...body } = e;
        expect(JSON.stringify(orderedTimeCourse(body as never))).toBe(JSON.stringify(body));
      });
    }
    expect(n).toBe(12);
  });
});

describe("flood's facts beside the Lab's frame (companion-synthetic.jsonl)", () => {
  it("flood's facts of the companion record equal flood's facts of the same record without its Lab entries", () => {
    const entries = parseJsonl(readFileSync(COMPANION_FIXTURE, "utf8"));
    const without = entries.filter((e) => !((e.kind === "student-event" || e.kind === "saved") && e.frame === "lab"));
    expect(without.length).toBeLessThan(entries.length);
    expect(floodFacts.fold(entries, "open")).toEqual(floodFacts.fold(without, "open"));
  });
});

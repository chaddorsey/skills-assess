// Plan 011, unit F7: the `time-course` entry (time-course.ts): its kind, its
// builder, its runtime check on its own, through the record's append and
// through parseJsonl; at most one per run; an old export still loads; the size
// bound, on F6's two real runs and on the largest values a run could hold.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVIDENCE_KINDS, FLOOD_TIME_COURSE_FORMAT, type EvidenceDraft, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { CAPTURED_FIXTURE, floodPageEntriesWithSeries, seriesThroughTheReader, streamOf } from "../sims/flooding-model/facts-fixtures.testkit";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord, type EvidenceRecord } from "./record";
import { createMemoryStore } from "./store";
import {
  expectedPointsOf,
  orderedTimeCourse,
  roundValue,
  timeCourseDraft,
  timeCourseLinkProblem,
  timeCourseProblem,
  timeCourseWanted,
  type TimeCourseSeries,
} from "./time-course";

const FIX = new URL("../../../../fixtures/", import.meta.url);
const ev = (name: string, data: unknown = null): StreamEvent => ({ name, data, at: 0 });
const started = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 3, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ended = (hours = 3) => ev("SimulationEnded", { reason: "ByItself", outcome: { timeInDays: hours / 24, timeInHours: hours, floodAreaAcres: 0 } });

let t = 1_000;
const fresh = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f7-test", runLifecycle: floodRunLifecycle });
  r.setRung("a1p7");
  return r;
};
// A record with one run ended by itself; returns it and its end entry.
const oneRun = (): { r: EvidenceRecord; end: EvidenceEntry } => {
  const r = fresh();
  r.appendStreamEvent(started);
  const end = r.appendStreamEvent(ended())!;
  return { r, end };
};
const small: TimeCourseSeries = { points: 4, holes: 1, nonFinite: 0, area: [0, 1.23456, null, 2.0004], gauges: [[5.4683, 5.4683, 6, 7], [9.8, 9.9, 10, 10.1]] };

describe("the time-course kind", () => {
  // `opening` was last until the merge of saved-runs (docs/completion/MERGE-005-012.md); it is now 17, before plan 005's kinds.
  it("is an evidence kind, placed just before opening", () => {
    expect(EVIDENCE_KINDS).toContain("time-course");
    expect(EVIDENCE_KINDS.indexOf("time-course")).toBe(16);
    expect(EVIDENCE_KINDS.indexOf("opening")).toBe(17);
  });
});

describe("timeCourseDraft and timeCourseProblem", () => {
  it("rounds every value to the format's decimals, carries the dataset's units and factors, and is the activity's", () => {
    const d = timeCourseDraft(8, small);
    expect(d).toEqual({
      kind: "time-course",
      sim: "flooding-model",
      actor: "activity",
      endedSeq: 8,
      points: 4,
      holes: 1,
      nonFinite: 0,
      areaUnit: "acres",
      areaFactor: 0.00024709661477637757,
      gaugeUnit: "feet",
      gaugeFactor: 3.281,
      decimals: 3,
      area: [0, 1.235, null, 2],
      gauges: [[5.468, 5.468, 6, 7], [9.8, 9.9, 10, 10.1]],
    });
    expect(timeCourseProblem(d)).toBeNull();
    expect(Object.is(roundValue(-0.0001), 0)).toBe(true);
    expect(roundValue(1361.0743307766244)).toBe(1361.074);
    expect(roundValue(roundValue(695.4728))).toBe(roundValue(695.4728));
    // No student text, no assistance stamp, no score.
    expect(Object.keys(d)).not.toContain("text");
    expect(Object.keys(d)).not.toContain("assistance");
  });

  it("refuses a malformed entry, saying why", () => {
    const good = timeCourseDraft(8, small) as unknown as Record<string, unknown>;
    const bad = (patch: Record<string, unknown>, needle: RegExp) => expect(timeCourseProblem({ ...good, ...patch })).toMatch(needle);
    bad({ score: 3 }, /field "score" is not part of a time-course entry/);
    bad({ text: "typed" }, /field "text"/);
    const { gauges: _g, ...noGauges } = good;
    expect(timeCourseProblem(noGauges)).toMatch(/field "gauges" is missing/);
    bad({ sim: "wildfire-model" }, /sim is not flooding-model/);
    bad({ actor: "student" }, /actor is not "activity"/);
    bad({ endedSeq: 0 }, /endedSeq is not a seq/);
    bad({ points: 0 }, /points is not a whole number from 1/);
    bad({ holes: -1 }, /holes/);
    bad({ nonFinite: 0.5 }, /nonFinite/);
    bad({ areaFactor: 0.000247105 }, /the area is not in acres with the dataset's factor/);
    bad({ areaUnit: "hectares" }, /the area is not in acres/);
    bad({ gaugeUnit: "metres" }, /the gauges are not in feet/);
    bad({ decimals: 2 }, /decimals is not 3/);
    bad({ area: [0, 1, 2] }, /area has 3 values, not points \(4\)/);
    bad({ area: [0, 1.2345, null, 2] }, /area\[1\] is not rounded to 3 decimals/);
    bad({ area: [0, "1", null, 2] }, /area\[1\] is neither null nor a finite number/);
    bad({ gauges: [[1, 2, 3, 4], [1, 2, 3]] }, /gauges\[1\] has 3 values/);
    bad({ gauges: "x" }, /gauges is not a list/);
    bad({ holes: 0 }, /the series hold 1 nulls, not holes \+ nonFinite \(0 \+ 0\)/);
    bad({ area: new Array(4).fill(1), gauges: [new Array(4).fill(1)], points: 4, holes: 0, nonFinite: 0, extra: undefined }, /field "extra"/);
    // Every other kind passes untouched.
    expect(timeCourseProblem({ kind: "opening", whatever: 1 })).toBeNull();
  });

  it("refuses an entry over the size bound", () => {
    const big = timeCourseDraft(8, { points: 2000, holes: 0, nonFinite: 0, area: new Array(2000).fill(12345.678), gauges: [new Array(2000).fill(12.345)] });
    expect(timeCourseProblem(big)).toMatch(new RegExp(`more than ${FLOOD_TIME_COURSE_FORMAT.maxEntryBytes}`));
  });

  it("orderedTimeCourse writes the keys in the type's order", () => {
    const d = timeCourseDraft(8, small);
    const shuffled = Object.fromEntries(Object.entries(d).reverse()) as typeof d;
    expect(Object.keys(orderedTimeCourse(shuffled))).toEqual(Object.keys(d));
  });

  it("expectedPointsOf is the end's timeInHours + 1, or null", () => {
    expect(expectedPointsOf({ reason: "ByItself", outcome: { timeInHours: 336 } })).toBe(337);
    expect(expectedPointsOf({ reason: "ByItself", outcome: {} })).toBeNull();
    expect(expectedPointsOf(null)).toBeNull();
    expect(expectedPointsOf({ outcome: { timeInHours: 3.5 } })).toBeNull();
  });
});

describe("through the record", () => {
  it("is appended after the run's natural end, tied to it by seq, as the activity's entry; it is not a student event and not a run", () => {
    const { r, end } = oneRun();
    const e = r.append(timeCourseDraft(end.seq, small));
    expect(e.kind).toBe("time-course");
    expect(Object.keys(e)).toEqual(["seq", "at", "rung", "kind", "sim", "actor", "endedSeq", "points", "holes", "nonFinite", "areaUnit", "areaFactor", "gaugeUnit", "gaugeFactor", "decimals", "area", "gauges"]);
    expect(e.rung).toBe("a1p7");
    expect(r.entries().filter((x) => x.kind === "student-event")).toHaveLength(2);
    expect(r.entries().filter((x) => x.kind === "abandoned")).toHaveLength(0);
    // The run tracker still sees one run, and a Restart then abandons nothing.
    r.appendStreamEvent(ev("SimulationRestarted"));
    expect(r.entries().filter((x) => x.kind === "abandoned")).toHaveLength(0);
    const text = exportJsonl(r.entries());
    expect(exportJsonl(parseJsonl(text))).toBe(text);
  });

  it("refuses a second entry for the same run, and one naming no natural end, before it takes a seq", () => {
    const { r, end } = oneRun();
    r.append(timeCourseDraft(end.seq, small));
    const n = r.entries().length;
    expect(() => r.append(timeCourseDraft(end.seq, small))).toThrow(/time-course entry refused: the run ended at #\d+ already has a time-course entry/);
    expect(() => r.append(timeCourseDraft(end.seq - 1, small))).toThrow(/time-course entry refused: endedSeq \d+ is not a natural end/);
    expect(() => r.append(timeCourseDraft(999, small))).toThrow(/is not a natural end/);
    expect(() => r.append({ ...timeCourseDraft(end.seq, small), area: [1] } as EvidenceDraft)).toThrow(/time-course entry refused: area has 1 values/);
    expect(r.entries()).toHaveLength(n);
  });

  it("an end by Restart is not a natural end", () => {
    const r = fresh();
    r.appendStreamEvent(started);
    const cut = r.appendStreamEvent(ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} }))!;
    expect(() => r.append(timeCourseDraft(cut.seq, small))).toThrow(/is not a natural end/);
  });

  it("parseJsonl names the line of a malformed or duplicated time-course entry", () => {
    const { r, end } = oneRun();
    r.append(timeCourseDraft(end.seq, small));
    const text = exportJsonl(r.entries());
    const lines = text.trimEnd().split("\n");
    const dup = JSON.parse(lines.at(-1)!);
    expect(() => parseJsonl(text + JSON.stringify({ ...dup, seq: dup.seq + 1 }) + "\n")).toThrow(new RegExp(`line ${lines.length + 1}: time-course entry refused: the run ended at #${end.seq} already has`));
    expect(() => parseJsonl(text.replace('"actor":"activity"', '"actor":"student"'))).toThrow(new RegExp(`line ${lines.length}: time-course entry refused: actor`));
  });

  it("timeCourseWanted: only a natural end that closes a completed run with no entry yet", () => {
    const { r, end } = oneRun();
    expect(timeCourseWanted(r.entries(), end, floodRunLifecycle)).toEqual({ ok: true });
    // A Start after the natural end with no Restart, then another natural end: closes no run (flood's lifecycle).
    r.appendStreamEvent(started);
    const second = r.appendStreamEvent(ended())!;
    expect(timeCourseWanted(r.entries(), second, floodRunLifecycle)).toEqual({ ok: false, reason: "the end closes no completed run" });
    r.append(timeCourseDraft(end.seq, small));
    expect(timeCourseWanted(r.entries(), end, floodRunLifecycle)).toEqual({ ok: false, reason: "the run already has a time-course entry" });
    // A natural end heard with no run open (after a reload) closes none.
    const r2 = fresh();
    const lone = r2.appendStreamEvent(ended())!;
    expect(timeCourseWanted(r2.entries(), lone, floodRunLifecycle).ok).toBe(false);
  });
});

describe("old records and exports", () => {
  it("an export written before F7 loads and writes back byte for byte", () => {
    for (const f of ["wildfire-model/evidence-two-runs.jsonl", "wildfire-model/evidence-statement.jsonl"]) {
      const text = readFileSync(new URL(f, FIX), "utf8");
      const entries = parseJsonl(text);
      expect(entries.some((e) => e.kind === "time-course")).toBe(false);
      expect(exportJsonl(entries), f).toBe(text);
    }
  });

  it("a flood record made before F7 (the captured a1p7 record, F6) loads and writes back byte for byte", () => {
    const text = readFileSync(new URL("../../../../docs/completion/011-F6-data/a1p7-two-runs.record.jsonl", import.meta.url), "utf8");
    const entries = parseJsonl(text);
    expect(entries.length).toBe(15);
    expect(exportJsonl(entries)).toBe(text);
  });

  it("timeCourseLinkProblem ignores every other kind", () => {
    expect(timeCourseLinkProblem({ kind: "statement" }, [])).toBeNull();
  });
});

describe("the size bound (FLOOD_TIME_COURSE_FORMAT.maxEntryBytes)", () => {
  const entriesOf = () => {
    const measured = [1, 2].map((n) => JSON.parse(readFileSync(new URL(`flooding-model/${CAPTURED_FIXTURE}.run${n}-series.json`, FIX), "utf8")));
    const stream = streamOf(readFileSync(new URL(`flooding-model/${CAPTURED_FIXTURE}.jsonl`, FIX), "utf8"));
    return floodPageEntriesWithSeries(stream, "size", "a1p7", measured.map((m) => seriesThroughTheReader(m)));
  };

  it("holds F6's two real runs, as the record stores them (8,056 and 7,804 bytes)", () => {
    const sizes = entriesOf()
      .filter((e) => e.kind === "time-course")
      .map((e) => JSON.stringify(e).length);
    expect(sizes).toEqual([8056, 7804]);
    for (const n of sizes) expect(n).toBeLessThanOrEqual(FLOOD_TIME_COURSE_FORMAT.maxEntryBytes);
  });

  it("holds the largest a 14-day run could store: 337 points, area up to 99,999.999 acres, three gauges up to 999.999 ft, every value at full width", () => {
    const d = timeCourseDraft(123_456, { points: 337, holes: 0, nonFinite: 0, area: new Array(337).fill(99_999.999), gauges: [0, 1, 2].map(() => new Array(337).fill(999.999)) });
    const asStored = JSON.stringify({ seq: 9_999_999, at: 1_796_276_339_908, rung: "a1p7", ...d });
    expect(asStored.length).toBeLessThanOrEqual(FLOOD_TIME_COURSE_FORMAT.maxEntryBytes);
    expect(timeCourseProblem(d)).toBeNull();
  });
});

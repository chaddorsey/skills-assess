// Plan 011, unit F7: the fold's time-course facts (time-course.ts, D6) on small
// SYNTHETIC records, and what the snapshot carries of them: the derived facts,
// never the series.
import { FLOOD_TIME_COURSE_NOT_IN_RECORD, type EvidenceEntry, type FloodTimeCourseFacts } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { checkSchema } from "../../../engine/external/schema-check";
import { createRecord, type EvidenceRecord } from "../../../evidence/record";
import { createMemoryStore } from "../../../evidence/store";
import { timeCourseDraft, type TimeCourseSeries } from "../../../evidence/time-course";
import { SyntheticStream, factsOfStream } from "../facts-fixtures.testkit";
import { floodRunLifecycle } from "../run-lifecycle";
import { deriveFloodFacts } from "./fold";
import schema from "./snapshot.schema.json";
import { buildFloodSnapshot } from "./snapshot";
import { compareTimeCourses, dayOfHour } from "./time-course";

let t = 1_000;
// Replays `s` on `page`; after the n-th natural end, the time course `series[n]` (null: none).
function record(s: SyntheticStream, page: string, series: readonly (TimeCourseSeries | null)[]): EvidenceRecord {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "f7-fold", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  let n = 0;
  for (const e of s.events) {
    const entry = r.appendStreamEvent(e);
    if (entry && e.name === "SimulationEnded" && (e.data as { reason?: string }).reason === "ByItself") {
      const x = series[n++];
      if (x) r.append(timeCourseDraft(entry.seq, x));
    }
  }
  return r;
}
const course = (area: (number | null)[], gauges: (number | null)[][] = [], holes = [area, ...gauges].flat().filter((v) => v === null).length): TimeCourseSeries => ({
  points: area.length,
  holes,
  nonFinite: 0,
  area,
  gauges,
});
const tcOf = (entries: readonly EvidenceEntry[], page: string, i: number) => deriveFloodFacts(entries, page).runs[i]!.outcome.timeCourse;
const facts = (x: unknown) => x as FloodTimeCourseFacts;

describe("a run's time-course facts", () => {
  it("peak in whole acres at its first hour; hours above 1 acre counted (not the span); first and last such hour; days to four places; gauge peaks", () => {
    // Hours 0..7: two separate wet spells; the highest value twice (first at hour 2).
    const area = [0, 1, 40.6, 2, 0.5, 40.6, 1.001, 0];
    const r = record(new SyntheticStream().run({ rain: "heavy", storm: 3 }), "a2p1", [course(area, [[1, 2, 3, 3, 1, 0, 0, 0], [null, null, null, null, null, null, null, null]])]);
    const tc = facts(tcOf(r.entries(), "a2p1", 0));
    expect(tc).toEqual({
      inRecord: true,
      entrySeq: r.entries().find((e) => e.kind === "time-course")!.seq,
      points: 8,
      holes: 8,
      nonFinite: 0,
      peakAcres: 41,
      peakHour: 2,
      peakDay: 0.0833,
      hoursFlooded: 4, // hours 2, 3, 5, 6 (1 is not above 1; 1.001 is)
      daysFlooded: 0.1667,
      firstFloodedHour: 2,
      firstFloodedDay: 0.0833,
      lastFloodedHour: 6,
      lastFloodedDay: 0.25,
      gauges: [
        { gaugeIndex: 0, peakFeet: 3, peakHour: 2, peakDay: 0.0833 },
        { gaugeIndex: 1, peakFeet: null, peakHour: null, peakDay: null },
      ],
      comparedWithPrevious: null,
    });
  });

  it("a dry run: peak 0, no hour above 1 acre, nulls for first and last; holes are skipped, never read as 0", () => {
    const r = record(new SyntheticStream().run(), "a2p1", [course([null, 0, 0.9, null])]);
    expect(tcOf(r.entries(), "a2p1", 0)).toMatchObject({ holes: 2, peakAcres: 1, peakHour: 2, hoursFlooded: 0, daysFlooded: 0, firstFloodedHour: null, lastFloodedHour: null });
    const empty = record(new SyntheticStream().run(), "a2p1", [course([null, null])]);
    expect(tcOf(empty.entries(), "a2p1", 0)).toMatchObject({ peakAcres: null, peakHour: null, peakDay: null, hoursFlooded: 0 });
  });

  it("a run without an entry keeps exactly the facts it had before F7", () => {
    const s = new SyntheticStream().run({ rain: "heavy" }).run({ rain: "light" });
    const without = factsOfStream(s.events, "f7", "a2p1");
    const withOne = deriveFloodFacts(record(s, "a2p1", [null, course([0, 5, 0])]).entries(), "a2p1");
    expect(without.runs.map((r) => r.outcome.timeCourse)).toEqual([FLOOD_TIME_COURSE_NOT_IN_RECORD, FLOOD_TIME_COURSE_NOT_IN_RECORD]);
    expect(withOne.runs[0]!.outcome.timeCourse).toEqual(FLOOD_TIME_COURSE_NOT_IN_RECORD);
    // Run 2 has one; its previous run has none, so nothing is compared.
    expect(facts(withOne.runs[1]!.outcome.timeCourse).comparedWithPrevious).toBeNull();
    // Everything but run 2's time course is as without (seqs after the entry do not move: it is last).
    expect({ ...withOne, runs: withOne.runs.map((r) => ({ ...r, outcome: { ...r.outcome, timeCourse: null } })) }).toEqual({
      ...without,
      runs: without.runs.map((r) => ({ ...r, outcome: { ...r.outcome, timeCourse: null } })),
    });
  });

  it("a time-course entry on another page is not this page's", () => {
    const r = record(new SyntheticStream().run(), "a2p1", [course([0, 5, 0])]);
    const entries = r.entries().map((e) => (e.kind === "time-course" ? { ...e, rung: "a2p6" } : e));
    expect(tcOf(entries, "a2p1", 0).inRecord).toBe(false);
  });

  it("dayOfHour is hours / 24 to four places", () => {
    expect([0, 60, 95, 141, 336].map(dayOfHour)).toEqual([0, 2.5, 3.9583, 5.875, 14]);
  });
});

describe("between runs (D6): the same only when the peak in whole acres and the hours flooded are both equal", () => {
  it("equal after rounding to whole acres is the same; any difference has its direction; never merged with the settings differences", () => {
    const s = new SyntheticStream().run({ rain: "heavy" }).run({ rain: "heavy" }).run({ rain: "extreme" }).run({ rain: "light" });
    const r = record(s, "a2p1", [course([0, 100.2, 3, 0]), course([0, 99.6, 2, 0]), course([0, 250, 5, 2]), course([0, 0.5, 0, 0])]);
    const f = deriveFloodFacts(r.entries(), "a2p1");
    const cmp = f.runs.map((x) => facts(x.outcome.timeCourse).comparedWithPrevious);
    expect(cmp[0]).toBeNull();
    expect(cmp[1]).toEqual({ run: 1, same: true, differences: [] }); // 100.2 and 99.6 are both 100 acres; 2 hours each
    expect(cmp[2]).toEqual({
      run: 2,
      same: false,
      differences: [
        { quantity: "peak-acres", from: 100, to: 250, direction: "higher" },
        { quantity: "hours-flooded", from: 2, to: 3, direction: "longer" },
      ],
    });
    expect(cmp[3]).toEqual({
      run: 3,
      same: false,
      differences: [
        { quantity: "peak-acres", from: 250, to: 1, direction: "lower" },
        { quantity: "hours-flooded", from: 3, to: 0, direction: "shorter" },
      ],
    });
    // The settings difference sits beside it, unchanged.
    expect(f.runs[1]!.differsFromPrevious).toEqual([]);
    expect(f.runs[1]!.repeatOfPrevious).toBe(true);
    expect(f.runs[2]!.differsFromPrevious).toEqual([{ setting: "rain-amount", from: "heavy", to: "extreme", direction: "more" }]);
  });

  it("nothing is compared when either peak is unknown", () => {
    expect(compareTimeCourses(1, { peakAcres: null, hoursFlooded: 0 }, { peakAcres: 3, hoursFlooded: 1 })).toBeNull();
  });
});

describe("the snapshot carries the derived facts, never the series", () => {
  it("validates against the regenerated schema, holds the time-course facts, and no series value or series key", () => {
    const area = [0, 1.5, 812.345, 640.25, 0.25, 0];
    const r = record(new SyntheticStream().run({ rain: "heavy", storm: 3 }).run({ rain: "medium", storm: 3 }), "a1p7", [course(area, [[5.5, 9.875, 30.5, 20, 8, 7]]), course([0, 2, 3, 0, 0, 0])]);
    const s = buildFloodSnapshot(r.entries(), "a1p7");
    expect(checkSchema(schema, s)).toEqual([]);
    expect(s.facts).toEqual(deriveFloodFacts(r.entries(), "a1p7"));
    expect(facts(s.facts.runs[0]!.outcome.timeCourse)).toMatchObject({ inRecord: true, peakAcres: 812, peakHour: 2 });
    const text = JSON.stringify(s);
    for (const key of ['"area"', '"gauges":[[', '"areaFactor"', '"decimals"']) expect(text).not.toContain(key);
    for (const v of ["812.345", "640.25", "9.875"]) expect(text).not.toContain(v);
    // An added series fails the exact schema.
    const tc = s.facts.runs[0]!.outcome.timeCourse;
    const bad = { ...s, facts: { ...s.facts, runs: [{ ...s.facts.runs[0]!, outcome: { ...s.facts.runs[0]!.outcome, timeCourse: { ...tc, area } } }, s.facts.runs[1]] } };
    expect(checkSchema(schema, bad).join(" | ")).toContain("timeCourse");
  });
});

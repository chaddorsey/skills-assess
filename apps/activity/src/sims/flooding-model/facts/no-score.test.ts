// Plan 011, unit F3: no field of FloodFacts is a score, level, percentage,
// average or verdict, asserted over what the fold actually produces, on the
// pattern of engine/state/no-score.test.ts. NUMERIC_FIELDS is maintained BY
// HAND: every numeric field path of a FloodFacts, with what the number is. The
// test walks the facts of every flood fixture stream (captured and F5's
// synthetic ones) plus a synthetic record that reaches fields no fixture
// reaches, and fails
//  - if any numeric value sits at a path the table does not list (a new number
//    must be added here, with its meaning, by a person who has decided it is
//    not a score, level, percentage or average), and
//  - if a listed path is never reached (the table must not go stale).
// Paths: object keys joined by ".", an array element as "[]".
import { readdirSync, readFileSync } from "node:fs";
import { FLOOD_STATEMENTS, type EvidenceEntry, type FloodFacts, type FloodSnapshot, type StreamEvent } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import {
  CAPTURED_FIXTURE,
  FACTS_FIXTURE_NAMES,
  SyntheticStream,
  factsOfStream,
  floodPageEntries,
  floodPageEntriesWithSeries,
  pageOf,
  seriesThroughTheReader,
  streamOf,
} from "../facts-fixtures.testkit";
import { deriveFloodFacts } from "./fold";
import { buildFloodSnapshot } from "./snapshot";

const POSITION = (p: string): [string, string][] => [
  [`${p}.segmentIndex`, "levee position: flood's river-bank segment index, as recorded"],
  [`${p}.x`, "levee position: x as recorded (cell x over grid width)"],
  [`${p}.y`, "levee position: y as recorded (cell y over grid height)"],
];
const SETTINGS = (p: string): [string, string][] => [
  [`${p}.storm-length`, "days of the storm, as the run's set-up records them"],
  ...POSITION(`${p}.levees[]`),
];
const DIFFERENCE = (p: string): [string, string][] => [
  [`${p}.from`, "days of the storm in the earlier run, as recorded"],
  [`${p}.to`, "days of the storm in the later run, as recorded"],
  [`${p}.from.count`, "count of levees in the earlier run"],
  [`${p}.to.count`, "count of levees in the later run"],
  ...POSITION(`${p}.from.positions[]`),
  ...POSITION(`${p}.to.positions[]`),
];

export const NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["runs[].run", "run number (1-based, completed runs on the page)"],
  ["runs[].startedSeq", "seq of the run's SimulationStarted"],
  ["runs[].endedSeq", "seq of the run's SimulationEnded"],
  ...SETTINGS("runs[].settings"),
  ...POSITION("runs[].leveesAddedDuringRun[]"),
  ["runs[].leveeEventSeqsDuringRun[]", "seq of a LeveeAdded or LeveeRemoved during the run"],
  ...DIFFERENCE("runs[].differsFromPrevious[]"),
  ["runs[].identicalInARow", "count of identical runs in a row ending at this run"],
  ["runs[].outcome.endedAtDay", "days: the simulated day the run ended, as recorded"],
  ["runs[].outcome.floodAreaAcresAtEnd", "area flooded at the end, in acres, as recorded (not a peak)"],
  ["runs[].outcome.gauges[].gaugeIndex", "gauge index, as recorded (0, 1, 2)"],
  ["runs[].outcome.gauges[].riverDepthAtStart", "depth of the river at the gauge at the run's start, metres, as recorded"],
  ["runs[].outcome.gauges[].riverDepthAtEnd", "depth of the river at the gauge at the run's end, metres, as recorded"],
  ["abandoned[].startedSeq", "seq of the cut-short run's SimulationStarted"],
  ["abandoned[].endedSeq", "seq of the entry that cut it short"],
  ...SETTINGS("abandoned[].settings"),
  ["inProgress.startedSeq", "seq of the open run's SimulationStarted"],
  ...SETTINGS("inProgress.settings"),
  ["coverage.settings[].usedDays[]", "days of a storm a completed run used"],
  ["coverage.settings[].offered[].days", "days of a storm word the page offers (from the page table)"],
  ["coverage.settings[].countsUsed[]", "count of levees a completed run had"],
  ["coverage.settings[].max", "count of levees the page allows at most (from the page table)"],
  ["coverage.oneSettingChanged[].run", "run number"],
  ...DIFFERENCE("coverage.oneSettingChanged[].change"),
  ["coverage.severalSettingsChanged[].run", "run number"],
  ["coverage.prescribed.runs[].run", "run number"],
  ["coverage.prescribed.runs[].bySetting[].prescribedDays[]", "days of a storm word the page names (from the page table)"],
  ["coverage.prescribed.runs[].bySetting[].prescribedLeveeCount", "count of levees the page names (from the page table)"],
  ["coverage.prescribed.runs[].bySetting[].ran", "days of the run's storm, or count of the run's levees, as recorded"],
  ["coverage.prescribed.runsAt[]", "run number"],
  ["coverage.prescribed.runsUnknown[]", "run number"],
  ["consulted[].firstSeq", "seq of the student's first event that consulted it"],
  ["consulted[].seqs[]", "seq of a student's event that consulted it"],
  ["consulted[].followsRun", "run number of the last completed run before it"],
  ["consulted[].whileRunOpenFromSeq", "seq of the SimulationStarted of the run open then"],
  ["thinking.versionSeqs[]", "seq of a version of the student's words written on the page (never the words)"],
  ["thinking.latestSeq", "seq of the latest version of the student's words written on the page"],
  ["thinking.latestVersion", "count: the version number of the latest version (versions count from 1 on the page)"],
  // Plan 011, unit F7: a run's time course (facts/time-course.ts), where the
  // record holds one. Each is an area, a depth, hours (as a count), days,
  // counts or a seq; none is a score.
  ["runs[].outcome.timeCourse.entrySeq", "seq of the run's time-course entry"],
  ["runs[].outcome.timeCourse.points", "count of hourly points in each stored series"],
  ["runs[].outcome.timeCourse.holes", "count of points missing from the datasets (stored as null)"],
  ["runs[].outcome.timeCourse.nonFinite", "count of points whose value was not a finite number (stored as null)"],
  ["runs[].outcome.timeCourse.peakAcres", "area flooded at the series' highest point, in whole acres"],
  ["runs[].outcome.timeCourse.peakHour", "count of simulated hours from Start to the series' first highest point"],
  ["runs[].outcome.timeCourse.peakDay", "days from Start to the series' first highest point (hours / 24)"],
  ["runs[].outcome.timeCourse.hoursFlooded", "count of hourly points with area above 1 acre"],
  ["runs[].outcome.timeCourse.daysFlooded", "days with area above 1 acre (that count of hours / 24)"],
  ["runs[].outcome.timeCourse.firstFloodedHour", "count of simulated hours from Start to the first point above 1 acre"],
  ["runs[].outcome.timeCourse.firstFloodedDay", "days from Start to the first point above 1 acre"],
  ["runs[].outcome.timeCourse.lastFloodedHour", "count of simulated hours from Start to the last point above 1 acre"],
  ["runs[].outcome.timeCourse.lastFloodedDay", "days from Start to the last point above 1 acre"],
  ["runs[].outcome.timeCourse.gauges[].gaugeIndex", "gauge index, the series' place in the gauge dataset (0, 1, 2)"],
  ["runs[].outcome.timeCourse.gauges[].peakFeet", "depth of the river at the gauge at its highest in the series, feet"],
  ["runs[].outcome.timeCourse.gauges[].peakHour", "count of simulated hours from Start to the gauge's first highest point"],
  ["runs[].outcome.timeCourse.gauges[].peakDay", "days from Start to the gauge's first highest point"],
  ["runs[].outcome.timeCourse.comparedWithPrevious.run", "run number of the previous completed run it is compared with"],
  ["runs[].outcome.timeCourse.comparedWithPrevious.differences[].from", "area (peak, whole acres) or count of hours above 1 acre, in the earlier run"],
  ["runs[].outcome.timeCourse.comparedWithPrevious.differences[].to", "area (peak, whole acres) or count of hours above 1 acre, in the later run"],
]);

function numericPaths(value: unknown, path = "", out = new Set<string>()): Set<string> {
  if (typeof value === "number") out.add(path);
  else if (Array.isArray(value)) for (const v of value) numericPaths(v, `${path}[]`, out);
  else if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) numericPaths(v, path === "" ? k : `${path}.${k}`, out);
  }
  return out;
}

const DIR = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);

// Reaches what no fixture does: a cut-short and an open run with levees; a
// storm-length change alone; a page with a levee count prescribed (a5p5).
// Plan 011, F7: and a run whose set-up has no storm length, so its prescribed
// storm length is "unknown" (no fixture has an unknown since F6 measured
// Short and Very Long; until then a5p2's fixture reached `runsUnknown`).
const syntheticStream = (): SyntheticStream => {
  const ten = Array.from({ length: 10 }, (_, i) => [i / 10, 0.5, i] as const);
  return new SyntheticStream()
    .run({ rain: "extreme", storm: 3, period: "future", levees: ten })
    .run({ rain: "extreme", storm: 2, period: "future", levees: ten })
    .ev("SimulationStarted", {
      rainIntensity: "extreme",
      startingWaterLevel: "medium",
      simulationLength: 14,
      presetName: "future",
      activeTimePeriod: "future",
      levees: ten.map(([x, y, segmentIndex]) => ({ segmentIndex, x, y, leveeHeight: 1 })),
    })
    .end({ period: "future", levees: ten })
    .restart()
    .start({ rain: "extreme", storm: 3, period: "future", levees: ten.slice(0, 2) })
    .restart()
    .start({ rain: "extreme", storm: 3, period: "future", levees: ten.slice(0, 3) });
};
// Plan 011, F8: words written on the page (two versions), so the thinking fact's numbers are reached.
const withWords = (entries: EvidenceEntry[], page: string): EvidenceEntry[] => {
  let seq = entries.at(-1)!.seq;
  let previousSeq: number | null = null;
  for (const version of [1, 2]) {
    const e = { seq: ++seq, at: 0, rung: page, kind: "thinking", box: "think", version, previousSeq, text: "w", because: "", frame: null, evidence: [], ideaSource: "student", kept: false, assistance: "unaided", supportSeq: null } as unknown as EvidenceEntry;
    entries.push(e);
    previousSeq = e.seq;
  }
  return entries;
};
function synthetic(): FloodFacts {
  return deriveFloodFacts(withWords(floodPageEntries(syntheticStream().events, "no-score", "a5p5"), "a5p5"), "a5p5");
}

// Plan 011, F7: the real captured record with its measured series (the only
// record with time courses), whose facts reach the time-course fields.
const capturedWithSeriesEntries = (): EvidenceEntry[] => {
  const measured = [1, 2].map((n) => JSON.parse(readFileSync(new URL(`${CAPTURED_FIXTURE}.run${n}-series.json`, DIR), "utf8")));
  const stream = streamOf(readFileSync(new URL(`${CAPTURED_FIXTURE}.jsonl`, DIR), "utf8"));
  return floodPageEntriesWithSeries(stream, "no-score-with-series", "a1p7", measured.map((m) => seriesThroughTheReader(m)));
};

function outputs(): { name: string; facts: FloodFacts }[] {
  const out = readdirSync(DIR)
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) => ({ name: f, facts: factsOfStream(streamOf(readFileSync(new URL(f, DIR), "utf8")), f, f.startsWith("facts-") ? pageOf(f) : f === "runs-levee-mid-run.jsonl" ? "a4p5" : "a2p1") }));
  out.push({ name: "synthetic", facts: synthetic() });
  out.push({ name: `${CAPTURED_FIXTURE} with series`, facts: deriveFloodFacts(capturedWithSeriesEntries(), "a1p7") });
  return out;
}

describe("no field of FloodFacts is a score, level, percentage, average or verdict", () => {
  const all = outputs();

  it("walked every fixture stream, F5's included", () => {
    for (const n of FACTS_FIXTURE_NAMES) expect(all.map((o) => o.name)).toContain(`${n}.jsonl`);
  });

  it("every numeric field of every FloodFacts is listed, with its meaning", () => {
    const unlisted: string[] = [];
    for (const { name, facts } of all) for (const p of numericPaths(facts)) if (!NUMERIC_FIELDS.has(p)) unlisted.push(`${name}: ${p}`);
    expect(unlisted).toEqual([]);
  });

  it("every listed field is reached by some FloodFacts (the table is not stale)", () => {
    const reached = new Set(all.flatMap(({ facts }) => [...numericPaths(facts)]));
    expect([...NUMERIC_FIELDS.keys()].filter((k) => !reached.has(k))).toEqual([]);
  });

  it("every meaning is a seq, a run number, a count, days, a position, a gauge index, a depth or an area as recorded, and names no score", () => {
    for (const meaning of NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^(seq|run number|count|days|levee position|gauge index|depth|area)/);
      expect(meaning).not.toMatch(/score|percent|average|\bmean\b|level|proficien|competen|verdict|rating/i);
    }
  });

  it("no key is a verdict word", () => {
    const text = JSON.stringify(all.map((o) => o.facts));
    expect(text).not.toMatch(/"(score|level|percent|percentage|average|grade|correct|incorrect|good|bad|should)"\s*:/i);
  });

  it("the check bites: an added score is caught", () => {
    const f = all[0]!.facts as unknown as Record<string, unknown>;
    const bad = { ...f, coverage: { ...(f.coverage as object), score: 3 } };
    expect([...numericPaths(bad)].filter((p) => !NUMERIC_FIELDS.has(p))).toEqual(["coverage.score"]);
  });
});

// Plan 011, unit F4: the same check over FloodSnapshot. Its `facts` are
// FloodFacts (NUMERIC_FIELDS under "facts."); the snapshot's own numbers are
// listed below. Idea-node keys are written "ideas.*". Walked over every
// fixture stream and the synthetic a5p5 record above, each with statement
// answers appended as the page's card appends them.
const SNAPSHOT_OWN_NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map<string, string>([
  ["schemaVersion", "count: the snapshot's version number (a constant)"],
  ["throughSeq", "seq of the last record entry read"],
  ["pageRow.prescribed[].days[]", "days of a storm word the page names (from the page table)"],
  ["pageRow.prescribed[].leveeCount", "count of levees the page names (from the page table)"],
  ["pageRow.leveesMax", "count of levees the page allows at most (from the page table)"],
  ["ideas.*.items[].seq", "seq of the answering statement entry"],
  ["statements[].posedSeqs[]", "seq of a posing of the statement"],
  ["statements[].answers[].seq", "seq of the answer"],
  ["statements[].answers[].posedSeq", "seq of the posing it answers"],
  ["statements[].answers[].citedRuns[]", "run number cited"],
  ["conditions.posingAwaitingAnswer.posedSeq", "seq of the posing awaiting an answer"],
]);
const SNAPSHOT_NUMERIC_FIELDS: ReadonlyMap<string, string> = new Map([
  ...[...NUMERIC_FIELDS].map(([k, v]) => [`facts.${k}`, v] as [string, string]),
  ...SNAPSHOT_OWN_NUMERIC_FIELDS,
]);
const snapshotPaths = (s: FloodSnapshot): Set<string> => new Set([...numericPaths(s)].map((p) => p.replace(/^ideas\.[^.]+\./, "ideas.*.")));

function snapshotsOf(): { name: string; snapshot: FloodSnapshot }[] {
  const streams: { name: string; stream: StreamEvent[]; page: string; entries?: EvidenceEntry[] }[] = readdirSync(DIR)
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .map((f) => ({ name: f, stream: streamOf(readFileSync(new URL(f, DIR), "utf8")), page: f.startsWith("facts-") ? pageOf(f) : f === "runs-levee-mid-run.jsonl" ? "a4p5" : "a2p1" }));
  streams.push({ name: "synthetic", page: "a5p5", stream: syntheticStream().events });
  // Plan 011, F7: the captured record with its measured series.
  streams.push({ name: `${CAPTURED_FIXTURE} with series`, page: "a1p7", stream: [], entries: capturedWithSeriesEntries() });
  return streams.map(({ name, stream, page, entries: given }) => {
    const entries = given ?? floodPageEntries(stream, `no-score-${name}`, page);
    if (name === "synthetic") withWords(entries, page);
    let seq = entries.at(-1)!.seq;
    const add = (draft: object) => {
      const e = { seq: ++seq, at: 0, rung: page, ...draft } as EvidenceEntry;
      entries.push(e);
      return e;
    };
    const id = FLOOD_STATEMENTS.find((s) => (s.pages as readonly string[]).includes(page))!.id;
    const posing = add({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null });
    add({ kind: "statement", statementId: id, posedSeq: posing.seq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: null });
    add({ kind: "statement", statementId: id, presenter: "activity", words: "w", response: null, supportSeq: null });
    return { name, snapshot: buildFloodSnapshot(entries, page) };
  });
}

describe("no field of FloodSnapshot is a score, level, percentage, average or verdict", () => {
  const all = snapshotsOf();

  it("every numeric field of every FloodSnapshot is listed, with its meaning", () => {
    const unlisted: string[] = [];
    for (const { name, snapshot } of all) for (const p of snapshotPaths(snapshot)) if (!SNAPSHOT_NUMERIC_FIELDS.has(p)) unlisted.push(`${name}: ${p}`);
    expect(unlisted).toEqual([]);
  });

  it("every listed field is reached by some FloodSnapshot (the table is not stale)", () => {
    const reached = new Set(all.flatMap(({ snapshot }) => [...snapshotPaths(snapshot)]));
    expect([...SNAPSHOT_NUMERIC_FIELDS.keys()].filter((k) => !reached.has(k))).toEqual([]);
  });

  it("every meaning of the snapshot's own numbers is a seq, a run number, a count or days, and names no score", () => {
    for (const meaning of SNAPSHOT_OWN_NUMERIC_FIELDS.values()) {
      expect(meaning).toMatch(/^(seq|run number|count|days)/);
      expect(meaning).not.toMatch(/score|percent|average|\bmean\b|level|proficien|competen|verdict|rating/i);
    }
  });

  it("no key is a verdict word, and nothing names a next move", () => {
    const text = JSON.stringify(all.map((o) => o.snapshot));
    expect(text).not.toMatch(/"(score|level|percent|percentage|average|grade|correct|incorrect|good|bad|should|next|nextMove|recommended|recommendation|rank|priority)"\s*:/i);
  });

  it("the check bites: an added score or rank is caught", () => {
    const s = all[0]!.snapshot as unknown as Record<string, unknown>;
    const bad = { ...s, conditions: { ...(s.conditions as object), score: 3 }, statements: [{ rank: 1 }] } as unknown as FloodSnapshot;
    expect([...snapshotPaths(bad)].filter((p) => !SNAPSHOT_NUMERIC_FIELDS.has(p)).sort()).toEqual(["conditions.score", "statements[].rank"]);
  });
});

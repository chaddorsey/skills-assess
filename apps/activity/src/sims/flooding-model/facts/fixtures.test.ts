// Plan 011, unit F5: flood facts fixtures. Five SYNTHETIC streams (written by
// us; built in ../facts-fixtures.testkit.ts, not captured from a student or the
// simulation), committed as fixtures/flooding-model/facts-synthetic-<page>-*.jsonl.
// The prefix `facts-` keeps them out of the reporting test kit's selector
// (`^runs-.*\.jsonl$`), so the C8 replay's inputs do not change. Each is
// checked three ways, on the pattern of engine/facts/fixtures.test.ts:
//  1. the JSONL on disk is byte-identical to what the builder below builds;
//  2. deriveFloodFacts over the stream, replayed through the app's own record
//     on the page its name gives, equals the committed <name>.facts.json exactly;
//  3. focused assertions, written by hand, on what each fixture exists to show.
// HAZBOT_WRITE_FIXTURES=1 rewrites (1) and (2) instead of checking them.
// The existing captured streams are covered too: a small pinned summary.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { FloodFacts } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { FLOOD_TIME_COURSE_FORMAT, type EvidenceEntry } from "@hazbot/contracts";
import { createHash } from "node:crypto";
import {
  CAPTURED_FIXTURE,
  FACTS_FIXTURE_NAMES,
  FACTS_FIXTURES,
  factsOfStream,
  floodPageEntriesWithSeries,
  pageOf,
  seriesThroughTheReader,
  streamOf,
} from "../facts-fixtures.testkit";
import { deriveFloodFacts } from "./fold";

const DIR = new URL("../../../../../../fixtures/flooding-model/", import.meta.url);
const WRITE = process.env.HAZBOT_WRITE_FIXTURES === "1";

const jsonlOf = (name: string) => new URL(`${name}.jsonl`, DIR);
const expectedOf = (name: string) => new URL(`${name}.facts.json`, DIR);
const factsJson = (f: FloodFacts) => JSON.stringify(f, null, 2) + "\n";

function load(name: string): FloodFacts {
  return factsOfStream(streamOf(readFileSync(jsonlOf(name), "utf8")), name, pageOf(name));
}

describe("flood facts fixtures (synthetic)", () => {
  it("are five, each named facts-synthetic-<page>-…, none picked up by the replay's selector", () => {
    expect(FACTS_FIXTURE_NAMES).toHaveLength(5);
    for (const n of FACTS_FIXTURE_NAMES) {
      expect(n).toMatch(/^facts-synthetic-a\dp\d-[a-z0-9-]+$/);
      expect(`${n}.jsonl`).not.toMatch(/^runs-.*\.jsonl$/);
    }
  });

  for (const name of FACTS_FIXTURE_NAMES) {
    describe(name, () => {
      it("JSONL on disk is exactly what the builder builds", () => {
        const built = FACTS_FIXTURES[name]!().jsonl();
        if (WRITE) writeFileSync(jsonlOf(name), built);
        expect(readFileSync(jsonlOf(name), "utf8")).toBe(built);
      });

      it("facts equal the committed expected object exactly, and are plain JSON", () => {
        const facts = load(name);
        if (WRITE) writeFileSync(expectedOf(name), factsJson(facts));
        expect(existsSync(expectedOf(name))).toBe(true);
        expect(readFileSync(expectedOf(name), "utf8")).toBe(factsJson(facts));
        expect(JSON.parse(JSON.stringify(facts))).toEqual(facts);
      });

      it("identical facts on two derivations", () => {
        expect(factsJson(load(name))).toBe(factsJson(load(name)));
      });

      it("has two or more completed runs", () => {
        expect(load(name).runs.length).toBeGreaterThanOrEqual(2);
      });
    });
  }
});

describe("what each fixture shows", () => {
  it("a2p1 more rain then two changes: run 2 is one setting, more rain; the cut-short run is not previous; run 3 changes two settings against run 2", () => {
    const f = load("facts-synthetic-a2p1-more-rain-then-two-changes");
    expect(f.runs.map((r) => r.run)).toEqual([1, 2, 3]);
    expect(f.runs[0]!.differsFromPrevious).toBeNull();
    expect(f.runs[1]!.differsFromPrevious).toEqual([{ setting: "rain-amount", from: "medium", to: "heavy", direction: "more" }]);
    expect(f.runs[2]!.differsFromPrevious).toEqual([
      { setting: "rain-amount", from: "heavy", to: "light", direction: "less" },
      { setting: "storm-length", from: 2, to: 3, direction: "more" },
    ]);
    expect(f.abandoned).toHaveLength(1);
    expect(f.abandoned[0]!.endedBy).toBe("SimulationRestarted");
    expect(f.abandoned[0]!.settings["rain-amount"]).toBe("light");
    expect(f.inProgress).toBeNull();
    expect(f.coverage.oneSettingChanged).toEqual([{ run: 2, change: { setting: "rain-amount", from: "medium", to: "heavy", direction: "more" } }]);
    expect(f.coverage.severalSettingsChanged).toEqual([{ run: 3, settings: ["rain-amount", "storm-length"] }]);
    expect(f.coverage.targets).toEqual(["rain-amount", "storm-length"]);
    expect(f.coverage.settings[0]).toEqual({ setting: "rain-amount", isTarget: true, used: ["light", "medium", "heavy"], offered: ["light", "medium", "heavy"] });
    expect(f.coverage.settings[1]).toEqual({
      setting: "storm-length",
      isTarget: true,
      usedDays: [2, 3],
      offered: [
        // Plan 011, F7: Short's days were measured in F6 (1); null before.
        { word: "short", days: 1 },
        { word: "medium", days: 2 },
        { word: "long", days: 3 },
      ],
    });
    // a2p1 prescribes only the water level (medium): every run had it.
    expect(f.coverage.prescribed!.settings).toEqual(["starting-water-level"]);
    expect(f.coverage.prescribed!.runsAt).toEqual([1, 2, 3]);
    expect(f.coverage.comparison).toEqual({ with: "runs" });
    expect(f.consulted.map((c) => [c.kind, c.which, c.followsRun, c.whileRunOpenFromSeq])).toEqual([
      ["graph-tab", null, 1, null],
      ["time-slider", null, 3, null],
    ]);
    expect(f.runs.every((r) => r.outcome.floodAreaAcresAtEnd === 0 && r.outcome.timeCourse.inRecord === false)).toBe(true);
  });

  it("a2p1 exact repeat: three identical in a row; a pause mid-run in run 2; the Start and Stop after run 2's end open and pause nothing", () => {
    const f = load("facts-synthetic-a2p1-exact-repeat");
    expect(f.runs.map((r) => r.differsFromPrevious)).toEqual([null, [], []]);
    expect(f.runs.map((r) => r.repeatOfPrevious)).toEqual([false, true, true]);
    expect(f.runs.map((r) => r.identicalInARow)).toEqual([1, 2, 3]);
    expect(f.abandoned).toEqual([]);
    expect(f.coverage.oneSettingChanged).toEqual([]);
    expect(f.coverage.severalSettingsChanged).toEqual([]);
    expect(f.consulted).toHaveLength(1);
    const pause = f.consulted[0]!;
    expect(pause.kind).toBe("pause-mid-run");
    expect(pause.seqs).toHaveLength(1);
    expect(pause.followsRun).toBe(1);
    expect(pause.whileRunOpenFromSeq).toBe(f.runs[1]!.startedSeq);
  });

  it("a4p5 levee mid-run: run 2 gains a levee placed during it; run 3 starts with two; all at the page's values", () => {
    const f = load("facts-synthetic-a4p5-levee-mid-run");
    const [r1, r2, r3] = f.runs;
    expect(r1!.settings.levees).toEqual([]);
    expect(r2!.leveesAddedDuringRun).toEqual([{ segmentIndex: 24, x: 0.39, y: 0.45 }]);
    expect(r2!.leveeEventSeqsDuringRun).toHaveLength(1);
    expect(r2!.differsFromPrevious).toEqual([
      { setting: "levees", from: { count: 0, positions: [] }, to: { count: 1, positions: [{ segmentIndex: 24, x: 0.39, y: 0.45 }] }, direction: null },
    ]);
    expect(r3!.leveesAddedDuringRun).toEqual([]);
    expect(r3!.leveeEventSeqsDuringRun).toEqual([]);
    expect(r3!.differsFromPrevious!.map((d) => [d.setting, (d as { to: { count: number } }).to.count])).toEqual([["levees", 2]]);
    expect(f.coverage.oneSettingChanged.map((c) => [c.run, c.change.setting])).toEqual([
      [2, "levees"],
      [3, "levees"],
    ]);
    expect(f.coverage.settings[4]).toEqual({ setting: "levees", isTarget: true, countsUsed: [0, 1, 2], available: true, max: 10 });
    expect(f.coverage.prescribed!.runsAt).toEqual([1, 2, 3]);
    expect(f.consulted.map((c) => [c.kind, c.which, c.seqs.length, c.followsRun, c.whileRunOpenFromSeq])).toEqual([
      ["gauge-tab", "gauge3", 1, 1, null],
      ["levee-mode", null, 2, 1, r2!.startedSeq],
    ]);
  });

  it("a2p6 prescribed water levels: low, medium, high, each one setting more; every run at the page's values; displays between runs", () => {
    const f = load("facts-synthetic-a2p6-prescribed-water-levels");
    expect(f.coverage.oneSettingChanged).toEqual([
      { run: 2, change: { setting: "starting-water-level", from: "low", to: "medium", direction: "more" } },
      { run: 3, change: { setting: "starting-water-level", from: "medium", to: "high", direction: "more" } },
    ]);
    expect(f.coverage.settings[2]).toEqual({ setting: "starting-water-level", isTarget: true, used: ["low", "medium", "high"], offered: ["low", "medium", "high"] });
    expect(f.coverage.prescribed!.settings).toEqual(["rain-amount", "storm-length", "starting-water-level"]);
    expect(f.coverage.prescribed!.runsAt).toEqual([1, 2, 3]);
    expect(f.coverage.prescribed!.runs[0]!.bySetting[1]).toEqual({
      setting: "storm-length",
      prescribedValues: ["medium"],
      prescribedDays: [2],
      ran: 2,
      at: true,
    });
    expect(f.consulted.map((c) => [c.kind, c.which, c.seqs.length, c.followsRun])).toEqual([
      ["gauge-tab", "gauge1", 2, 1],
      ["gauge-tab", "gauge2", 1, 1],
      ["graph-tab", null, 1, 2],
      ["map-layer", "topo", 1, 2],
      ["places-layer", null, 1, 2],
    ]);
    expect(f.runs[0]!.outcome.gauges).toEqual([
      { gaugeIndex: 0, riverDepthAtStart: 1.6667, riverDepthAtEnd: 2.3667 },
      { gaugeIndex: 1, riverDepthAtStart: 1.6667, riverDepthAtEnd: 2.3667 },
      { gaugeIndex: 2, riverDepthAtStart: 3, riverDepthAtEnd: 4.5 },
    ]);
  });

  // Plan 011, F7: written in F5 when Very Long's days were unknown (run 2's 4
  // days was "unknown", run 3's 2 days "unknown"). F6 measured Very Long as 4
  // days, so run 2 is at the page's values and run 3's 2 days is a known
  // mismatch; no run is unknown.
  it("a5p2 (named for unknown days, now measured) and an open run: 4 days is very long (measured in F6); 2 days and medium rain are known mismatches", () => {
    const f = load("facts-synthetic-a5p2-unknown-days-open-run");
    const p = f.coverage.prescribed!;
    expect(p.runs.map((r) => r.at)).toEqual([true, true, false]);
    expect(p.runsAt).toEqual([1, 2]);
    expect(p.runsUnknown).toEqual([]);
    expect(p.runs[1]!.bySetting.map((b) => [b.setting, b.ran, b.at])).toEqual([
      ["rain-amount", "extreme", true],
      ["storm-length", 4, true],
      ["starting-water-level", "high", true],
    ]);
    expect(p.runs[2]!.bySetting.map((b) => [b.setting, b.ran, b.at])).toEqual([
      ["rain-amount", "medium", false],
      ["storm-length", 2, false],
      ["starting-water-level", "high", true],
    ]);
    expect(f.coverage.severalSettingsChanged).toEqual([
      { run: 2, settings: ["rain-amount", "storm-length"] },
      { run: 3, settings: ["rain-amount", "storm-length"] },
    ]);
    expect(f.runs[1]!.differsFromPrevious).toEqual([
      { setting: "rain-amount", from: "heavy", to: "extreme", direction: "more" },
      { setting: "storm-length", from: 3, to: 4, direction: "more" },
    ]);
    expect(f.inProgress).toEqual({
      startedSeq: f.inProgress!.startedSeq,
      settings: { "rain-amount": "extreme", "storm-length": 4, "starting-water-level": "high", "time-period": "present", levees: [] },
    });
    expect(f.inProgress!.startedSeq).toBeGreaterThan(f.runs[2]!.endedSeq);
    expect(f.consulted).toEqual([]);
  });
});

// ---- Plan 011, unit F7: the REAL captured two-run record (not synthetic).
// fixtures/flooding-model/facts-captured-a1p7-two-runs.jsonl is unit F6's
// capture of a real a1p7 session, byte for byte; the two runs' series beside
// it were measured by F6's probe in the same sitting. Two expected-facts files:
//  - `facts-captured-a1p7-two-runs.facts.json`: the events alone (what a record
//    made without facts=1 holds: no time course);
//  - `facts-captured-a1p7-two-runs.with-series.facts.json`: "captured events
//    plus measured series", the record with the time-course entry the page
//    would write after each natural end (built through the bridge's reader and
//    the page's entry builder, facts-fixtures.testkit.ts).
// HAZBOT_WRITE_FIXTURES=1 rewrites the two expected files (never the capture).
describe("the real captured a1p7 two-run record (captured, not synthetic)", () => {
  const ROOT = new URL("../../../../../../", import.meta.url);
  const sha1 = (b: Buffer) => createHash("sha1").update(b).digest("hex");
  const text = (f: string) => readFileSync(new URL(f, DIR), "utf8");
  const stream = streamOf(text(`${CAPTURED_FIXTURE}.jsonl`));
  const measured = [1, 2].map((n) => JSON.parse(text(`${CAPTURED_FIXTURE}.run${n}-series.json`)));
  const withSeriesEntries = (): EvidenceEntry[] =>
    floodPageEntriesWithSeries(stream, `fixture-flood-${CAPTURED_FIXTURE}`, "a1p7", measured.map((m) => seriesThroughTheReader(m)));
  const eventsOnly = (): ReturnType<typeof load> => load(CAPTURED_FIXTURE);
  const withSeries = () => deriveFloodFacts(withSeriesEntries(), "a1p7");

  it("is F6's capture and F6's measured series, byte for byte, on page a1p7", () => {
    expect(pageOf(CAPTURED_FIXTURE)).toBe("a1p7");
    const pairs: [string, string, string][] = [
      [`${CAPTURED_FIXTURE}.jsonl`, "docs/completion/011-F6-data/a1p7-two-runs.events.jsonl", "92f7c7035fb5b734c43651d1731babe03339a8be"],
      [`${CAPTURED_FIXTURE}.run1-series.json`, "docs/completion/011-F6-data/run1-series.json", "988b57e02f1ca5ad711a54d88547145bebb5c1cf"],
      [`${CAPTURED_FIXTURE}.run2-series.json`, "docs/completion/011-F6-data/run2-series.json", "023574784c142df24c4d7c43229f848a155b241f"],
    ];
    for (const [fixture, f6, hash] of pairs) {
      const a = readFileSync(new URL(fixture, DIR));
      expect(sha1(a), fixture).toBe(hash);
      expect(sha1(readFileSync(new URL(f6, ROOT))), f6).toBe(hash);
    }
    expect(stream).toHaveLength(13);
    expect(`${CAPTURED_FIXTURE}.jsonl`).not.toMatch(/^runs-.*\.jsonl$/);
  });

  for (const [label, file, facts] of [
    ["events alone", `${CAPTURED_FIXTURE}.facts.json`, eventsOnly],
    ["captured events plus measured series", `${CAPTURED_FIXTURE}.with-series.facts.json`, withSeries],
  ] as const) {
    it(`${label}: facts equal the committed ${file} exactly, are plain JSON, and are the same twice`, () => {
      const f = facts();
      if (WRITE) writeFileSync(new URL(file, DIR), factsJson(f));
      expect(readFileSync(new URL(file, DIR), "utf8")).toBe(factsJson(f));
      expect(JSON.parse(JSON.stringify(f))).toEqual(f);
      expect(factsJson(facts())).toBe(factsJson(f));
    });
  }

  it("shows two completed runs; run 2 changed rain amount alone, heavy to medium (less); both Long (3 days) at medium water level; run 1 at the page's prescribed values", () => {
    const f = eventsOnly();
    expect(f.page).toBe("a1p7");
    expect(f.runs.map((r) => r.run)).toEqual([1, 2]);
    expect(f.abandoned).toEqual([]);
    expect(f.inProgress).toBeNull();
    expect(f.runs.map((r) => r.settings)).toEqual([
      { "rain-amount": "heavy", "storm-length": 3, "starting-water-level": "medium", "time-period": "past", levees: [] },
      { "rain-amount": "medium", "storm-length": 3, "starting-water-level": "medium", "time-period": "past", levees: [] },
    ]);
    expect(f.runs[1]!.differsFromPrevious).toEqual([{ setting: "rain-amount", from: "heavy", to: "medium", direction: "less" }]);
    expect(f.coverage.oneSettingChanged).toEqual([{ run: 2, change: { setting: "rain-amount", from: "heavy", to: "medium", direction: "less" } }]);
    expect(f.coverage.severalSettingsChanged).toEqual([]);
    expect(f.coverage.prescribed!.runs.map((r) => r.at)).toEqual([true, false]);
    expect(f.coverage.prescribed!.runsAt).toEqual([1]);
    expect(f.coverage.prescribed!.runs[1]!.bySetting.filter((b) => b.at === false).map((b) => [b.setting, b.ran])).toEqual([["rain-amount", "medium"]]);
    // The student scrubbed the time slider after run 1 (twice); the Maps tab is not a display consulted.
    expect(f.consulted.map((c) => [c.kind, c.seqs.length, c.followsRun])).toEqual([["time-slider", 2, 1]]);
    // Without a time-course entry (a record made without facts=1): the end state only.
    expect(f.runs.map((r) => r.outcome.timeCourse.inRecord)).toEqual([false, false]);
    expect(f.runs.map((r) => r.outcome.floodAreaAcresAtEnd)).toEqual([0, 0]);
  });

  it("captured events plus measured series: run 1 peaks at 1,361 acres at hour 95 (day 3.9583, 3.96 to two places), flooded from day 2.5 to 5.875; run 2 peaks at 695 acres, and against run 1 it has a lower peak and flooded for less time", () => {
    const f = withSeries();
    const [t1, t2] = f.runs.map((r) => r.outcome.timeCourse);
    if (!t1!.inRecord || !t2!.inRecord) throw new Error("both runs should have a time course");
    expect(t1).toMatchObject({ points: 337, holes: 0, nonFinite: 0, peakAcres: 1361, peakHour: 95, peakDay: 3.9583, firstFloodedHour: 60, firstFloodedDay: 2.5, lastFloodedHour: 141, lastFloodedDay: 5.875, hoursFlooded: 82, daysFlooded: 3.4167 });
    expect(Math.round(t1!.peakDay! * 100) / 100).toBe(3.96);
    expect(t1!.gauges).toEqual([
      { gaugeIndex: 0, peakFeet: 17.789, peakHour: 95, peakDay: 3.9583 },
      { gaugeIndex: 1, peakFeet: 15.507, peakHour: 95, peakDay: 3.9583 },
      { gaugeIndex: 2, peakFeet: 30.5, peakHour: 95, peakDay: 3.9583 },
    ]);
    expect(t1!.comparedWithPrevious).toBeNull();
    expect(t2).toMatchObject({ peakAcres: 695, peakHour: 95, peakDay: 3.9583, firstFloodedHour: 78, firstFloodedDay: 3.25, lastFloodedHour: 119, lastFloodedDay: 4.9583, hoursFlooded: 42, daysFlooded: 1.75 });
    expect(Math.round(t2!.peakDay! * 100) / 100).toBe(3.96);
    expect(t2!.comparedWithPrevious).toEqual({
      run: 1,
      same: false,
      differences: [
        { quantity: "peak-acres", from: 1361, to: 695, direction: "lower" },
        { quantity: "hours-flooded", from: 82, to: 42, direction: "shorter" },
      ],
    });
    // Beside the settings difference, never merged with it.
    expect(f.runs[1]!.differsFromPrevious).toEqual([{ setting: "rain-amount", from: "heavy", to: "medium", direction: "less" }]);
  });

  it("the peaks agree with F6's measured series before rounding (1,361.074 and 695.473 acres at day 3.9583)", () => {
    for (const [m, acres] of [[measured[0], 1361.074], [measured[1], 695.473]] as const) {
      const ys = (m.area as { x: number; y: number }[]).map((p) => p.y);
      const top = Math.max(...ys);
      expect(top).toBeCloseTo(acres, 3);
      expect(m.area[ys.indexOf(top)].x).toBeCloseTo(95 / 24, 10);
    }
  });

  it("adds one time-course entry after each natural end, tied by seq, each within the size bound; everything else is the events' own facts", () => {
    const entries = withSeriesEntries();
    const courses = entries.filter((e) => e.kind === "time-course");
    const ends = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationEnded");
    expect(courses.map((c) => (c.kind === "time-course" ? c.endedSeq : null))).toEqual(ends.map((e) => e.seq));
    for (const c of courses) {
      expect(c.seq).toBe((c.kind === "time-course" ? c.endedSeq : 0) + 1);
      expect(JSON.stringify(c).length).toBeLessThanOrEqual(FLOOD_TIME_COURSE_FORMAT.maxEntryBytes);
    }
    // Strip the time courses: the rest of the facts are the events-only facts
    // (seqs after the first entry shift by one per time-course entry).
    const a = withSeries();
    const b = eventsOnly();
    expect(a.runs.map((r) => ({ ...r, startedSeq: 0, endedSeq: 0, outcome: { ...r.outcome, timeCourse: null } }))).toEqual(
      b.runs.map((r) => ({ ...r, startedSeq: 0, endedSeq: 0, outcome: { ...r.outcome, timeCourse: null } })),
    );
    expect(a.coverage).toEqual(b.coverage);
  });
});

// ---- The existing captured streams (not synthetic): a pinned summary.
// The page is the one the C8 replay uses (sims/reporting-replay/fixtures.ts):
// a4p5 for the stream that places a levee, a2p1 for the others.
const CAPTURED_PAGE: Readonly<Record<string, string>> = { "runs-levee-mid-run.jsonl": "a4p5" };

describe("every existing flood fixture stream", () => {
  const files = readdirSync(DIR)
    .filter((f) => f.endsWith(".jsonl") && !f.startsWith("facts-"))
    .sort();
  const summary = Object.fromEntries(
    files.map((file) => {
      const page = CAPTURED_PAGE[file] ?? "a2p1";
      const f = factsOfStream(streamOf(readFileSync(new URL(file, DIR), "utf8")), file, page);
      return [
        file,
        {
          page,
          completed: f.runs.length,
          abandoned: f.abandoned.length,
          open: f.inProgress === null ? 0 : 1,
          differences: f.runs.map((r) => r.differsFromPrevious),
          acresAtEnd: f.runs.map((r) => r.outcome.floodAreaAcresAtEnd),
          consulted: f.consulted.map((c) => c.kind),
        },
      ];
    }),
  );

  it("are the seven captured streams", () => {
    expect(files).toEqual([
      "log-stream-a2p1.jsonl",
      "runs-levee-mid-run.jsonl",
      "runs-restart-fresh.jsonl",
      "runs-start-after-end.jsonl",
      "runs-start-end.jsonl",
      "runs-start-restart.jsonl",
      "runs-start-stop-start-end.jsonl",
    ]);
  });

  it("fold to the pinned summary: at most one completed run each, so no difference between runs", () => {
    expect(summary).toEqual({
      "log-stream-a2p1.jsonl": { page: "a2p1", completed: 1, abandoned: 0, open: 0, differences: [null], acresAtEnd: [0], consulted: [] },
      "runs-levee-mid-run.jsonl": { page: "a4p5", completed: 1, abandoned: 0, open: 0, differences: [null], acresAtEnd: [0], consulted: ["levee-mode"] },
      "runs-restart-fresh.jsonl": { page: "a2p1", completed: 0, abandoned: 0, open: 0, differences: [], acresAtEnd: [], consulted: [] },
      "runs-start-after-end.jsonl": { page: "a2p1", completed: 1, abandoned: 1, open: 0, differences: [null], acresAtEnd: [0], consulted: [] },
      "runs-start-end.jsonl": { page: "a2p1", completed: 1, abandoned: 0, open: 0, differences: [null], acresAtEnd: [0], consulted: [] },
      "runs-start-restart.jsonl": { page: "a2p1", completed: 0, abandoned: 1, open: 0, differences: [], acresAtEnd: [], consulted: [] },
      "runs-start-stop-start-end.jsonl": { page: "a2p1", completed: 1, abandoned: 0, open: 0, differences: [null], acresAtEnd: [0], consulted: ["pause-mid-run"] },
    });
  });
});

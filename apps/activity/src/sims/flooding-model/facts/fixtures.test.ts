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
import { FACTS_FIXTURE_NAMES, FACTS_FIXTURES, factsOfStream, pageOf, streamOf } from "../facts-fixtures.testkit";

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
        { word: "short", days: null },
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

  it("a5p2 unknown days and an open run: 4 days against long (3) and very long (days unknown) is unknown, not false; a known mismatch is false", () => {
    const f = load("facts-synthetic-a5p2-unknown-days-open-run");
    const p = f.coverage.prescribed!;
    expect(p.runs.map((r) => r.at)).toEqual([true, "unknown", false]);
    expect(p.runsAt).toEqual([1]);
    expect(p.runsUnknown).toEqual([2]);
    expect(p.runs[1]!.bySetting.map((b) => [b.setting, b.ran, b.at])).toEqual([
      ["rain-amount", "extreme", true],
      ["storm-length", 4, "unknown"],
      ["starting-water-level", "high", true],
    ]);
    expect(p.runs[2]!.bySetting.map((b) => [b.setting, b.ran, b.at])).toEqual([
      ["rain-amount", "medium", false],
      ["storm-length", 2, "unknown"],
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

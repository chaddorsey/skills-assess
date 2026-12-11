// Plan 029 round 3 (docs/completion/029-R3.md Q3; the owner's R2-Q3, 2026-12-11, "yes"): after a run that flooded
// nothing, the intro runs nudge points at the setting the page prescribes (FLOOD_PAGE_TABLE `prescribed`, the source the
// authoring check's IT13 reads) that the run did not use, at that setting's existing anchor (its G14 affordance's);
// otherwise at Start, as before. The rule is family-neutral (evidence/intro-sequence.ts introRunsPoint); flood's port is
// sims/flooding-model/facts/intro-runs-point.ts. SYNTHETIC flood records, the real situations and scheduler.
import { FLOOD_PAGE_TABLE, type IntroTriadRow } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { introRunsPoint } from "../../evidence/intro-sequence";
import { floodPrescribed, floodSettingAnchor } from "../../sims/flooding-model/facts/intro-runs-point";
import { replayFloodScaffold, type FloodScaffoldDriverOptions } from "./flood-scheduler";
import type { FloodCandidate } from "./flood-situations";
import { HEAVY_LONG, LiveRecord, curveSeries } from "./flood-situations.testkit";

const LONG = curveSeries(HEAVY_LONG, 337);
// A series that never floods (0 acres at every hour): what a1p7's load values give (029-R2.md: 189 real runs, 0 acres).
const DRY = curveSeries({ from: 0, peakHour: 1, until: 2, peak: 0 }, 337);
const IF4: IntroTriadRow = { id: "IF-4", curriculum: "geo-flood-678", activity: "a1", signs: ["ST-F-002", "ST-F-009", "ST-F-032"], status: "PROPOSED", pages: ["a1p7"], truths: [false, false, true] };
const ORDER = ["a1p7", "a2p1", "a2p6", "a3p4", "a4p5", "a5p2", "a5p5"];
const INTRO: FloodScaffoldDriverOptions = { intro: { rows: [IF4], pageOrder: ORDER } };
const runsPoints = (r: LiveRecord, o: FloodScaffoldDriverOptions = INTRO) =>
  replayFloodScaffold(r.entries(), o)
    .candidates.filter((c: FloodCandidate) => c.row === "R-intro-runs")
    .map((c) => c.points.join(","));

describe("plan 029 R3 (Q3): the shared rule, family-neutral", () => {
  const prescribed = [
    { setting: "a", values: ["x"] },
    { setting: "b", values: ["y", "z"] },
  ];
  const anchorOf = (s: string) => (s === "c" ? null : `anchor:${s}`);
  it("showed nothing: the first prescribed setting the run did not use; every one used, or nothing prescribed: Start", () => {
    expect(introRunsPoint({ showedNothing: true, prescribed, used: { a: "w", b: "w" }, anchorOf, start: "S" })).toBe("anchor:a");
    expect(introRunsPoint({ showedNothing: true, prescribed, used: { a: "x", b: "w" }, anchorOf, start: "S" })).toBe("anchor:b");
    expect(introRunsPoint({ showedNothing: true, prescribed, used: { a: "x", b: "z" }, anchorOf, start: "S" })).toBe("S");
    expect(introRunsPoint({ showedNothing: true, prescribed: [], used: {}, anchorOf, start: "S" })).toBe("S");
    // A value not recorded counts as not used; a setting with no anchor is skipped.
    expect(introRunsPoint({ showedNothing: true, prescribed, used: { a: null, b: "y" }, anchorOf, start: "S" })).toBe("anchor:a");
    expect(introRunsPoint({ showedNothing: true, prescribed: [{ setting: "c", values: ["q"] }, ...prescribed], used: { a: "x" }, anchorOf, start: "S" })).toBe("anchor:b");
  });
  it("showed something, or not known (no series): Start, as before round 3", () => {
    expect(introRunsPoint({ showedNothing: false, prescribed, used: {}, anchorOf, start: "S" })).toBe("S");
    expect(introRunsPoint({ showedNothing: null, prescribed, used: {}, anchorOf, start: "S" })).toBe("S");
  });
});

describe("plan 029 R3 (Q3): flood's port reads the page table and the G14 anchors, never a page list", () => {
  it("a1p7 prescribes heavy rain, a long storm, a medium level (the page table's own field), each with its existing anchor", () => {
    expect(floodPrescribed("a1p7")).toEqual(FLOOD_PAGE_TABLE.find((r) => r.id === "a1p7")!.prescribed.map((p) => ({ setting: p.setting, values: [...p.values] })));
    expect(floodPrescribed("a1p7").map((p) => [p.setting, p.values])).toEqual([["rain-amount", ["heavy"]], ["storm-length", ["long"]], ["starting-water-level", ["medium"]]]);
    expect(["rain-amount", "storm-length", "starting-water-level"].map(floodSettingAnchor)).toEqual(["rain-intensity", "rain-duration", "starting-water-level"]);
    expect(floodPrescribed("no-such-page")).toEqual([]);
  });
});

describe("plan 029 R3 (Q3): R-intro-runs on a1p7", () => {
  it("a run at the load values (medium rain, medium storm) that floods nothing: the point is at Amount of Rain", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "medium", storm: 2 }).end(DRY);
    expect(runsPoints(r)).toEqual(["rain-intensity"]);
  });
  it("heavy rain but a medium storm, flooding nothing: the point is at Storm Duration", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "heavy", storm: 2 }).end(DRY);
    expect(runsPoints(r)).toEqual(["rain-duration"]);
  });
  it("a low starting level with the prescribed rain and storm, flooding nothing: the point is at Starting Water Level", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "heavy", storm: 3, water: "low" }).end(DRY);
    expect(runsPoints(r)).toEqual(["starting-water-level"]);
  });
  it("a run that floods: at Start, as before (also with every prescribed value set)", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "medium", storm: 2 }).end(LONG);
    expect(runsPoints(r)).toEqual(["start-stop-button"]);
    const s = new LiveRecord("a1p7", "r3");
    s.start({ rain: "heavy", storm: 3, water: "medium" }).end(DRY);
    expect(runsPoints(s)).toEqual(["start-stop-button"]);
  });
  it("a cut run with no series kept (flooding not known): at Start", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "medium", storm: 2 }).cut("restart", 40);
    expect(runsPoints(r)).toEqual(["start-stop-button"]);
  });
  it("without intro=1 nothing of it is raised", () => {
    const r = new LiveRecord("a1p7", "r3");
    r.start({ rain: "medium", storm: 2 }).end(DRY);
    expect(runsPoints(r, {})).toEqual([]);
  });
});

// Plan 029 round 3, Q1: the reader still requires what ST-F-032 says, on a LONG storm. The real a1p7 run (plan 011 F6,
// heavy / Long / medium, the run a1p7 prescribes; docs/completion/011-F6-data/run1-series.json) meets C (flooded at or
// after the rain stops, hour 96) first at hour 96; a long storm whose flooding ends before hour 96 does not meet C.
import { readFileSync } from "node:fs";
import { FLOOD_STORM_LENGTHS } from "@hazbot/contracts";
import { conditionsOfSeries } from "../../sims/flooding-model/facts/seen-enough";

describe("plan 029 R3 (Q1): condition C on a long storm, measured", () => {
  const stop = FLOOD_STORM_LENGTHS.find((l) => l.word === "long")!.rainStopHour;
  it("the real a1p7 page run meets C first at the rain-stop hour 96 (1,359.8 acres then)", () => {
    const raw = JSON.parse(readFileSync(new URL("../../../../../docs/completion/011-F6-data/run1-series.json", import.meta.url), "utf8")) as { area: { y: number }[] };
    const area = raw.area.map((p) => p.y);
    expect(stop).toBe(96);
    expect(area.length).toBe(337);
    const c = conditionsOfSeries({ points: 337, area, gauges: [] }, stop, "natural end").find((x) => x.condition === "C");
    expect(c).toEqual({ condition: "C", hour: 96 });
  });
  it("a long storm whose flooding is over before the rain stops does not meet C (no false credit)", () => {
    const early = curveSeries({ from: 10, peakHour: 40, until: 90, peak: 900 }, 337);
    expect(conditionsOfSeries(early, stop, "natural end").some((x) => x.condition === "C")).toBe(false);
  });
});

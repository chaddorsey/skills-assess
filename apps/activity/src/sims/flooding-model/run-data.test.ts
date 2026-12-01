// Flood's run data (plan 004, K5, unit S5), asserted on streams captured from
// the local build (fixtures/flooding-model/runs-*.jsonl).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { deriveRunsWith } from "../../evidence/runs";
import { createMemoryStore } from "../../evidence/store";
import { floodAdapter } from "./adapter";
import { floodRunData, floodRunsToJson } from "./run-data";
import { floodRunLifecycle } from "./run-lifecycle";

const FIX = new URL("../../../../../fixtures/flooding-model/", import.meta.url);
const stream = (file: string): StreamEvent[] =>
  readFileSync(new URL(file, FIX), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);
// The record a page would hold after the stream (as in run-lifecycle.test.ts).
const replay = (file: string, page = "a2p1") => {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s5", runLifecycle: floodRunLifecycle });
  r.setRung(page);
  for (const e of stream(file)) r.appendStreamEvent(e);
  return r.entries();
};

const runsOf = (file: string, page?: string) => deriveRunsWith(replay(file, page), floodRunLifecycle, floodRunData);

describe("flood's run data", () => {
  it("is present on the adapter (amendment 86)", () => {
    expect("runData" in floodAdapter).toBe(true);
    expect(floodAdapter.runData).toBe(floodRunData);
  });

  it("reads the setup from SimulationStarted and the outcome from SimulationEnded{ByItself}, as captured", () => {
    const [run, ...rest] = runsOf("runs-start-end.jsonl");
    expect(rest).toEqual([]);
    expect(run!.setup).toEqual({
      rainIntensity: "heavy",
      stormDuration: 3,
      startingWaterLevel: "medium",
      simulationLength: 14,
      presetName: "past",
      activeTimePeriod: "past",
      levees: [],
    });
    expect(run!.outcome).toEqual({
      timeInDays: 14,
      timeInHours: 336,
      // Measured: 0 at the natural end, though this run flooded (S3 measured
      // about 1,400 acres near day 4 with these inputs). The log has no peak.
      floodAreaAcresAtEnd: 0,
      baselineGaugeReadings: [
        { gaugeIndex: 0, riverDepth: 1.6667 },
        { gaugeIndex: 1, riverDepth: 1.6667 },
        { gaugeIndex: 2, riverDepth: 3 },
      ],
      finalGaugeReadings: [
        { gaugeIndex: 0, riverDepth: 2.3667 },
        { gaugeIndex: 1, riverDepth: 2.3667 },
        { gaugeIndex: 2, riverDepth: 4.5 },
      ],
      leveeWaterLevels: [],
    });
  });

  it("every natural end captured carries floodAreaAcres 0 (so the record names it the area at the end)", () => {
    const files = ["runs-start-end.jsonl", "runs-start-stop-start-end.jsonl", "runs-start-after-end.jsonl", "runs-levee-mid-run.jsonl", "log-stream-a2p1.jsonl"];
    for (const f of files) {
      const ends = stream(f).filter((e) => e.name === "SimulationEnded" && (e.data as { reason: string }).reason === "ByItself");
      expect(ends.length, f).toBe(1);
      expect((ends[0]!.data as { outcome: { floodAreaAcres: number } }).outcome.floodAreaAcres, f).toBe(0);
    }
  });

  it("a levee added mid-run is not in the setup (it was not there at Start) and is in the outcome's levee water levels", () => {
    const [run] = runsOf("runs-levee-mid-run.jsonl", "a4p5");
    expect(run!.setup.levees).toEqual([]);
    expect(run!.setup.presetName).toBe("present");
    expect(run!.outcome.leveeWaterLevels).toEqual([{ segmentIndex: 24, x: 0.39, y: 0.45, baselineWaterDepth: 0, finalWaterDepth: 0 }]);
  });

  it("a missing value is null, never a made-up 0", () => {
    expect(floodRunData.readSetup(null)).toEqual({
      rainIntensity: null,
      stormDuration: null,
      startingWaterLevel: null,
      simulationLength: null,
      presetName: null,
      activeTimePeriod: null,
      levees: [],
    });
    expect(floodRunData.readOutcome({ reason: "ByItself" })).toEqual({
      timeInDays: null,
      timeInHours: null,
      floodAreaAcresAtEnd: null,
      baselineGaugeReadings: [],
      finalGaugeReadings: [],
      leveeWaterLevels: [],
    });
  });

  it("serialises with a fixed key order, identical bytes on two derivations", () => {
    const a = floodRunData.serialise(runsOf("runs-start-stop-start-end.jsonl"));
    expect(floodRunData.serialise(runsOf("runs-start-stop-start-end.jsonl"))).toBe(a);
    expect(a.endsWith("\n")).toBe(true);
    const parsed = JSON.parse(a) as Record<string, unknown>[];
    expect(parsed).toHaveLength(1);
    expect(Object.keys(parsed[0]!)).toEqual(["run", "rung", "startedSeq", "endedSeq", "setup", "outcome", "supports"]);
    expect(Object.keys(parsed[0]!.outcome as object)).toEqual([
      "timeInDays",
      "timeInHours",
      "floodAreaAcresAtEnd",
      "baselineGaugeReadings",
      "finalGaugeReadings",
      "leveeWaterLevels",
    ]);
    expect(floodRunsToJson([])).toBe("[]\n");
  });

  it("formats a run for the generic Runs view, saying the log carries no peak", () => {
    const lines = floodRunData.format(runsOf("runs-start-end.jsonl")[0]!);
    expect(lines).toEqual([
      { label: "rain", value: "heavy" },
      { label: "storm", value: "3 days" },
      { label: "starting water level", value: "medium" },
      { label: "time period", value: "past" },
      { label: "levees at start", value: "0" },
      { label: "ended", value: "day 14 of 14" },
      { label: "flooded area at end", value: "0 ac (the log carries no peak)" },
      { label: "gauge 1 river depth", value: "1.67 m at start, 2.37 m at end" },
      { label: "gauge 2 river depth", value: "1.67 m at start, 2.37 m at end" },
      { label: "gauge 3 river depth", value: "3.00 m at start, 4.50 m at end" },
    ]);
    const levee = floodRunData.format(runsOf("runs-levee-mid-run.jsonl", "a4p5")[0]!);
    expect(levee).toContainEqual({ label: "levees at end", value: "1" });
  });
});

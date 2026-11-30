// Wildfire's run data and lifecycle as adapter members (plan 004, K5, K6, unit S4).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseJsonl } from "../../evidence/export";
import { createRunTracker, deriveRunCores, deriveRunsWith } from "../../evidence/runs";
import { wildfireAdapter } from "./adapter";
import { deriveRuns, runsToJson, wildfireRunData } from "./run-data";
import { wildfireRunLifecycle } from "./run-lifecycle";

const FIX = new URL("../../../../../fixtures/wildfire-model/", import.meta.url);
const entries = parseJsonl(readFileSync(new URL("evidence-two-runs.jsonl", FIX), "utf8"));
const expectedBytes = readFileSync(new URL("evidence-two-runs.runs.json", FIX));

describe("wildfire's run data on the adapter", () => {
  it("is present on the adapter (amendment 85), with the lifecycle that wraps createRunTracker", () => {
    expect("runData" in wildfireAdapter).toBe(true);
    expect(wildfireAdapter.runData).toBe(wildfireRunData);
    expect(wildfireAdapter.runLifecycle).toBe(wildfireRunLifecycle);
    expect(wildfireRunLifecycle.create).toBe(createRunTracker);
  });

  it("serialises evidence-two-runs.jsonl to evidence-two-runs.runs.json byte for byte, through the adapter", () => {
    const runs = deriveRunsWith(entries, wildfireAdapter.runLifecycle, wildfireAdapter.runData!);
    const out = Buffer.from(wildfireAdapter.runData!.serialise(runs), "utf8");
    expect(out.length).toBe(expectedBytes.length);
    expect(out.equals(expectedBytes)).toBe(true);
  });

  it("gives identical bytes on two derivations, and the same as deriveRuns/runsToJson", () => {
    const a = wildfireRunData.serialise(deriveRunsWith(entries, wildfireRunLifecycle, wildfireRunData));
    const b = wildfireRunData.serialise(deriveRunsWith(entries, wildfireRunLifecycle, wildfireRunData));
    expect(a).toBe(b);
    expect(runsToJson(deriveRuns(entries))).toBe(a);
  });

  it("builds each record on the generic core: same ordinal, page, seqs and supports", () => {
    const cores = deriveRunCores(entries, wildfireRunLifecycle).map((c) => c.core);
    const runs = deriveRuns(entries);
    expect(cores).toHaveLength(2);
    runs.forEach((r, i) => {
      const c = cores[i]!;
      expect({ run: r.run, rung: r.rung, startedSeq: r.startedSeq, endedSeq: r.endedSeq, supports: r.supports }).toEqual(c);
    });
  });

  it("reads setup from SimulationStarted and outcome from SimulationEnded, tolerating missing fields", () => {
    expect(wildfireRunData.readSetup({ windSpeed: 7, windDirection: 90, zones: [{ vegetation: "Grass" }], sparks: [{ x: 1 }] })).toEqual({
      zones: [{ vegetation: "Grass", terrainType: null, droughtLevel: null }],
      wind: { speed: 7, direction: 90 },
      sparks: [{ x: 1, y: 0 }],
    });
    expect(wildfireRunData.readSetup(null)).toEqual({ zones: [], wind: { speed: 0, direction: 0 }, sparks: [] });
    expect(wildfireRunData.readOutcome({ reason: "ByItself" })).toEqual({ durationMinutes: 0, burned: [] });
  });

  it("formats a run as label and value lines for the generic Runs view", () => {
    const lines = wildfireRunData.format(deriveRuns(entries)[0]!);
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) {
      expect(typeof l.label).toBe("string");
      expect(typeof l.value).toBe("string");
    }
    expect(lines.map((l) => l.label)).toEqual(expect.arrayContaining(["zone 1", "wind", "sparks", "duration"]));
  });
});

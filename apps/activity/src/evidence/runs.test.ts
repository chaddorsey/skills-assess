import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { deriveRuns, runsToJson } from "./runs";
import { createMemoryStore } from "./store";

const FIX = new URL("../../../../fixtures/wildfire-model/", import.meta.url);
const fixtureText = readFileSync(new URL("evidence-two-runs.jsonl", FIX), "utf8");
const expectedJson = readFileSync(new URL("evidence-two-runs.runs.json", FIX), "utf8");

const startPayload = {
  zones: [{ vegetation: "Shrub", terrainType: "Plains", droughtLevel: "Mild Drought" }],
  wind: { speed: 0, direction: 0, scaleFactor: 0.2 },
  sparks: [{ x: 0.5, y: 0.5, zoneIdx: 0 }],
};
const outcome = { durationMinutes: 100, durationHours: 1.67, zones: [{ zoneIndex: 0, burnPercentage: 5, burnedAcres: 50 }], towns: [] };

function fresh() {
  let t = 1000;
  return createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "s" });
}
const send = (r: ReturnType<typeof fresh>, name: string, data?: unknown) => r.appendStreamEvent({ name, data, at: 0 });

describe("deriveRuns over the two-run fixture", () => {
  const out = () => runsToJson(deriveRuns(parseJsonl(fixtureText)));

  it("is byte-identical to the pinned runs.json", () => {
    expect(out()).toBe(expectedJson);
  });

  it("gives identical bytes on two runs", () => {
    expect(out()).toBe(out());
  });

  it("the fixture is exactly what exportJsonl writes", () => {
    expect(exportJsonl(parseJsonl(fixtureText))).toBe(fixtureText);
  });

  it("finds two runs; an action outside a run is not a support", () => {
    const runs = deriveRuns(parseJsonl(fixtureText));
    expect(runs).toHaveLength(2);
    expect(runs.flatMap((r) => r.supports.map((s) => s.seq))).toEqual([6, 7, 21]);
  });
});

describe("abandonment", () => {
  it("a restart before the run ends: no run record, exactly one abandoned entry", () => {
    const r = fresh();
    send(r, "SimulationStarted", startPayload);
    const startedSeq = r.entries().at(-1)!.seq;
    // Restart mid-run logs SimulationEnded{reason:SimulationRestarted} then SimulationRestarted.
    send(r, "SimulationEnded", { reason: "SimulationRestarted", outcome });
    send(r, "SimulationRestarted");
    const abandoned = r.entries().filter((e) => e.kind === "abandoned");
    expect(abandoned).toHaveLength(1);
    expect(abandoned[0]).toMatchObject({ kind: "abandoned", startedSeq });
    expect(deriveRuns(r.entries())).toEqual([]);
  });

  it("a reload (Clear All) before the run ends abandons once", () => {
    const r = fresh();
    send(r, "SimulationStarted", startPayload);
    send(r, "SimulationReloaded");
    expect(r.entries().filter((e) => e.kind === "abandoned")).toHaveLength(1);
    expect(deriveRuns(r.entries())).toEqual([]);
  });

  it("a restart AFTER a natural burn-out: one run record, no abandoned entry", () => {
    const r = fresh();
    send(r, "SimulationStarted", startPayload);
    send(r, "SimulationEnded", { reason: "ByItself", outcome });
    send(r, "SimulationEnded", { reason: "SimulationRestarted", outcome });
    send(r, "SimulationRestarted");
    expect(r.entries().filter((e) => e.kind === "abandoned")).toHaveLength(0);
    const runs = deriveRuns(r.entries());
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ durationMinutes: 100, burned: [{ zoneIndex: 0, burnPercentage: 5, burnedAcres: 50 }] });
  });

  it("a reset before any run abandons nothing", () => {
    const r = fresh();
    send(r, "SimulationReloaded");
    expect(r.entries().filter((e) => e.kind === "abandoned")).toHaveLength(0);
  });

  it("a restart after a reload mid-run (record re-created) still abandons once", () => {
    const store = createMemoryStore();
    const a = createRecord({ store, sessionId: "a" });
    send(a, "SimulationStarted", startPayload);
    const b = createRecord({ store, sessionId: "b" });
    send(b, "SimulationRestarted");
    expect(b.entries().filter((e) => e.kind === "abandoned")).toHaveLength(1);
  });
});

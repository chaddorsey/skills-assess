import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exportJsonl, parseJsonl } from "./export";
import { createRecord } from "./record";
import { deriveRuns, runsToJson } from "../sims/wildfire-model/run-data";
import { createMemoryStore } from "./store";
import type { SimRunLifecycle } from "@hazbot/contracts";
import { deriveRunCores } from "./runs";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";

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

// Plan 004, unit S4 (K5, K6): the run lifecycle is the adapter's.
describe("runs from an adapter's lifecycle", () => {
  const withLifecycle = (runLifecycle: SimRunLifecycle | null) => {
    let t = 1000;
    return createRecord({ store: createMemoryStore(), now: () => ++t, sessionId: "s", runLifecycle });
  };

  it("an adapter with no runLifecycle: zero runs, and no abandoned entry on a restart mid-run", () => {
    // Amendment 87: flood has a run lifecycle since S5; a stand-in without one.
    const { runLifecycle: _l, runData: _d, ...rest } = floodAdapter;
    const noLifecycle: typeof floodAdapter = rest;
    expect(noLifecycle.runLifecycle).toBeUndefined();
    const r = withLifecycle(noLifecycle.runLifecycle ?? null);
    send(r, "SimulationStarted", startPayload);
    send(r, "SimulationEnded", { reason: "SimulationRestarted", outcome });
    send(r, "SimulationRestarted");
    send(r, "SimulationStarted", startPayload);
    send(r, "SimulationEnded", { reason: "ByItself", outcome });
    expect(r.entries().filter((e) => e.kind === "abandoned")).toHaveLength(0);
    expect(deriveRunCores(r.entries(), noLifecycle.runLifecycle)).toEqual([]);
    expect(deriveRunCores(parseJsonl(fixtureText), null)).toEqual([]);
  });

  it("a start while a run is open is a resume, not a second run", () => {
    const r = withLifecycle(wildfireAdapter.runLifecycle!);
    send(r, "SimulationStarted", startPayload);
    const startedSeq = r.entries().at(-1)!.seq;
    send(r, "SimulationStopped");
    send(r, "SimulationStarted", startPayload);
    send(r, "SimulationEnded", { reason: "ByItself", outcome });
    const cores = deriveRunCores(r.entries(), wildfireAdapter.runLifecycle);
    expect(cores).toHaveLength(1);
    expect(cores[0]!.core).toMatchObject({ run: 1, startedSeq });
  });

  it("the record still emits abandoned on restart of an open wildfire run, given wildfire's lifecycle", () => {
    const r = withLifecycle(wildfireAdapter.runLifecycle!);
    send(r, "SimulationStarted", startPayload);
    const startedSeq = r.entries().at(-1)!.seq;
    send(r, "SimulationEnded", { reason: "SimulationRestarted", outcome });
    send(r, "SimulationRestarted");
    const abandoned = r.entries().filter((e) => e.kind === "abandoned");
    expect(abandoned).toHaveLength(1);
    expect(abandoned[0]).toMatchObject({ kind: "abandoned", startedSeq });
  });

  it("a reload mid-run with an engine-less adapter abandons nothing (the rebuilt tracker opens no run)", () => {
    const store = createMemoryStore();
    const a = createRecord({ store, sessionId: "a", runLifecycle: null });
    send(a, "SimulationStarted", startPayload);
    const b = createRecord({ store, sessionId: "b", runLifecycle: null });
    send(b, "SimulationRestarted");
    expect(b.entries().filter((e) => e.kind === "abandoned")).toHaveLength(0);
  });
});

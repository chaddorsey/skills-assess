import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PREDICATE_NAMES, PREDICATE_NEEDS } from "@hazbot/contracts";
import type { PredicateName, StreamEvent } from "@hazbot/contracts";
import { createMatcher, createRunningTracker, isPredicateName, PREDICATES } from "./predicates";

let clock = 0;
const ev = (name: string, data?: unknown): StreamEvent => ({ name, data, at: ++clock });
const feed = (name: PredicateName, events: StreamEvent[]): boolean[] => {
  const m = createMatcher(name);
  return events.map((e) => m(e));
};

const started = ev("SimulationStarted", { preset: "plainsTwoZone" });
const endedByItself = ev("SimulationEnded", { reason: "ByItself", outcome: {} });
const zone = ev("ZoneUpdated", { zone: 0, vegetation: "Forest" });
const wind = ev("WindUpdated", { speed: 10 });
const zonesCount = ev("ZonesCountChanged", { count: 3 });
const cancel = ev("TerrainPanelClosed", { reason: "cancel", changed: true, panel: "zones", reachedWind: false });
const saved = ev("TerrainPanelSettingsSaved");

describe("the registry", () => {
  it("has exactly one implementation per PREDICATE_NAMES entry", () => {
    expect(Object.keys(PREDICATES).sort()).toEqual([...PREDICATE_NAMES].sort());
    for (const name of PREDICATE_NAMES) expect(typeof PREDICATES[name]).toBe("function");
  });
  it("isPredicateName", () => {
    expect(isPredicateName("sim.runEnded")).toBe(true);
    expect(isPredicateName("sim.exploded")).toBe(false);
    expect(isPredicateName(undefined)).toBe(false);
  });
  it("each factory call returns a fresh matcher with its own state", () => {
    const a = createMatcher("sim.setupChangedThenRun");
    const b = createMatcher("sim.setupChangedThenRun");
    a(zone);
    expect(a(started)).toBe(true);
    expect(b(started)).toBe(false);
  });
  it("a matcher stays true once satisfied", () => {
    const m = createMatcher("sim.sparkPlaced");
    expect(m.satisfied).toBe(false);
    expect(m(ev("SparkPlaced", { x: 0.2, y: 0.2, elevation: 5 }))).toBe(true);
    expect(m(ev("SimulationMouseEnter"))).toBe(true);
    expect(m.satisfied).toBe(true);
  });
  it("what remains is always within PREDICATE_NEEDS, and empty once satisfied", () => {
    const all = [zone, cancel, wind, started, ev("SimulationStopped"), started, endedByItself,
      ev("SimulationRestarted"), ev("SparkPlaced", {})];
    for (const name of PREDICATE_NAMES) {
      const m = createMatcher(name);
      expect(m.remaining()).toEqual(PREDICATE_NEEDS[name]);
      for (const e of all) {
        m(e);
        for (const a of m.remaining()) expect(PREDICATE_NEEDS[name]).toContain(a);
        if (m.satisfied) expect(m.remaining()).toEqual([]);
      }
      expect(m.satisfied, name).toBe(true);
    }
  });
  it("malformed payloads never throw and never satisfy", () => {
    for (const name of PREDICATE_NAMES) {
      const m = createMatcher(name);
      for (const data of [undefined, null, 3, "ByItself", []]) {
        expect(m({ name: "SimulationEnded", data, at: 1 })).toBe(false);
        expect(m({ name: "TerrainPanelClosed", data, at: 1 })).toBe(false);
      }
    }
  });
});

describe("each predicate against the simulation's real events", () => {
  it("sim.runStarted = SimulationStarted", () => {
    expect(feed("sim.runStarted", [ev("SparkPlaced", {}), ev("SparkButtonClicked"), started])).toEqual([
      false, false, true,
    ]);
  });
  it("sim.runEnded = SimulationEnded with reason ByItself only", () => {
    expect(
      feed("sim.runEnded", [
        started,
        ev("SimulationStopped", { outcome: {} }),
        ev("SimulationEnded", { reason: "SimulationRestarted", outcome: {} }),
        ev("SimulationEnded", { reason: "SimulationReloaded", outcome: {} }),
        ev("SimulationEnded", { reason: "TopBarReloadButtonClicked", outcome: {} }),
        endedByItself,
      ]),
    ).toEqual([false, false, false, false, false, true]);
  });
  it("sim.runEnded needs Start only while no run is in progress", () => {
    const idle = createMatcher("sim.runEnded");
    expect(idle.remaining()).toEqual(["start-button"]);
    idle(started);
    expect(idle.remaining()).toEqual([]);
    idle(ev("SimulationStopped", { outcome: {} }));
    expect(idle.remaining()).toEqual(["start-button"]);
    expect(createMatcher("sim.runEnded", { running: true }).remaining()).toEqual([]);
  });
  it("sim.restarted = SimulationRestarted, not Clear All", () => {
    expect(feed("sim.restarted", [ev("SimulationReloaded"), ev("TopBarReloadButtonClicked"),
      ev("SimulationEnded", { reason: "SimulationRestarted" }), ev("SimulationRestarted")])).toEqual([
      false, false, false, true,
    ]);
  });
  it("sim.sparkPlaced = SparkPlaced, not the Spark button", () => {
    expect(feed("sim.sparkPlaced", [ev("SparkButtonClicked"), ev("SparkPlaced", { x: 0.1, y: 0.1 })])).toEqual([
      false, true,
    ]);
  });
  it("sim.setupChanged = ZoneUpdated, WindUpdated or ZonesCountChanged", () => {
    for (const change of [zone, wind, zonesCount]) {
      expect(feed("sim.setupChanged", [ev("TerrainPanelButtonClicked"), ev("TerrainPanelNextButtonClicked"), change]))
        .toEqual([false, false, true]);
    }
    expect(feed("sim.setupChanged", [started, saved])).toEqual([false, false]);
  });
  it("sim.setupChangedThenRun: a setup change followed by a run start", () => {
    for (const change of [zone, wind, zonesCount]) {
      expect(feed("sim.setupChangedThenRun", [change, saved, started])).toEqual([false, false, true]);
    }
  });
  it("sim.setupChangedThenRun: a run start alone does not satisfy it, however many", () => {
    expect(feed("sim.setupChangedThenRun", [started, endedByItself, started])).toEqual([false, false, false]);
  });
  it("sim.setupChangedThenRun: order matters — run then change is not enough", () => {
    expect(feed("sim.setupChangedThenRun", [started, zone])).toEqual([false, false]);
    expect(feed("sim.setupChangedThenRun", [started, zone, endedByItself, started])).toEqual([
      false, false, false, true,
    ]);
  });
  it("sim.setupChangedThenRun: an edit thrown away by Cancel does not count", () => {
    expect(feed("sim.setupChangedThenRun", [zone, cancel, started])).toEqual([false, false, false]);
    expect(feed("sim.setupChangedThenRun", [zone, cancel, wind, saved, started])).toEqual([
      false, false, false, false, true,
    ]);
    const m = createMatcher("sim.setupChangedThenRun");
    expect(m.remaining()).toEqual(["terrain-button", "start-button"]);
    m(zone);
    expect(m.remaining()).toEqual(["start-button"]);
    m(cancel);
    expect(m.remaining()).toEqual(["terrain-button", "start-button"]);
  });
});

describe("the captured stream (fixtures/log-stream-rung1.jsonl)", () => {
  const path = fileURLToPath(new URL("../../../../fixtures/wildfire-model/log-stream-rung1.jsonl", import.meta.url));
  const events = readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as StreamEvent);
  // The 1-based line at which each predicate first becomes true; null = never.
  const firstTrue = (name: PredicateName): string | null => {
    const m = createMatcher(name);
    for (const e of events) if (m(e)) return e.name;
    return null;
  };
  it("one spark, one run to burn-out, no setup change, no restart", () => {
    expect(events.map((e) => e.name)).toEqual([
      "SimulationMouseEnter", "AnalysisEngineActivated", "SparkButtonClicked", "SparkPlaced",
      "SimulationStarted", "SimulationEnded", "HazbotButtonClicked",
    ]);
    expect(firstTrue("sim.sparkPlaced")).toBe("SparkPlaced");
    expect(firstTrue("sim.runStarted")).toBe("SimulationStarted");
    expect(firstTrue("sim.runEnded")).toBe("SimulationEnded");
    expect(firstTrue("sim.restarted")).toBeNull();
    expect(firstTrue("sim.setupChanged")).toBeNull();
    expect(firstTrue("sim.setupChangedThenRun")).toBeNull();
  });
});

describe("createRunningTracker", () => {
  it("follows start, pause, resume, end, restart", () => {
    const t = createRunningTracker();
    const seen: boolean[] = [];
    for (const e of [started, ev("SimulationStopped"), started, endedByItself, started, ev("SimulationRestarted")]) {
      t.observe(e);
      seen.push(t.running);
    }
    expect(seen).toEqual([true, false, true, false, true, false]);
  });
});

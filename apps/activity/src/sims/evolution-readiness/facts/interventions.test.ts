// Plan 025, unit RP9 (K10): each student input classified by phase and name; a stream without `phase` classifies by the
// fold's own run rules; the speed slider is left out.
import type { StreamEvent } from "@hazbot/contracts";
import { ER_EVENTS } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { erStreamRecord } from "../../../curricula/evolution-readiness/streams.testkit";
import { deriveErFacts } from "./fold";
import { classifyIntervention, ER_ARROW_CONTROLS, type ErPhase } from "./interventions";

const PHASES: ErPhase[] = ["setup", "running", "paused"];
const PAGE = "hawk-rabbit-evolution";
const ev = (name: string, data: Record<string, unknown>, tick: number, phase: ErPhase, at: number): StreamEvent => ({ name, data: { ...data, tick, phase }, at }) as StreamEvent;
const text = (es: StreamEvent[]): string => es.map((e) => JSON.stringify(e)).join("\n") + "\n";
const strip = (es: StreamEvent[]): StreamEvent[] =>
  es.map((e) => {
    const { tick: _t, phase: _p, ...rest } = e.data as Record<string, unknown>;
    return { ...e, data: rest } as StreamEvent;
  });

// Two runs: setup inputs, start, running inputs, stop, paused inputs, start (resume), stop, reset, setup, start.
const STREAM: StreamEvent[] = [
  ev("ModelLoaded", { model: PAGE, seed: 7, build: "er/x+1+022-ER2" }, 0, "setup", 1),
  ev("OrganismsAdded", { species: "rabbits", count: 2, button: "add-1" }, 0, "setup", 2), // setup, run 1
  ev("ControlChanged", { id: "speed-slider", value: 3 }, 0, "setup", 3), // left out
  ev("ToolSelected", { tool: "inspect" }, 0, "setup", 4), // tool
  ev("ModelStarted", {}, 0, "setup", 5),
  ev("FieldPressed", { x: 1, y: 2 }, 4, "running", 6), // steer
  ev("ControlChanged", { id: "up", value: "up" }, 5, "running", 7), // steer
  ev("ControlChanged", { id: "mountains2", value: true }, 6, "running", 8), // intervention
  ev("OrganismsRemoved", { species: "rabbits" }, 7, "running", 9), // intervention
  ev("MessageShown", { text: "hi" }, 8, "running", 10), // left out
  ev("ModelStopped", { by: "student" }, 9, "running", 11),
  ev("FieldPressed", { x: 1, y: 2 }, 9, "paused", 12), // left out
  ev("ControlChanged", { id: "left", value: "left" }, 9, "paused", 13), // paused-change
  ev("AgentCarried", { species: "plants", from: { x: 1, y: 1 }, to: { x: 2, y: 2 } }, 9, "paused", 14), // paused-change
  ev("AgentInspected", { species: "rabbits", properties: {} }, 9, "paused", 15), // tool
  ev("ModelStarted", {}, 9, "paused", 16),
  ev("OrganismsAdded", { species: "hawks", count: 1, button: "add-2" }, 10, "running", 17), // intervention
  ev("ModelStopped", { by: "student" }, 11, "running", 18),
  ev("ModelReset", {}, 11, "paused", 19),
  ev("OrganismsAdded", { species: "foxes", count: 1, button: "add-3" }, 0, "setup", 20), // setup, run 2
  ev("ControlChanged", { id: "make-graph", value: "Make graph" }, 0, "setup", 21), // tool
  ev("ModelStarted", {}, 0, "setup", 22),
  ev("MessageClosed", {}, 1, "running", 23), // left out
];

const EXPECT: [number, string, number | null, string][] = [
  [2, "OrganismsAdded", 1, "setup"],
  [4, "ToolSelected", 1, "tool"],
  [6, "FieldPressed", 1, "steer"],
  [7, "ControlChanged", 1, "steer"],
  [8, "ControlChanged", 1, "intervention"],
  [9, "OrganismsRemoved", 1, "intervention"],
  [13, "ControlChanged", 1, "paused-change"],
  [14, "AgentCarried", 1, "paused-change"],
  [15, "AgentInspected", 1, "tool"],
  [17, "OrganismsAdded", 1, "intervention"],
  [20, "OrganismsAdded", 2, "setup"],
  [21, "ControlChanged", 2, "tool"],
];
// The seqs are the record's (the session entry is seq 1 or the stream lines are renumbered); compare by event order.
const shape = (es: StreamEvent[]) => {
  const facts = deriveErFacts(erStreamRecord(text(es), PAGE), PAGE);
  return facts.interventions.map((i) => [i.name, i.run, i.class] as const);
};

describe("classifyIntervention: all thirteen events, each phase", () => {
  const table = (name: string, data: unknown = {}) => PHASES.map((p) => classifyIntervention(name, data, p));
  it("the starts, stops, loads and messages are not interventions", () => {
    for (const n of ["ModelStarted", "ModelStopped", "ModelReset", "ModelLoaded", "MessageShown", "MessageClosed"]) expect(table(n), n).toEqual([null, null, null]);
  });
  it("tools are tools in every phase", () => {
    expect(table("ToolSelected")).toEqual(["tool", "tool", "tool"]);
    expect(table("AgentInspected")).toEqual(["tool", "tool", "tool"]);
  });
  it("a model-changing input is classified by phase", () => {
    for (const [n, d] of [["OrganismsAdded", {}], ["OrganismsRemoved", {}], ["AgentCarried", {}], ["ControlChanged", { id: "mountains3" }]] as const)
      expect(table(n, d), n).toEqual(["setup", "intervention", "paused-change"]);
  });
  it("an arrow steers while running, else is classified by phase", () => {
    for (const id of ER_ARROW_CONTROLS) expect(table("ControlChanged", { id }), id).toEqual(["setup", "steer", "paused-change"]);
  });
  it("a field press steers while running, else is left out", () => {
    expect(table("FieldPressed")).toEqual([null, "steer", null]);
  });
  it("the speed slider is left out; the graph control is a tool", () => {
    expect(table("ControlChanged", { id: "speed-slider" })).toEqual([null, null, null]);
    expect(table("ControlChanged", { id: "make-graph" })).toEqual(["tool", "tool", "tool"]);
  });
  it("covers every name in ER_EVENTS", () => {
    expect(ER_EVENTS).toHaveLength(13);
    for (const n of ER_EVENTS) expect(() => table(n), n).not.toThrow();
  });
});

describe("deriveInterventions on a synthetic stream", () => {
  it("classifies each input by its phase, ties it to its run, and reads its tick", () => {
    const facts = deriveErFacts(erStreamRecord(text(STREAM), PAGE), PAGE);
    expect(facts.interventions.map((i) => [i.name, i.run, i.class])).toEqual(EXPECT.map(([, n, r, c]) => [n, r, c]));
    expect(facts.interventions.map((i) => i.tick)).toEqual([0, 0, 4, 5, 6, 7, 9, 9, 9, 10, 0, 0]);
  });
  it("a stream without phase or tick classifies by the fold's own run rules, to the same classes", () => {
    expect(shape(strip(STREAM))).toEqual(shape(STREAM));
    const facts = deriveErFacts(erStreamRecord(text(strip(STREAM)), PAGE), PAGE);
    expect(facts.interventions.every((i) => i.tick === null)).toBe(true);
    expect(facts.interventions).toHaveLength(EXPECT.length);
  });
  it("a setup input with no start after it belongs to no run", () => {
    const es = [ev("ModelLoaded", { model: PAGE, seed: 7, build: "b" }, 0, "setup", 1), ev("OrganismsAdded", { species: "rabbits", count: 1, button: "add-1" }, 0, "setup", 2)];
    expect(shape(es)).toEqual([["OrganismsAdded", null, "setup"]]);
  });
});

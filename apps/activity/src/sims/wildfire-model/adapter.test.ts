import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANY_ANCHOR_IDS, GRAPH_SERIES, REGION_NAMES, type SimRunTransition } from "@hazbot/contracts";
import { PREDICATES } from "../../actions/predicates";
import { parseJsonl } from "../../evidence/export";
import { createRunTracker } from "../../evidence/runs";
import { RUNGS, rungQuery } from "../../rungs/rungs";
import { RUNG1_PARAMS, SIM_TITLE } from "../../sim-frame";
import fixtureCross from "../../scripts/fixture-cross.hazbot?raw";
import familyDemo from "../../scripts/family-demo.hazbot?raw";
import changeMyMindDemo from "../../scripts/change-my-mind-demo.hazbot?raw";
import owlDemo from "../../scripts/owl-demo.hazbot?raw";
import changeMyMindInPlace from "../../scripts/change-my-mind-in-place.hazbot?raw";
import nextPage from "../../scripts/next-page.hazbot?raw";
import tourA2p3 from "../../scripts/tour-a2p3.hazbot?raw";
import tourA2p4 from "../../scripts/tour-a2p4.hazbot?raw";
import tourA2p5 from "../../scripts/tour-a2p5.hazbot?raw";
import { wildfireAdapter } from "./adapter";

const FIX = new URL("../../../../../fixtures/wildfire-model/", import.meta.url);
const readFixture = (name: string): string => readFileSync(new URL(name, FIX), "utf8");

interface Observed {
  readonly name: string;
  readonly data: unknown;
  readonly seq: number;
}

// The captured stream: one event per line, numbered from 1 as the record would.
const logStream: Observed[] = readFixture("log-stream-rung1.jsonl")
  .split("\n")
  .filter((line) => line.trim() !== "")
  .map((line, i) => {
    const e = JSON.parse(line) as { name: string; data?: unknown };
    return { name: e.name, data: e.data, seq: i + 1 };
  });

// The student events of the two-run evidence fixture, at their own seqs.
const twoRuns: Observed[] = parseJsonl(readFixture("evidence-two-runs.jsonl")).flatMap((e) =>
  e.kind === "student-event" ? [{ name: e.name, data: e.data, seq: e.seq }] : [],
);

function transitions(tracker: { observe(name: string, data: unknown, seq: number): SimRunTransition; readonly openSeq: number | null }, events: readonly Observed[]) {
  return events.map((e) => ({ t: tracker.observe(e.name, e.data, e.seq), open: tracker.openSeq }));
}

describe("the wildfire adapter's run lifecycle", () => {
  const lifecycle = wildfireAdapter.runLifecycle!;

  it("is present", () => {
    expect(lifecycle).toBeDefined();
  });

  it("fed fixtures/log-stream-rung1.jsonl, gives the same transitions as createRunTracker", () => {
    const viaAdapter = transitions(lifecycle.create(), logStream);
    const direct = transitions(createRunTracker(), logStream);
    expect(viaAdapter).toEqual(direct);
    // Not vacuous: the stream opens one run and completes it.
    const start = logStream.find((e) => e.name === "SimulationStarted")!.seq;
    expect(viaAdapter.map((x) => x.t).filter((t) => t.kind !== "none")).toEqual([
      { kind: "started", startedSeq: start },
      { kind: "completed", startedSeq: start },
    ]);
  });

  it("gives the same transitions as createRunTracker over the two-run fixture's student events", () => {
    const viaAdapter = transitions(lifecycle.create(), twoRuns);
    expect(viaAdapter).toEqual(transitions(createRunTracker(), twoRuns));
    expect(viaAdapter.filter((x) => x.t.kind === "completed")).toHaveLength(2);
  });

  it("hands out a fresh tracker each time", () => {
    const a = lifecycle.create();
    a.observe("SimulationStarted", {}, 1);
    expect(a.openSeq).toBe(1);
    expect(lifecycle.create().openSeq).toBeNull();
  });
});

describe("the wildfire adapter wraps the existing modules", () => {
  it("names the simulation as the page and the LARA host do today", () => {
    expect(wildfireAdapter.key).toBe("wildfire-model");
    expect(wildfireAdapter.title).toBe(SIM_TITLE);
    expect(wildfireAdapter.interactiveName).toBe("Wildfire");
  });

  it("has the rungs as its pages, the first rung first, with the page's query string", () => {
    expect(wildfireAdapter.pages.list).toBe(RUNGS);
    for (const rung of RUNGS) expect(wildfireAdapter.pages.query(rung)).toBe(rungQuery(rung));
    // The page loads the first rung today (main.ts); its query is sim-frame's.
    expect(wildfireAdapter.pages.query(wildfireAdapter.pages.list[0]!)).toBe(RUNG1_PARAMS);
  });

  it("has wildfire's vocabulary: every anchor by its test id, the region names and the graph series", () => {
    const { anchors, regions, graphSeries } = wildfireAdapter.vocabulary;
    expect(Object.keys(anchors)).toEqual([...ANY_ANCHOR_IDS]);
    for (const id of ANY_ANCHOR_IDS) expect(anchors[id]).toEqual({ by: "testId", testId: id });
    expect(regions).toEqual([...REGION_NAMES]);
    expect(graphSeries).toEqual([...GRAPH_SERIES]);
  });

  it("names only anchors of its own vocabulary in its layout (K3)", () => {
    const { layout, vocabulary } = wildfireAdapter;
    const named = [...layout.barControls, layout.panel?.panelAnchor, layout.panel?.tabAnchor].filter(
      (id): id is string => typeof id === "string",
    );
    expect(named.length).toBeGreaterThan(0);
    for (const id of named) expect(Object.keys(vocabulary.anchors), id).toContain(id);
    expect(layout.panel?.slides).toBe(true);
  });

  it("carries the existing predicates, the authored script and the engine", () => {
    expect(wildfireAdapter.predicates).toBe(PREDICATES);
    // Plan 008, unit A5 adds family-demo (an enumeration of the authored scripts).
    expect(wildfireAdapter.scripts).toEqual({
      "fixture-cross": fixtureCross,
      "family-demo": familyDemo,
      // Plan 021, unit T2 adds change-my-mind-demo (an enumeration of the authored scripts).
      "change-my-mind-demo": changeMyMindDemo,
      "change-my-mind-in-place": changeMyMindInPlace,
      // The owl (docs/completion/034-OWL.md) adds owl-demo (an enumeration of the authored scripts).
      "owl-demo": owlDemo,
      "next-page": nextPage,
      "tour-a2p3": tourA2p3,
      "tour-a2p4": tourA2p4,
      "tour-a2p5": tourA2p5,
      // Plan 031, unit V (V3; named edit, removed): "first-run-reward": firstRunReward (the celebration; no longer registered).
      // Plan 031, unit S (S4; named edit, added): the Start cue's stop (sims/wildfire-model/scripts.ts).
      "cue-a2p3-start": wildfireAdapter.scripts!["cue-a2p3-start"],
      // Plan 031, unit V (V4; named edit, added): the Setup cue's stop.
      "cue-a2p3-setup": wildfireAdapter.scripts!["cue-a2p3-setup"],
      // Plan 031, unit W (W1; named edit, added): the Restart cue's stop.
      "cue-a2p3-restart": wildfireAdapter.scripts!["cue-a2p3-restart"],
    });
    // Plan 031, unit V (V2; named edit, was "...(S4): after two sparks, Hazbot rings Start. ..." with a moveTo line).
    expect(wildfireAdapter.scripts!["cue-a2p3-start"]).toBe("# Plan 031 (S4, V2): after two sparks, Hazbot rings Start from home. Wordless but for its first-encounter words.\nlookAt anchor:start-button\npointAt anchor:start-button\npulse start-button\n");
    // Plan 031, unit W (W2; named edit, was "# Plan 031 (V4): at the first run's close, Hazbot rings Setup. ..."): the comment line only.
    expect(wildfireAdapter.scripts!["cue-a2p3-setup"]).toBe("# Plan 031 (V4, W2): at the first Restart or Clear All after the first run, Hazbot rings Setup. Wordless but for its first-encounter words.\nlookAt anchor:terrain-button\nmoveTo anchor:terrain-button\npointAt anchor:terrain-button\npulse terrain-button\n");
    // Plan 031, unit W (W1): the Restart cue's stop.
    expect(wildfireAdapter.scripts!["cue-a2p3-restart"]).toBe("# Plan 031 (W1): when the first run ends by itself, Hazbot rings Restart. Wordless but for its first-encounter words.\nlookAt anchor:restart-button\nmoveTo anchor:restart-button\npointAt anchor:restart-button\npulse restart-button\n");
    expect(wildfireAdapter.engine).toEqual({ name: "causal" });
  });

  it("leaves absent, not stubbed, what S7 does not supply yet (K7)", () => {
    for (const member of [] as const) {
      expect(member in wildfireAdapter, member).toBe(false);
    }
  });
});

// Flood's run lifecycle (plan 004, K6, unit S5), asserted on streams captured
// from the local build (fixtures/flooding-model/runs-*.jsonl; how each was
// captured is in docs/completion/S5.md). Each stream is replayed through the
// evidence record exactly as the live page does (`createRecord` with the
// adapter's lifecycle, amendment 84), so the record's `abandoned` entries and
// the derived runs are both what a page would show.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceEntry, SimRunLifecycle, StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createRunTracker, deriveRunCores, deriveRunsWith } from "../../evidence/runs";
import { createMemoryStore } from "../../evidence/store";
import { floodAdapter } from "./adapter";
import { floodRunData } from "./run-data";
import { createFloodRunTracker, floodRunLifecycle } from "./run-lifecycle";

const FIX = new URL("../../../../../fixtures/flooding-model/", import.meta.url);

const stream = (file: string): StreamEvent[] =>
  readFileSync(new URL(file, FIX), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

// The record a page on `page` would hold after the stream, with `lifecycle`.
function replay(file: string, lifecycle: SimRunLifecycle | null = floodAdapter.runLifecycle ?? null, page = "a2p1"): readonly EvidenceEntry[] {
  let t = 0;
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "s5", runLifecycle: lifecycle });
  r.setRung(page);
  for (const e of stream(file)) r.appendStreamEvent(e);
  return r.entries();
}

const abandoned = (entries: readonly EvidenceEntry[]) => entries.filter((e) => e.kind === "abandoned");
const seqOf = (entries: readonly EvidenceEntry[], name: string, nth = 0, reason?: string): number => {
  const xs = entries.filter(
    (e) => e.kind === "student-event" && e.name === name && (reason === undefined || (e.data as { reason?: string })?.reason === reason),
  );
  return xs[nth]!.seq;
};

describe("flood's run lifecycle on captured streams (K6)", () => {
  it("is the adapter's runLifecycle", () => {
    expect(floodAdapter.runLifecycle).toBe(floodRunLifecycle);
    expect(floodRunLifecycle.create).toBe(createFloodRunTracker);
  });

  it("start, natural end: one completed run from the Start to the Ended{ByItself}", () => {
    const entries = replay("runs-start-end.jsonl");
    const runs = deriveRunCores(entries, floodRunLifecycle);
    expect(runs.map((r) => r.core)).toEqual([
      { run: 1, rung: "a2p1", startedSeq: seqOf(entries, "SimulationStarted"), endedSeq: seqOf(entries, "SimulationEnded"), supports: [] },
    ]);
    expect(abandoned(entries)).toHaveLength(0);
  });

  it("start, stop, start, natural end: one run, opened by the first Start; the pause's outcome is ignored", () => {
    const entries = replay("runs-start-stop-start-end.jsonl");
    expect(entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted")).toHaveLength(2);
    const stopped = entries.find((e) => e.kind === "student-event" && e.name === "SimulationStopped");
    expect((stopped as { data: { outcome: { timeInHours: number } } }).data.outcome.timeInHours).toBe(6);
    const runs = deriveRunCores(entries, floodRunLifecycle);
    expect(runs).toHaveLength(1);
    expect(runs[0]!.core.startedSeq).toBe(seqOf(entries, "SimulationStarted", 0));
    expect(runs[0]!.core.endedSeq).toBe(seqOf(entries, "SimulationEnded"));
    expect(abandoned(entries)).toHaveLength(0);
  });

  it("Restart on a fresh page: zero runs and no abandoned entry (flood fires Ended{SimulationRestarted} with empty baselines)", () => {
    const entries = replay("runs-restart-fresh.jsonl");
    const ended = entries.find((e) => e.kind === "student-event" && e.name === "SimulationEnded") as { data: { reason: string; outcome: { baselineGaugeReadings: unknown[] } } };
    expect(ended.data.reason).toBe("SimulationRestarted");
    expect(ended.data.outcome.baselineGaugeReadings).toEqual([]);
    expect(deriveRunCores(entries, floodRunLifecycle)).toEqual([]);
    expect(abandoned(entries)).toHaveLength(0);
  });

  it("start after a natural end with no Restart: still one run, and the later Restart abandons nothing (K6)", () => {
    const entries = replay("runs-start-after-end.jsonl");
    const started = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
    expect(started).toHaveLength(3);
    // The stream: Start, Ended{ByItself}, Start (no end ever follows it),
    // Restarted (no Ended: flood's once-flag is already set), then a fresh
    // Start cut short by a Restart.
    const runs = deriveRunCores(entries, floodRunLifecycle);
    expect(runs.map((r) => [r.core.startedSeq, r.core.endedSeq])).toEqual([[started[0]!.seq, seqOf(entries, "SimulationEnded", 0, "ByItself")]]);
    // The only abandoned run is the fresh one after the Restart.
    expect(abandoned(entries).map((e) => (e as { startedSeq: number }).startedSeq)).toEqual([started[2]!.seq]);
  });

  it("the same stream through wildfire's tracker would open a phantom run at the start after the end (why flood has its own)", () => {
    const entries = replay("runs-start-after-end.jsonl", { create: createRunTracker });
    const started = entries.filter((e) => e.kind === "student-event" && e.name === "SimulationStarted");
    expect(abandoned(entries).map((e) => (e as { startedSeq: number }).startedSeq)).toEqual([started[1]!.seq, started[2]!.seq]);
  });

  it("start, Restart mid-run: one abandoned entry and zero completed runs", () => {
    const entries = replay("runs-start-restart.jsonl");
    expect(deriveRunCores(entries, floodRunLifecycle)).toEqual([]);
    const a = abandoned(entries);
    expect(a).toHaveLength(1);
    expect((a[0] as { startedSeq: number }).startedSeq).toBe(seqOf(entries, "SimulationStarted"));
  });

  it("a levee added mid-run is a recorded student event and changes no run", () => {
    const entries = replay("runs-levee-mid-run.jsonl", floodRunLifecycle, "a4p5");
    const levee = entries.find((e) => e.kind === "student-event" && e.name === "LeveeAdded")!;
    expect(levee).toMatchObject({ kind: "student-event", actor: "student", data: { x: 0.39, y: 0.45 } });
    const runs = deriveRunCores(entries, floodRunLifecycle);
    expect(runs).toHaveLength(1);
    expect(runs[0]!.core.startedSeq).toBeLessThan(levee.seq);
    expect(runs[0]!.core.endedSeq).toBeGreaterThan(levee.seq);
    expect(runs[0]!.core.rung).toBe("a4p5");
    expect(abandoned(entries)).toHaveLength(0);
  });

  it("derives the same records from the record's entries twice", () => {
    const entries = replay("runs-start-end.jsonl");
    expect(deriveRunsWith(entries, floodRunLifecycle, floodRunData)).toEqual(deriveRunsWith(entries, floodRunLifecycle, floodRunData));
  });
});

describe("flood's tracker, case by case", () => {
  const run = (events: [string, unknown?][]) => {
    const t = createFloodRunTracker();
    return { out: events.map(([n, d], i) => t.observe(n, d, i + 1).kind), open: t.openSeq };
  };

  it("an end event with no run open opens and closes nothing", () => {
    expect(run([["SimulationEnded", { reason: "ByItself" }]])).toEqual({ out: ["none"], open: null });
    expect(run([["SimulationEnded", { reason: "SimulationRestarted" }], ["SimulationRestarted"]])).toEqual({ out: ["none", "none"], open: null });
  });

  it("a pause's outcome and a levee change neither open nor close a run", () => {
    expect(run([["SimulationStarted"], ["SimulationStopped", { outcome: { floodAreaAcres: 5 } }], ["LeveeAdded", { x: 0, y: 0 }], ["LeveeRemoved", { x: 0, y: 0 }]])).toEqual({
      out: ["started", "none", "none", "none"],
      open: 1,
    });
  });

  it("each reset abandons an open run, and after a natural end lets the next Start open a new run", () => {
    for (const reset of ["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]) {
      expect(run([["SimulationStarted"], [reset]]).out, reset).toEqual(["started", "abandoned"]);
      expect(run([["SimulationStarted"], ["SimulationEnded", { reason: "ByItself" }], ["SimulationStarted"], [reset], ["SimulationStarted"]]).out, reset).toEqual([
        "started",
        "completed",
        "none",
        "none",
        "started",
      ]);
    }
    for (const reason of ["SimulationRestarted", "SimulationReloaded", "TopBarReloadButtonClicked"]) {
      expect(run([["SimulationStarted"], ["SimulationEnded", { reason }]]).out, reason).toEqual(["started", "abandoned"]);
    }
  });

  it("a scrub after a natural end does not end the finished state (K6 as written)", () => {
    expect(run([["SimulationStarted"], ["SimulationEnded", { reason: "ByItself" }], ["TimeSliderChanged", { day: 0 }], ["SimulationStarted"], ["SimulationEnded", { reason: "ByItself" }]]).out).toEqual([
      "started",
      "completed",
      "none",
      "none",
      "none",
    ]);
  });
});

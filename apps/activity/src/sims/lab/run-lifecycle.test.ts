// Plan 016, unit L1 (section 6b.3, done-when 1): the Lab water model's observation spans, run phase and run data, on
// the two streams L0's run `lab1` captured from the local build (`fixtures/lab/log-stream-a2p5.jsonl`, 9 events, and
// `log-stream-a3p2.jsonl`, 3; docs/completion/016-L0.md "Build and boot"). Each event is fed with seq = its line
// number, as done-when 1 states; then the same streams go through the evidence record as the live page does.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { SimRunPhase, StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { deriveRunCores, deriveRunsWith } from "../../evidence/runs";
import { createMemoryStore } from "../../evidence/store";
import { labAdapter } from "./adapter";
import { labRunData } from "./run-data";
import { createLabRunTracker } from "./run-lifecycle";
import { createLabPhase } from "./run-phase";

const FIX = new URL("../../../../../fixtures/lab/", import.meta.url);
const stream = (file: string): StreamEvent[] =>
  readFileSync(new URL(file, FIX), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

// Feeds a stream with seq = line number; the completed spans, the open seq at the end, and the phase after each line.
function spans(file: string) {
  const t = createLabRunTracker();
  const p = createLabPhase();
  const completed: { startedSeq: number; endedSeq: number }[] = [];
  const phases: SimRunPhase[] = [];
  stream(file).forEach((e, i) => {
    const seq = i + 1;
    const tr = t.observe(e.name, e.data, seq);
    if (tr.kind === "completed") completed.push({ startedSeq: tr.startedSeq, endedSeq: seq });
    phases.push(p.observe(e.name, e.data, seq));
  });
  return { completed, openSeq: t.openSeq, phases };
}

describe("the Lab water model's observation spans (plan 016, unit L1)", () => {
  it("a2p5's stream: exactly two completed spans, {1, 5} and {8, 9}, and none open at the end", () => {
    const s = spans("log-stream-a2p5.jsonl");
    expect(s.completed).toEqual([
      { startedSeq: 1, endedSeq: 5 },
      { startedSeq: 8, endedSeq: 9 },
    ]);
    expect(s.openSeq).toBeNull();
    // Running at 1, paused at 4 (Stop), ended at 5 (Reset closes the span as completed: OL6b), running again at 8.
    expect(s.phases.map((p) => p.phase)).toEqual(["running", "running", "running", "paused", "ended", "ended", "ended", "running", "ended"]);
    expect(s.phases[3]).toMatchObject({ startedSeq: 1, pausedSeq: 4 });
    expect(s.phases[4]).toEqual({ phase: "ended", startedSeq: 1, pausedSeq: null, ended: "completed", saveable: { startedSeq: 1, endedSeq: 5, ended: "completed" } });
  });

  it("a3p2's stream: zero completed spans, the span opened at 1 still open, and the phase after line 3 is paused", () => {
    const s = spans("log-stream-a3p2.jsonl");
    expect(s.completed).toEqual([]);
    expect(s.openSeq).toBe(1);
    expect(s.phases[2]).toEqual({ phase: "paused", startedSeq: 1, pausedSeq: 3, ended: null, saveable: { startedSeq: 1, endedSeq: null, ended: null } });
  });

  it("Start while paused resumes the span; a second Stop keeps the first pause; Reset with no span open closes nothing", () => {
    const t = createLabRunTracker();
    const p = createLabPhase();
    const feed = (name: string, seq: number) => [t.observe(name, {}, seq), p.observe(name, {}, seq)] as const;
    expect(feed("ReloadedModel", 1)[0]).toEqual({ kind: "none" });
    expect(p.current.phase).toBe("idle");
    expect(feed("StartedModel", 2)[0]).toEqual({ kind: "started", startedSeq: 2 });
    feed("StoppedModel", 3);
    expect(feed("StoppedModel", 4)[1]).toMatchObject({ phase: "paused", pausedSeq: 3 });
    expect(feed("StartedModel", 5)).toEqual([{ kind: "none" }, { phase: "running", startedSeq: 2, pausedSeq: null, ended: null, saveable: { startedSeq: 2, endedSeq: null, ended: null } }]);
    expect(feed("SliderChanged", 6)[0]).toEqual({ kind: "none" });
    expect(feed("ButtonClicked", 7)[0]).toEqual({ kind: "none" });
    expect(feed("PulldownChanged", 8)[0]).toEqual({ kind: "none" });
    expect(t.openSeq).toBe(2);
  });

  it("a page load abandons the open span; the phase goes idle and closes the save window", () => {
    const t = createLabRunTracker();
    t.observe("StartedModel", {}, 1);
    expect(t.observeSession!(2)).toEqual({ kind: "abandoned", startedSeq: 1 });
    expect(t.observeSession!(3)).toEqual({ kind: "none" });
    const p = createLabPhase();
    p.observe("StartedModel", {}, 1);
    expect(p.newSession()).toEqual({ phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null });
    // The span is gone: the next Start opens a new one.
    expect(p.observe("StartedModel", {}, 3)).toMatchObject({ phase: "running", startedSeq: 3 });
    // A handshake keeps the window; a page change drops it.
    expect(p.handshake().saveable).toEqual({ startedSeq: 3, endedSeq: null, ended: null });
    expect(p.pageChanged().saveable).toBeNull();
  });

  it("through the evidence record: a2p5's spans derive two runs with their setups, a3p2's one in progress", () => {
    let now = 0;
    const record = (file: string, page: string) => {
      const r = createRecord({ store: createMemoryStore([], "lab"), now: () => ++now, sessionId: "l1", runLifecycle: labAdapter.runLifecycle ?? null });
      r.setRung(page);
      for (const e of stream(file)) r.appendStreamEvent(e);
      return r.entries();
    };
    const a = record("log-stream-a2p5.jsonl", "a2p5");
    const runs = deriveRunsWith(a, labAdapter.runLifecycle!, labRunData);
    expect(runs.map((r) => r.setup)).toEqual([
      { rainProbability: 0.5, template: "state/low-res/water-table-low.json" },
      { rainProbability: 1, template: "state/low-res/water-table-high.json" },
    ]);
    expect(runs.map((r) => r.rung)).toEqual(["a2p5", "a2p5"]);
    expect(a.filter((e) => e.kind === "abandoned")).toEqual([]);
    const b = record("log-stream-a3p2.jsonl", "a3p2");
    expect(deriveRunCores(b, labAdapter.runLifecycle!)).toEqual([]);
    expect(labRunData.readSetup(stream("log-stream-a3p2.jsonl")[0]!.data)).toEqual({ rainProbability: 0.5, template: null });
    expect(labRunData.readOutcome({})).toBeNull();
    expect(labRunData.format(runs[0]!).map((l) => l.label)).toEqual(["rainProbability", "template", "span"]);
    expect(labRunData.serialise(runs)).toBe(labRunData.serialise(runs));
  });
});

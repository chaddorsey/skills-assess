// Plan 022, unit ER3 (K11): the Evolution Readiness runs, their phase and their data, on the two streams er-seeded
// captures from our own page (`fixtures/evolution-readiness/runs-start-reset.jsonl`: a run the student ends with Reset;
// `runs-start-model-stop.jsonl`: a run the model ends by itself) and on synthetic streams. Each event is fed with
// seq = its line number; then the same streams go through the evidence record as the live page does.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { deriveRunCores, deriveRunsWith } from "../../evidence/runs";
import { createMemoryStore } from "../../evidence/store";
import { erAdapter } from "./adapter";
import { erRunData } from "./run-data";
import { createErRunTracker } from "./run-lifecycle";
import { createErPhase } from "./run-phase";

const FIX = new URL("../../../../../fixtures/evolution-readiness/", import.meta.url);
const stream = (file: string): StreamEvent[] =>
  readFileSync(new URL(file, FIX), "utf8")
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => JSON.parse(l) as StreamEvent);

const ev = (name: string, data: unknown = {}): StreamEvent => ({ name, data, at: 0 }) as StreamEvent;

// Feeds a stream with seq = line number: the runs (with how each ended), and the open seq at the end.
function runs(events: readonly StreamEvent[]) {
  const t = createErRunTracker();
  const ended: { startedSeq: number; endedSeq: number; kind: string }[] = [];
  events.forEach((e, i) => {
    const r = t.observe(e.name, e.data, i + 1);
    if (r.kind === "completed" || r.kind === "abandoned") ended.push({ startedSeq: r.startedSeq, endedSeq: i + 1, kind: r.kind });
  });
  return { ended, openSeq: t.openSeq };
}

function viaRecord(events: readonly StreamEvent[], page: string) {
  let now = 0;
  const r = createRecord({ store: createMemoryStore([], "evolution-readiness"), now: () => ++now, sessionId: "er3", runLifecycle: erAdapter.runLifecycle ?? null });
  r.setRung(page);
  for (const e of events) r.appendStreamEvent(e);
  return r.entries();
}

describe("the Evolution Readiness runs (plan 022 ER3, K11)", () => {
  it("runs-start-reset.jsonl gives exactly 1 run, ended completed (by the Reset)", () => {
    const events = stream("runs-start-reset.jsonl");
    expect(events[0]).toMatchObject({ name: "ModelLoaded", data: { seed: 7 } });
    const r = runs(events);
    expect(r.ended).toHaveLength(1);
    expect(r.ended[0]!.kind).toBe("completed");
    expect(events[r.ended[0]!.startedSeq - 1]!.name).toBe("ModelStarted");
    expect(events[r.ended[0]!.endedSeq - 1]!.name).toBe("ModelReset");
    expect(r.openSeq).toBeNull();
  });

  it("runs-start-model-stop.jsonl gives 1 run, completed (by the model)", () => {
    const events = stream("runs-start-model-stop.jsonl");
    const r = runs(events);
    expect(r.ended).toHaveLength(1);
    expect(r.ended[0]!.kind).toBe("completed");
    expect(events[r.ended[0]!.endedSeq - 1]).toMatchObject({ name: "ModelStopped", data: { by: "model" } });
    expect(r.openSeq).toBeNull();
  });

  it("a stream with no ModelStarted gives 0 runs", () => {
    const r = runs([ev("ModelLoaded", { model: "dam-plants-rabbits", seed: 7, build: "b" }), ev("OrganismsAdded", { species: "rabbits", count: 40, button: "add-2" }), ev("ControlChanged", { id: "build-button", value: "Build Dam" }), ev("ModelStopped", { by: "model" }), ev("ModelReset")]);
    expect(r).toEqual({ ended: [], openSeq: null });
  });

  it("start, stop, start, reset gives 1 run (the stop pauses, the start resumes, the reset completes)", () => {
    const r = runs([ev("ModelStarted"), ev("ModelStopped", { by: "student" }), ev("ModelStarted"), ev("ModelReset")]);
    expect(r).toEqual({ ended: [{ startedSeq: 1, endedSeq: 4, kind: "completed" }], openSeq: null });
  });

  it("a run opens at the first ModelStarted after a load or a reset, not after the model ended one by itself", () => {
    const t = createErRunTracker();
    expect(t.observe("ModelStarted", {}, 1)).toEqual({ kind: "started", startedSeq: 1 });
    expect(t.observe("ModelStopped", { by: "model" }, 2)).toEqual({ kind: "completed", startedSeq: 1 });
    expect(t.observe("ModelStarted", {}, 3)).toEqual({ kind: "none" });
    expect(t.observe("ModelReset", {}, 4)).toEqual({ kind: "none" });
    expect(t.observe("ModelStarted", {}, 5)).toEqual({ kind: "started", startedSeq: 5 });
    // A new document in the frame (ModelLoaded) or a page load abandons the open run.
    expect(t.observe("ModelLoaded", { model: "x", seed: 1, build: "b" }, 6)).toEqual({ kind: "abandoned", startedSeq: 5 });
    expect(t.observe("ModelStarted", {}, 7)).toEqual({ kind: "started", startedSeq: 7 });
    expect(t.observeSession!(8)).toEqual({ kind: "abandoned", startedSeq: 7 });
    expect(t.observeSession!(9)).toEqual({ kind: "none" });
    expect(t.observe("ModelStarted", {}, 10)).toEqual({ kind: "started", startedSeq: 10 });
  });

  it("the phase: running, paused by a student's stop (a second stop keeps the first), running, ended by a reset; idle on a reset with none open", () => {
    const p = createErPhase();
    expect(p.observe("ModelReset", {}, 1).phase).toBe("idle");
    expect(p.observe("ModelStarted", {}, 2)).toMatchObject({ phase: "running", startedSeq: 2 });
    expect(p.observe("ModelStopped", { by: "student" }, 3)).toMatchObject({ phase: "paused", pausedSeq: 3 });
    expect(p.observe("ModelStopped", { by: "student" }, 4)).toMatchObject({ phase: "paused", pausedSeq: 3 });
    expect(p.observe("ModelStarted", {}, 5)).toMatchObject({ phase: "running", startedSeq: 2, pausedSeq: null });
    expect(p.observe("ModelReset", {}, 6)).toEqual({ phase: "ended", startedSeq: 2, pausedSeq: null, ended: "completed", saveable: { startedSeq: 2, endedSeq: 6, ended: "completed" } });
    expect(p.handshake().saveable).toEqual({ startedSeq: 2, endedSeq: 6, ended: "completed" });
    expect(p.pageChanged().saveable).toBeNull();
    expect(p.observe("ModelStarted", {}, 7)).toMatchObject({ phase: "running", startedSeq: 7 });
    expect(p.observe("ModelStopped", { by: "model" }, 8)).toMatchObject({ phase: "ended", ended: "completed" });
    expect(p.newSession()).toEqual({ phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null });
  });

  it("through the evidence record: each captured stream derives one run with its outcome; serialise is stable", () => {
    const a = viaRecord(stream("runs-start-reset.jsonl"), "hawk-rabbit-evolution");
    const ra = deriveRunsWith(a, erAdapter.runLifecycle!, erRunData);
    expect(ra.map((r) => [r.run, r.rung, r.outcome])).toEqual([[1, "hawk-rabbit-evolution", { endedBy: "reset" }]]);
    const b = viaRecord(stream("runs-start-model-stop.jsonl"), "hawk-controllable");
    const rb = deriveRunsWith(b, erAdapter.runLifecycle!, erRunData);
    expect(rb.map((r) => [r.run, r.rung, r.outcome])).toEqual([[1, "hawk-controllable", { endedBy: "model" }]]);
    expect(deriveRunCores(viaRecord([ev("ModelLoaded", {})], "x"), erAdapter.runLifecycle!)).toEqual([]);
    expect(erRunData.readSetup({})).toEqual({});
    expect(erRunData.readOutcome({ by: "student" })).toEqual({ endedBy: null });
    expect(erRunData.format(ra[0]!).map((l) => l.label)).toEqual(["endedBy", "span"]);
    expect(erRunData.serialise(ra)).toBe(erRunData.serialise(ra));
    expect(a.filter((e) => e.kind === "abandoned")).toEqual([]);
  });
});

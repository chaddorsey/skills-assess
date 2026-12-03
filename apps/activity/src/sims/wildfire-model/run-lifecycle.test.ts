import { describe, expect, it } from "vitest";
import type { EvidenceEntry, SimRunPhase } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { deriveRunCores } from "../../evidence/runs";
import { itemOf, phaseFromRecord } from "../../evidence/saved";
import { createMemoryStore } from "../../evidence/store";
import { createWildfirePhase, wildfireRunLifecycle, wildfireRunPhases } from "./run-lifecycle";
import { wildfireAdapter } from "./adapter";

// Plan 005, unit V1 (K5, K6; owner's answer B5; assessment A9): wildfire's
// run phase and save window.

const ended = (reason: string) => ({ reason, outcome: {} });

// Feeds a tracker a script of steps; each event gets the next seq from 1.
function play(steps: readonly (string | readonly [string, unknown])[]) {
  const t = createWildfirePhase();
  let seq = 0;
  const seen: SimRunPhase[] = [];
  for (const s of steps) {
    if (s === "hello") seen.push(t.handshake());
    else if (s === "page") seen.push(t.pageChanged());
    else if (s === "load") seen.push(t.newSession());
    else {
      const [name, data] = typeof s === "string" ? [s, {}] : s;
      seen.push(t.observe(name, data, ++seq));
    }
  }
  return { t, seen, phases: seen.map((p) => p.phase) };
}

describe("wildfire's run phase (K5)", () => {
  it("is idle → running → paused → running → ended for start, stop, start, end", () => {
    const { phases, seen } = play(["SimulationStarted", "SimulationStopped", "SimulationStarted", ["SimulationEnded", ended("ByItself")]]);
    expect(createWildfirePhase().current.phase).toBe("idle");
    expect(phases).toEqual(["running", "paused", "running", "ended"]);
    expect(seen[1]).toEqual({ phase: "paused", startedSeq: 1, pausedSeq: 2, ended: null, saveable: { startedSeq: 1, endedSeq: null, ended: null } });
    expect(seen[2]!.pausedSeq).toBeNull();
    expect(seen[3]).toEqual({ phase: "ended", startedSeq: 1, pausedSeq: null, ended: "completed", saveable: { startedSeq: 1, endedSeq: 4, ended: "completed" } });
  });

  it("a fire-line pause is paused; a second stop while paused keeps the first (the moment began there)", () => {
    // The fire-line button logs SimulationStopped as the Start/Pause button does (bottom-bar.tsx).
    const { seen } = play(["SimulationStarted", ["SimulationStopped", { fireLine: true }], "FireLineAdded", "SimulationStopped"]);
    expect(seen.map((p) => [p.phase, p.pausedSeq])).toEqual([["running", null], ["paused", 2], ["paused", 2], ["paused", 2]]);
  });

  it("a new handshake mid-run gives idle", () => {
    const { seen } = play(["SimulationStarted", "hello"]);
    expect(seen[1]!.phase).toBe("idle");
    expect(seen[1]!.startedSeq).toBeNull();
  });

  it("a run cut short is ended, abandoned; Restart then makes it idle", () => {
    const { seen } = play(["SimulationStarted", ["SimulationEnded", ended("SimulationRestarted")], "SimulationRestarted"]);
    expect(seen[1]).toMatchObject({ phase: "ended", ended: "abandoned", saveable: { startedSeq: 1, endedSeq: 2, ended: "abandoned" } });
    expect(seen[2]).toMatchObject({ phase: "idle", saveable: { startedSeq: 1, endedSeq: 2, ended: "abandoned" } });
  });

  it("is supplied by the wildfire adapter as its optional runPhase", () => {
    expect(wildfireAdapter.runPhase).toBe(wildfireRunPhases);
    expect(wildfireRunPhases.create().current.phase).toBe("idle");
  });
});

describe("the save window (K6 as amended by 74 and B5)", () => {
  const completed = ["SimulationStarted", ["SimulationEnded", ended("ByItself")]] as const;

  it("stays open on a finished run through Restart and Setup, and closes at the next start", () => {
    const { seen } = play([...completed, ["SimulationEnded", ended("SimulationRestarted")], "SimulationRestarted", "TerrainPanelButtonClicked", "SimulationStarted"]);
    const window1 = { startedSeq: 1, endedSeq: 2, ended: "completed" };
    expect(seen.slice(1, 5).map((p) => p.saveable)).toEqual([window1, window1, window1, window1]);
    expect(seen[3]!.phase).toBe("idle");
    expect(seen[5]).toMatchObject({ phase: "running", startedSeq: 6, saveable: { startedSeq: 6, endedSeq: null } });
  });

  it("closes at a page change (a rung entry), whichever comes first (B5)", () => {
    const { seen } = play([...completed, "SimulationRestarted", "page", "hello", "hello"]);
    expect(seen[2]!.saveable).not.toBeNull();
    expect(seen[3]).toEqual({ phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: null });
    expect(seen[5]!.saveable).toBeNull();
  });

  it("a handshake after a completed run is idle and keeps the window (A9): the simulation's own Reload", () => {
    // Top bar refresh: a new document, two hellos (or one; V0.md).
    const { seen } = play([...completed, "hello", "hello"]);
    expect(seen[2]).toEqual({ phase: "idle", startedSeq: null, pausedSeq: null, ended: null, saveable: { startedSeq: 1, endedSeq: 2, ended: "completed" } });
    expect(seen[3]).toEqual(seen[2]);
    // Clear All (`SimulationReloaded` in the same document) keeps it too.
    const clearAll = play([...completed, "SimulationReloaded"]);
    expect(clearAll.seen[2]).toMatchObject({ phase: "idle", saveable: { startedSeq: 1 } });
  });

  it("closes at a page load (a session entry: the picture and end state were in memory)", () => {
    const { seen } = play([...completed, "load"]);
    expect(seen[2]!.saveable).toBeNull();
  });

  it("offers the moment only while paused", () => {
    const { seen } = play(["SimulationStarted", "SimulationStopped", "SimulationStarted", "SimulationStopped"]);
    expect(seen.map((p) => p.pausedSeq)).toEqual([null, 2, null, 4]);
  });
});

describe("the phase over a whole record; run ids and ordinals are record-wide (A9)", () => {
  const stream = (r: ReturnType<typeof createRecord>, name: string, data: unknown = {}) => r.appendStreamEvent({ name, data, at: 0 });

  it("continues ids and ordinals across a page change, and agrees with the derived runs", () => {
    let clock = 0;
    const r = createRecord({ store: createMemoryStore(), now: () => (clock += 1000), sessionId: "s1" });
    r.setRung("a2p3");
    stream(r, "SimulationStarted");
    stream(r, "SimulationEnded", ended("ByItself"));
    r.setRung("a2p4");
    expect(phaseFromRecord(r.entries(), wildfireRunPhases).saveable).toBeNull();
    const start2 = stream(r, "SimulationStarted")!;
    stream(r, "SimulationEnded", ended("ByItself"));
    const runs = deriveRunCores(r.entries(), wildfireRunLifecycle);
    expect(runs.map((x) => [x.core.run, x.core.rung, x.core.startedSeq])).toEqual([[1, "a2p3", 3], [2, "a2p4", start2.seq]]);
    const p = phaseFromRecord(r.entries(), wildfireRunPhases);
    expect(p.saveable).toEqual({ startedSeq: start2.seq, endedSeq: start2.seq + 1, ended: "completed" });
    expect(itemOf(r.entries(), 3)!.item).toBe("run:s1:3");
    expect(itemOf(r.entries(), start2.seq)).toMatchObject({ item: `run:s1:${start2.seq}`, page: "a2p4" });
  });

  it("a page reload closes the window; a run left open by the reload is the record's open run, and a start resumes it", () => {
    const entries: EvidenceEntry[] = [];
    let clock = 0;
    const first = createRecord({ store: createMemoryStore(entries), now: () => (clock += 1000), sessionId: "s1" });
    first.setRung("a2p3");
    stream(first, "SimulationStarted");
    expect(phaseFromRecord(first.entries(), wildfireRunPhases)).toMatchObject({ phase: "running", startedSeq: 3 });
    const second = createRecord({ store: createMemoryStore(first.entries()), now: () => (clock += 1000), sessionId: "s2" });
    second.setRung("a2p3");
    expect(phaseFromRecord(second.entries(), wildfireRunPhases)).toMatchObject({ phase: "idle", saveable: null });
    stream(second, "SimulationStarted");
    // The record's tracker reads this start as a resume of the run opened at #3 (evidence/runs.ts).
    expect(phaseFromRecord(second.entries(), wildfireRunPhases)).toMatchObject({ phase: "running", startedSeq: 3 });
  });
});

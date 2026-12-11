// Plan 028, unit FX, fix 3 (the owner's D-paused-card = "Paused", 2026-12-10; docs/completion/028-FX.md): a saved
// run's card while its run is paused. Evolution Readiness counts a paused run as closed
// (sims/evolution-readiness/facts/runs.ts erRunSpans), and its card member says so (`card.pausedIsClosed`), so the card
// reads "Paused" (was "Still running", features/saved-runs.ts SAVED_RUNS_WORDS.running). Flood, wildfire and the Lab
// keep a paused run open (their run lifecycles and facts `runOpen`: a Stop is a pause the next Start resumes), give no
// such flag, and keep "Still running" exactly as before.
import type { EvidenceEntry, SavedEntry } from "@hazbot/contracts";
import { describe, expect, it } from "vitest";
import { runRecordOf } from "./run-record";
import { cardModel, SAVED_RUNS_WORDS as W, type CardContext } from "./saved-runs";

let seq = 0;
const ev = (name: string, data: unknown = {}): EvidenceEntry => ({ seq: ++seq, at: seq, rung: "a1p1", kind: "student-event", name, data }) as unknown as EvidenceEntry;
const saved = (startedSeq: number): SavedEntry =>
  ({ seq: ++seq, at: seq, rung: "a1p1", kind: "saved", item: `run:s:${startedSeq}`, itemKind: "run", sessionId: "s", startedSeq, pausedSeq: null, page: "a1p1", pieces: [], reproducible: false, reason: "x" }) as unknown as SavedEntry;
const ctx = (key: string, startedSeq: number, livePaused?: boolean): CardContext => ({
  loadSeq: 0,
  liveStartedSeq: startedSeq,
  ...(livePaused === undefined ? {} : { livePaused }),
  pageLabel: (p) => String(p),
  timeOf: () => "10:42",
  sim: { key } as never,
});

describe("plan 028 FX fix 3: a paused run's saved card", () => {
  it("the words: Paused beside Still running", () => {
    expect(W.paused).toBe("Paused");
    expect(W.running).toBe("Still running");
  });

  it("the members: only Evolution Readiness's card member says a paused run is closed", () => {
    expect(runRecordOf({ key: "evolution-readiness" } as never)?.card.pausedIsClosed).toBe(true);
    for (const key of ["flooding-model", "wildfire-model", "lab"]) expect(runRecordOf({ key } as never)?.card.pausedIsClosed).toBeUndefined();
  });

  it("Evolution Readiness: a live paused run reads Paused; running, Still running; status running either way (no outcome, no graph)", () => {
    seq = 0;
    const start = ev("ModelStarted", { tick: 0, phase: "setup" });
    const entries = [start, ev("ModelStopped", { by: "student", tick: 1200, phase: "running" })];
    const s = saved(start.seq);
    const all = [...entries, s];
    expect(cardModel(all, s, null, ctx("evolution-readiness", start.seq, true))).toMatchObject({ status: "running", kindLabel: "Paused", burned: "", graph: null });
    expect(cardModel(all, s, null, ctx("evolution-readiness", start.seq, false))).toMatchObject({ status: "running", kindLabel: "Still running" });
    expect(cardModel(all, s, null, ctx("evolution-readiness", start.seq))).toMatchObject({ status: "running", kindLabel: "Still running" });
  });

  it("flood: a live paused run still reads Still running (a flood Stop is a pause the next Start resumes)", () => {
    seq = 0;
    const start = ev("SimulationStarted", {});
    const s = saved(start.seq);
    const all = [start, ev("SimulationStopped", {}), s];
    expect(cardModel(all, s, null, ctx("flooding-model", start.seq, true))).toMatchObject({ status: "running", kindLabel: "Still running" });
  });
});

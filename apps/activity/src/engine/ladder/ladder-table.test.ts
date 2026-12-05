// Plan 018 unit L1 (plan 014 "Step 3 without step 4", L1; the owner's answer e7): createLadder takes an optional
// target table and an optional run lifecycle, defaulting to wildfire's. Without them nothing changes (the unedited
// ladder.test.ts, targets.test.ts, idea-target.test.ts and engine tests); with them, the ladder works over the given
// targets only and reads "a run is in progress" from the given lifecycle.
import { describe, expect, it } from "vitest";
import { ENGINE_BUDGET, type Action, type ActionRequest, type Intent, type SupportEntry } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { createLadder, LADDER_TARGET_IDS, type LadderDispatchHandle, type LadderOptions } from "./index";
import type { LadderTarget, LadderTargetTable } from "./targets";

const flush = () => new Promise<void>((r) => setImmediate(r));

function rig(extra: Partial<LadderOptions<string>> = {}) {
  let t = 1_000_000;
  const timers: { at: number; fn: () => void }[] = [];
  const requests: ActionRequest[] = [];
  let ladder: ReturnType<typeof createLadder<string>> | null = null;
  const record: EvidenceRecord = createRecord({ store: createMemoryStore([]), now: () => t, sessionId: "l1", assist: (s) => ladder!.assist(s) });
  record.setRung("plainsTwoZone");
  const dispatch = (request: ActionRequest): LadderDispatchHandle => {
    requests.push(request);
    const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action });
    const p = Promise.resolve({ ok: true as const, seq: e.seq });
    return { accepted: p, completed: p };
  };
  ladder = createLadder<string>({
    dispatch,
    append: (d) => record.append(d),
    subscribe: (l) => record.subscribe(l),
    now: () => t,
    schedule: (fn, ms) => {
      const x = { at: t + ms, fn };
      timers.push(x);
      return () => void timers.splice(timers.indexOf(x), 1);
    },
    history: [],
    ...extra,
  });
  return {
    record,
    ladder,
    actions: (): Action[] => requests.map((r) => r.action),
    student: (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t }),
    async advance(ms: number) {
      const end = t + ms;
      await flush();
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const next = timers[0];
        if (!next || next.at > end) break;
        timers.shift();
        t = next.at;
        next.fn();
        await flush();
      }
      t = end;
      await flush();
    },
    supports: () => record.entries().filter((e): e is SupportEntry => e.kind === "support"),
  };
}

// A one-target table: "graph-tab" (an id the record accepts) realised differently from wildfire's: rung 1 looks at the
// storm control, and the student changing the storm is the uptake.
const STORM: LadderTarget = {
  id: "graph-tab",
  observable: true,
  shows: (e) => e.kind === "student-event" && e.name === "StormDurationUpdated",
  movesOn: () => false,
  wordless: (rung) => (rung === 1 ? [{ type: "lookAt", target: { kind: "anchor", id: "rain-duration" } }] : null),
};
const ONE: LadderTargetTable<"graph-tab"> = { ids: ["graph-tab"], targets: { "graph-tab": STORM } };
const NOTICE: Intent = { name: "notice", target: "graph-tab", rung: 1 };

describe("the target table (L1)", () => {
  it("without a table, the ladder's targets are wildfire's", () => {
    const r = rig();
    expect(Object.keys(r.ladder.state().targets)).toEqual([...LADDER_TARGET_IDS]);
  });

  it("with a table, it works over that table only: its realisation, its uptake, its state; a wildfire target not in it is refused", async () => {
    const r = rig({ targets: ONE });
    expect(Object.keys(r.ladder.state().targets)).toEqual(["graph-tab"]);
    expect(r.ladder.start({ name: "notice", target: "thinking-box", rung: 1 })).toMatchObject({ ok: false, reason: "invalid-request" });
    expect(r.ladder.start(NOTICE, { ceiling: 1 })).toEqual({ ok: true, episode: 1, rung: 1 });
    await r.advance(0);
    expect(r.actions()).toEqual([{ type: "lookAt", target: { kind: "anchor", id: "rain-duration" } }]);
    const ev = r.student("StormDurationUpdated", { value: "Long" });
    await r.advance(0);
    // The table's own `shows` decided the stamp: cued, with the rung-1 support's seq.
    const support = r.supports()[0]!;
    expect(ev).toMatchObject({ assistance: "cued", supportSeq: support.seq });
    expect(r.record.entries().filter((e) => e.kind === "uptake")).toMatchObject([{ outcome: "taken" }]);
    expect(r.ladder.state().targets["graph-tab"]).toMatchObject({ lastRung: 1, fadeStart: 0 });
  });
});

describe("the run lifecycle (L1)", () => {
  // Flood's lifecycle (K6): a Start after a natural end, with no Restart, is a re-watch, not a new run.
  // Wildfire's tracker opens a run there that never ends, which would cap every flood episode at rung 2.
  const rewatch = (r: ReturnType<typeof rig>) => {
    r.student("SimulationStarted");
    r.student("SimulationEnded", { reason: "ByItself" });
    r.student("SimulationStarted");
  };

  it("default (wildfire's tracker): the re-watch Start leaves a run in progress, and a rung-3 start is refused", async () => {
    const r = rig();
    rewatch(r);
    await r.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(r.ladder.state().runInProgress).toBe(true);
    expect(r.ladder.start({ name: "notice", target: "graph-tab", rung: 3, series: "zone2" })).toMatchObject({ ok: false, reason: "run-in-progress" });
  });

  it("flood's lifecycle: the re-watch Start leaves no run in progress, and a rung-3 start is accepted", async () => {
    const r = rig({ runLifecycle: floodRunLifecycle });
    rewatch(r);
    await r.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(r.ladder.state().runInProgress).toBe(false);
    expect(r.ladder.start({ name: "notice", target: "graph-tab", rung: 3, series: "zone2" })).toMatchObject({ ok: true, rung: 3 });
  });

  it("flood's lifecycle: while a run is open, a rung-3 start is refused and a rung-1 start is accepted", async () => {
    const r = rig({ runLifecycle: floodRunLifecycle });
    r.student("SimulationStarted");
    await r.advance(ENGINE_BUDGET.minQuietIntervalMs);
    expect(r.ladder.state().runInProgress).toBe(true);
    expect(r.ladder.start({ name: "notice", target: "graph-tab", rung: 3, series: "zone2" })).toMatchObject({ ok: false, reason: "run-in-progress" });
    expect(r.ladder.start({ name: "notice", target: "graph-tab", rung: 1, series: "zone2" })).toMatchObject({ ok: true, rung: 1 });
  });
});

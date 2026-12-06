// Plan 018, unit L2: the wordless flood ladder (createLadder with FLOOD_LADDER_TARGET_TABLE and floodRunLifecycle)
// on flood records under a fake clock. Plan 014's "Step 3 without step 4", L2, "Done when", verbatim in scope (plan
// 018 L2): a rung-1 start climbs 1 -> 2 -> 3 and ends timed-out with one uptake per support; a student
// StormDurationUpdated during rung 2 ends it taken and is stamped cued with the rung-2 support's seq; the next
// episode on that target starts at rung 1 (fade from 2); a seventh start on the page visit is refused budget; during
// an open run a rung-3 start is refused run-in-progress and a rung-1 start is accepted; on runs-start-after-end.jsonl
// the re-watch Start leaves no run in progress. And plan 018's own: every pointing action is accompanied by a pulse
// on the same anchor; rung 3 walks to a bar control's standing spot.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTION_SPECS, ENGINE_BUDGET, LADDER_WAIT_MS, type Action, type ActionRequest, type EvidenceEntry, type StudentEventEntry, type SupportEntry, type UptakeEntry } from "@hazbot/contracts";
import { parseJsonl } from "../../evidence/export";
import { createRecord, type EvidenceRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { floodRunLifecycle } from "../../sims/flooding-model/run-lifecycle";
import { FLOOD_LADDER_CEILING, FLOOD_LADDER_TARGET_TABLE } from "./flood-targets";
import { createLadder, type LadderDispatchHandle, type LadderIntent } from "./index";

const flush = () => new Promise<void>((r) => setImmediate(r));
const ROOT = new URL("../../../../../fixtures/", import.meta.url);
// The flood chooser's synthetic A2P1 record (plan 014 M1): session, rung a2p1, Heavy rain, a run started and ended
// by itself. Its first two entries are the session and the page.
const A2P1 = parseJsonl(readFileSync(new URL("claims-map/flood-chooser-a2p1.jsonl", ROOT), "utf8"));

function rig(seed: readonly EvidenceEntry[] = A2P1.slice(0, 3)) {
  let t = 1796100100000;
  const timers: { at: number; fn: () => void }[] = [];
  const requests: ActionRequest[] = [];
  let ladder: ReturnType<typeof createLadder<string>> | null = null;
  const record: EvidenceRecord = createRecord({
    store: createMemoryStore(seed.map((e) => ({ ...e }))),
    now: () => t,
    sessionId: "l2",
    runLifecycle: floodRunLifecycle,
    assist: (s) => ladder!.assist(s),
  });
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
    history: record.entries(),
    targets: FLOOD_LADDER_TARGET_TABLE as never,
    runLifecycle: floodRunLifecycle,
  });
  const from = record.entries().length;
  const r = {
    record,
    ladder,
    actions: (): Action[] => requests.map((q) => q.action),
    requests,
    student: (name: string, data?: unknown) => record.appendStreamEvent({ name, data, at: t }) as StudentEventEntry,
    start: (target: string, rung: 1 | 2 | 3, o: { fade?: boolean } = {}) =>
      ladder!.start({ name: "notice", target, rung } as LadderIntent, { fade: o.fade ?? true, ceiling: FLOOD_LADDER_CEILING, source: "rules" }),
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
    added: () => record.entries().slice(from),
    supports: () => r.added().filter((e): e is SupportEntry => e.kind === "support"),
    uptakes: () => r.added().filter((e): e is UptakeEntry => e.kind === "uptake"),
  };
  return r;
}

// Every pointAt at an anchor is followed (in the same rung's actions) by a pulse on that anchor.
function pointsRing(actions: readonly Action[]): string[] {
  const bad: string[] = [];
  actions.forEach((a, i) => {
    if (a.type !== "pointAt" || a.target.kind !== "anchor") return;
    const id = a.target.id;
    if (!actions.slice(i + 1).some((x) => x.type === "pulse" && x.anchor === id)) bad.push(`action ${i} points at ${id} with no pulse after it`);
  });
  return bad;
}

describe("plan 014 L2 Done-when: the climb, uptake, fade, budget and run cap on flood", () => {
  it("a rung-1 start climbs 1 -> 2 -> 3 and ends timed-out, with exactly one uptake per support", async () => {
    const r = rig();
    expect(r.start("flood-storm-length", 1)).toEqual({ ok: true, episode: 1, rung: 1 });
    await r.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1);
    const s = r.supports();
    expect(s.map((x) => [x.target, x.ladderRung, x.source, x.presenter])).toEqual([
      ["flood-storm-length", 1, "rules", "hazbot"],
      ["flood-storm-length", 2, "rules", "hazbot"],
      ["flood-storm-length", 3, "rules", "hazbot"],
    ]);
    expect(r.uptakes().map((u) => [u.supportSeq, u.outcome])).toEqual(s.map((x) => [x.seq, "timed-out"]));
    expect(r.ladder.state().last).toMatchObject({ outcome: "timed-out", endReason: "exhausted", highestRealised: 3 });
    // Rung 1 looks, rung 2 points with a ring, rung 3 walks to the bar control's standing spot and points with a ring;
    // the ring is cleared at the end.
    expect(r.actions()).toEqual([
      { type: "lookAt", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pulse", anchor: "rain-duration" },
      { type: "moveTo", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } },
      { type: "pulse", anchor: "rain-duration" },
      { type: "clearPulse" },
    ]);
    expect(pointsRing(r.actions())).toEqual([]);
    expect(r.requests.every((q) => ACTION_SPECS[q.action.type].tier === "indicate" && q.source === "rules")).toBe(true);
  });

  it("a student StormDurationUpdated during rung 2 ends the episode taken and is stamped cued with the rung-2 support's seq", async () => {
    const r = rig();
    r.start("flood-storm-length", 1);
    await r.advance(LADDER_WAIT_MS[1] + 1);
    const rung2 = r.supports().find((s) => s.ladderRung === 2)!;
    expect(r.ladder.state().open).toMatchObject({ rung: 2, phase: "waiting" });
    const act = r.student("StormDurationUpdated", { value: "Long" });
    expect(act).toMatchObject({ actor: "student", assistance: "cued", supportSeq: rung2.seq });
    expect(r.uptakes().map((u) => [u.supportSeq, u.outcome])).toEqual([
      [rung2.seq - 3, "timed-out"],
      [rung2.seq, "taken"],
    ]);
    expect(r.ladder.state().last).toMatchObject({ outcome: "taken", endReason: "uptake", highestRealised: 2 });
  });

  it("the next episode on that target starts at rung 1 (fade from 2)", async () => {
    const r = rig();
    r.start("flood-storm-length", 1);
    await r.advance(LADDER_WAIT_MS[1] + 1);
    r.student("StormDurationUpdated", { value: "Long" });
    expect(r.ladder.state().targets["flood-storm-length" as never]).toMatchObject({ lastRung: 2, fadeStart: 1 });
    await r.advance(ENGINE_BUDGET.minQuietIntervalMs);
    // Asked for rung 3; the fade starts it one below the highest rung last reached.
    expect(r.start("flood-storm-length", 3)).toEqual({ ok: true, episode: 2, rung: 1 });
  });

  it("a seventh start on the page visit is refused budget", async () => {
    const r = rig();
    const ids = ["flood-rain-amount", "flood-storm-length", "flood-starting-water-level", "flood-graph", "flood-maps", "flood-time-slider", "flood-rain-amount"];
    const results = [];
    for (const id of ids) {
      results.push(r.start(id, 1, { fade: false }));
      await r.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + ENGINE_BUDGET.minQuietIntervalMs + 1);
    }
    expect(results.slice(0, 6).every((x) => x.ok)).toBe(true);
    expect(results[6]).toMatchObject({ ok: false, reason: "budget" });
    expect(r.ladder.state().budget).toMatchObject({ started: 6, remaining: 0 });
  });

  it("during an open run a rung-3 start is refused run-in-progress and a rung-1 start is accepted", () => {
    const r = rig();
    r.student("SimulationStarted", { rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium", presetName: "past", activeTimePeriod: "past", levees: [] });
    expect(r.ladder.state().runInProgress).toBe(true);
    expect(r.start("flood-time-slider", 3, { fade: false })).toMatchObject({ ok: false, reason: "run-in-progress" });
    expect(r.start("flood-time-slider", 1, { fade: false })).toEqual({ ok: true, episode: 1, rung: 1 });
  });

  it("an episode started during a run climbs no higher than rung 2", async () => {
    const r = rig();
    r.student("SimulationStarted", { rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium", presetName: "past", activeTimePeriod: "past", levees: [] });
    r.start("flood-graph", 1, { fade: false });
    await r.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1);
    expect(r.supports().map((s) => s.ladderRung)).toEqual([1, 2]);
    expect(r.ladder.state().last).toMatchObject({ outcome: "timed-out", highestRealised: 2 });
  });

  it("on runs-start-after-end.jsonl the re-watch Start leaves no run in progress (flood's lifecycle), so rung 3 may start", () => {
    const lines = readFileSync(new URL("flooding-model/runs-start-after-end.jsonl", ROOT), "utf8").trim().split("\n").map((l) => JSON.parse(l) as { name: string; data: unknown; at: number });
    const r = rig(A2P1.slice(0, 2));
    for (const l of lines) r.record.appendStreamEvent(l);
    const names = r.record.entries().filter((e): e is StudentEventEntry => e.kind === "student-event").map((e) => e.name);
    expect(names.filter((n) => n === "SimulationStarted").length).toBeGreaterThanOrEqual(2);
    expect(r.ladder.state().runInProgress).toBe(false);
    expect(r.start("flood-time-slider", 3, { fade: false })).toEqual({ ok: true, episode: 1, rung: 3 });
    // The same record read as history by a fresh ladder (a reload): still no run in progress.
    const r2 = createLadder<string>({
      dispatch: () => ({ accepted: Promise.resolve({ ok: true, seq: 0 }), completed: Promise.resolve({ ok: true, seq: 0 }) }),
      append: (d) => r.record.append(d),
      now: () => 0,
      schedule: () => () => {},
      history: r.record.entries(),
      targets: FLOOD_LADDER_TARGET_TABLE as never,
      runLifecycle: floodRunLifecycle,
    });
    expect(r2.state().runInProgress).toBe(false);
  });
});

describe("plan 018 L2: rings, walks, and the stamp of what follows help", () => {
  it("a tab target's rung 3 is an encouraging gesture, then a point with a ring (no standing spot): no walk", async () => {
    const r = rig();
    r.start("flood-graph", 3, { fade: false });
    await r.advance(LADDER_WAIT_MS[3] + 1);
    expect(r.actions()).toEqual([
      { type: "emote", name: "react-positive" },
      { type: "pointAt", target: { kind: "anchor", id: "graph-tab" } },
      { type: "pulse", anchor: "graph-tab" },
      { type: "clearPulse" },
    ]);
    expect(r.actions().some((a) => a.type === "moveTo")).toBe(false);
  });

  it("over every target and rung, every pointing action is accompanied by a pulse on the same anchor, and nothing speaks or operates", async () => {
    for (const id of FLOOD_LADDER_TARGET_TABLE.ids) {
      const r = rig();
      r.start(id, 1, { fade: false });
      await r.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1);
      expect(r.supports().map((s) => s.ladderRung), id).toEqual([1, 2, 3]);
      expect(pointsRing(r.actions()), id).toEqual([]);
      expect(r.actions().filter((a) => a.type === "say" || a.type === "setPrompt" || ACTION_SPECS[a.type].tier !== "indicate"), id).toEqual([]);
    }
  });

  it("a student's use within the grace period after a timed-out episode is stamped with its highest rung's support (cued); a Hazbot-caused echo is never uptake", async () => {
    const r = rig();
    r.start("flood-graph", 1, { fade: false });
    await r.advance(LADDER_WAIT_MS[1] + LADDER_WAIT_MS[2] + LADDER_WAIT_MS[3] + 1);
    const top = r.supports().at(-1)!;
    const echo = r.record.append({ kind: "student-event", name: "SidePanelTabChanged", data: { value: "graph" }, actor: "hazbot", causeSeq: null } as never);
    expect(echo).toMatchObject({ actor: "hazbot" });
    const own = r.student("SidePanelTabChanged", { value: "graph" });
    expect(own).toMatchObject({ assistance: "cued", supportSeq: top.seq });
  });

  it("an act that is no target's use stays unaided", () => {
    const r = rig();
    r.start("flood-graph", 1, { fade: false });
    expect(r.student("RainIntensityUpdated", { value: "Light" })).toMatchObject({ assistance: "unaided", supportSeq: null });
  });
});

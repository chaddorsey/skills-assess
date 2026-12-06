// @vitest-environment jsdom
// Plan 014, unit P1: the flood chooser on a page (features/engine.ts
// mountFloodChooser). The switch matrix: nothing of it exists unless the page
// is flood AND the URL carries both `claims=1` and `model=recorded:<name>`
// naming a file of the flood library; a bad name is refused with a stated
// reason. Mounted on A2P1 with the flood card (`statements=1`), it replays
// flood-demo-a2p1.json at flood's triggers with a fake clock: the pointing
// through the gate as source `model`, the posing through the card with a
// support, the ST-F-019 pick refused, and the answer's uptake.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENGINE_TIMING, FLOOD_STATEMENTS, type ActionRequest, type EvidenceEntry, type StreamEvent } from "@hazbot/contracts";
import { createRecord, type EvidenceRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { FLOOD_RECORDED_PROPOSALS } from "../engine/external/flood-library";
import { floodAdapter } from "../sims/flooding-model/adapter";
import { floodRunLifecycle } from "../sims/flooding-model/run-lifecycle";
import { wildfireAdapter } from "../sims/wildfire-model/adapter";
import { createSurface } from "../surface";
import type { Actions } from "./actions";
import { floodKnownSwitches, mountFloodChooser } from "./engine";
import { mountFloodStatement } from "./flood-statement";

const PAGE = "a2p1";
const DEMO = "?sim=flooding-model&page=a2p1&statements=1&claims=1&model=recorded:flood-demo-a2p1";
const ev = (name: string, data?: unknown): StreamEvent => (data === undefined ? { name, at: 0 } : { name, data, at: 0 }) as StreamEvent;
const STARTED = ev("SimulationStarted", { rainIntensity: "heavy", stormDuration: 2, startingWaterLevel: "medium", simulationLength: 14, presetName: "past", activeTimePeriod: "past", levees: [] });
const ENDED = ev("SimulationEnded", {
  reason: "ByItself",
  outcome: { presetName: "past", activeTimePeriod: "past", timeInDays: 14, timeInHours: 336, floodAreaAcres: 0, baselineGaugeReadings: [], finalGaugeReadings: [], leveeWaterLevels: [] },
});

let t = 1_000;
const newRecord = (): EvidenceRecord => {
  const r = createRecord({ store: createMemoryStore([], "flooding-model"), now: () => ++t, sessionId: "p1-test", runLifecycle: floodRunLifecycle });
  r.setRung(PAGE);
  return r;
};
// A gate that accepts everything and records it as the dispatcher does.
const gate = (record: EvidenceRecord) => {
  const requests: ActionRequest[] = [];
  const dispatcher = {
    dispatch(request: ActionRequest) {
      requests.push(request);
      const e = record.append({ kind: "action-dispatched", source: request.source, action: request.action } as never);
      const out = Promise.resolve({ ok: true as const, seq: e.seq });
      return { accepted: out, completed: out };
    },
  };
  return { requests, actions: { record, dispatcher } as unknown as Pick<Actions, "record" | "dispatcher"> };
};

let app: HTMLElement;
beforeEach(() => {
  document.body.replaceChildren();
  app = document.createElement("div");
  document.body.append(app);
});
const ctxFor = (sim: typeof floodAdapter | typeof wildfireAdapter) => ({ sim, surface: createSurface(app), debug: {} as Record<string, unknown> as never });

describe("the flood library", () => {
  it("bundles exactly the flood files", () => {
    expect(Object.keys(FLOOD_RECORDED_PROPOSALS).sort()).toEqual(["flood-demo-a2p1", "flood-rejections"]);
  });
});

describe("the switch matrix", () => {
  const OFF = [
    "?sim=flooding-model&page=a2p1",
    "?sim=flooding-model&page=a2p1&statements=1",
    "?sim=flooding-model&page=a2p1&claims=1",
    "?sim=flooding-model&page=a2p1&claims=1&statements=1",
    "?sim=flooding-model&page=a2p1&model=recorded:flood-demo-a2p1",
    "?sim=flooding-model&page=a2p1&statements=1&model=recorded:flood-demo-a2p1",
    "?sim=flooding-model&page=a2p1&claims=0&model=recorded:flood-demo-a2p1",
    "?sim=flooding-model&page=a2p1&model=recorded:none-such",
  ];
  for (const url of OFF) {
    it(`off: ${url}`, () => {
      const ctx = ctxFor(floodAdapter);
      const r = newRecord();
      const { actions, requests } = gate(r);
      expect(mountFloodChooser(ctx, actions, PAGE, url, null)).toBeNull();
      expect(Object.keys(ctx.debug)).toEqual([]);
      expect(r.entries().map((e) => e.kind)).toEqual(["session", "rung"]);
      expect(requests).toEqual([]);
    });
  }
  it("both on: mounted, with a debug handle", () => {
    const ctx = ctxFor(floodAdapter);
    const c = mountFloodChooser(ctx, gate(newRecord()).actions, PAGE, "?sim=flooding-model&page=a2p1&claims=1&model=recorded:flood-demo-a2p1", null)!;
    expect(c.status()).toEqual({ name: "flood-demo-a2p1", fired: 0, total: 4 });
    const debug = (ctx.debug as Record<string, any>).floodChooser;
    expect(Object.keys(debug).sort()).toEqual(["propose", "proposer", "snapshot"]);
    expect(debug.proposer()).toEqual({ name: "flood-demo-a2p1", note: "replaying recorded proposals flood-demo-a2p1", total: 4, fired: 0, results: [] });
    expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toBeUndefined();
    c.dispose();
  });
  it("claims=1 with a model naming no flood file: refused, with the reason", () => {
    const ctx = ctxFor(floodAdapter);
    expect(mountFloodChooser(ctx, gate(newRecord()).actions, PAGE, "?sim=flooding-model&page=a2p1&claims=1&model=recorded:none-such", null)).toBeNull();
    expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toBe(
      "model=recorded:none-such is refused: no flood recorded proposals of that name (known: flood-demo-a2p1, flood-rejections)",
    );
    expect((ctx.debug as Record<string, unknown>).floodChooser).toBeUndefined();
  });
  it("claims=1 with a wildfire file's name, or a malformed model: refused", () => {
    const ctx = ctxFor(floodAdapter);
    expect(mountFloodChooser(ctx, gate(newRecord()).actions, PAGE, "?claims=1&model=recorded:claims-demo", null)).toBeNull();
    expect((ctx.debug as Record<string, unknown>).floodChooserRefused).toMatch(/^model=recorded:claims-demo is refused: no flood recorded proposals/);
    const ctx2 = ctxFor(floodAdapter);
    expect(mountFloodChooser(ctx2, gate(newRecord()).actions, PAGE, "?claims=1&model=live:gpt", null)).toBeNull();
    expect((ctx2.debug as Record<string, unknown>).floodChooserRefused).toBe("model=live:gpt is refused: the flood chooser takes model=recorded:<name>");
  });
  it("both on a wildfire page: null and nothing set (wildfire's own comes from mountEngine, unchanged)", () => {
    const ctx = ctxFor(wildfireAdapter);
    expect(mountFloodChooser(ctx, gate(newRecord()).actions, "a2p3", "?engine=causal&claims=1&model=recorded:flood-demo-a2p1", null)).toBeNull();
    expect(Object.keys(ctx.debug)).toEqual([]);
  });
});

describe("the switches the flood chooser's page knows", () => {
  it("statements=1, family and model=recorded", () => {
    expect(floodKnownSwitches(DEMO)).toEqual({ "statements=1": true, family: false, "model=recorded": true });
    expect(floodKnownSwitches("?claims=1&model=recorded:flood-demo-a2p1&family=1")).toEqual({ "statements=1": false, family: true, "model=recorded": true });
  });
  it("with statements=1 absent, the snapshot's pose:flood-card items carry switch-off", () => {
    const ctx = ctxFor(floodAdapter);
    const r = newRecord();
    mountFloodChooser(ctx, gate(r).actions, PAGE, "?claims=1&model=recorded:flood-demo-a2p1", null);
    const s = (ctx.debug as Record<string, any>).floodChooser.snapshot(["ST-F-005"]);
    expect(s.claims.menus[0].items.find((i: { move: string }) => i.move === "pose:flood-card").notNow).toEqual([{ kind: "switch-off", switch: "statements=1" }]);
  });
});

describe("mounted on A2P1 with the card: the demo file, at flood's triggers (fake clock)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const settle = () => vi.advanceTimersByTimeAsync(ENGINE_TIMING.debounceMs + 1);

  it("points at Storm Duration after the rain change, goes home at Start, poses ST-F-005 at the natural end with a support, refuses ST-F-019; the answer is taken", async () => {
    const ctx = ctxFor(floodAdapter);
    const r = newRecord();
    const { actions, requests } = gate(r);
    const fs = mountFloodStatement(ctx, r, PAGE, DEMO)!;
    const chooser = mountFloodChooser(ctx, actions, PAGE, DEMO, fs)!;
    const kinds = (from: number) => r.entries().slice(from).map((e) => (e.kind === "student-event" ? `student-event ${e.name}` : e.kind));

    // The student slides Amount of Rain to Heavy.
    r.appendStreamEvent(ev("RainIntensityUpdated", { value: "Heavy" }));
    expect(requests).toEqual([]);
    await settle();
    expect(requests).toEqual([
      { source: "model", action: { type: "lookAt", target: { kind: "anchor", id: "rain-duration" } } },
      { source: "model", action: { type: "pointAt", target: { kind: "anchor", id: "rain-duration" } } },
    ]);
    expect(r.entries().filter((e) => e.kind === "support")).toEqual([]);

    // Start: one goHome.
    let from = r.entries().length;
    r.appendStreamEvent(STARTED);
    await settle();
    expect(kinds(from)).toEqual(["student-event SimulationStarted", "action-dispatched"]);
    expect(requests.at(-1)).toEqual({ source: "model", action: { type: "goHome" } });

    // The natural end: support, posing (with the support's seq), then the ST-F-019 refusal.
    from = r.entries().length;
    r.appendStreamEvent(ENDED);
    await settle();
    expect(kinds(from)).toEqual(["student-event SimulationEnded", "support", "statement", "action-rejected"]);
    const [, support, posing, rejected] = r.entries().slice(from) as any[];
    expect(support).toMatchObject({ kind: "support", intent: "rival", target: "ST-F-005", ladderRung: 6, source: "model", presenter: "activity" });
    const row = FLOOD_STATEMENTS.find((s) => s.id === "ST-F-005")!;
    expect(posing).toMatchObject({ kind: "statement", statementId: "ST-F-005", presenter: "activity", words: row.words, response: null, supportSeq: support.seq });
    expect(rejected).toMatchObject({ kind: "action-rejected", source: "model", code: "refused", reason: "pick-not-within-reach: ST-F-019 is not within reach on page a2p1: page in-part-only" });
    // The card shows the row's words.
    expect(fs.card.shown()).toMatchObject({ statementId: "ST-F-005", words: row.words });
    expect(chooser.status()).toEqual({ name: "flood-demo-a2p1", fired: 4, total: 4 });

    // The student answers Disagree citing run 1: stamped with the support; one uptake taken follows.
    from = r.entries().length;
    r.append({ kind: "statement", statementId: "ST-F-005", posedSeq: posing.seq, response: "disagree", evidence: [{ kind: "run", run: 1 }], prediction: null, assistance: "prompted-content", supportSeq: posing.supportSeq } as never);
    const [answer, uptake] = r.entries().slice(from) as any[];
    expect(answer).toMatchObject({ posedSeq: posing.seq, assistance: "prompted-content", supportSeq: support.seq });
    expect(uptake).toEqual({ seq: answer.seq + 1, at: expect.any(Number), rung: PAGE, kind: "uptake", supportSeq: support.seq, outcome: "taken" });

    // ST-F-005 has a stated piece now and leaves the claims within reach.
    const after = (ctx.debug as Record<string, any>).floodChooser.snapshot();
    expect(after.claims.reach.withinReach).not.toContain("ST-F-005");
    expect(after.claims.reach.withinReach).toContain("ST-F-008");

    // The proposer's results, as plain data.
    const status = (ctx.debug as Record<string, any>).floodChooser.proposer();
    expect(status.results.map((x: { when: string; result: { ok: boolean; code?: string } }) => [x.when, x.result.ok, x.result.code ?? null])).toEqual([
      ["setting-changed", true, null],
      ["run-started", true, null],
      ["run-ended", true, null],
      ["run-ended", false, "pick-not-within-reach"],
    ]);
    // Nothing operated the simulation; every student event is the student's.
    expect(requests.map((q) => q.action.type)).toEqual(["lookAt", "pointAt", "goHome"]);
    expect(r.entries().filter((e: EvidenceEntry) => e.kind === "student-event" && e.actor !== "student")).toEqual([]);
    chooser.dispose();
  });
});

import { describe, expect, it } from "vitest";
import { ACTION_TYPES, DEFAULT_PERMISSIONS, SOURCES } from "@hazbot/contracts";
import type { AnchorId, EvidenceEntry, Permissions, Point, StreamEvent, Target } from "@hazbot/contracts";
import { createRecord } from "../evidence/record";
import { createMemoryStore } from "../evidence/store";
import { createDispatcher, isCharacterAction } from "./dispatcher";
import type { DispatcherOptions, RealiserTable } from "./dispatcher";
import { createCountingShield } from "./holds";

// ---- A deterministic world: a clock, timers, a stream, a record, fake ports ----

function world(extra: Partial<DispatcherOptions> = {}) {
  let t = 1_000_000;
  let nextTimer = 0;
  const pending: { id: number; at: number; fn: () => void }[] = [];
  const timers = {
    set(fn: () => void, ms: number) {
      const h = { id: ++nextTimer, at: t + ms, fn };
      pending.push(h);
      return h;
    },
    clear(h: unknown) {
      const i = pending.indexOf(h as (typeof pending)[number]);
      if (i >= 0) pending.splice(i, 1);
    },
  };
  // Runs every timer due within `ms`, in time order, moving the clock to each.
  const advance = (ms: number) => {
    const end = t + ms;
    for (;;) {
      const due = pending.filter((p) => p.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!due) break;
      pending.splice(pending.indexOf(due), 1);
      t = due.at;
      due.fn();
    }
    t = end;
  };

  const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "test" });
  const listeners = new Set<(e: StreamEvent) => void>();
  const stream = {
    subscribe(l: (e: StreamEvent) => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
  // As the orchestrator wires it: the record sees an event before the holds do.
  const emit = (name: string, data?: unknown) => {
    const e: StreamEvent = { name, data, at: t };
    record.appendStreamEvent(e);
    for (const l of [...listeners]) l(e);
  };

  // A character whose every act stays "in progress" until the test finishes it.
  const calls: string[] = [];
  const inProgress: (() => void)[] = [];
  const act = (label: string): Promise<void> => {
    calls.push(label);
    return new Promise<void>((resolve) => inProgress.push(resolve));
  };
  const at = (p: Point) => `${p.x},${p.y}`;
  const character = {
    moveTo: (p: Point) => act(`moveTo ${at(p)}`),
    stepTo: (p: Point) => act(`stepTo ${at(p)}`),
    lookAt: (p: Point) => act(`lookAt ${at(p)}`),
    pointAt: (p: Point) => act(`pointAt ${at(p)}`),
    play: (e: string) => act(`play ${e}`),
    goHome: () => act("goHome"),
    say: (text: string) => act(`say ${text}`),
  };
  const surface = {
    setPrompt: (text: string) => void calls.push(`setPrompt ${text}`),
    clearPrompt: () => void calls.push("clearPrompt"),
    pulse: (a: AnchorId) => void calls.push(`pulse ${a}`),
    clearPulse: () => void calls.push("clearPulse"),
  };
  // Anchors and surface places exist; regions exist only once the test adds them.
  const regions = new Map<string, Point>();
  const resolveTarget = (target: Target): Point | null =>
    target.kind === "region" ? (regions.get(target.region.name) ?? null) : { x: 10, y: 20 };

  const shield = createCountingShield();
  const dispatcher = createDispatcher({
    record,
    stream,
    context: { character, surface, resolveTarget },
    now: () => t,
    timers,
    shield,
    ...extra,
  });

  const finishOne = async () => {
    const f = inProgress.shift();
    if (!f) throw new Error("nothing is in progress");
    f();
    await flush();
  };
  const entries = () => record.entries();
  const ofKind = <K extends EvidenceEntry["kind"]>(kind: K) =>
    entries().filter((e): e is Extract<EvidenceEntry, { kind: K }> => e.kind === kind);

  return {
    dispatcher, record, shield, emit, advance, calls, regions, finishOne, entries, ofKind,
    pendingTimers: () => pending.length,
    now: () => t,
  };
}

const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

const script = (action: unknown, owner?: string) =>
  owner === undefined ? { source: "script", action } : { source: "script", owner, action };

const startAnchor = { kind: "anchor", id: "start-button" };
const startHold = {
  type: "hold",
  presenter: "activity",
  anchor: "start-button",
  reason: "Change something in Setup, then run again.",
  until: "sim.setupChangedThenRun",
  maxMs: 60_000,
};

// A table in which every realiser only counts; nothing may be realised when a
// request is rejected before realisation.
function countingTable() {
  const realised: string[] = [];
  const table = Object.fromEntries(
    ACTION_TYPES.map((type) => [type, (action: { type: string }) => (realised.push(action.type), { ok: true })]),
  ) as unknown as RealiserTable;
  return { realised, table };
}

// ---- Rejected before realisation -------------------------------------------------

describe("rejected with a reason, nothing realised, and the record says so", () => {
  const cases: [string, unknown, string][] = [
    ["unknown type", script({ type: "teleport", target: "moon" }), "unknown-type"],
    ["missing parameter", script({ type: "moveTo" }), "missing-parameter"],
    ["unknown target", script({ type: "moveTo", target: { kind: "anchor", id: "moon-button" } }), "unknown-target"],
    ["a say with no presenter", script({ type: "say", text: "hello" }), "missing-parameter"],
    ["a hold without reason", script({ ...startHold, reason: undefined }), "missing-parameter"],
    ["a hold without until", script({ ...startHold, until: undefined }), "missing-parameter"],
    ["a hold without a maximum", script({ ...startHold, maxMs: undefined }), "missing-parameter"],
    ["a hold presented by Hazbot", script({ ...startHold, presenter: "hazbot" }), "invalid-parameter"],
    ["a hold longer than the limit", script({ ...startHold, maxMs: 300_001 }), "invalid-parameter"],
    ["an unknown source", { source: "student", action: { type: "goHome" } }, "invalid-parameter"],
    ["a hold imposed by the model (OD2)", { source: "model", action: startHold }, "not-permitted"],
    // Pedagogical engine plan, KE3.
    ["a graph target with an unknown series", script({ type: "pointAt", target: { kind: "graph", series: "zone4", stretch: "whole" } }), "unknown-target"],
    ["a graph target without a stretch", script({ type: "pointAt", target: { kind: "graph", series: "zone1" } }), "missing-parameter"],
    ["a highlightGraph with an unknown stretch", script({ type: "highlightGraph", series: "zone1", stretch: "peak" }), "invalid-parameter"],
    ["an openGraph with a parameter", script({ type: "openGraph", series: "zone1" }), "invalid-parameter"],
    ["a cover on an extra anchor", script({ type: "cover", anchor: "right-panel-tab" }), "unknown-target"],
    ["a hold on an extra anchor", script({ ...startHold, anchor: "right-panel" }), "unknown-target"],
  ];
  for (const [name, request, code] of cases) {
    it(name, () => {
      const { realised, table } = countingTable();
      const w = world({ realisers: table });
      const out = w.dispatcher.dispatch(request).outcome();
      expect(out).toMatchObject({ ok: false, code });
      if (!out || out.ok) throw new Error("expected a rejection");
      expect(out.reason.length).toBeGreaterThan(0);
      expect(realised).toEqual([]);
      expect(w.shield.state().counts).toEqual({});
      const last = w.entries().at(-1)!;
      expect(last).toMatchObject({ kind: "action-rejected", code, reason: out.reason, seq: out.seq });
      expect(w.ofKind("action-dispatched")).toEqual([]);
    });
  }

  it("a tier that is off is rejected as not permitted", () => {
    const { realised, table } = countingTable();
    const permissions: Permissions = {
      ...DEFAULT_PERMISSIONS,
      script: { ...DEFAULT_PERMISSIONS.script, annotate: false },
    };
    const w = world({ realisers: table, permissions });
    const off = w.dispatcher.dispatch(script({ type: "highlight", region: { name: "burned" }, style: "tint" }));
    expect(off.outcome()).toMatchObject({ ok: false, code: "not-permitted" });
    expect(realised).toEqual([]);
    // The same request from a source whose annotate tier is on goes through.
    const on = w.dispatcher.dispatch({
      source: "rules",
      action: { type: "highlight", region: { name: "burned" }, style: "tint" },
    });
    expect(on.outcome()).toMatchObject({ ok: true });
    expect(realised).toEqual(["highlight"]);
  });

  // Plan 016, unit L2: on a page hosting a companion, an action at the model not in view is refused before realisation.
  it("the inView option refuses an action at a model not in view (refused, recorded) and lets the rest through", () => {
    const { realised, table } = countingTable();
    const w = world({ realisers: table, inView: (a) => (a.type === "pointAt" ? "that model is not in view" : null) });
    const out = w.dispatcher.dispatch(script({ type: "pointAt", target: startAnchor })).outcome();
    expect(out).toMatchObject({ ok: false, code: "refused", reason: "that model is not in view" });
    expect(w.ofKind("action-rejected").at(-1)).toMatchObject({ code: "refused", reason: "that model is not in view" });
    expect(w.dispatcher.dispatch(script({ type: "highlight", region: { name: "burned" }, style: "tint" })).outcome()).toMatchObject({ ok: true });
    expect(realised).toEqual(["highlight"]);
  });

  it("operate is rejected under default permissions for every source", () => {
    const { realised, table } = countingTable();
    const w = world({ realisers: table });
    for (const source of SOURCES) {
      const out = w.dispatcher.dispatch({ source, action: { type: "operate", anchor: "start-button" } }).outcome();
      expect(out, source).toMatchObject({ ok: false, code: "not-permitted" });
    }
    expect(realised).toEqual([]);
    expect(w.ofKind("action-rejected").map((e) => e.source)).toEqual([...SOURCES]);
  });

  it("never throws on bad input, and records each attempt", () => {
    const w = world();
    const cyclic: Record<string, unknown> = { type: "moveTo" };
    cyclic.target = cyclic;
    const hostile: unknown[] = [
      undefined, null, 0, "goHome", [], () => 1, Symbol("x"), 10n, cyclic,
      { source: "script", action: cyclic },
      new Proxy({}, { get: () => { throw new Error("boom"); } }),
      { source: "script", action: { type: "say", presenter: "hazbot", text: "x".repeat(100_000) } },
    ];
    const before = w.entries().length;
    for (const request of hostile) {
      let handle: ReturnType<typeof w.dispatcher.dispatch> | undefined;
      expect(() => { handle = w.dispatcher.dispatch(request); }).not.toThrow();
      expect(handle!.outcome()).toMatchObject({ ok: false });
    }
    expect(w.entries().length).toBe(before + hostile.length);
    // What was recorded is plain JSON of bounded size.
    for (const e of w.ofKind("action-rejected")) {
      expect(JSON.stringify(e).length).toBeLessThan(3_000);
    }
  });
});

// ---- Holds ---------------------------------------------------------------------

describe("holds through the dispatcher", () => {
  it("a hold on Start until setup-changed-then-run while Setup is covered is rejected", () => {
    const w = world();
    expect(w.dispatcher.dispatch(script({ type: "cover", anchor: "terrain-button" })).outcome()).toMatchObject({
      ok: true,
    });
    const out = w.dispatcher.dispatch(script(startHold)).outcome();
    expect(out).toMatchObject({ ok: false, code: "hold-unreachable" });
    if (out && !out.ok) expect(out.reason).toContain("terrain-button");
    expect(w.shield.isBlocked("start-button")).toBe(false);
    expect(w.shield.state().counts).toEqual({ "terrain-button": 1 });
    expect(w.dispatcher.holds.active()).toEqual([]);
    expect(w.pendingTimers()).toBe(0);
    // Once Setup is uncovered the same hold is accepted.
    w.dispatcher.dispatch(script({ type: "uncover", anchor: "terrain-button" }));
    expect(w.dispatcher.dispatch(script(startHold)).outcome()).toMatchObject({ ok: true });
  });

  it("is also rejected while Setup is held by another hold", () => {
    const w = world();
    w.dispatcher.dispatch(script({ ...startHold, anchor: "terrain-button", until: "sim.sparkPlaced" }));
    expect(w.dispatcher.dispatch(script(startHold)).outcome()).toMatchObject({
      ok: false,
      code: "hold-unreachable",
    });
  });

  it("releases on a setup change followed by a run start, and not on a run start alone", async () => {
    const w = world();
    const handle = w.dispatcher.dispatch(script(startHold));
    const out = handle.outcome();
    expect(out).toMatchObject({ ok: true });
    expect(w.shield.isBlocked("start-button")).toBe(true);

    let completed = false;
    void handle.completed.then(() => { completed = true; });

    w.emit("SimulationStarted", { preset: "plainsTwoZone" });
    w.emit("SimulationEnded", { reason: "ByItself", outcome: {} });
    w.emit("SimulationStarted", { preset: "plainsTwoZone" });
    await flush();
    expect(w.shield.isBlocked("start-button")).toBe(true);
    expect(w.ofKind("hold-released")).toEqual([]);
    expect(completed).toBe(false);

    w.emit("ZoneUpdated", { zone: 0, vegetation: "Forest" });
    expect(w.shield.isBlocked("start-button")).toBe(true);
    expect(w.ofKind("hold-released")).toEqual([]);

    w.emit("TerrainPanelSettingsSaved");
    w.emit("SimulationStarted", { preset: "plainsTwoZone" });
    expect(w.shield.isBlocked("start-button")).toBe(false);
    expect(w.ofKind("hold-released")).toMatchObject([
      { holdSeq: out!.seq, anchor: "start-button", until: "sim.setupChangedThenRun" },
    ]);
    expect(w.ofKind("hold-expired")).toEqual([]);
    expect(w.shield.ended().map((s) => s.why)).toEqual(["released"]);
    // The release is written after the event that caused it.
    const names = w.entries().slice(-2).map((e) => e.kind);
    expect(names).toEqual(["student-event", "hold-released"]);
    await flush();
    expect(completed).toBe(true);

    // Released is final: its timer is gone and its maximum passing writes nothing.
    expect(w.pendingTimers()).toBe(0);
    w.advance(120_000);
    expect(w.ofKind("hold-expired")).toEqual([]);
  });

  it("expires at its maximum, and the record says expired, not released", async () => {
    const w = world();
    const handle = w.dispatcher.dispatch(script(startHold));
    const out = handle.outcome();
    const startedAt = w.now();
    w.emit("SimulationStarted", {});
    w.advance(59_999);
    expect(w.shield.isBlocked("start-button")).toBe(true);
    expect(w.ofKind("hold-expired")).toEqual([]);

    w.advance(1);
    expect(w.shield.isBlocked("start-button")).toBe(false);
    expect(w.ofKind("hold-expired")).toMatchObject([
      { holdSeq: out!.seq, anchor: "start-button", maxMs: 60_000, at: startedAt + 60_000 },
    ]);
    expect(w.ofKind("hold-released")).toEqual([]);
    expect(w.shield.ended().map((s) => s.why)).toEqual(["expired"]);

    // The releasing events arriving late do not rewrite history.
    w.emit("ZoneUpdated", { zone: 0 });
    w.emit("SimulationStarted", {});
    expect(w.ofKind("hold-released")).toEqual([]);
    expect(w.ofKind("hold-expired")).toHaveLength(1);
    await expect(handle.completed).resolves.toMatchObject({ ok: true });
  });

  it("two holds on one anchor count two until both end", () => {
    const w = world();
    w.dispatcher.dispatch(script(startHold));
    w.dispatcher.dispatch(script({ ...startHold, until: "sim.sparkPlaced", maxMs: 10_000, reason: "Place a spark." }));
    expect(w.shield.state().counts).toEqual({ "start-button": 2 });
    expect(w.dispatcher.holds.active()).toHaveLength(2);

    w.emit("SparkPlaced", { x: 0.2, y: 0.2, elevation: 1 });
    expect(w.shield.state().counts).toEqual({ "start-button": 1 });
    expect(w.shield.isBlocked("start-button")).toBe(true);

    w.emit("WindUpdated", { speed: 10 });
    w.emit("SimulationStarted", {});
    expect(w.shield.state().counts).toEqual({});
    expect(w.shield.isBlocked("start-button")).toBe(false);
    expect(w.ofKind("hold-released").map((e) => e.until)).toEqual(["sim.sparkPlaced", "sim.setupChangedThenRun"]);
  });

  it("one of two holds expiring leaves the other counted", () => {
    const w = world();
    w.dispatcher.dispatch(script(startHold));
    w.dispatcher.dispatch(script({ ...startHold, until: "sim.sparkPlaced", maxMs: 10_000 }));
    w.advance(10_000);
    expect(w.shield.state().counts).toEqual({ "start-button": 1 });
    expect(w.ofKind("hold-expired")).toMatchObject([{ maxMs: 10_000 }]);
    w.advance(50_000);
    expect(w.shield.state().counts).toEqual({});
    expect(w.ofKind("hold-expired")).toHaveLength(2);
  });

  it("cancelling by owner leaves no hold and no shield", async () => {
    const w = world();
    const mine = w.dispatcher.dispatch(script(startHold, "script-1"));
    w.dispatcher.dispatch(script({ ...startHold, anchor: "fireline-button", until: "sim.sparkPlaced" }, "script-1"));
    w.dispatcher.dispatch(script({ ...startHold, anchor: "helitack-button", until: "sim.sparkPlaced" }, "script-2"));
    expect(w.dispatcher.holds.active()).toHaveLength(3);

    expect(w.dispatcher.cancelOwner("script-1")).toBe(2);
    expect(w.dispatcher.holds.active().map((h) => h.owner)).toEqual(["script-2"]);
    expect(w.shield.state().counts).toEqual({ "helitack-button": 1 });
    expect(w.shield.ended().map((s) => s.why)).toEqual(["cancelled", "cancelled"]);
    await expect(mine.completed).resolves.toMatchObject({ ok: true });

    expect(w.dispatcher.cancelOwner("script-2")).toBe(1);
    expect(w.dispatcher.holds.active()).toEqual([]);
    expect(w.shield.state().counts).toEqual({});
    expect(w.pendingTimers()).toBe(0);

    // A cancelled hold neither released nor expired, and never will.
    w.emit("ZoneUpdated", {});
    w.emit("SimulationStarted", {});
    w.advance(400_000);
    expect(w.ofKind("hold-released")).toEqual([]);
    expect(w.ofKind("hold-expired")).toEqual([]);
    expect(w.dispatcher.cancelOwner("script-1")).toBe(0);
  });

  it("the Start hold becomes passable once only Start itself is still needed", () => {
    const w = world();
    w.dispatcher.dispatch(script(startHold));
    const hold = () => w.dispatcher.holds.active()[0]!;
    expect(hold()).toMatchObject({ passable: false, remaining: ["terrain-button", "start-button"] });
    expect(w.shield.isPassable("start-button")).toBe(false);

    w.emit("ZoneUpdated", { zone: 0 });
    expect(hold()).toMatchObject({ passable: true, remaining: ["start-button"] });
    expect(w.shield.isPassable("start-button")).toBe(true);
    // Still a hold, still counted, not yet released.
    expect(w.shield.isBlocked("start-button")).toBe(true);
    expect(w.ofKind("hold-released")).toEqual([]);

    // Cancel throws the edit away: the hold closes again.
    w.emit("TerrainPanelClosed", { reason: "cancel", changed: true, panel: "zones", reachedWind: false });
    expect(hold()).toMatchObject({ passable: false });
    expect(w.shield.isPassable("start-button")).toBe(false);
  });

  it("covers go through the same shield, and a cover may not strand an active hold", () => {
    const w = world();
    expect(w.dispatcher.dispatch(script({ type: "cover", anchor: "fireline-button" })).outcome()).toMatchObject({
      ok: true,
    });
    expect(w.shield.active().map((s) => s.spec)).toEqual([{ kind: "cover", anchor: "fireline-button" }]);
    expect(w.dispatcher.holds.covered()).toEqual(["fireline-button"]);
    expect(w.dispatcher.dispatch(script({ type: "cover", anchor: "fireline-button" })).outcome()).toMatchObject({
      ok: false, code: "refused",
    });

    w.dispatcher.dispatch(script(startHold));
    const stranding = w.dispatcher.dispatch(script({ type: "cover", anchor: "terrain-button" })).outcome();
    expect(stranding).toMatchObject({ ok: false, code: "refused" });
    expect(w.shield.isBlocked("terrain-button")).toBe(false);

    expect(w.dispatcher.dispatch(script({ type: "uncover", anchor: "fireline-button" })).outcome()).toMatchObject({
      ok: true,
    });
    expect(w.shield.isBlocked("fireline-button")).toBe(false);
    expect(w.dispatcher.dispatch(script({ type: "uncover", anchor: "fireline-button" })).outcome()).toMatchObject({
      ok: false, code: "refused",
    });
  });
});

// ---- The queue -------------------------------------------------------------------

describe("the queue", () => {
  it("knows which actions animate the character", () => {
    const character = ACTION_TYPES.filter((type) =>
      isCharacterAction({ type, presenter: "hazbot" } as never));
    // Unit E11 added setGraphRange (queued so what follows sees the redrawn graph).
    expect(character).toEqual(["moveTo", "stepTo", "lookAt", "pointAt", "emote", "goHome", "say", "setGraphRange", "setPrompt"]);
    expect(isCharacterAction({ type: "say", presenter: "activity", text: "x" })).toBe(false);
    expect(isCharacterAction({ type: "setPrompt", presenter: "activity", text: "x" })).toBe(false);
  });

  it("stepTo reaches the character as a walk and moveTo as a float (Unit E2)", async () => {
    // CharacterPort.moveTo floats and CharacterPort.stepTo walks; the stage
    // wiring (features/actions.ts) passes gait "float" and "walk" respectively.
    const w = world();
    const step = w.dispatcher.dispatch(script({ type: "stepTo", target: startAnchor }));
    expect(step.outcome()).toMatchObject({ ok: true });
    expect(w.calls).toEqual(["stepTo 10,20"]);
    await w.finishOne();
    const move = w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    expect(move.outcome()).toMatchObject({ ok: true });
    expect(w.calls).toEqual(["stepTo 10,20", "moveTo 10,20"]);
    await w.finishOne();
    // a target that does not exist refuses stepTo just as it refuses moveTo
    const gone = w.dispatcher.dispatch(script({ type: "stepTo", target: { kind: "region", region: { name: "burned" } } }));
    expect(gone.outcome()).toMatchObject({ ok: false, code: "refused" });
  });

  it("character actions run serially while a highlight dispatched meanwhile is realised immediately", async () => {
    const realised: string[] = [];
    const w = world({ realisers: { highlight: () => (realised.push("highlight"), { ok: true }) } });
    w.regions.set("burned", { x: 300, y: 200 });

    const move = w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const point = w.dispatcher.dispatch(script({ type: "pointAt", target: { kind: "region", region: { name: "burned" } } }));
    const say = w.dispatcher.dispatch(script({ type: "say", presenter: "hazbot", text: "Look." }));
    expect(w.calls).toEqual(["moveTo 10,20"]);
    expect(move.outcome()).toMatchObject({ ok: true });
    expect(point.outcome()).toBeNull();
    expect(w.dispatcher.queued()).toBe(2);

    // Hazbot is still walking; the highlight does not wait for it.
    const highlight = w.dispatcher.dispatch(script({ type: "highlight", region: { name: "burned" }, style: "tint" }));
    expect(highlight.outcome()).toMatchObject({ ok: true });
    expect(realised).toEqual(["highlight"]);
    const prompt = w.dispatcher.dispatch(script({ type: "say", presenter: "activity", text: "What burned?" }));
    expect(prompt.outcome()).toMatchObject({ ok: true });
    expect(w.calls).toEqual(["moveTo 10,20", "setPrompt What burned?"]);

    await w.finishOne();
    expect(w.calls).toEqual(["moveTo 10,20", "setPrompt What burned?", "pointAt 300,200"]);
    expect(say.outcome()).toBeNull();
    await w.finishOne();
    expect(w.calls.at(-1)).toBe("say Look.");
    await w.finishOne();
    expect(w.dispatcher.queued()).toBe(0);

    // The record is in the order things actually happened.
    expect(w.ofKind("action-dispatched").map((e) => e.action.type)).toEqual([
      "moveTo", "highlight", "say", "pointAt", "say",
    ]);
  });

  it("the caller can await acceptance and completion separately", async () => {
    const w = world();
    const move = w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const home = w.dispatcher.dispatch(script({ type: "goHome" }));
    const seen: string[] = [];
    void move.accepted.then(() => seen.push("move accepted"));
    void move.completed.then(() => seen.push("move completed"));
    void home.accepted.then(() => seen.push("home accepted"));
    void home.completed.then(() => seen.push("home completed"));
    await flush();
    expect(seen).toEqual(["move accepted"]);
    await w.finishOne();
    expect(seen).toEqual(["move accepted", "move completed", "home accepted"]);
    await w.finishOne();
    expect(seen).toEqual(["move accepted", "move completed", "home accepted", "home completed"]);
    await expect(move.completed).resolves.toEqual(await move.accepted);
  });

  it("a realiser may refuse at realisation time: recorded as rejected, code refused, with its reason", () => {
    const w = world({ realisers: { view: () => ({ ok: false, reason: "the student is dragging the view" }) } });
    const noRegion = w.dispatcher.dispatch(script({ type: "lookAt", target: { kind: "region", region: { name: "burned" } } }));
    expect(noRegion.outcome()).toMatchObject({ ok: false, code: "refused", reason: "region burned does not currently exist" });
    const view = w.dispatcher.dispatch(script({ type: "view", region: { name: "burned" } }));
    expect(view.outcome()).toMatchObject({ ok: false, code: "refused", reason: "the student is dragging the view" });
    expect(w.calls).toEqual([]);
    expect(w.ofKind("action-rejected").map((e) => [e.code, e.reason])).toEqual([
      ["refused", "region burned does not currently exist"],
      ["refused", "the student is dragging the view"],
    ]);
    expect(w.ofKind("action-dispatched")).toEqual([]);
  });

  it("a throwing realiser is recorded and does not stall the queue", async () => {
    const w = world({
      realisers: {
        emote: () => { throw new Error("rig lost"); },
        pulse: () => { throw new Error("no such element"); },
      },
    });
    const move = w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const emote = w.dispatcher.dispatch(script({ type: "emote", name: "celebrate" }));
    const home = w.dispatcher.dispatch(script({ type: "goHome" }));
    const pulse = w.dispatcher.dispatch(script({ type: "pulse", anchor: "spark-button" }));
    expect(pulse.outcome()).toMatchObject({ ok: false, code: "refused" });

    await w.finishOne();
    expect(move.outcome()).toMatchObject({ ok: true });
    const out = emote.outcome();
    expect(out).toMatchObject({ ok: false, code: "refused" });
    if (out && !out.ok) expect(out.reason).toContain("rig lost");
    // The queue went straight on to the next action.
    expect(w.calls).toEqual(["moveTo 10,20", "goHome"]);
    await w.finishOne();
    await expect(home.completed).resolves.toMatchObject({ ok: true });
    expect(w.ofKind("action-rejected").map((e) => e.reason)).toEqual([
      "the realiser for pulse threw: no such element",
      "the realiser for emote threw: rig lost",
    ]);
  });

  it("a port that rejects its completion, or never finishes, does not stall the queue", async () => {
    let n = 0;
    const w = world({
      realisers: {
        emote: () => ({ ok: true, done: n++ === 0 ? Promise.reject(new Error("context lost")) : new Promise(() => {}) }),
      },
      maxRealiseMs: 5_000,
    });
    const first = w.dispatcher.dispatch(script({ type: "emote", name: "celebrate" }));
    const second = w.dispatcher.dispatch(script({ type: "emote", name: "celebrate" }));
    const third = w.dispatcher.dispatch(script({ type: "goHome" }));
    await flush();
    await expect(first.completed).resolves.toMatchObject({ ok: true });
    expect(second.outcome()).toMatchObject({ ok: true });
    expect(third.outcome()).toBeNull();
    w.advance(5_000);
    await flush();
    expect(third.outcome()).toMatchObject({ ok: true });
    expect(w.calls).toEqual(["goHome"]);
  });

  it("a queued action that cannot start within its lifetime expires, unrealised", async () => {
    const w = world({ queueLifetimeMs: 4_000 });
    const move = w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const queuedAfter = w.entries().at(-1)!.seq;
    const stale = w.dispatcher.dispatch(script({ type: "say", presenter: "hazbot", text: "Too late." }));
    w.advance(3_999);
    expect(stale.outcome()).toBeNull();
    w.advance(1);
    const out = stale.outcome();
    expect(out).toMatchObject({ ok: false, code: "expired" });
    expect(w.ofKind("action-expired")).toMatchObject([
      { seq: out!.seq, source: "script", action: { type: "say", text: "Too late." }, dispatchedSeq: queuedAfter },
    ]);
    await expect(stale.completed).resolves.toMatchObject({ ok: false, code: "expired" });

    // The walk in progress is untouched, and the expired line is never spoken.
    await w.finishOne();
    await expect(move.completed).resolves.toMatchObject({ ok: true });
    expect(w.calls).toEqual(["moveTo 10,20"]);
    expect(w.dispatcher.queued()).toBe(0);
    // An action that started in time has no expiry left behind.
    w.dispatcher.dispatch(script({ type: "goHome" }));
    w.advance(60_000);
    expect(w.ofKind("action-expired")).toHaveLength(1);
  });

  it("every dispatched, rejected and expired action is in the record, with gap-free seq", async () => {
    const w = world({ queueLifetimeMs: 4_000 });
    w.record.setRung("rung-1");
    const handles = [
      w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor })),
      w.dispatcher.dispatch(script({ type: "teleport" })),
      w.dispatcher.dispatch(script({ type: "goHome" })),
      w.dispatcher.dispatch({ source: "model", action: { type: "operate", anchor: "start-button" } }),
      w.dispatcher.dispatch(script({ type: "setPrompt", presenter: "activity", text: "Try it." })),
      w.dispatcher.dispatch(script(startHold)),
      w.dispatcher.dispatch(script({ type: "highlight", region: { name: "burned" }, style: "tint" })),
    ];
    w.emit("SparkPlaced", { x: 0.1, y: 0.1 });
    w.advance(4_000); // goHome expires behind the unfinished walk
    await w.finishOne();
    w.emit("ZoneUpdated", {});
    w.emit("SimulationStarted", {});
    await flush();

    const outcomes = await Promise.all(handles.map((h) => h.accepted));
    const all = w.entries();
    expect(all.map((e) => e.seq)).toEqual(all.map((_, i) => i + 1));
    // One entry per request, of the right kind, at the seq the caller was given.
    const kindAt = (seq: number) => all.find((e) => e.seq === seq)!.kind;
    expect(outcomes.map((o) => kindAt(o.seq))).toEqual([
      "action-dispatched", "action-rejected", "action-expired", "action-rejected",
      "action-dispatched", "action-dispatched", "action-rejected",
    ]);
    expect(new Set(outcomes.map((o) => o.seq)).size).toBe(handles.length);
    const actionKinds = all.filter((e) => e.kind.startsWith("action-"));
    expect(actionKinds).toHaveLength(handles.length);
    expect(all.every((e) => e.rung === "rung-1" || e.kind === "session")).toBe(true);
    expect(w.ofKind("hold-released")).toHaveLength(1);
  });
});

// ---- The default realisers ---------------------------------------------------------

describe("the default realisers, through the gate", () => {
  it("words go where their presenter is", async () => {
    const w = world();
    w.dispatcher.dispatch(script({ type: "say", presenter: "hazbot", text: "A" }));
    await w.finishOne();
    w.dispatcher.dispatch(script({ type: "say", presenter: "activity", text: "B" }));
    w.dispatcher.dispatch(script({ type: "setPrompt", presenter: "activity", text: "C" }));
    w.dispatcher.dispatch(script({ type: "setPrompt", presenter: "hazbot", text: "D" }));
    await w.finishOne();
    w.dispatcher.dispatch(script({ type: "clearPrompt" }));
    w.dispatcher.dispatch(script({ type: "pulse", anchor: "spark-button" }));
    w.dispatcher.dispatch(script({ type: "emote", name: "celebrate" }));
    expect(w.calls).toEqual([
      "say A", "setPrompt B", "setPrompt C", "say D", "clearPrompt", "pulse spark-button", "play celebrate",
    ]);
  });

  it("a port that is not wired refuses with a reason naming it", () => {
    const w = world({ context: {} });
    const reasons = [
      script({ type: "goHome" }),
      script({ type: "say", presenter: "activity", text: "x" }),
      script({ type: "pulse", anchor: "spark-button" }),
    ].map((r) => w.dispatcher.dispatch(r).outcome());
    expect(reasons).toMatchObject([
      { ok: false, code: "refused", reason: expect.stringContaining("character port not wired") },
      { ok: false, code: "refused", reason: expect.stringContaining("surface port not wired") },
      { ok: false, code: "refused", reason: expect.stringContaining("surface port not wired") },
    ]);
    // Covers and holds need no wiring: the dispatcher supplies the gate itself.
    expect(w.dispatcher.dispatch(script({ type: "cover", anchor: "terrain-button" })).outcome()).toMatchObject({ ok: true });
  });

  // Unit 10 realised these four (realisers/{highlight,view,restore-view}.ts);
  // without their ports wired each refuses with a reason naming the port.
  it("highlight, clearHighlight, view and restoreView refuse, naming the port, when Unit 10's ports are not wired", () => {
    const w = world();
    for (const [action, port] of [
      [{ type: "highlight", region: { name: "burned" }, style: "tint" }, "simHighlight port not wired"],
      [{ type: "clearHighlight" }, "simHighlight port not wired"],
      [{ type: "view", region: { name: "burned" } }, "simCamera port not wired"],
      [{ type: "restoreView" }, "simCamera port not wired"],
    ] as const) {
      expect(w.dispatcher.dispatch(script(action)).outcome()).toMatchObject({
        ok: false, code: "refused", reason: expect.stringContaining(port),
      });
    }
  });

  // Pedagogical engine plan, Unit E0: the five new actions were validated and
  // permitted with refusing realisers. All five are now realised (the graph four
  // by Unit E1, stepTo by Unit E2), so the E0 "not realised yet" test is gone.

  // Unit E1: the graph actions, through the gate, with a fake simGraph port.
  it("the graph actions refuse, naming the port, when the simGraph port is not wired", () => {
    const w = world();
    for (const action of [
      { type: "openGraph" },
      { type: "closeGraph" },
      { type: "highlightGraph", series: "zone1", stretch: "whole" },
      { type: "clearGraphHighlight" },
    ] as const) {
      expect(w.dispatcher.dispatch(script(action)).outcome(), action.type).toMatchObject({
        ok: false, code: "refused", reason: expect.stringContaining("simGraph port not wired"),
      });
    }
  });

  it("openGraph presses the tab once, and the simulation's echo is stamped hazbot with the dispatch's seq", () => {
    let open = false;
    const presses: string[] = [];
    const record: { current: ReturnType<typeof world>["record"] | null } = { current: null };
    const simGraph = {
      open: () => (open ? "already" as const : (presses.push("open"), (open = true), "pressed" as const)),
      close: () => (!open ? "already" as const : (presses.push("close"), (open = false), "pressed" as const)),
      spec: () => null,
      highlight: () => true,
    };
    const w = world({
      context: {
        simGraph,
        pendEcho: (name: string, ttlMs: number) => record.current!.pendEcho(name, ttlMs),
      },
    });
    record.current = w.record;
    const out = w.dispatcher.dispatch({ source: "rules", action: { type: "openGraph" } }).outcome();
    expect(out).toMatchObject({ ok: true });
    const dispatched = w.ofKind("action-dispatched").at(-1)!;
    // The simulation logs the press as it logs a student's click; it arrives after.
    w.emit("ChartTabShown");
    expect(w.ofKind("student-event").at(-1)).toMatchObject({ name: "ChartTabShown", actor: "hazbot", causeSeq: dispatched.seq });
    // Already open: accepted, nothing pressed, no echo expected — a later
    // student click on the tab is the student's.
    expect(w.dispatcher.dispatch({ source: "rules", action: { type: "openGraph" } }).outcome()).toMatchObject({ ok: true });
    expect(presses).toEqual(["open"]);
    w.emit("ChartTabHidden");
    w.emit("ChartTabShown");
    expect(w.ofKind("student-event").slice(-2).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([
      ["ChartTabHidden", "student", null],
      ["ChartTabShown", "student", null],
    ]);
    // closeGraph: the hidden echo is Hazbot's.
    open = true;
    w.dispatcher.dispatch({ source: "rules", action: { type: "closeGraph" } });
    const closed = w.ofKind("action-dispatched").at(-1)!;
    w.emit("ChartTabHidden");
    expect(w.ofKind("student-event").at(-1)).toMatchObject({ name: "ChartTabHidden", actor: "hazbot", causeSeq: closed.seq });
    expect(presses).toEqual(["open", "close"]);
  });

  // Unit E11 (plan amendment 58): the range control, through the gate.
  it("setGraphRange presses the range control once; its echo is Hazbot's, a student's own press is the student's", () => {
    const presses: string[] = [];
    let range: "all" | "recent" = "recent";
    const record: { current: ReturnType<typeof world>["record"] | null } = { current: null };
    const simGraph = {
      open: () => "already" as const,
      close: () => "already" as const,
      spec: () => null,
      highlight: () => true,
      setRange: (want: "all" | "recent") => (range === want ? "already" as const : (presses.push(want), (range = want), "pressed" as const)),
    };
    const w = world({
      context: {
        simGraph,
        pendEcho: (name: string, ttlMs: number) => record.current!.pendEcho(name, ttlMs),
      },
    });
    record.current = w.record;
    expect(w.dispatcher.dispatch({ source: "rules", action: { type: "setGraphRange", range: "all" } }).outcome()).toMatchObject({ ok: true });
    const dispatched = w.ofKind("action-dispatched").at(-1)!;
    w.emit("GraphDataRangeToggled", { showAll: true });
    expect(w.ofKind("student-event").at(-1)).toMatchObject({ name: "GraphDataRangeToggled", actor: "hazbot", causeSeq: dispatched.seq });
    // Already all: accepted, nothing pressed; the student's own press is theirs.
    expect(w.dispatcher.dispatch({ source: "rules", action: { type: "setGraphRange", range: "all" } }).outcome()).toMatchObject({ ok: true });
    expect(presses).toEqual(["all"]);
    w.emit("GraphDataRangeToggled", { showAll: false });
    expect(w.ofKind("student-event").at(-1)).toMatchObject({ name: "GraphDataRangeToggled", actor: "student", causeSeq: null });
  });

  // The attribution-race fix (docs/completion/E11.md, "Attribution race"). In
  // the browser the echo cannot arrive inside the press (it comes by
  // postMessage), but attribution must not depend on that: here the
  // simulation's event is delivered synchronously INSIDE the press, before
  // the dispatcher has written action-dispatched or called recorded(seq).
  it("an echo delivered inside the press, before recorded(seq), is still Hazbot's with the dispatch's seq", () => {
    let open = false;
    let range: "all" | "recent" = "recent";
    const ref: { w: ReturnType<typeof world> | null } = { w: null };
    const simGraph = {
      open: () => (open ? "already" as const : ((open = true), ref.w!.emit("ChartTabShown"), "pressed" as const)),
      close: () => (!open ? "already" as const : ((open = false), ref.w!.emit("ChartTabHidden"), "pressed" as const)),
      spec: () => null,
      highlight: () => true,
      setRange: (want: "all" | "recent") =>
        range === want ? "already" as const : ((range = want), ref.w!.emit("GraphDataRangeToggled", { showAll: want === "all" }), "pressed" as const),
    };
    const w = world({ context: { simGraph, pendEcho: (name: string, ttlMs: number) => ref.w!.record.pendEcho(name, ttlMs) } });
    ref.w = w;
    expect(w.dispatcher.dispatch({ source: "rules", action: { type: "openGraph" } }).outcome()).toMatchObject({ ok: true });
    expect(w.dispatcher.dispatch({ source: "rules", action: { type: "setGraphRange", range: "all" } }).outcome()).toMatchObject({ ok: true });
    const kinds = w.entries().filter((e) => e.kind === "action-dispatched" || e.kind === "student-event");
    expect(kinds.map((e) => (e.kind === "student-event" ? [e.seq, e.name, e.actor, e.causeSeq] : [e.seq, e.kind]))).toEqual([
      [kinds[0]!.seq, "action-dispatched"],
      [kinds[0]!.seq + 1, "ChartTabShown", "hazbot", kinds[0]!.seq],
      [kinds[2]!.seq, "action-dispatched"],
      [kinds[2]!.seq + 1, "GraphDataRangeToggled", "hazbot", kinds[2]!.seq],
    ]);
    // Nothing is left pending: the student's own presses are the student's.
    w.emit("GraphDataRangeToggled", { showAll: false });
    w.emit("ChartTabHidden");
    expect(w.ofKind("student-event").slice(-2).map((e) => [e.name, e.actor, e.causeSeq])).toEqual([
      ["GraphDataRangeToggled", "student", null],
      ["ChartTabHidden", "student", null],
    ]);
  });

  it("a pointAt dispatched after setGraphRange waits for the graph to redraw (setGraphRange is queued)", async () => {
    let redrawn!: () => void;
    const pointed: string[] = [];
    let drawnTo = "recent";
    const simGraph = {
      open: () => "already" as const,
      close: () => "already" as const,
      spec: () => null,
      highlight: () => true,
      setRange: () => "pressed" as const,
      rangeSettled: () => new Promise<void>((resolve) => (redrawn = () => ((drawnTo = "all"), resolve()))),
    };
    const character = {
      moveTo: async () => {}, stepTo: async () => {}, lookAt: async () => {}, play: async () => {}, goHome: async () => {}, say: async () => {},
      pointAt: async () => void pointed.push(drawnTo),
    };
    const w = world({ context: { simGraph, character, resolveTarget: () => ({ x: 1, y: 2 }) } });
    const ranged = w.dispatcher.dispatch({ source: "rules", action: { type: "setGraphRange", range: "all" } });
    const point = w.dispatcher.dispatch({ source: "rules", action: { type: "pointAt", target: { kind: "graph", series: "zone1", stretch: "steepest" } } });
    expect(await ranged.accepted).toMatchObject({ ok: true });
    await flush();
    expect(pointed, "nothing points before the redraw has settled").toEqual([]);
    expect(w.dispatcher.queued()).toBe(1);
    redrawn();
    await point.completed;
    expect(pointed, "the point is resolved on the redrawn graph").toEqual(["all"]);
  });

  it("the new actions go through permission: each is denied when its tier is off, and only then", () => {
    const tiers = { openGraph: "view", closeGraph: "view", setGraphRange: "view", highlightGraph: "annotate", clearGraphHighlight: "annotate", stepTo: "indicate" } as const;
    const actions = {
      openGraph: { type: "openGraph" },
      setGraphRange: { type: "setGraphRange", range: "all" },
      closeGraph: { type: "closeGraph" },
      highlightGraph: { type: "highlightGraph", series: "zone2", stretch: "steepest" },
      clearGraphHighlight: { type: "clearGraphHighlight" },
      stepTo: { type: "stepTo", target: { kind: "graph", series: "zone1", stretch: "steepest" } },
    } as const;
    for (const type of Object.keys(tiers) as (keyof typeof tiers)[]) {
      const { realised, table } = countingTable();
      const off: Permissions = { ...DEFAULT_PERMISSIONS, rules: { ...DEFAULT_PERMISSIONS.rules, [tiers[type]]: false } };
      const denied = world({ realisers: table, permissions: off });
      expect(denied.dispatcher.dispatch({ source: "rules", action: actions[type] }).outcome(), type).toMatchObject({
        ok: false, code: "not-permitted", reason: expect.stringContaining(tiers[type]),
      });
      expect(realised).toEqual([]);
      const allowed = world({ realisers: table });
      expect(allowed.dispatcher.dispatch({ source: "rules", action: actions[type] }).outcome(), type).toMatchObject({ ok: true });
      expect(realised).toEqual([type]);
      expect(allowed.ofKind("action-dispatched").map((e) => e.action)).toEqual([actions[type]]);
    }
  });

  it("a graph target is located like any other: refused while it cannot be resolved, realised once it can", async () => {
    const graph = { kind: "graph", series: "zone1", stretch: "steepest" } as const;
    const w = world();
    // The test world resolves anchors and surface places only, as the real
    // surface does until Unit E1 (features/actions.ts returns null for a graph).
    const unresolved = world({
      context: { character: { moveTo: () => {}, stepTo: () => {}, lookAt: () => {}, pointAt: () => {}, play: () => {}, goHome: () => {}, say: () => {} }, resolveTarget: () => null },
    });
    expect(unresolved.dispatcher.dispatch(script({ type: "pointAt", target: graph })).outcome()).toMatchObject({
      ok: false, code: "refused", reason: "graph zone1 (steepest) does not currently exist",
    });
    w.dispatcher.dispatch(script({ type: "lookAt", target: graph }));
    w.dispatcher.dispatch(script({ type: "pointAt", target: graph }));
    await w.finishOne();
    expect(w.calls).toEqual(["lookAt 10,20", "pointAt 10,20"]);
    expect(w.ofKind("action-dispatched").map((e) => e.action)).toEqual([
      { type: "lookAt", target: graph },
      { type: "pointAt", target: graph },
    ]);
  });

  it("an extra anchor may be looked at and pulsed through the gate", async () => {
    const w = world();
    w.dispatcher.dispatch(script({ type: "pulse", anchor: "right-panel-tab" }));
    w.dispatcher.dispatch(script({ type: "lookAt", target: { kind: "anchor", id: "right-panel-tab" } }));
    expect(w.calls).toEqual(["pulse right-panel-tab", "lookAt 10,20"]);
    expect(w.ofKind("action-rejected")).toEqual([]);
  });

  it("stepTo waits its turn in the character queue", async () => {
    const realised: string[] = [];
    const w = world({ realisers: { stepTo: (action) => (realised.push(action.type), { ok: true }) } });
    w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const step = w.dispatcher.dispatch(script({ type: "stepTo", target: startAnchor }));
    expect(w.dispatcher.queued()).toBe(1);
    expect(step.outcome()).toBeNull();
    expect(realised).toEqual([]);
    await w.finishOne();
    expect(realised).toEqual(["stepTo"]);
    expect(step.outcome()).toMatchObject({ ok: true });
  });

  it("operate refuses even when a lesson's permissions switch the tier on", () => {
    const permissions: Permissions = { ...DEFAULT_PERMISSIONS, script: { ...DEFAULT_PERMISSIONS.script, operate: true } };
    const w = world({ permissions });
    expect(w.dispatcher.dispatch(script({ type: "operate", anchor: "start-button" })).outcome()).toMatchObject({
      ok: false, code: "refused",
    });
  });
});

describe("dispose", () => {
  it("cancels holds, expires what is queued, and refuses what comes after", async () => {
    const w = world();
    w.dispatcher.dispatch(script(startHold));
    w.dispatcher.dispatch(script({ type: "moveTo", target: startAnchor }));
    const queued = w.dispatcher.dispatch(script({ type: "goHome" }));
    w.dispatcher.dispose();
    expect(w.shield.state().counts).toEqual({});
    expect(queued.outcome()).toMatchObject({ ok: false, code: "expired" });
    expect(w.dispatcher.dispatch(script({ type: "goHome" })).outcome()).toMatchObject({ ok: false, code: "refused" });
    w.emit("ZoneUpdated", {});
    w.emit("SimulationStarted", {});
    expect(w.ofKind("hold-released")).toEqual([]);
    await w.finishOne();
    expect(w.calls).toEqual(["moveTo 10,20"]);
  });
});

// ---- Plan 008, unit A1: the family's actions before the page has a family ----------

describe("family actions (plan 008, unit A1)", () => {
  const signs = [{ sibling: "chick", idea: "ST-W-001", text: "Fire climbs." }];
  const signWords = [
    { type: "showSigns", presenter: "sibling", signs, layout: "plain" },
    { type: "changeSign", presenter: "sibling", sibling: "chick", idea: "idea-1", text: "Wind." },
    { type: "familyDeliberate", presenter: "sibling", signs },
  ];
  const indicate = [
    { type: "familyEnter", siblings: ["chick"] },
    { type: "familyLeave", siblings: ["chick", "rabbit"] },
    { type: "lowerSigns", siblings: ["rabbit"] },
    { type: "raiseSign", sibling: "chick", style: "raise" },
    { type: "siblingReact", sibling: "chick", emote: "celebrate" },
    { type: "siblingLookAt", sibling: "chick", target: startAnchor },
    { type: "siblingPointAt", sibling: "crocodile", target: { kind: "surface", id: "sim" } },
  ];

  it("a model's sign-word action is not permitted (edit tier; plan 008, amendment 2, 1A)", () => {
    const w = world();
    for (const action of signWords) {
      const out = w.dispatcher.dispatch({ source: "model", action }).outcome();
      expect(out, action.type).toMatchObject({
        ok: false,
        code: "not-permitted",
        reason: `${action.type} is in the edit tier, which is off for the model source`,
      });
    }
    expect(w.calls).toEqual([]);
  });

  it("a model's indicate-tier family action passes the permission check, then is refused: this page has no family", () => {
    const w = world();
    for (const action of indicate) {
      expect(w.dispatcher.dispatch({ source: "model", action }).outcome(), action.type)
        .toMatchObject({ ok: false, code: "refused", reason: "this page has no family" });
    }
    expect(w.ofKind("action-rejected").map((e) => e.code)).toEqual(indicate.map(() => "refused"));
    expect(w.calls).toEqual([]);
  });

  it("scripts and rules may use every family action; without a family each is refused", () => {
    const w = world();
    for (const source of ["script", "rules"] as const) {
      for (const action of [...signWords, ...indicate]) {
        expect(w.dispatcher.dispatch({ source, action }).outcome(), `${source} ${action.type}`)
          .toMatchObject({ ok: false, code: "refused", reason: "this page has no family" });
      }
    }
  });

  it("no family action is a character action (it gets its own queue in A2)", () => {
    for (const action of [...signWords, ...indicate]) expect(isCharacterAction(action as never), action.type).toBe(false);
  });
});

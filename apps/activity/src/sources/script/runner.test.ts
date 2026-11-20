import { describe, expect, it } from "vitest";
import type { Action, StreamEvent } from "@hazbot/contracts";
import { createRecord } from "../../evidence/record";
import { createMemoryStore } from "../../evidence/store";
import { createDispatcher } from "../../actions/dispatcher";
import { parseScript } from "./language";
import type { Script } from "./language";
import { runScript } from "./runner";
import type { ScriptRequest } from "./runner";

const flush = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};

const parse = (text: string): Script => {
  const r = parseScript(text);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.script;
};

// A deterministic world: a stream, manual timers, and a dispatcher whose every
// action stays in progress until the test completes it.
function fakeWorld() {
  const listeners = new Set<(e: StreamEvent) => void>();
  const stream = {
    subscribe(l: (e: StreamEvent) => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
  const emit = (name: string, data?: unknown) => {
    for (const l of [...listeners]) l({ name, data, at: 0 });
  };
  const pending: { fn: () => void; ms: number; live: boolean }[] = [];
  const timers = {
    set(fn: () => void, ms: number) {
      const t = { fn, ms, live: true };
      pending.push(t);
      return t;
    },
    clear(h: unknown) {
      (h as { live: boolean }).live = false;
    },
  };
  const fire = (i = 0) => {
    const live = pending.filter((p) => p.live);
    live[i]!.live = false;
    live[i]!.fn();
  };
  const dispatched: ScriptRequest[] = [];
  const finishers: (() => void)[] = [];
  const cancelled: string[] = [];
  const dispatch = (request: ScriptRequest) => {
    dispatched.push(request);
    let finish!: () => void;
    const completed = new Promise<void>((r) => { finish = r; });
    finishers.push(finish);
    return { accepted: Promise.resolve(), completed };
  };
  const types = () => dispatched.map((d) => d.action.type);
  const complete = async () => {
    finishers.shift()!();
    await flush();
  };
  return {
    emit, timers, fire, dispatch, stream, dispatched, types, complete, cancelled,
    listeners: () => listeners.size,
    liveTimers: () => pending.filter((p) => p.live).length,
    options: (extra = {}) => ({
      dispatch, stream, timers, cancelOwner: (o: string) => void cancelled.push(o), ...extra,
    }),
  };
}

describe("runScript: order", () => {
  it("three lines yield three actions, dispatched in order, each after the previous completed", async () => {
    const w = fakeWorld();
    const run = runScript(parse("moveTo region:burned\nlookAt region:burned\npointAt region:burned\n"), w.options());
    await flush();
    expect(w.types()).toEqual(["moveTo"]);
    await w.complete();
    expect(w.types()).toEqual(["moveTo", "lookAt"]);
    await w.complete();
    expect(w.types()).toEqual(["moveTo", "lookAt", "pointAt"]);
    expect(w.dispatched.every((d) => d.source === "script" && d.owner === run.owner)).toBe(true);
    await w.complete();
    expect(await run.done).toEqual({ completed: true, cancelled: false, steps: 3 });
  });

  it("a rejected action does not stop the script", async () => {
    const w = fakeWorld();
    const run = runScript(parse("goHome\ngoHome\n"), {
      ...w.options(),
      dispatch: (req: ScriptRequest) => {
        w.dispatched.push(req);
        return { accepted: Promise.resolve(), completed: Promise.resolve({ ok: false, code: "refused" }) };
      },
    });
    expect(await run.done).toEqual({ completed: true, cancelled: false, steps: 2 });
    expect(w.dispatched).toHaveLength(2);
  });

  it("a dispatcher that throws or rejects does not stop the script", async () => {
    const w = fakeWorld();
    let n = 0;
    const run = runScript(parse("goHome\ngoHome\ngoHome\n"), {
      ...w.options(),
      dispatch: (): never | { accepted: Promise<void>; completed: Promise<void> } => {
        n++;
        if (n === 1) throw new Error("boom");
        return { accepted: Promise.resolve(), completed: Promise.reject(new Error("no")) };
      },
    });
    expect(await run.done).toMatchObject({ completed: true, steps: 3 });
    expect(n).toBe(3);
  });
});

describe("runScript: wait for and wait", () => {
  it("wait for sim.runEnded suspends until the event; nothing later is dispatched before it", async () => {
    const w = fakeWorld();
    const run = runScript(parse("wait for sim.runEnded\ngoHome\n"), w.options());
    await flush();
    expect(w.types()).toEqual([]);
    w.emit("SimulationStarted"); // not the predicate
    w.emit("SimulationEnded", { reason: "SimulationRestarted" }); // a thrown-away run is not an ended run
    await flush();
    expect(w.types()).toEqual([]);
    w.emit("SimulationEnded", { reason: "ByItself" });
    await flush();
    expect(w.types()).toEqual(["goHome"]);
    expect(w.listeners()).toBe(0);
    await w.complete();
    expect((await run.done).completed).toBe(true);
  });

  it("a plain wait is a timer, and cancel clears it", async () => {
    const w = fakeWorld();
    const run = runScript(parse("wait 3s\ngoHome\n"), w.options());
    await flush();
    expect(w.liveTimers()).toBe(1);
    expect(w.types()).toEqual([]);
    w.fire();
    await flush();
    expect(w.types()).toEqual(["goHome"]);

    const w2 = fakeWorld();
    const run2 = runScript(parse("wait 3s\ngoHome\n"), w2.options());
    await flush();
    run2.cancel();
    expect(w2.liveTimers()).toBe(0);
    expect(await run2.done).toEqual({ completed: false, cancelled: true, steps: 0 });
    void run;
  });
});

describe("runScript: on handlers", () => {
  it("fires its block on each match and stops after cancel", async () => {
    const w = fakeWorld();
    const run = runScript(parse("on sim.runStarted\n  pulse start-button\n  goHome\nwait for sim.sparkPlaced\n"), w.options());
    await flush();
    w.emit("SimulationStarted");
    await flush();
    expect(w.types()).toEqual(["pulse"]);
    await w.complete();
    expect(w.types()).toEqual(["pulse", "goHome"]);
    await w.complete();
    // A second match fires again.
    w.emit("SimulationStarted");
    await flush();
    expect(w.types()).toEqual(["pulse", "goHome", "pulse"]);
    await w.complete();
    await w.complete();
    expect(w.types()).toEqual(["pulse", "goHome", "pulse", "goHome"]);

    run.cancel();
    expect(w.listeners()).toBe(0);
    w.emit("SimulationStarted");
    await flush();
    expect(w.types()).toEqual(["pulse", "goHome", "pulse", "goHome"]);
    expect(await run.done).toMatchObject({ cancelled: true });
    expect(w.cancelled).toEqual([run.owner]);
  });

  it("cancel abandons a block in flight", async () => {
    const w = fakeWorld();
    const run = runScript(parse("on sim.runStarted\n  pulse start-button\n  goHome\nwait for sim.sparkPlaced\n"), w.options());
    await flush();
    w.emit("SimulationStarted");
    await flush();
    run.cancel();
    await w.complete();
    expect(w.types()).toEqual(["pulse"]);
  });

  it("handlers are disarmed when the top-level steps finish", async () => {
    const w = fakeWorld();
    const run = runScript(parse("on sim.runStarted\n  goHome\ngoHome\n"), w.options());
    await flush();
    await w.complete();
    expect((await run.done).completed).toBe(true);
    expect(w.listeners()).toBe(0);
    w.emit("SimulationStarted");
    await flush();
    expect(w.types()).toEqual(["goHome"]);
  });

  it("a script of only handlers stays armed until cancelled", async () => {
    const w = fakeWorld();
    const run = runScript(parse("on sim.runStarted\n  goHome\n"), w.options());
    let settled = false;
    void run.done.then(() => { settled = true; });
    await flush();
    expect(settled).toBe(false);
    run.cancel();
    expect(await run.done).toMatchObject({ cancelled: true });
  });
});

describe("runScript: cancel with the real dispatcher", () => {
  function realWorld() {
    let t = 1_000_000;
    const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "test" });
    const listeners = new Set<(e: StreamEvent) => void>();
    const stream = {
      subscribe(l: (e: StreamEvent) => void) {
        listeners.add(l);
        return () => void listeners.delete(l);
      },
    };
    const emit = (name: string, data?: unknown) => {
      const e: StreamEvent = { name, data, at: t };
      record.appendStreamEvent(e);
      for (const l of [...listeners]) l(e);
    };
    const timers = { set: () => ({}), clear: () => undefined };
    const dispatcher = createDispatcher({ record, stream, context: {}, now: () => t, timers });
    return { dispatcher, record, stream, emit, timers };
  }

  const holdThenWait =
    'hold activity start-button "Change the setup, then run again." sim.setupChangedThenRun 60s\nwait for sim.runEnded\ngoHome\n';

  it("a script cancelled mid-wait leaves no hold", async () => {
    const w = realWorld();
    const run = runScript(parse(holdThenWait), {
      dispatch: (r) => w.dispatcher.dispatch(r),
      stream: w.stream,
      cancelOwner: (o) => w.dispatcher.cancelOwner(o),
      timers: w.timers,
    });
    await flush();
    // The hold is standing and the script is waiting behind it.
    expect(w.dispatcher.holds.active()).toHaveLength(1);
    expect(w.dispatcher.shield.isBlocked("start-button")).toBe(true);
    const before = w.record.entries().filter((e) => e.kind === "action-dispatched");
    expect(before).toHaveLength(1);

    run.cancel();
    await flush();
    expect(w.dispatcher.holds.active()).toEqual([]);
    expect(w.dispatcher.shield.isBlocked("start-button")).toBe(false);
    expect(w.dispatcher.shield.state().counts).toEqual({});
    expect(await run.done).toEqual({ completed: false, cancelled: true, steps: 1 });

    // The cancelled script does nothing further.
    w.emit("SimulationEnded", { reason: "ByItself" });
    await flush();
    expect(w.record.entries().filter((e) => e.kind === "action-dispatched")).toHaveLength(1);
  });

  it("the same script left to finish leaves its hold standing until released", async () => {
    const w = realWorld();
    const run = runScript(parse('hold activity start-button "Try it." sim.runEnded 60s\nwait 1s\n'), {
      dispatch: (r) => w.dispatcher.dispatch(r),
      stream: w.stream,
      cancelOwner: (o) => w.dispatcher.cancelOwner(o),
      timers: { set: (fn: () => void) => (fn(), {}), clear: () => undefined },
    });
    expect(await run.done).toMatchObject({ completed: true });
    expect(w.dispatcher.holds.active()).toHaveLength(1);
    run.cancel(); // cancel() after the end still releases the run's holds
    expect(w.dispatcher.holds.active()).toEqual([]);
  });
});

describe("a rejection is recorded, not fatal (real dispatcher)", () => {
  it("an unreachable region is rejected and the script goes on", async () => {
    let t = 5;
    const record = createRecord({ store: createMemoryStore(), now: () => t, sessionId: "x" });
    const stream = { subscribe: () => () => undefined };
    const dispatcher = createDispatcher({
      record,
      stream,
      context: { character: { goHome: async () => undefined } as never },
      now: () => t,
      timers: { set: () => ({}), clear: () => undefined },
    });
    const run = runScript(parse("moveTo region:burned\ngoHome\n"), {
      dispatch: (r) => dispatcher.dispatch(r),
      stream,
      cancelOwner: (o) => dispatcher.cancelOwner(o),
    });
    expect(await run.done).toMatchObject({ completed: true, steps: 2 });
    const kinds = record.entries().map((e) => e.kind);
    expect(kinds.filter((k) => k === "action-rejected").length + kinds.filter((k) => k === "action-dispatched").length).toBe(2);
    void (null as unknown as Action);
    void t;
  });
});

describe("parse failure runs nothing", () => {
  it("an unknown verb fails at parse with its line; no script is returned; dispatch is never called", () => {
    const text = "moveTo region:burned\nlookAt region:burned\nteleport region:burned\ngoHome\n";
    const r = parseScript(text);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]!.line).toBe(3);
    expect(r.errors[0]!.message).toContain("teleport");
    expect("script" in r).toBe(false);

    // The only way to a run is a Script, and there is none; show that a caller
    // who honours the result never reaches dispatch.
    const w = fakeWorld();
    if (r.ok) runScript((r as { script: Script }).script, w.options());
    expect(w.dispatched).toHaveLength(0);
  });
});

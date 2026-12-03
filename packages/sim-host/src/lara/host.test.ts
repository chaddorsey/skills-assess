// @vitest-environment jsdom
// jsdom only because iframe-phone touches `window` when imported; the host
// tests use a fake endpoint and never a browser. The last block exercises the
// real iframe-phone endpoint against messages dispatched on jsdom's window.
import { afterEach, describe, expect, it } from "vitest";
import type { StreamEvent } from "@hazbot/contracts";
import { createLaraHost, iframePhoneEndpoint, UNPARSED, type EndpointHandlers, type LaraEndpoint } from "./host";

// A fake phone: records what the host posts and lets the test play the
// simulation's side through the handlers the host registered.
function fakePhone() {
  const posted: { type: string; content: any }[] = [];
  let handlers: EndpointHandlers | null = null;
  let disposed = false;
  const factory = (_iframe: HTMLIFrameElement, h: EndpointHandlers): LaraEndpoint => {
    handlers = h;
    return {
      post: (type, content) => posted.push({ type, content }),
      dispose: () => {
        disposed = true;
      },
    };
  };
  const sim = {
    hello: () => handlers!.onHello(),
    send: (type: string, content?: unknown) => handlers!.onMessage(type, content),
    log: (action: string, data?: unknown) => handlers!.onMessage("log", { action, data }),
    // The simulation says hello twice on every load (docs/spikes/2026-walking-skeleton.md).
    load: () => {
      handlers!.onHello();
      handlers!.onHello();
    },
  };
  return { factory, posted, sim, isDisposed: () => disposed };
}

const iframe = {} as HTMLIFrameElement; // never touched by the fake endpoint

function setup() {
  let clock = 1000;
  const phone = fakePhone();
  const host = createLaraHost({ iframe, now: () => clock, endpointFactory: phone.factory });
  return { host, ...phone, tick: (ms: number) => (clock += ms) };
}

const inits = (posted: { type: string; content: any }[]) => posted.filter((p) => p.type === "initInteractive");

describe("LARA host", () => {
  it("sends initInteractive with mode 'runtime' on every hello, including after a reload", () => {
    const { posted, sim } = setup();
    sim.load();
    expect(inits(posted)).toHaveLength(2);
    sim.load(); // the iframe reloaded
    expect(inits(posted)).toHaveLength(4);
    expect(posted.map((p) => p.type)).toEqual(["initInteractive", "initInteractive", "initInteractive", "initInteractive"]);
    for (const p of inits(posted)) {
      expect(p.content.mode).toBe("runtime");
      expect(p.content.version).toBe(1);
    }
  });

  it("delivers {action,data} log messages to the stream in order as {name,data,at}", () => {
    const { host, sim, tick } = setup();
    const seen: StreamEvent[] = [];
    host.subscribe((e) => seen.push(e));
    sim.load();
    sim.log("SparkButtonClicked", {});
    tick(5);
    sim.log("SparkPlaced", { x: 60, y: 40 });
    tick(7);
    sim.log("SimulationStarted", { wind: 2 });
    const expected = [
      { name: "SparkButtonClicked", data: {}, at: 1000 },
      { name: "SparkPlaced", data: { x: 60, y: 40 }, at: 1005 },
      { name: "SimulationStarted", data: { wind: 2 }, at: 1012 },
    ];
    expect(host.events()).toEqual(expected);
    expect(seen).toEqual(expected);
  });

  it("stops delivering to a listener after it unsubscribes, and survives a listener that throws", () => {
    const { host, sim } = setup();
    const a: string[] = [];
    const b: string[] = [];
    host.subscribe(() => {
      throw new Error("boom");
    });
    const offA = host.subscribe((e) => a.push(e.name));
    host.subscribe((e) => b.push(e.name));
    const original = console.error;
    console.error = () => undefined;
    try {
      sim.log("One");
      offA();
      sim.log("Two");
    } finally {
      console.error = original;
    }
    expect(a).toEqual(["One"]);
    expect(b).toEqual(["One", "Two"]);
    expect(host.events().map((e) => e.name)).toEqual(["One", "Two"]);
  });

  it("never stores the signals 'nochange' and 'touch' as state", () => {
    const { host, sim } = setup();
    sim.load();
    expect(host.state()).toBeNull();
    sim.send("interactiveState", "nochange");
    sim.send("interactiveState", "touch");
    expect(host.state()).toBeNull();
    const saved = { version: 1, endReason: "burnedOut" };
    sim.send("interactiveState", saved);
    sim.send("interactiveState", "nochange");
    sim.send("interactiveState", "touch");
    expect(host.state()).toEqual(saved);
    // Both signals are still recorded as messages.
    const states = host.messages().filter((m) => m.type === "interactiveState");
    expect(states.map((m) => m.content)).toEqual(["nochange", "touch", saved, "nochange", "touch"]);
  });

  it("returns state sent before a reload in the next initInteractive", () => {
    const { posted, sim } = setup();
    sim.load();
    expect(inits(posted).every((p) => p.content.interactiveState === null)).toBe(true);
    const saved = { version: 1, run: { sparks: [[60, 40]] } };
    sim.send("interactiveState", saved);
    sim.send("interactiveState", "touch");
    sim.load(); // reload
    const after = inits(posted).slice(2);
    expect(after).toHaveLength(2);
    for (const p of after) expect(p.content.interactiveState).toEqual(saved);
  });

  it("records an unknown message type and otherwise ignores it", () => {
    const { host, posted, sim } = setup();
    sim.load();
    sim.log("Before");
    expect(() => sim.send("definitelyNotLara", { x: 1 })).not.toThrow();
    expect(() => sim.send("anotherUnknown")).not.toThrow();
    sim.log("After");
    const unknown = host.messages().filter((m) => !m.known);
    expect(unknown).toEqual([
      { direction: "in", type: "definitelyNotLara", content: { x: 1 }, at: 1000, known: false },
      { direction: "in", type: "anotherUnknown", content: undefined, at: 1000, known: false },
    ]);
    // Ignored: no event, no state, no reply.
    expect(host.events().map((e) => e.name)).toEqual(["Before", "After"]);
    expect(host.state()).toBeNull();
    expect(posted.map((p) => p.type)).toEqual(["initInteractive", "initInteractive"]);
  });

  it("accepts and records supportedFeatures, unlockQuestions and height as known messages", () => {
    const { host, posted, sim } = setup();
    sim.load();
    sim.send("supportedFeatures", { apiVersion: 1, features: { questionGating: true } });
    sim.send("unlockQuestions", { restored: true });
    sim.send("height", 600);
    const rec = host.messages().filter((m) => m.direction === "in" && m.type !== "hello");
    expect(rec.map((m) => [m.type, m.known])).toEqual([
      ["supportedFeatures", true],
      ["unlockQuestions", true],
      ["height", true],
    ]);
    expect(host.events()).toEqual([]);
    expect(host.state()).toBeNull();
    expect(posted).toHaveLength(2);
  });

  it("records hellos and the replies in order, and stops after dispose", () => {
    const { host, sim, isDisposed } = setup();
    sim.hello();
    sim.log("A");
    expect(host.messages().map((m) => `${m.direction}:${m.type}`)).toEqual(["in:hello", "out:initInteractive", "in:log"]);
    host.dispose();
    expect(isDisposed()).toBe(true);
    sim.log("B");
    sim.hello();
    expect(host.events().map((e) => e.name)).toEqual(["A"]);
    expect(host.messages()).toHaveLength(3);
  });

  it("returns copies, so callers cannot rewrite the record", () => {
    const { host, sim } = setup();
    sim.log("A");
    (host.events() as StreamEvent[]).length = 0;
    expect(host.events()).toHaveLength(1);
  });
});

// The real endpoint: it must answer iframe-phone's hello, and surface every
// message type — including ones iframe-phone itself would drop — while
// ignoring messages from any other window or origin.

const ORIGIN = "http://localhost:5173";

function frame() {
  const iframe = document.createElement("iframe");
  // jsdom does not load it; only `src` (for the origin) and contentWindow are used.
  iframe.src = `${ORIGIN}/sim/index.html`;
  document.body.appendChild(iframe);
  const posted: unknown[] = [];
  // Capture what iframe-phone posts to the simulation's window.
  // iframe-phone posts a JSON string where structured clone is unavailable (jsdom).
  (iframe.contentWindow as any).postMessage = (message: unknown) =>
    posted.push(typeof message === "string" ? JSON.parse(message) : message);
  return { iframe, posted };
}

const fromSim = (iframe: HTMLIFrameElement, data: unknown, origin = ORIGIN, source: Window | null = iframe.contentWindow) =>
  window.dispatchEvent(new MessageEvent("message", { data, origin, source }));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("iframePhoneEndpoint", () => {
  it("answers hello, replies with initInteractive, and surfaces known and unknown types", () => {
    const { iframe, posted } = frame();
    const host = createLaraHost({ iframe, endpointFactory: iframePhoneEndpoint });
    const warn = console.warn;
    console.warn = () => undefined; // iframe-phone warns about the unknown type
    try {
      fromSim(iframe, { type: "hello" });
      fromSim(iframe, { type: "log", content: { action: "SparkButtonClicked", data: {} } });
      fromSim(iframe, JSON.stringify({ type: "interactiveState", content: { a: 1 } }));
      fromSim(iframe, { type: "brandNewType", content: 7 });
      fromSim(iframe, "not json");
      // Wrong origin, and wrong source window: both ignored.
      fromSim(iframe, { type: "log", content: { action: "Spoofed" } }, "http://localhost:9999");
      fromSim(iframe, { type: "log", content: { action: "Spoofed" } }, ORIGIN, window);
    } finally {
      console.warn = warn;
    }
    expect(posted.map((m: any) => m.type)).toEqual(["hello", "initInteractive"]);
    expect((posted[1] as any).content.mode).toBe("runtime");
    expect(host.events().map((e) => e.name)).toEqual(["SparkButtonClicked"]);
    expect(host.state()).toEqual({ a: 1 });
    expect(host.messages().filter((m) => m.direction === "in").map((m) => [m.type, m.known])).toEqual([
      ["hello", true],
      ["log", true],
      ["interactiveState", true],
      ["brandNewType", false],
      [UNPARSED, false],
    ]);
    host.dispose();
    fromSim(iframe, { type: "log", content: { action: "AfterDispose" } });
    expect(host.events()).toHaveLength(1);
  });
});

// Plan 005, unit V1 (K8; assessment A9): each stored state is reported with
// the count of end events before it and that count at the latest hello, so the
// page can pair it with the run whose end preceded it, and never pair the
// first state of a NEW document (after the simulation's Reload or a page
// change) with the previous document's run.
describe("state reports with the end count (plan 005, V1)", () => {
  it("reports a state with the end events before it; a state after the second end counts two", () => {
    const { host, sim, tick } = setup();
    const seen: unknown[] = [];
    host.subscribeState((r) => seen.push(r));
    sim.load();
    expect(host.stateReport()).toBeNull();
    sim.log("SimulationStarted", {});
    sim.log("SimulationEnded", { reason: "ByItself" });
    tick(3);
    sim.send("interactiveState", { run: 1 });
    sim.log("SimulationRestarted", {});
    sim.log("SimulationStarted", {});
    sim.log("SimulationEnded", { reason: "ByItself" });
    sim.send("interactiveState", { run: 2 });
    expect(seen).toEqual([
      { state: { run: 1 }, at: 1003, ends: 1, endsAtHello: 0 },
      { state: { run: 2 }, at: 1003, ends: 2, endsAtHello: 0 },
    ]);
    expect(host.stateReport()).toEqual(seen[1]);
    expect(host.state()).toEqual({ run: 2 });
  });

  it("marks the document at each hello: a state from a new document that has logged no end has ends === endsAtHello", () => {
    const { host, sim } = setup();
    sim.load();
    sim.log("SimulationStarted", {});
    sim.log("SimulationEnded", { reason: "ByItself" });
    sim.send("interactiveState", { run: 1 });
    expect(host.stateReport()).toMatchObject({ ends: 1, endsAtHello: 0 });
    // A page change (same iframe, new src) or the simulation's own Reload: a new document says hello.
    sim.hello();
    sim.send("interactiveState", { questionsUnlocked: true });
    expect(host.stateReport()).toMatchObject({ ends: 1, endsAtHello: 1 });
    sim.log("SimulationStarted", {});
    sim.log("SimulationEnded", { reason: "ByItself" });
    sim.send("interactiveState", { run: 2 });
    expect(host.stateReport()).toMatchObject({ ends: 2, endsAtHello: 1 });
  });

  it("is idempotent under one or two hellos per document", () => {
    const one = setup();
    const two = setup();
    for (const { sim } of [one, two]) {
      sim.load();
      sim.log("SimulationEnded", { reason: "ByItself" });
    }
    one.sim.hello();
    two.sim.hello();
    two.sim.hello();
    for (const { sim } of [one, two]) sim.send("interactiveState", { s: 1 });
    expect(one.host.stateReport()).toEqual(two.host.stateReport());
    expect(one.host.stateReport()).toMatchObject({ ends: 1, endsAtHello: 1 });
  });

  it("counts the end event named by the option; a signal is not a state and makes no report", () => {
    let clock = 0;
    const phone = fakePhone();
    const host = createLaraHost({ iframe, now: () => clock, endpointFactory: phone.factory, endEvent: "RunEnded" });
    phone.sim.load();
    phone.sim.log("SimulationEnded", {});
    phone.sim.log("RunEnded", {});
    phone.sim.send("interactiveState", "touch");
    expect(host.stateReport()).toBeNull();
    phone.sim.send("interactiveState", { s: 1 });
    expect(host.stateReport()).toEqual({ state: { s: 1 }, at: 0, ends: 1, endsAtHello: 0 });
  });

  it("tells hello subscribers after each hello is answered; unsubscribing and disposing stop them", () => {
    const { host, sim, posted } = setup();
    const calls: number[] = [];
    const off = host.subscribeHello(() => calls.push(inits(posted).length));
    sim.load();
    expect(calls).toEqual([1, 2]);
    off();
    sim.hello();
    expect(calls).toEqual([1, 2]);
    const states: unknown[] = [];
    host.subscribeState((r) => states.push(r));
    host.subscribeHello(() => calls.push(-1));
    host.dispose();
    sim.hello();
    sim.send("interactiveState", { s: 1 });
    expect(calls).toEqual([1, 2]);
    expect(states).toEqual([]);
  });
});

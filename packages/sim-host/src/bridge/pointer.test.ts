// @vitest-environment jsdom
// UNIT 10 ADDITION: the bridge's pointer watch. A fake frame (a jsdom iframe
// element whose window is swapped for an object holding a real jsdom
// document), as in plain-data.test.ts.
import { afterEach, describe, expect, it } from "vitest";
import { createBridge, type Bridge } from "./index";
import { WILDFIRE_VOCABULARY } from "@hazbot/contracts";
import { wildfireCamera, wildfireGraphRead, wildfireRegionLocator } from "../sims/wildfire-model/index";

// Plan 004, S7: the bridge is made for one simulation; these tests use wildfire's parts.
const WILDFIRE = { key: "wildfire-model", vocabulary: WILDFIRE_VOCABULARY, graphRead: wildfireGraphRead, regions: wildfireRegionLocator, camera: wildfireCamera };

function fakeFrame(): { iframe: HTMLIFrameElement; load(): Document } {
  const iframe = document.createElement("iframe");
  let current: { document: Document; location: { href: string } } = {
    document: document.implementation.createHTMLDocument("sim"),
    location: { href: "http://localhost/sim/index.html" },
  };
  Object.defineProperty(iframe, "contentWindow", { configurable: true, get: () => current });
  return {
    iframe,
    // A reload: a new document, then the frame's `load` event.
    load() {
      current = { document: document.implementation.createHTMLDocument("sim"), location: current.location };
      iframe.dispatchEvent(new Event("load"));
      return current.document;
    },
  };
}
const docOf = (iframe: HTMLIFrameElement): Document => (iframe as any).contentWindow.document;
const fire = (target: EventTarget, type: string): void => {
  target.dispatchEvent(new Event(type, { bubbles: true }));
};

const bridges: Bridge[] = [];
afterEach(() => {
  while (bridges.length) bridges.pop()!.dispose();
});
const bridgeFor = (iframe: HTMLIFrameElement): Bridge => {
  const b = createBridge(iframe, WILDFIRE);
  bridges.push(b);
  return b;
};

describe("bridge.pointer (Unit 10 addition)", () => {
  it("is down between pointerdown and pointerup in the simulation's document, and calls back on down", () => {
    const frame = fakeFrame();
    const bridge = bridgeFor(frame.iframe);
    const downs: number[] = [];
    bridge.pointer.onDown(() => downs.push(1));
    expect(bridge.pointer.isDown()).toBe(false);
    const el = docOf(frame.iframe).body.appendChild(docOf(frame.iframe).createElement("canvas"));
    fire(el, "pointerdown");
    expect(bridge.pointer.isDown()).toBe(true);
    expect(downs).toHaveLength(1);
    fire(el, "pointerup");
    expect(bridge.pointer.isDown()).toBe(false);
    fire(el, "pointerdown");
    fire(el, "pointercancel");
    expect(bridge.pointer.isDown()).toBe(false);
    expect(downs).toHaveLength(2);
  });

  it("follows a reload to the new document, resets to up, and leaves the old document alone", () => {
    const frame = fakeFrame();
    const bridge = bridgeFor(frame.iframe);
    let downs = 0;
    bridge.pointer.onDown(() => downs++);
    const old = docOf(frame.iframe);
    fire(old.body, "pointerdown");
    expect(bridge.pointer.isDown()).toBe(true);
    const fresh = frame.load();
    expect(bridge.pointer.isDown()).toBe(false);
    fire(old.body, "pointerdown");
    expect(downs).toBe(1);
    fire(fresh.body, "pointerdown");
    expect(downs).toBe(2);
    expect(bridge.pointer.isDown()).toBe(true);
  });

  it("a removed listener is not called; dispose stops listening", () => {
    const frame = fakeFrame();
    const bridge = bridgeFor(frame.iframe);
    let downs = 0;
    const off = bridge.pointer.onDown(() => downs++);
    off();
    fire(docOf(frame.iframe).body, "pointerdown");
    expect(downs).toBe(0);
    expect(bridge.pointer.isDown()).toBe(true);
    let after = 0;
    bridge.pointer.onDown(() => after++);
    bridge.dispose();
    fire(docOf(frame.iframe).body, "pointerdown");
    frame.load();
    expect(after).toBe(0);
  });

  it("a listener that throws does not stop the others", () => {
    const frame = fakeFrame();
    const bridge = bridgeFor(frame.iframe);
    let reached = false;
    bridge.pointer.onDown(() => {
      throw new Error("boom");
    });
    bridge.pointer.onDown(() => {
      reached = true;
    });
    const warn = console.warn;
    console.warn = () => {};
    try {
      fire(docOf(frame.iframe).body, "pointerdown");
    } finally {
      console.warn = warn;
    }
    expect(reached).toBe(true);
  });
});
